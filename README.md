# SantaOps: event organization kit

Everything the organizers used to run **SantaOps**, a half-day context engineering exercise held on 8 December 2026. Shared as inspiration for other organizations that want to run something similar.

## The exercise

Santa Claus is a new customer. The Grinch hacked his IT department (the "Digital Workshop"); the elves recovered the systems, but the chief IT elf, who used to answer every question, is on leave. Teams of up to three people build whatever they need (any AI tools, any technology) to answer Santa's questions correctly and fast from his own sources:

- `santaops-services`: code, API contracts, a SQLite database;
- `santaops-gitops`: configuration and deployments;
- SleighTrack: tickets and incidents (GitHub Issues and a GitHub Project);
- SnowSpace: policies, decisions, teams (a static site).

The world is fully fictional and internally consistent, with deliberate traps: superseded decisions, stale pages, deployed vs. released versions, conflicting dates, and eight harmless "pranks" (inert prompt-injection texts) left by the Grinch. In the afternoon an **emergency update (T1)** lands in the sources; teams whose solution notices the change can answer five extra questions. The final is a 20-question quiz.

Example instance (the one used on the day): [santaops-services](https://github.com/StanislawNagorski/santaops-services), [santaops-gitops](https://github.com/StanislawNagorski/santaops-gitops), [SleighTrack](https://github.com/users/StanislawNagorski/projects/1), [SnowSpace](https://santaops.wecodemobile.com).

## Two ways to run it

**(a) Use our public instance as the sources.** Point the teams at [santaops-services](https://github.com/StanislawNagorski/santaops-services), [santaops-gitops](https://github.com/StanislawNagorski/santaops-gitops), [SnowSpace](https://santaops.wecodemobile.com) and the [SleighTrack board](https://github.com/users/StanislawNagorski/projects/1). Nothing to set up, but only the 15 fixed questions work (Q-01 to Q-09, Q-11 to Q-15, Q-21): you cannot run update T1, because only the owner can write to these sources. Skip the update part of the agenda and end the quiz after question 15.

**(b) Copy the exercise to your own account and run the full event, update T1 included.** Mirror the two repos to your account (`git clone --mirror` then `git push --mirror`), recreate the tracker issues and the board from ours, and host a copy of the SnowSpace pages. Then put your addresses in `update-T1/targets.json` (from `targets.example.json`) and rehearse the update as described in [update-T1/README.md](update-T1/README.md). A coding agent can do most of this for you: give it this repository and [update-T1/AGENTS.md](update-T1/AGENTS.md). The update script publishes the site with Cloudflare Workers (`wrangler`); for another host, adapt the site step.

Participants never see this repository. Do not link it from the participant sources (`update-T1/leak_scan.py` checks that).

## What is in this repository

| Path | Contents |
|---|---|
| [presentation/](presentation/) | Opening slides, `index.html` (agenda included), and the post-quiz reveal of the pranks, `pranks.html`. Single files, work offline. |
| [scenario/](scenario/) | The implementation brief, the world bible, the trap register and the [agenda and run of the day](scenario/AGENDA.md). |
| [questions/](questions/) | Question bank with answer key and evidence, the same bank as JSON, five practice questions, the quiz sheet for Kahoot. |
| [update-T1/](update-T1/) | The emergency update package, the publish/rollback script, a rehearsal, a leak scan. [README for organizers](update-T1/README.md), [AGENTS.md for a coding agent](update-T1/AGENTS.md). |
| [tools/check_kit.py](tools/check_kit.py) | Checks this kit: no private data, relative links resolve, scripts start. |

The brief describes how the material was built (a generator, validation scripts, a private config). Those build-side files are not part of this kit; the documents here are the result.

## How to run the event

1. **Before.** Publish the participant sources (two repos, tracker, site). Freeze them the evening before (state T0). Rehearse the update: [update-T1/README.md](update-T1/README.md), "Prepare".
2. **On the day.** Follow [scenario/AGENDA.md](scenario/AGENDA.md): opening with the slides, building, five practice questions with answers, the update at 15:00 and its announcement once the script prints `T1 is complete`, the final quiz, the three best teams, discussion.
3. **Quiz.** [questions/kahoot.md](questions/kahoot.md) lists questions 1-15 (always asked) and 16-20 (only after a complete update). Answer key and evidence: [questions/QUESTION_BANK.md](questions/QUESTION_BANK.md).
4. **After.** Reveal the pranks ([presentation/pranks.html](presentation/pranks.html)). Optionally roll the sources back to T0 (`release.py rollback --execute`).

## Adapting it

- Owner, repo URLs and site: `update-T1/targets.example.json`, the slides (`presentation/src/slides.html`) and the evidence URLs in the question bank.
- Dates: the update commits carry fixed dates and a "not before" time (`update-T1/package/package.json`); change them for another event day.
- Requirements: Python 3.14, git, `gh` (logged in). For a site on Cloudflare Workers (like ours) also `wrangler` (logged in with OAuth).

## License

Code and scripts (every `*.py`, `*.js` and `*.css` file) are under the [MIT License](LICENSE). Everything else (slides, scenario, questions and answer key, update package, site pages, tracker issues, documentation) is under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); see [LICENSE-CONTENT](LICENSE-CONTENT).
