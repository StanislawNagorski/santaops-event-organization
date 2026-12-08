#!/usr/bin/env python3.14
"""Rehearsal of release.py on an isolated copy: bare repos, a JSON tracker, a directory with a fake edge cache. No network.
Writes rehearsal-result.txt. Usage: python3.14 rehearse.py [--sources DIR]
DIR (default ../sources, or $SANTAOPS_SOURCES) holds services/ and gitops/ (git clones with their tags), site/ (with a fresh site/dist)
and import-bundle/. They are only read: the rehearsal clones them into a temporary directory."""
import argparse
import contextlib
import io
import json
import os
import shutil
import subprocess
import sys
import tempfile
from datetime import datetime
from pathlib import Path

sys.dont_write_bytecode = True
HERE = Path(__file__).resolve().parent
ROOT = Path(os.environ.get("SANTAOPS_SOURCES") or HERE.parent / "sources")
sys.path.insert(0, str(HERE))
import release  # noqa: E402

OUT = []


def sh(*a):
    return subprocess.run([str(x) for x in a], check=True, capture_output=True, text=True).stdout


def originals():
    return {r: (sh("git", "-C", ROOT / r, "rev-parse", "HEAD"), sh("git", "-C", ROOT / r, "for-each-ref"), sh("git", "-C", ROOT / r, "status", "--porcelain"),
                sh("git", "-C", ROOT / r, "count-objects", "-v")) for r in ("services", "gitops")}


def world(d, **site):
    """Fresh T0 targets in directory d; `site` = options of the fake site (purge=False, ttl=seconds, limit=seconds)."""
    d.mkdir(parents=True)
    for r in ("services", "gitops"):
        sh("git", "clone", "-q", "--bare", "--no-local", ROOT / r, d / f"{r}.git")
    shutil.copy(ROOT / "import-bundle/bundle/issues.json", d / "tracker.json")
    shutil.copytree(ROOT / "site/dist", d / "site/origin")
    t = {"rehearsal": True, "services": str(d / "services.git"), "gitops": str(d / "gitops.git"), "tracker": {"kind": "local", "file": str(d / "tracker.json")},
         "site": {"kind": "local", "dir": str(d / "site"), **site}, "sources": str(ROOT), "snapshots": "snapshots"}
    (d / "targets.json").write_text(json.dumps(t))
    return d


class Injected(Exception):
    pass


def make(d, tag, fault=None):
    def f(point):
        if point == fault:
            raise Injected(point)
    r = release.Release(d / "targets.json", d / f"work-{tag}", f)
    return r


def quiet(fn, *a):
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        got = fn(*a)
    return got, buf.getvalue()


def case(name, ok, note=""):
    OUT.append((name, ok))
    print("OK  " if ok else "FAIL", name, note, flush=True)


def main_sha(d, r, ref="refs/heads/main"):
    return sh("git", "-C", d / f"{r}.git", "rev-parse", ref).strip()


def refuses(r):
    try:
        quiet(r.publish)
    except release.Refused:
        return True
    return False


def rehearse(tmp):
    d = world(tmp / "full")
    heads = {r: main_sha(d, r) for r in ("services", "gitops")}
    case("T0 recognised", quiet(make(d, "s").status)[0] == "T0")
    rc, log = quiet(release.main, ["publish", "--targets", str(d / "targets.json")])
    case("dry run writes nothing", rc == 0 and "DRY RUN" in log and quiet(make(d, "s2").status)[0] == "T0" and heads == {r: main_sha(d, r) for r in heads}
         and not (d / "snapshots").exists(), log.splitlines()[-1])
    rc, log = quiet(release.main, ["publish", "--execute", "--confirm", "x", "--targets", str(d / "targets.json")])
    case("wrong confirmation is refused", rc == 1 and "not confirmed" in log)
    rc, log = quiet(release.main, ["publish", "--execute", "--confirm", "ER-2026-12-1", "--targets", str(d / "targets.json")])
    case("full publication", rc == 0 and "T1 is complete" in log, "\n" + log)
    r = make(d, "f")
    case("T1 recognised", quiet(r.status)[0] == "T1")
    case("services main unchanged", main_sha(d, "services") == heads["services"])
    case("gitops main: exactly one commit on top of T0", sh("git", "-C", d / "gitops.git", "rev-list", f"{heads['gitops']}..main").count("\n") == 1 and main_sha(d, "gitops", "main^") == heads["gitops"])
    case("code of the new tag = code of the old tag", not sh("git", "-C", d / "services.git", "diff", "--name-only", "nice-score-v2.1.0", "nice-score-v2.1.1", "--", "nice-score/src", "nice-score/config", "nice-score/policy"))
    case("second publication is refused (already T1)", refuses(r))
    rc, _ = quiet(make(d, "rb").rollback)
    case("rollback of a complete T1 to T0", rc == 1 and sh("git", "-C", d / "gitops.git", "rev-parse", "main^{tree}") == sh("git", "-C", d / "gitops.git", "rev-parse", heads["gitops"] + "^{tree}"))
    sh("git", "-C", d / "gitops.git", "merge-base", "--is-ancestor", heads["gitops"], "main")
    case("history kept: T1 commit and revert both on main", sh("git", "-C", d / "gitops.git", "rev-list", f"{heads['gitops']}..main").count("\n") == 2)
    case("publication again after a rollback", quiet(make(d, "again").publish)[0] == 0 and quiet(make(d, "a2").status)[0] == "T1")
    case("second rollback", quiet(make(d, "rb2").rollback)[0] == 1)
    for s in release.STEPS:
        for phase in ("before", "after", "validated") + (("partial",) if s == "site" else ()):
            point = f"{s}:{phase}"
            d = world(tmp / point.replace(":", "-"))
            t0 = {r: main_sha(d, r) for r in ("services", "gitops")}
            x = make(d, "p", point)
            rc, log = quiet(x.publish)
            st = quiet(make(d, "v").status)[0]  # a fresh reader
            anc = subprocess.run(["git", "-C", str(d / "gitops.git"), "merge-base", "--is-ancestor", t0["gitops"], "main"]).returncode == 0
            same = sh("git", "-C", d / "gitops.git", "rev-parse", "main^{tree}") == sh("git", "-C", d / "gitops.git", "rev-parse", t0["gitops"] + "^{tree}")
            leaked = x.comment.encode() in (d / "tracker.json").read_bytes()
            origin = release.Release._tree(d / "site/origin") == release.Release._tree(ROOT / "site/dist")
            case(f"fault {point} -> T0 confirmed", f"Injected: {point}" in log and (rc, st) == (1, "T0") and origin and anc and same and not leaked and main_sha(d, "services") == t0["services"], f"rc {rc} {st}")
            shutil.rmtree(d)
    d = world(tmp / "final")
    rc, _ = quiet(make(d, "p", "final").publish)
    case("fault in the final validation -> T0 confirmed", rc == 1 and quiet(make(d, "v").status)[0] == "T0")

    def mixed(name, damage, fixable=True):
        d = world(tmp / ("mix-" + name.replace(" ", "-")))
        x = make(d, "x")
        quiet(x.status)
        damage(d, x)
        y = make(d, "y")
        (st, log) = quiet(y.status)
        ok = st == "MIXED" and refuses(y)
        rc, _ = quiet(make(d, "z").rollback)
        case(f"mixed state: {name}", ok and rc == (1 if fixable else 3), f"rollback rc {rc}")
        shutil.rmtree(d)

    def gitops_only(d, x):
        quiet(x.preflight, True)
        x.do_services()
        x.do_gitops()

    def gitops_bad(d, x):
        g = x.repos / "gitops"
        p = g / release.PROD
        p.write_text(p.read_text().replace("nice_threshold: 5", "nice_threshold: 4"))
        release.git(g, "commit", "-qam", "x", who=x.m["gitops"]["author"], date=x.m["gitops"]["date"])
        release.git(g, "push", "-q", "origin", "main")

    def stale(d, x):
        for st in ("services", "gitops", "tracker", "site", "purge", "snapshot"):
            if st == "services":
                quiet(x.preflight, True)
            if st == "site":
                x.state_site()  # fill the edge with T0
            if st != "purge":
                quiet(getattr(x, "do_" + st))
    mixed("only services published", lambda d, x: x.do_services())
    mixed("services and gitops only", gitops_only)
    mixed("only the tracker comment", lambda d, x: x.do_tracker())
    mixed("only the site", lambda d, x: (x.do_site(), x.do_purge()))
    mixed("half of the site files", lambda d, x: shutil.copy(x.work / "t1/site/dist/index.html", d / "site/origin/index.html") and x.do_purge())
    mixed("all published but the edge cache is stale", stale)
    mixed("gitops edited by hand", gitops_bad, fixable=False)
    mixed("comment doubled", lambda d, x: (x.do_tracker(), x.do_tracker()))
    no_purge(tmp)
    wrangler(tmp)


T0_SITE = release.Release._tree(ROOT / "site/dist")


def origin_t0(d):
    return release.Release._tree(d / "site/origin") == T0_SITE


def no_purge(tmp):
    """Without the Cloudflare token: nothing purges the edge, its T0 copies (filled by the preflight) expire on their own after ttl seconds."""
    lag = {"purge": False, "ttl": 2, "limit": 20}
    d = world(tmp / "np-full", **lag)
    rc, log = quiet(release.main, ["publish", "--targets", str(d / "targets.json")])
    case("no purge: dry run says purge skipped, writes nothing", rc == 0 and "purge skipped" in log and origin_t0(d))
    rc, log = quiet(release.main, ["publish", "--execute", "--confirm", "ER-2026-12-1", "--targets", str(d / "targets.json")])
    case("no purge: full publication waits for a delayed edge", rc == 0 and "purge skipped" in log and "T1 is complete" in log and "site: still" in log
         and [ln for ln in log.splitlines() if ln.startswith("step ")] == ["step " + s for s in release.STEPS], "\n" + log)
    rc, log = quiet(make(d, "rb").rollback)  # the edge holds T1
    case("no purge: rollback of a complete T1, edge still T1", rc == 1 and origin_t0(d) and quiet(make(d, "v").status)[0] == "T0")
    for point in [f"{s}:{p}" for s in release.STEPS for p in ("before", "after", "validated") + (("partial",) if s == "site" else ())] + ["final"]:
        d = world(tmp / ("np-" + point.replace(":", "-")), **lag)
        x = make(d, "p", point)
        rc, log = quiet(x.publish)
        st = quiet(make(d, "v").status)[0]
        case(f"no purge: fault {point} -> T0 confirmed, T0 deployed", f"Injected: {point}" in log and (rc, st) == (1, "T0") and origin_t0(d)
             and x.comment.encode() not in (d / "tracker.json").read_bytes(), f"rc {rc} {st}")
        shutil.rmtree(d)

    def killed(name, purge):
        """A session that died during the deployment: one file of the origin is T1, the edge shows T0 for an hour."""
        d = world(tmp / name, ttl=3600, limit=1, purge=purge)
        x = make(d, "x")
        quiet(x.status)
        shutil.copy(x.work / "t1/site/dist/index.html", d / "site/origin/index.html")
        shown = quiet(make(d, "s").status)[0]
        return d, shown
    d, shown = killed("np-kill", False)
    rc, log = quiet(make(d, "rb").rollback)
    case("no purge: killed deployment hidden by the edge -> rollback deploys T0", shown == "T0" and rc == 1 and origin_t0(d))
    d = world(tmp / "np-kill-all", **{**lag, "ttl": 8})
    x = make(d, "x")
    quiet(x.status)
    x.do_site()
    x.state_site()  # somebody reads the new page
    rc, log = quiet(make(d, "rb").rollback)
    case("no purge: killed after the whole deployment, edge mixed -> rollback waits for T0", rc == 1 and origin_t0(d) and "site: still" in log)
    d, shown = killed("np-nodeploy", False)
    y = make(d, "rb")

    def broken(*a):
        raise RuntimeError("deploy is down")
    y.site.deploy = broken
    rc, log = quiet(y.rollback)
    case("no purge: T0 on the edge but T0 could not be deployed -> not confirmed", shown == "T0" and rc == 3 and "T0 confirmed" not in log)
    d, shown = killed("np-purgefail", True)
    y = make(d, "rb")
    y.site.purge = broken
    rc, log = quiet(y.rollback)
    case("purge fails in a rollback -> T0 deployed anyway", shown == "T0" and rc == 1 and origin_t0(d))
    d = world(tmp / "np-never", purge=False, ttl=3600, limit=1)
    rc, log = quiet(make(d, "p").publish)
    case("no purge: the edge never expires -> not T1; T0 deployed, the stuck T1 page reported as MIXED", rc == 3 and "expected T1" in log and "T1 is complete" not in log and origin_t0(d))
    d = world(tmp / "np-t1stuck", purge=False, ttl=3600, limit=1)
    x = make(d, "x")
    quiet(x.preflight, True)
    x.do_site()
    x.state_site()  # an edge full of T1
    rc, log = quiet(make(d, "rb").rollback)
    case("no purge: edge stuck on T1 -> MIXED, T0 deployed", rc == 3 and origin_t0(d))
    d = world(tmp / "np-blink", purge=False, ttl=2, limit=20)
    x, n = make(d, "p"), [0]
    real = x.site.get

    def blink(p):
        n[0] += 1
        if x.site.deployed and n[0] % 50 == 0 and n[0] < 1500:
            raise TimeoutError("network")
        return real(p)
    x.site.get = blink
    x.site.deployed = False
    dep = x.site.deploy
    x.site.deploy = lambda *a: (dep(*a), setattr(x.site, "deployed", n.__setitem__(0, 0) is None and True))
    rc, log = quiet(x.publish)
    case("no purge: a lost request while waiting does not roll back", rc == 0 and "T1 is complete" in log)
    d = world(tmp / "none")
    x = make(d, "x")
    real_get = x.site.get
    x.site.get = lambda p: (real_get(p)[0], None, real_get(p)[2])
    case("answers without cf-cache-status: T0 stays T0", x.state_site()[0] == "T0")


def wrangler(tmp):
    """CloudflareSite with a fake `run`: no network, no wrangler."""
    d = world(tmp / "wr")
    x = make(d, "x")
    good = {"loggedIn": True, "authType": "OAuth Token", "accounts": [{"id": "a"}], "tokenPermissions": ["account:read", "workers:write", "workers_scripts:write"]}

    def preflight(who=good, dry="--dry-run: exiting now.", env=None, deployments="[]", fail=None):
        calls, api, keep = [], [], dict(os.environ)
        site = release.CloudflareSite({"url": "https://example.invalid"})
        site.api = lambda *a: api.append(a)

        def fake(argv, cwd=None, env=None, timeout=300):
            calls.append((list(argv), {**os.environ, **(env or {})}))
            if fail and fail in argv:
                raise RuntimeError("exit 1")
            return json.dumps(who) if "whoami" in argv else deployments if "deployments" in argv else dry if "--dry-run" in argv else ""
        old, release.run = release.run, fake
        try:
            for k in ("CLOUDFLARE_API_TOKEN", "CLOUDFLARE_ZONE_ID", "CLOUDFLARE_API_KEY", "CLOUDFLARE_EMAIL", "CF_API_TOKEN"):
                os.environ.pop(k, None)
            os.environ.update(env or {})
            try:
                got = quiet(site.preflight, x.work / "t1/site")[1]
            except release.Refused as e:
                got = f"REFUSED {e}"
            n = len(calls)
            site.deploy(x.work / "t1/site")
            return got, calls[:n], calls[n:], api, site
        finally:
            release.run = old
            os.environ.clear()
            os.environ.update(keep)
    got, calls, dep, api, site = preflight()
    case("wrangler: preflight without tokens, purge skipped", "purge skipped" in got and "REFUSED" not in got and not api and not site.can_purge)
    case("wrangler: the preflight never deploys", bool(calls) and all("deploy" not in a or "--dry-run" in a for a, _ in calls) and any("--dry-run" in a for a, _ in calls))
    both = {"CLOUDFLARE_API_TOKEN": "t", "CLOUDFLARE_ZONE_ID": "z", "CLOUDFLARE_API_KEY": "k", "CLOUDFLARE_EMAIL": "e", "CF_API_TOKEN": "c"}
    got, calls, dep, api, site = preflight(env=both)
    case("wrangler: no token in its environment, also when set", all(e.get(k) is None for _, e in calls + dep for k in both if k != "CLOUDFLARE_ZONE_ID") and len(calls + dep) > 3)
    case("wrangler: both variables -> the zone is read, purge on", len(api) == 1 and "REFUSED" not in got)
    case("wrangler: one variable only -> purge skipped", "purge skipped" in preflight(env={"CLOUDFLARE_API_TOKEN": "t"})[0])
    case("wrangler: logged out is refused", "REFUSED" in preflight(who={"loggedIn": False})[0] and "REFUSED" in preflight(fail="whoami")[0])
    case("wrangler: no Workers permission is refused", "REFUSED" in preflight(who={**good, "tokenPermissions": ["account:read"]})[0])
    case("wrangler: Worker not readable is refused", "REFUSED" in preflight(fail="deployments")[0])
    case("wrangler: a failed dry run is refused", "REFUSED" in preflight(dry="something else")[0] and "REFUSED" in preflight(fail="--dry-run")[0])
    cfg = x.work / "t1/site/wrangler.jsonc"
    cfg.write_text(cfg.read_text(encoding="utf-8").replace('"dist"', '"stub"'), encoding="utf-8")
    case("wrangler: config that serves stub is refused", "REFUSED" in preflight()[0])
    case("run drops a variable set to None", "x" == release.run([sys.executable, "-c", "import os;print(os.environ.get('HOME','x'))"], env={"HOME": None}))


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--sources", default=str(ROOT))
    ROOT = Path(ap.parse_args().sources).resolve()
    T0_SITE = release.Release._tree(ROOT / "site/dist")
    missing = [p for p in ("services/.git", "gitops/.git", "site/dist", "import-bundle/bundle/issues.json") if not (ROOT / p).exists()]
    if missing:
        sys.exit(f"no sources in {ROOT}: missing {missing} (see README.md, Prepare)")
    before = originals()
    buf = io.StringIO()

    class Tee:
        def write(self, s):
            buf.write(s)
            return sys.__stdout__.write(s)

        def flush(self):
            sys.__stdout__.flush()
    with tempfile.TemporaryDirectory() as tmp:
        with contextlib.redirect_stdout(Tee()):
            print("T1 rehearsal", datetime.now().astimezone().isoformat(timespec="seconds"))
            rehearse(Path(tmp))
            case("original services and gitops: HEAD, refs, work tree and objects identical", originals() == before)
            print(f"{sum(o for _, o in OUT)}/{len(OUT)} cases ok")
    (HERE / "rehearsal-result.txt").write_text(buf.getvalue().replace(str(tmp), "<tmp>"), encoding="utf-8")
    sys.exit(0 if all(o for _, o in OUT) else 1)
