#!/usr/bin/env python3.14
"""Publish the T1 package (ER-2026-12-1) or bring the sources back to T0. Organizer-only.

    python3.14 release.py status                       read the state of every surface (network reads, no writes)
    python3.14 release.py publish                      dry run: build everything locally, preflight, print the plan
    python3.14 release.py publish  --execute           the real thing; asks to type the release name
    python3.14 release.py rollback [--execute]         back to T0 from any recognised state (also a mixed one)
Targets: copy targets.example.json to targets.json and edit it. `sources` = a directory holding the participant sources site/ (SnowSpace,
with a fresh site/dist) and import-bundle/ (tracker bundle and export_snapshot.py); relative paths are read from the targets file.
Options: --targets FILE (default targets.json), --confirm ER-2026-12-1 (instead of typing), --work DIR (kept; default: temporary)

Order: services, gitops, tracker, site, purge, snapshot; each step is validated, then the whole. Any error rolls back to T0.
Public history is never rewritten: no forced push, no deleted ref. Rollback = a revert commit in gitops, the comment deleted, the T0 site
deployed and purged, a revert commit on the services branch release/2.1. The tags stay (a tag no environment points at is only a candidate).
No secret is needed: wrangler (OAuth), git and gh use their own login. The purge is optional: with CLOUDFLARE_API_TOKEN and CLOUDFLARE_ZONE_ID
in the environment (never printed, never given to wrangler) it runs; without them it is skipped, the validation waits for the edge copies to
expire and a rollback always deploys T0 again (what the edge shows proves nothing about the deployed files).
Exit: 0 done, 1 refused or rolled back to a confirmed T0, 2 wrong usage, 3 MIXED state (do not run the quiz on T1 questions).
"""
import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.dont_write_bytecode = True
HERE = Path(__file__).resolve().parent
PKG = HERE / "package"
STEPS = ["services", "gitops", "tracker", "site", "purge", "snapshot"]
SECRETS = ("CLOUDFLARE_API_TOKEN", "CLOUDFLARE_ZONE_ID", "CLOUDFLARE_API_KEY", "CF_API_TOKEN", "CF_API_KEY", "GH_TOKEN", "GITHUB_TOKEN")
NO_PURGE = "purge skipped: CLOUDFLARE_API_TOKEN and CLOUDFLARE_ZONE_ID are not both set"
PROD, NOTE = "environments/prod/nice-score.yaml", "releases/rel-2026-12-08.md"


class Refused(Exception):
    """Nothing was written."""


def mask(text):
    for k in SECRETS:
        if os.environ.get(k):
            text = text.replace(os.environ[k], "***")
    return text


def say(*a):
    print(mask(" ".join(str(x) for x in a)), flush=True)


def run(argv, cwd=None, env=None, timeout=300):
    """env: extra variables, None removes one. No stdin: nothing may wait for an answer."""
    full = {k: v for k, v in {**os.environ, "GIT_TERMINAL_PROMPT": "0", **(env or {})}.items() if v is not None}
    r = subprocess.run([str(a) for a in argv], cwd=cwd, env=full, stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=timeout)
    if r.returncode:
        raise RuntimeError(mask(f"{' '.join(str(a) for a in argv[:6])}: exit {r.returncode}: {(r.stderr + r.stdout).strip()[-800:]}"))
    return r.stdout.strip()


def git(repo, *a, who=None, date=None):
    env = {}
    if who:
        name, mail = re.fullmatch(r"(.+) <(.+)>", who).groups()
        env = {f"GIT_{r}_{k}": v for r in ("AUTHOR", "COMMITTER") for k, v in (("NAME", name), ("EMAIL", mail), ("DATE", date))}
    return run(["git", "-C", repo, "-c", "commit.gpgsign=false", "-c", "tag.gpgsign=false", "-c", "core.hooksPath=/dev/null", *a], env=env)


# ---------------------------------------------------------------- network adapters (the rehearsal uses the Local ones)
class GhTracker:
    def __init__(self, t, bundle_tools):
        self.repo, self.ex = t["repo"], bundle_tools

    def bundle(self):
        return self.ex.bundle_from_github(self.repo)

    def comments(self, n):
        return [(c["id"], c["body"]) for c in self.ex.gh_cli.pages(f"repos/{self.repo}/issues/{n}/comments?per_page=100")]

    def add(self, n, body):
        self.ex.gh_cli.run(["gh", "api", f"repos/{self.repo}/issues/{n}/comments", "-f", f"body={body}"])

    def delete(self, cid):
        self.ex.gh_cli.run(["gh", "api", "-X", "DELETE", f"repos/{self.repo}/issues/comments/{cid}"])


class LocalTracker:
    """A JSON file: the import bundle with ids of comments."""

    def __init__(self, t, bundle_tools):
        self.repo, self.path = "local/santaops-services", Path(t["file"])

    def bundle(self):
        return json.loads(self.path.read_text(encoding="utf-8"))

    def _edit(self, fn):
        b = self.bundle()
        fn(b)
        self.path.write_text(json.dumps(b), encoding="utf-8")

    def comments(self, n):
        return [(c.get("id", (n, k)), c["body"]) for k, c in enumerate(next(i for i in self.bundle()["issues"] if i["number"] == n)["comments"])]

    def add(self, n, body):
        self._edit(lambda b: next(i for i in b["issues"] if i["number"] == n)["comments"].append({"id": f"c{time.time_ns()}", "body": body}))

    def delete(self, cid):
        def f(b):
            for i in b["issues"]:
                i["comments"] = [c for c in i["comments"] if c.get("id") != cid]
        self._edit(f)


class CloudflareSite:
    waits = (0, 10, 20, 30)
    limit, gap = 600, 10  # without a purge: how long to wait for the expected files, pause between two readings

    def __init__(self, t):
        self.url = t["url"].rstrip("/")

    @property
    def can_purge(self):
        return all(os.environ.get(k) for k in SECRETS[:2])

    def wrangler(self, site, *a, timeout=300):
        """The OAuth login of `wrangler login`; a token in the environment would replace it. The log (file names of T1) stays in the work directory."""
        env = dict.fromkeys(("CLOUDFLARE_API_TOKEN", "CLOUDFLARE_API_KEY", "CLOUDFLARE_EMAIL", "CF_API_TOKEN", "CF_API_KEY", "CF_EMAIL"))
        env |= {"WRANGLER_SEND_METRICS": "false", "WRANGLER_SEND_ERROR_REPORTS": "false", "WRANGLER_LOG_PATH": str(site.parent / "wrangler-logs")}
        return run(["npx", "--yes", "wrangler", *a], cwd=site, env=env, timeout=timeout)

    def preflight(self, site):
        """Reads only; `deploy --dry-run` bundles locally and uploads nothing."""
        cfg = json.loads((site / "wrangler.jsonc").read_text(encoding="utf-8"))
        if cfg["assets"]["directory"].strip("./") != "dist":
            raise Refused("wrangler.jsonc does not serve dist yet (stage 12)")
        try:
            out = self.wrangler(site, "whoami", "--json")
            who = json.loads(out[out.index("{"):out.rindex("}") + 1])
        except (RuntimeError, ValueError, OSError, subprocess.SubprocessError) as e:
            raise Refused(f"wrangler whoami failed, run `npx wrangler login`: {str(e)[-200:]}") from None
        if not who.get("loggedIn"):
            raise Refused("wrangler is not logged in, run `npx wrangler login`")
        if not {"workers:write", "workers_scripts:write"} & set(who.get("tokenPermissions") or []):
            raise Refused("the wrangler login may not write Workers, run `npx wrangler login`")
        try:
            self.wrangler(site, "deployments", "list", "--json")  # this login sees this Worker
            if "--dry-run: exiting now" not in self.wrangler(site, "deploy", "--dry-run"):
                raise RuntimeError("wrangler deploy --dry-run did not end as a dry run")
        except (RuntimeError, OSError, subprocess.SubprocessError) as e:
            raise Refused(str(e)) from None
        say("wrangler ok: logged in (OAuth), Workers write, Worker readable, deploy --dry-run")
        if self.can_purge:
            try:
                self.api("GET", "")  # the token can read the zone
            except (RuntimeError, OSError) as e:
                raise Refused(f"{e}; unset CLOUDFLARE_API_TOKEN to publish without a purge") from None
        else:
            say(NO_PURGE)

    def api(self, method, path, data=None):
        rq = urllib.request.Request(f"https://api.cloudflare.com/client/v4/zones/{os.environ['CLOUDFLARE_ZONE_ID']}{path}", method=method,
                                    data=json.dumps(data).encode() if data else None,
                                    headers={"Authorization": f"Bearer {os.environ['CLOUDFLARE_API_TOKEN']}", "Content-Type": "application/json"})
        try:
            with urllib.request.urlopen(rq, timeout=60) as r:
                got = json.load(r)
        except urllib.error.HTTPError as e:
            raise RuntimeError(f"Cloudflare API: HTTP {e.code}") from None
        if not got.get("success"):
            raise RuntimeError("Cloudflare API: not successful")

    def deploy(self, site, fault=None):
        self.wrangler(site, "deploy", timeout=600)

    def purge(self, paths):
        urls = [f"{self.url}/{p}" for p in paths]
        for k in range(0, len(urls), 30):
            self.api("POST", "/purge_cache", {"files": urls[k:k + 30]})

    def get(self, path):
        rq = urllib.request.Request(f"{self.url}/{path}", headers={"User-Agent": "Mozilla/5.0 (release check)"})
        try:
            with urllib.request.urlopen(rq, timeout=30) as r:  # follows the x.html -> x redirect
                return r.status, r.headers.get("cf-cache-status"), r.read()
        except urllib.error.HTTPError as e:
            return e.code, e.headers.get("cf-cache-status"), b""


class LocalSite:
    """origin/ = deployed files, edge/ = a cache that keeps old copies until purged or, with ttl, for so many seconds."""
    waits = (0,)
    gap = 0.2

    def __init__(self, t):
        self.can_purge, self.ttl, self.limit = t.get("purge", True), t.get("ttl"), t.get("limit", 5)
        self.origin, self.edge = Path(t["dir"]) / "origin", Path(t["dir"]) / "edge"

    def preflight(self, site):
        if not self.can_purge:
            say(NO_PURGE)

    def deploy(self, site, fault=None):
        files = [f for f in (site / "dist").rglob("*") if f.is_file()]
        keep = {f.relative_to(site / "dist") for f in files}
        for k, f in enumerate(files):
            if fault and k == len(files) // 2:
                fault("site:partial")
            (self.origin / f.relative_to(site / "dist")).parent.mkdir(parents=True, exist_ok=True)
            shutil.copy(f, self.origin / f.relative_to(site / "dist"))
        for f in [f for f in self.origin.rglob("*") if f.is_file() and f.relative_to(self.origin) not in keep]:
            f.unlink()

    def purge(self, paths):
        for p in paths:
            (self.edge / (p or "index.html")).unlink(missing_ok=True)

    def get(self, path):
        o, e = self.origin / (path or "index.html"), self.edge / (path or "index.html")
        if e.is_file() and (self.ttl is None or time.time() - e.stat().st_mtime < self.ttl):
            return 200, "HIT", e.read_bytes()
        if not o.is_file():
            e.unlink(missing_ok=True)
            return 404, "MISS", b""
        e.parent.mkdir(parents=True, exist_ok=True)
        e.write_bytes(o.read_bytes())
        return 200, "MISS", o.read_bytes()


# ---------------------------------------------------------------- the release
class Release:
    def __init__(self, targets_file, work, fault=None):
        self.t = json.loads(Path(targets_file).read_text(encoding="utf-8"))
        base = Path(targets_file).resolve().parent
        self.hub, self.snap = (base / self.t.get("sources", self.t.get("hub", "../sources"))).resolve(), base / self.t["snapshots"]
        self.work, self.m = Path(work), json.loads((PKG / "package.json").read_text(encoding="utf-8"))
        self.fault = fault or (lambda point: None)
        self.purged = self.site_unsure = False
        sys.path.insert(0, str(self.hub / "import-bundle"))
        import export_snapshot
        self.ex = export_snapshot
        self.tracker = {"gh": GhTracker, "local": LocalTracker}[self.t["tracker"]["kind"]](self.t["tracker"], export_snapshot)
        self.site = {"cloudflare": CloudflareSite, "local": LocalSite}[self.t["site"]["kind"]](self.t["site"])
        if self.t["rehearsal"] and (not Path(self.t["services"]).is_absolute() or not Path(self.t["gitops"]).is_absolute()
                                    or self.t["tracker"]["kind"] != "local" or self.t["site"]["kind"] != "local"):
            raise Refused("a rehearsal needs local targets only")
        self.comment = (PKG / "tracker/REL-2026-12.comment.md").read_text(encoding="utf-8").strip()
        self.page = self.m["site"]["slug"] + ".html"
        self.prepare()

    # ---- everything is built locally first
    def prepare(self):
        self.repos = self.work / "repos"
        self.repos.mkdir(parents=True)
        for r in ("services", "gitops"):
            run(["git", "clone", "-q", "--no-local", self.t[r], self.repos / r])
        s, m = self.repos / "services", self.m["services"]
        git(s, "checkout", "-q", "--detach", m["base_tag"])
        c = s / "nice-score/CHANGELOG.md"
        head, rest = c.read_text(encoding="utf-8").split("\n\n", 1)
        c.write_text(f"{head}\n\n{(PKG / 'services/nice-score/CHANGELOG.entry.md').read_text(encoding='utf-8')}\n{rest}", encoding="utf-8")
        (s / "nice-score/VERSION").write_text(m["version"] + "\n", encoding="utf-8")
        o = s / "contracts/nice-score.openapi.yaml"
        o.write_text(o.read_text(encoding="utf-8").replace("  version: 2.1.0\n", f"  version: {m['version']}\n", 1), encoding="utf-8")
        git(s, "commit", "-qam", m["message"], who=m["author"], date=m["date"])
        self.sha = git(s, "rev-parse", "HEAD")  # fixed parent, texts, identity and dates: always the same commit
        changed = git(s, "diff", "--name-only", m["base_tag"], "HEAD").split()
        if changed != ["contracts/nice-score.openapi.yaml", "nice-score/CHANGELOG.md", "nice-score/VERSION"]:
            raise Refused(f"services change touches {changed}")
        if not git(s, "tag", "-l", m["tag"]):
            git(s, "tag", "-a", "-m", m["tag_message"], m["tag"], self.sha, who=m["author"], date=m["date"])
        git(s, "checkout", "-q", "main")
        self.files = {PROD: (PKG / "gitops" / PROD).read_text(encoding="utf-8").replace("{services_commit}", self.sha),
                      NOTE: (PKG / "gitops" / NOTE).read_text(encoding="utf-8")}
        for st in ("t0", "t1"):
            for d in ("site", "import-bundle"):
                shutil.copytree(self.hub / d, self.work / st / d, ignore=shutil.ignore_patterns("__pycache__", ".wrangler", "tests"))
        shutil.copy(PKG / "site/content" / (self.m["site"]["slug"] + ".md"), self.work / "t1/site/content")
        self.dist = {}
        for st in ("t0", "t1"):
            hub_dist = self._tree(self.work / st / "site/dist")
            run([sys.executable, "-B", self.work / st / "site/src/build.py"])
            self.dist[st] = self._tree(self.work / st / "site/dist")
            if st == "t0" and hub_dist != self.dist["t0"]:
                raise Refused("site/dist in the sources is not a fresh build")
        extra = set(self.dist["t1"]) - set(self.dist["t0"])
        if extra != {self.page} or set(self.dist["t0"]) - set(self.dist["t1"]):
            raise Refused(f"T1 site adds {extra}")
        self.paths = sorted({p for f in self.dist["t1"] for p in ((f, f.removesuffix(".html")) if f != "index.html" else (f, ""))})

    @staticmethod
    def _tree(d):
        return {f.relative_to(d).as_posix(): f.read_bytes() for f in sorted(d.rglob("*")) if f.is_file()}

    # ---- state of each surface, always read from the targets: T0, T1, BAD (+ reason)
    def fetch(self, r):
        git(self.repos / r, "fetch", "-q", "--tags", "origin")
        return self.repos / r

    def remote(self, r):
        return dict(reversed(ln.split("\t")) for ln in git(self.repos / r, "ls-remote", "origin").splitlines())

    def state_services(self):
        refs, m = self.remote("services"), self.m["services"]
        branch, tag = refs.get(f"refs/heads/{m['branch']}"), refs.get(f"refs/tags/{m['tag']}^{{}}")
        if not branch and not tag:
            return "T0", ""
        if branch and tag == self.sha:
            s = self.fetch("services")
            tree = lambda ref: git(s, "rev-parse", ref + "^{tree}")
            if tree(branch) in (tree(self.sha), tree(m["base_tag"])):
                return ("T1", "") if tree(branch) == tree(self.sha) else ("T0", "branch reverted, tag stays as a candidate")
        return "BAD", f"branch {branch}, tag {tag}, expected {self.sha}"

    def show(self, ref, path):
        try:
            return git(self.repos / "gitops", "show", f"{ref}:{path}")
        except RuntimeError:
            return None

    def release_commit(self):
        """The newest commit of main that added the note."""
        return git(self.fetch("gitops"), "log", "-1", "--format=%H", "--diff-filter=A", "origin/main", "--", NOTE)

    def state_gitops(self):
        c = self.release_commit()
        now = {p: self.show("origin/main", p) for p in self.files}
        if now == {p: t.strip() for p, t in self.files.items()}:
            tag = self.remote("gitops").get(f"refs/tags/{self.m['gitops']['tag']}^{{}}")
            try:
                git(self.repos / "gitops", "merge-base", "--is-ancestor", tag or "none", "origin/main")
            except RuntimeError:
                return "BAD", "release tag missing or not on main"
            return "T1", ""
        before = self.show(c + "^" if c else "origin/main", PROD)
        if now[NOTE] is None and now[PROD] == before and re.search(r"^version: 2\.1\.0$", now[PROD], re.M) and re.search(r"nice_threshold: 5$", now[PROD], re.M):
            return "T0", "reverted" if c else ""
        return "BAD", "environments/prod or the release note is neither T0 nor T1"

    def issue(self, bundle, bid):
        return next(i for i in bundle["issues"] if i["title"].startswith(bid + ":"))

    def state_tracker(self):
        b, m = self.tracker.bundle(), self.m["tracker"]
        rel, inc = self.issue(b, m["business_id"]), self.issue(b, m["incident"])
        self.number = rel["number"]
        if rel["state"] != "open" or inc["state"] != "open" or f"Status: {m['status']}" not in rel["body"] or f"Status: {m['incident_status']}" not in inc["body"]:
            return "BAD", "status of the release or the incident changed"
        mine = [x for _, x in self.tracker.comments(self.number) if x.strip() == self.comment]
        near = [x for _, x in self.tracker.comments(self.number) if "Roald Floe (SPDC), 2026-12-08" in x]
        if len(mine) > 1 or len(near) != len(mine):
            return "BAD", "the handover comment is doubled or edited"
        return ("T1" if mine else "T0"), ""

    def state_site(self, waits=None):
        """Every file as a visitor gets it, twice: the second answer comes from the edge cache. Only the bytes decide, the cache status is shown."""
        for w in waits or self.site.waits:
            time.sleep(w)
            got, stats = {}, {}
            for p in sorted(set(self.dist["t1"])):
                url = "" if p == "index.html" else p
                for _ in range(2):
                    code, cf, body = self.site.get(url)
                    if code == 200:
                        stats[str(cf)] = stats.get(str(cf), 0) + 1
                    got.setdefault(p, set()).add(body if code == 200 else None)
            self.cache = stats
            is_ = {st: all(got[p] == {d.get(p)} for p in got) for st, d in self.dist.items()}
            if is_["t0"] or is_["t1"]:
                break
        bad = [p for p in got if got[p] != {self.dist['t1'].get(p)}]
        return ("T0", str(stats)) if is_["t0"] else ("T1", str(stats)) if is_["t1"] else ("BAD", f"{len(got) - len(bad)} of {len(got)} files are T1, cache {stats}")

    def state_snapshot(self):
        """The newest generated snapshot; none = nobody got one = T0."""
        files = sorted(self.snap.glob("sleightrack-snapshot-*.md")) if self.snap.is_dir() else []
        if not files:
            return "T0", "no snapshot"
        return ("T1" if self.comment in files[-1].read_text(encoding="utf-8") else "T0"), files[-1].name

    def status(self):
        out = {}
        for s in ("services", "gitops", "tracker", "site", "snapshot"):
            try:
                out[s] = getattr(self, "state_" + s)()
            except Exception as e:
                out[s] = "BAD", f"cannot read: {mask(str(e))[:200]}"
        st = {s: v for s, (v, _) in out.items()}
        overall = next((x for x in ("T0", "T1") if set(st.values()) == {x}), "MIXED")
        for s, (v, why) in out.items():
            say(f"  {s:9} {v:4} {why}")
        say(f"STATE {overall}")
        return overall

    # ---- checks before
    def preflight(self, execute):
        st = self.status()
        if st != "T0":
            raise Refused(f"state is {st}, not T0")
        now, first = datetime.now(timezone.utc), datetime.fromisoformat(self.m["not_before"])
        if execute and not self.t["rehearsal"] and now < first:
            raise Refused(f"too early: commits carry the time {first}")
        g = self.repos / "gitops"
        git(g, "checkout", "-q", "-B", "main", "origin/main")
        if not self.release_commit():
            last = datetime.fromisoformat(git(g, "log", "-1", "--format=%cI"))
            if last > datetime.fromisoformat(self.m["gitops"]["date"]):
                raise Refused("gitops main is newer than the release commit")
        self.commit_gitops()
        r = subprocess.run([sys.executable, "-B", str(self.work / "t1/site/src/check.py"), "--repos", str(self.repos)], capture_output=True, text=True)
        lines = r.stdout.strip().splitlines()
        bad = [ln for ln in lines if ln.startswith("FAIL") and ": T1 leak " not in ln]  # T1 words are the point here
        if not lines or not lines[-1].endswith("problems") or "NOT RUN" in r.stdout or bad:
            raise Refused("check.py on the T1 site: " + "; ".join(bad[:5] or lines[-3:] or [r.stderr[-300:]]))
        if execute:
            if not self.t["rehearsal"]:
                run(["gh", "auth", "status"])
            for repo in ("services", "gitops"):
                git(self.repos / repo, "push", "-q", "--dry-run", "origin", "main:main")
        self.site.preflight(self.work / "t1/site")
        say("preflight ok")

    def commit_gitops(self):
        g, m = self.repos / "gitops", self.m["gitops"]
        again = self.release_commit()
        date = self.later(g) if again else m["date"]
        for p, t in self.files.items():
            (g / p).write_text(t, encoding="utf-8")
        git(g, "add", *self.files)
        git(g, "commit", "-qm", m["message"], who=m["author"], date=date)
        if not git(g, "tag", "-l", m["tag"]):
            git(g, "tag", "-a", "-m", m["tag_message"], m["tag"], "HEAD", who=m["author"], date=date)

    @staticmethod
    def later(repo):
        last = datetime.fromisoformat(git(repo, "log", "-1", "--format=%cI", "origin/main")) + timedelta(minutes=1)
        return max(last, datetime.now().astimezone()).isoformat(timespec="seconds")

    # ---- steps
    def do_services(self):
        m, s = self.m["services"], self.repos / "services"
        if self.state_services()[1]:  # an earlier run was rolled back: the same change once more, on top
            self.services_commit(self.sha, m["message"])
        else:
            git(s, "push", "-q", "--atomic", "origin", f"{self.sha}:refs/heads/{m['branch']}", f"refs/tags/{m['tag']}")

    def services_commit(self, tree, message):
        """A new commit on the release branch with the files of `tree`."""
        m, s = self.m["services"], self.fetch("services")
        tip = self.remote("services")[f"refs/heads/{m['branch']}"]
        last = datetime.fromisoformat(git(s, "log", "-1", "--format=%cI", tip)) + timedelta(minutes=1)
        date = max(last, datetime.now().astimezone()).isoformat(timespec="seconds")
        new = git(s, "commit-tree", "-p", tip, "-m", message, tree + "^{tree}", who=m["author"], date=date)
        git(s, "push", "-q", "origin", f"{new}:refs/heads/{m['branch']}")

    def do_gitops(self):
        g, tag = self.repos / "gitops", f"refs/tags/{self.m['gitops']['tag']}"
        refs = ["main:main"] + ([] if tag in self.remote("gitops") else [tag])
        git(g, "push", "-q", "--atomic", "origin", *refs)

    def do_tracker(self):
        self.tracker.add(self.number, self.comment)

    def do_site(self):
        self.site.deploy(self.work / "t1/site", self.fault)

    def do_purge(self):
        self.purged = False
        if self.site.can_purge:
            self.site.purge(self.paths)
            self.purged = True
        else:
            say(" ", NO_PURGE)

    def do_snapshot(self):
        self.snap.mkdir(parents=True, exist_ok=True)
        now = datetime.now(timezone.utc)
        p = self.snap / f"sleightrack-snapshot-{now.strftime('%Y%m%dT%H%M%SZ')}.md"
        p.write_text(self.ex.snapshot_from_bundle(self.tracker.bundle(), self.tracker.repo, now.isoformat(timespec="seconds")), encoding="utf-8")
        say("  snapshot", p)

    def settle(self, want):
        """The site without a purge: wait until two complete readings in a row are `want`."""
        end, good = time.monotonic() + self.site.limit, 0
        while True:
            try:
                got = self.state_site(waits=(0,))
            except OSError as e:
                got = "BAD", f"cannot read: {e}"
            good = good + 1 if got[0] == want else 0
            if good == 2:
                return
            if not good:
                say(f"  site: still {got[0]}, waiting for {want}; {got[1]}")
                if time.monotonic() > end:
                    raise RuntimeError(f"site: {got}, expected {want} after {self.site.limit} s")
            time.sleep(self.site.gap)

    def need(self, surface, want):
        if surface == "site" and not self.purged:
            return self.settle(want)
        for k in range(4):  # listings of GitHub may lag
            got = getattr(self, "state_" + surface)()
            if got[0] == want:
                return
            time.sleep(0 if self.t["rehearsal"] else 10)
        raise RuntimeError(f"{surface}: {got}, expected {want}")

    def publish(self):
        self.preflight(True)
        try:
            for s in STEPS:
                say("step", s)
                self.fault(s + ":before")
                getattr(self, "do_" + s)()
                self.fault(s + ":after")
                if s != "site":  # the site is validated after the purge: the edge may still hold T0
                    self.need("site" if s == "purge" else s, "T1")
                self.fault(s + ":validated")
            if self.status() != "T1":
                raise RuntimeError("the final validation is not T1")
            self.fault("final")
        except BaseException as e:
            say(f"FAILED: {type(e).__name__}: {e}")
            return self.rollback()
        say("T1 is complete. The T1 answer key is valid now.")
        return 0

    def rollback(self):
        """State-driven: reads every surface, changes only what is not T0. Reverse order."""
        say("rollback to T0")
        for name in ("site", "tracker", "gitops", "services", "snapshot"):
            try:
                getattr(self, "undo_" + name)()
            except Exception as e:  # go on: every surface back to T0 helps
                say(f"  rollback of {name} failed: {e}")
        st = self.status()
        if st == "T0" and not self.site_unsure:
            say("T0 confirmed.")
            return 1
        if st == "T0":
            say("The site shows T0, maybe only from the edge cache: T0 was neither deployed nor purged. Repeat the rollback.")
        say("MIXED STATE. Do not ask Q-16 to Q-20. See README.md, section 'Mixed state'.")
        return 3

    def undo_services(self):
        st, why = self.state_services()
        if st == "BAD":
            raise RuntimeError(why + "; not touched, see README")
        if st == "T1":
            self.services_commit(self.m["services"]["base_tag"], f'Revert "{self.m["services"]["message"]}"')
            self.need("services", "T0")

    def undo_site(self):
        self.site_unsure = True  # a T0 copy in the edge cache must not hide a T1 origin
        try:
            self.do_purge()
        except Exception as e:
            say(f"  purge failed: {e}")
        if self.purged and self.state_site()[0] == "T0":
            self.site_unsure = False
            return
        self.site.deploy(self.work / "t0/site")  # without a purge always, whatever the edge shows
        self.site_unsure = False
        try:
            self.do_purge()
        except Exception as e:
            say(f"  purge failed: {e}")
        self.need("site", "T0")

    def undo_tracker(self):
        self.state_tracker()
        for cid, body in self.tracker.comments(self.number):
            if body.strip() == self.comment:
                self.tracker.delete(cid)
        self.need("tracker", "T0")

    def undo_gitops(self):
        st, why = self.state_gitops()
        if st == "BAD":
            raise RuntimeError(why + "; not touched, see README")
        if st == "T1":
            g = self.repos / "gitops"
            git(g, "checkout", "-q", "-B", "main", "origin/main")
            git(g, "revert", "--no-edit", self.release_commit(), who=self.m["gitops"]["author"], date=self.later(g))
            git(g, "push", "-q", "origin", "main:main")
            self.need("gitops", "T0")

    def undo_snapshot(self):
        if self.state_snapshot()[0] == "T1":
            for p in self.snap.glob("sleightrack-snapshot-*.md"):
                if self.comment in p.read_text(encoding="utf-8"):
                    p.rename(p.with_suffix(".withdrawn"))
            self.do_snapshot()
            self.need("snapshot", "T0")


def main(argv=None):
    ap = argparse.ArgumentParser(description="T1 release (dry run by default).", epilog=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("command", choices=["status", "publish", "rollback"])
    ap.add_argument("--targets", default=str(HERE / "targets.json"))
    ap.add_argument("--execute", action="store_true")
    ap.add_argument("--confirm")
    ap.add_argument("--work")
    a = ap.parse_args(argv)
    if not Path(a.targets).is_file():
        say(f"REFUSED: no targets file {a.targets}; copy targets.example.json to targets.json and edit it")
        return 2
    tmp = None if a.work else tempfile.TemporaryDirectory()
    try:
        r = Release(a.targets, a.work or Path(tmp.name) / "w")
        if a.command == "status":
            return {"T0": 0, "T1": 0}.get(r.status(), 3)
        if not a.execute:
            if a.command == "publish":
                r.preflight(False)
                say("DRY RUN, nothing was written. Would do:", " -> ".join(STEPS), "| services commit", r.sha[:12])
                return 0
            st = r.status()
            say("DRY RUN, nothing was written. Rollback would touch every surface that is not T0.")
            return 0 if st != "MIXED" else 3
        name = r.m["release"]
        if (a.confirm or input(f"{a.command} on {r.t['services']}. Type {name}: ")) != name:
            raise Refused("not confirmed")
        if a.command == "publish":
            return r.publish()
        r.site.preflight(r.work / "t0/site")
        return 0 if r.rollback() == 1 else 3
    except Refused as e:
        say("REFUSED:", e)
        return 1
    finally:
        if tmp:
            tmp.cleanup()


if __name__ == "__main__":
    sys.exit(main())
