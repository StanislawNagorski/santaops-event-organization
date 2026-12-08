#!/usr/bin/env python3.14
"""No trace of T1 in the public sources (T0). FAIL = public source; NOTE = private hub (plans and leak detectors), only listed.
Public: every git object and ref of services and gitops (also unreachable), their work trees, site/, import-bundle/. Hub: tracked files and history
(only when the sources directory is itself a git repo).
Usage: python3.14 leak_scan.py [--sources DIR] (default ../sources, or $SANTAOPS_SOURCES).
Also: the participant sources never name or link the organizer repo (santaops-event-organization)."""
import argparse
import os
import re
import subprocess
import sys
from pathlib import Path

ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument("--sources", default=os.environ.get("SANTAOPS_SOURCES") or str(Path(__file__).resolve().parent.parent / "sources"))
ROOT = Path(ap.parse_args().sources).resolve()
if not all((ROOT / d).is_dir() for d in ("services", "gitops", "site", "import-bundle")):
    sys.exit(f"no sources in {ROOT}: need services/, gitops/, site/, import-bundle/")
RX = re.compile(rb"v?\b2\.1\.1\b|CHG-2026-1208|(?<!I)NC-2026-12\b|ER-2026-12|rel-2026-12-08|release/2\.1\b|nice_?threshold[\"'`]?\s*[:=]\s*3\b"
                rb"|grace threshold|emergency[ -]release|one-season (?:exception|grace)|(?i:T1 handover|2026-12-08 14:(?:12|18|20))")
# the organizer repo is public but never named or linked in what participants read
ORG = re.compile(rb"(?i)event-organization")
# leak detectors of the hub: they hold the words to find them; not shown to participants
DETECTORS = {"import-bundle/source/issues.txt",  # a comment line of the generator input, never imported
             "import-bundle/validate_bundle.py", "import-bundle/tests/test_bundle.py", "import-bundle/tests/test_validate_mutations.py", "site/tests/test_site.py"}


def git(repo, *a):
    return subprocess.run(["git", "-C", str(repo), *a], capture_output=True, check=True).stdout


def hits(data):
    return sorted({m.group(0).decode() for m in RX.finditer(data)} | {m.group(0).decode() for m in ORG.finditer(data)})


fails, notes, n = [], [], 0
for r in ("services", "gitops"):
    raw = git(ROOT / r, "cat-file", "--batch-all-objects", "--batch")
    n += git(ROOT / r, "cat-file", "--batch-all-objects", "--batch-check").count(b"\n")
    fails += [(f"{r} objects", hits(raw))] if hits(raw) else []
    refs = git(ROOT / r, "for-each-ref") + git(ROOT / r, "stash", "list")
    fails += [(f"{r} refs", hits(refs))] if hits(refs) else []
trees = [p for d in ("services", "gitops", "site", "import-bundle") for p in (ROOT / d).rglob("*") if p.is_file() and ".git" not in p.parts and "__pycache__" not in p.parts]
for p in trees:
    rel, h = p.relative_to(ROOT).as_posix(), hits(p.read_bytes() + b"\n" + p.name.encode())
    if h:
        (notes if rel in DETECTORS else fails).append((rel, h))
for rel in (git(ROOT, "ls-files", "-z") if (ROOT / ".git").exists() else b"").decode().split("\0"):
    if rel and not rel.startswith(("site/", "import-bundle/")) and (ROOT / rel).is_file() and (h := hits((ROOT / rel).read_bytes())):
        notes.append((rel, h))
hist = [] if not (ROOT / ".git").exists() else sorted({ln for ln in git(ROOT, "log", "--all", "--format=", "--name-only", "-E", "-G", r"CHG-2026-1208|ER-2026-12-1|rel-2026-12-08|nice-score-v2\.1\.1|nice_threshold: 3").decode().split("\n") if ln})
notes += [("hub history (private repo)", hist)] if hist else []
for p, h in fails:
    print("FAIL", p, h)
for p, h in notes:
    print("NOTE", p, h)
print(f"{n} git objects, {len(trees)} files: {len(fails)} FAIL, {len(notes)} NOTE")
sys.exit(1 if fails else 0)
