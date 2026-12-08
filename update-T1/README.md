# Update T1 (ER-2026-12-1): organizer guide

At T0 the participant sources show `nice-score` 2.1.0 in production with a nice threshold of 5. The update T1 is an emergency patch release: `nice-score` 2.1.1 with threshold 3, published consistently on every surface. Five questions (Q-16 to Q-20) only have an answer at T1. Key: `../questions/QUESTION_BANK.md`.

Nothing in `package/` may become public before the release. Keep it out of the participant repos: the script builds its commits itself, on a fresh clone.

## Files

| File | Role |
|---|---|
| `release.py` | `status`, `publish`, `rollback`; dry run unless `--execute` |
| `targets.example.json` | Template of `targets.json`: repos, tracker, site, sources directory |
| `package/` | The T1 content: changelog entry, gitops files, tracker comment, site page, identities and dates (`package.json`) |
| `rehearse.py` | Full rehearsal on local copies, no network; writes `rehearsal-result.txt` |
| `leak_scan.py` | No trace of T1 and no mention of this kit in the participant sources |
| `count_tokens.py` | Size of the new text in o200k_base tokens (needs a local rank file) |
| `AGENTS.md` | Runbook for a coding agent that runs the release for you |

## Prepare

1. Put the participant sources in `../sources/` (or pass `--sources DIR`, or set `SANTAOPS_SOURCES`): `services/` and `gitops/` as git clones with their tags, `site/` with a fresh build in `site/dist`, `import-bundle/` (tracker bundle and `export_snapshot.py`). `../sources/` is ignored by git.
2. `cp targets.example.json targets.json` and edit it: repo URLs, tracker repo, site URL, `sources`. Relative paths are read from the location of `targets.json`.
3. Logins: `gh auth status` works and you can push to both repos; `npx wrangler whoami` shows an OAuth login with `workers (write)` (otherwise `npx wrangler login`). No Cloudflare token is needed.
4. `python3.14 leak_scan.py` → `0 FAIL`.
5. `python3.14 rehearse.py` → every case `OK` (local copies only; the sources are not changed).
6. On the event day, before the event: `python3.14 release.py status` → `STATE T0`; then the dry run `python3.14 release.py publish` → `STATE T0`, `wrangler ok`, `preflight ok`, `DRY RUN, nothing was written`. It reads the real targets and writes nothing (including `wrangler deploy --dry-run`), and refreshes the OAuth login.

## Release (start 15:00; never before `not_before` in `package/package.json`)

1. `python3.14 release.py publish --execute`, then type `ER-2026-12-1` (or add `--confirm ER-2026-12-1`).
2. Order: services (branch `release/2.1`, tag `nice-score-v2.1.1`) → gitops (`environments/prod/nice-score.yaml`, `releases/rel-2026-12-08.md`, tag `rel-2026-12-08`) → comment on REL-2026-12 → site page `/er-2026-12-1.html` → cache purge (skipped without tokens: `purge skipped`) → tracker snapshot in `snapshots/`.
3. It ends with `STATE T1` and `T1 is complete`. Every site file is compared byte by byte, twice. Without tokens the script waits up to 10 minutes for the new content and needs two complete matching reads in a row; `site: still ...` is waiting, not an error. Do not interrupt it.
4. Only now announce (text below) and allow Q-16 to Q-20. If teams received a tracker snapshot, give them the new one from `snapshots/`.

The run can take more than 10 minutes. If someone else runs it for you (a colleague or a coding agent), see `AGENTS.md`.

## Announcement

> Incoming update from the South Pole! Our friends at the South Pole Delivery Center have just pushed an authorized production update. The latest changes are now available across the SantaOps sources. Santa may be asking about the new state of his systems, so make sure your knowledge is up to date.

## Skipping T1

Run nothing and announce nothing. T0 is complete on its own; the quiz ends after the 15 fixed questions (Q-01 to Q-09, Q-11 to Q-15, Q-21). Check: `python3.14 release.py status` → `STATE T0`.

## Rollback

- On an error in any step the script returns to T0 by itself and ends with `T0 confirmed` (exit 1). End the quiz after the 15 fixed questions, or fix the cause and publish again.
- By hand: `python3.14 release.py rollback --execute`.
- Public history stays: a revert commit in gitops and on `release/2.1`, the comment deleted, the T0 site deployed again. Tags stay on purpose: deleting them would not change clones already fetched, and no environment points at them. Anyone who fetched during the window may have seen T1, so after a rollback do not ask Q-16 to Q-20.
- Terminal closed or session lost: `release.py status`, then rollback.

## Mixed state

`STATE MIXED` (exit 3): do not ask Q-16 to Q-20 and do not announce T1.

1. `release.py status` shows which surface differs; `cannot read` = no network or login, fix it and repeat.
2. `release.py rollback --execute` returns to T0 from every state the script recognizes. Then publish again if you want.
3. `BAD` in services or gitops = a manual edit or foreign refs; the script does not touch them. Restore the file to T0 with a normal commit, delete a hand-edited comment, repeat the rollback. Never force push.
4. Site still `BAD` after a rollback: wait, purge only this host's URLs in the Cloudflare dashboard, run `status` again. If T0 cannot be confirmed, end the quiz after the 15 fixed questions.
5. `status` may see the site through the edge cache: after an interrupted deployment always roll back (without tokens it always redeploys T0). `STATE T0` after an interrupted deployment proves nothing; `T0 confirmed` does.

## Site cache

Measured on the example instance (a Cloudflare Worker serving static files): `cache-control: public, max-age=0, must-revalidate`, `cf-cache-status: HIT` even with random query strings, so the cache is keyed on the deployed files and new content shows right after a deployment. With both `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ZONE_ID` in the environment the script also purges the cache; the token is never passed to wrangler and never printed.
