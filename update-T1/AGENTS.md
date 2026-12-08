# AGENTS.md: running update T1 for the organizer

For a coding agent (Claude Code, Codex, Cursor or similar) that runs the release on the organizer's machine, for example while the organizer drives it from a phone. Work in this directory (`update-T1/`). Background: `README.md`.

## Hard rules

- **Write nothing without the organizer's explicit word in this session** ("release the update", "roll back the update"). A plan, a schedule or an earlier message is not that word. `status` and dry runs are always allowed.
- Never before `not_before` in `package/package.json` (the script also refuses).
- Never edit `services`, `gitops`, the tracker or the site by hand; never force push, delete refs, or copy `package/` into a participant repo.
- Never set, read or print tokens. Logins are `gh` and `wrangler` OAuth only.
- One `release.py` process at a time. Never interrupt a running `--execute`.
- Do not announce anything to participants. You report to the organizer; the organizer announces.

## 1. Before the event (allowed any time)

```sh
test -f targets.json || echo "missing targets.json"   # stop: ask the organizer
gh auth status
npx wrangler whoami                                    # OAuth login, workers (write)
python3.14 leak_scan.py                                # expect: "0 FAIL"
python3.14 release.py status                           # expect: "STATE T0"
python3.14 release.py publish                          # dry run; expect: "wrangler ok", "preflight ok", "DRY RUN, nothing was written"
```

Stop and report the exact line if: `targets.json` is missing, a login fails, `leak_scan.py` reports `FAIL`, `status` is not `STATE T0`, or the dry run prints `REFUSED`. Do not try to fix sources yourself.

Report: `Dry run OK: STATE T0, preflight ok.` or `Dry run failed: <line>`.

## 2. Release (only on the organizer's explicit word)

The run takes 3 to 15 minutes, longer than a typical tool timeout. Start it **in the background**, with output to a log file, then wait for the process to exit:

```sh
LOG=release-T1-$(date +%H%M).log
nohup sh -c 'python3.14 release.py publish --execute --confirm ER-2026-12-1; echo "exit $?"' > "$LOG" 2>&1 &
```

The log ends with `exit N` when the process is done. Wait for it (do not poll in a tight loop; your harness's background-task notification is best). While it runs, lines like `site: still ...` are normal. When it has exited, read the end of the log:

```sh
tail -20 "$LOG"
```

| Log ends with | Exit | Report to the organizer |
|---|---|---|
| `STATE T1` and `T1 is complete.` | 0 | `STATE T1. T1 is complete: announce now, Q-16 to Q-20 are valid.` |
| `T0 confirmed.` | 1 | `Release failed and was rolled back: T0 confirmed. Quiz: 15 fixed questions only.` plus the `FAILED:` line |
| `REFUSED: ...` | 1 | `Refused, nothing written: <reason>.` |
| `MIXED STATE` | 3 | `MIXED STATE: do not announce, no Q-16 to Q-20.` plus the `status` lines; wait for the word to roll back |

## 3. Rollback (only on the organizer's explicit word)

Also in the background, same way:

```sh
LOG=rollback-T0-$(date +%H%M).log
nohup sh -c 'python3.14 release.py rollback --execute --confirm ER-2026-12-1; echo "exit $?"' > "$LOG" 2>&1 &
```

Report `T0 confirmed.` when the log shows it followed by `exit 1` (the normal result of a rollback). Anything else: report `MIXED STATE` with the output of `python3.14 release.py status` and stop; `README.md`, "Mixed state", is for the organizer.

## 4. Lost session

If the session or terminal was lost during a run: `python3.14 release.py status`, report the `STATE` line, and wait for the organizer's word.
