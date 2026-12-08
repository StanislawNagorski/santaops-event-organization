#!/usr/bin/env python3.14
"""Checks of this kit before it is shared.

    python3.14 tools/check_kit.py                  forbidden patterns, local files, relative links, JSON, scripts start
    python3.14 tools/check_kit.py --sources DIR    also leak_scan.py and rehearse.py on the participant sources in DIR (slow)

Exit 0 = every check passed. Each problem is printed as FAIL <where>: <what>.
"""
import argparse
import json
import re
import subprocess
import sys
from pathlib import Path
from urllib.parse import unquote

sys.dont_write_bytecode = True
KIT = Path(__file__).resolve().parents[1]
SELF = Path(__file__).resolve()

# private data that must never be in the kit (this file is the only place that names them)
FORBIDDEN = {
    "home directory path": r"/Users/|/home/[a-z]",
    "e-mail outside .invalid": r"[A-Za-z0-9._%+-]+@(?![A-Za-z0-9.-]*\.invalid\b)[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}\b",
    "token": r"gh[pousr]_[A-Za-z0-9]{20,}|github_pat_|\bsk-[A-Za-z0-9]{20,}|xox[bpa]-|AKIA[0-9A-Z]{16}|(?i:bearer\s+[A-Za-z0-9._-]{20,})",
    "32-hex id (zone, account, WAF rule)": r"(?<![A-Za-z0-9+/])[0-9a-f]{32}(?![A-Za-z0-9+/])",
    "surname of CH-0042": r"(?i)lema[nń]czyk",
    "employer": r"(?i)lufthansa|\blhsys\b|lhsys",
    "studio name": r"(?i)(?<!santaops\.)wecodemobile",
    "studio notes": r"\.studio\b|DECISIONS\.md|DECYZJE|agent-memory|\bwcm-[a-z]|STATE\.md|\bD-0[0-9]{2}\b",
    "people of the studio": r"Weronika|Stanis[lł]aw(?!Nagorski)",
    "path of the private hub": r"private/(?:emergency-release|validation|generator|config|prezentacja)",
}
# files that must never be committed
LOCAL = re.compile(r"(^|/)(targets\.json|rehearsal-result\.txt|release\.pid|[^/]*\.log)$|(^|/)(snapshots|sources|\.studio)/")
LINK_MD = re.compile(r"\]\(([^)\s]+)\)")
LINK_HTML = re.compile(r"""(?:href|src)=["']([^"']+)["']""")

fails = []


def fail(where, what):
    fails.append(f"FAIL {where}: {what}")


def files():
    out = subprocess.run(["git", "-C", str(KIT), "ls-files", "-z", "--cached", "--others", "--exclude-standard"],
                         capture_output=True, check=True).stdout.decode()
    return sorted({KIT / p for p in out.split("\0") if p and (KIT / p).is_file()})


def check_patterns(paths):
    rx = {k: re.compile(v) for k, v in FORBIDDEN.items()}
    for p in paths:
        rel = p.relative_to(KIT).as_posix()
        if LOCAL.search(rel):
            fail(rel, "local file, must not be committed")
        if p == SELF:
            continue
        text = p.read_bytes().decode("utf-8", "replace") + "\n" + rel
        for name, r in rx.items():
            for m in r.finditer(text):
                line = text.count("\n", 0, m.start()) + 1
                fail(f"{rel}:{line}", f"{name}: {m.group(0)[:40]!r}")


def check_links(paths):
    n = 0
    for p in paths:
        if p.suffix not in (".md", ".html") or p.is_relative_to(KIT / "update-T1/package"):  # package: pages of the site
            continue
        text = p.read_text(encoding="utf-8")
        for target in LINK_MD.findall(text) + (LINK_HTML.findall(text) if p.suffix == ".html" else []):
            if re.match(r"(?i)[a-z][a-z0-9+.-]*:|#|//", target):
                continue
            n += 1
            dest = (p.parent / unquote(target.split("#")[0].split("?")[0])).resolve()
            if not dest.exists() or not dest.is_relative_to(KIT):
                fail(p.relative_to(KIT).as_posix(), f"broken relative link {target}")
    return n


def check_json(paths):
    for p in paths:
        if p.suffix == ".json":
            try:
                json.loads(p.read_text(encoding="utf-8"))
            except ValueError as e:
                fail(p.relative_to(KIT).as_posix(), f"invalid JSON: {e}")


def run(where, argv, want_rc=(0,), want=None, timeout=900):
    r = subprocess.run([sys.executable, "-B", *argv], cwd=KIT / "update-T1", capture_output=True, text=True, timeout=timeout)
    out = r.stdout + r.stderr
    if r.returncode not in want_rc or (want and want not in out):
        fail(where, f"exit {r.returncode}, expected {want_rc} {want or ''}: {out.strip().splitlines()[-1:] or out}")
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--sources", help="participant sources (services/, gitops/, site/, import-bundle/)")
    a = ap.parse_args()
    paths = files()
    check_patterns(paths)
    links = check_links(paths)
    check_json(paths)
    run("release.py --help", ["release.py", "--help"], want="publish")
    run("rehearse.py --help", ["rehearse.py", "--help"], want="--sources")
    run("leak_scan.py --help", ["leak_scan.py", "--help"], want="--sources")
    run("release.py without targets.json", ["release.py", "status", "--targets", "missing.json"], want_rc=(2,), want="targets.example.json")
    run("release.py --targets targets.example.json is readable", ["-c", "import json;json.load(open('targets.example.json'))"])
    extra = ""
    if a.sources:
        src = str(Path(a.sources).resolve())
        out = run("leak_scan.py", ["leak_scan.py", "--sources", src], want=" 0 FAIL")
        res = run("rehearse.py", ["rehearse.py", "--sources", src], want="cases ok")
        extra = f"; leak_scan: {out.strip().splitlines()[-1]}; rehearse: {res.strip().splitlines()[-1]}"
    for f in fails:
        print(f)
    print(f"{len(paths)} files, {len(FORBIDDEN)} forbidden patterns, {links} relative links{extra}: {len(fails)} FAIL")
    return 1 if fails else 0


if __name__ == "__main__":
    sys.exit(main())
