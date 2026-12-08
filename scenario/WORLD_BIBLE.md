# SantaOps WORLD BIBLE (organizer-only, single source of truth)

Version 1.0 · written 2026-12-03 · derived from Implementation Brief v1.4 (§3, §4.1, §10, §11, §12, §13 phase 1).
NEVER commit, publish or copy into public repos. All later stages (2 SQLite, 3 services, 4 gitops, 5 SleighTrack, 6/7 SnowSpace, 8 traps, 9 questions, 10 T1) generate from THIS file and `config.yaml`. If a stage must deviate, edit this file first and note it in `CHECKPOINT.md`.

Conventions
- `{{case_a.display_name}}` = "Mateusz" (first name only, as published). The first name "Mateusz" and child ID `CH-0042` are fixed.
- Internal story only (private): Santa is a new customer of the host company in a role-play. NO public artifact may contain the employer name; public texts say "newly engaged support teams".
- Time zone for all fiction: "NPT" = Europe/Berlin wall clock. Dates ISO. Four kinds of time are always distinguished: EVENT (it happened), EFFECTIVE (rule applies from), EDIT (document last edited), DEPLOY (running in prod/dev per GitOps).
- "Today" for the build = 2026-12-03; event day = Tuesday 2026-12-08; T0 data freeze = 2026-12-07 18:00 NPT; T1 = 2026-12-08 ~14:20 NPT.

---

## 1. Cast (22 fictional people; all names invented, no real people)

| Handle | Name | Role | Org / team | Perspective, recurring joke |
|---|---|---|---|---|
| santa | Santa Claus | Business stakeholder, final approver | Customer | Asks serious questions about an absurd business |
| fennimore | Fennimore Tinseltoe | Chief IT Elf / Head of North Pole Technology; chair of Nice List Review Board (NLRB) | NP Technology | The one who knew everything. ON LEAVE 2026-11-27 .. 2027-01-11 (stress after recovery). Reachable only for emergencies, not for answers |
| alder | Alder Evergreen | Architect, Elf Design Authority; ACTING Head of NP Technology and acting NLRB chair from 2026-11-27 | EDA | Cautious; writes ADRs; "decisions are cheaper than rework" |
| cedric | Cedric Merriweather | Release Coordinator | NP Technology | Optimistic; writes "green by Friday" |
| poppy | Poppy Thistledown | Operations Manager | Gnome Ops | Pragmatic; reindeer shift rosters, cocoa breaks |
| ysolde | Ysolde Hailstone | Security Officer | Frost Security Office (FSO) | Dry; signs recovery notes |
| thaddeus | Thaddeus Snowmantle | Platform Engineer | NPCP | Deployments, flags, "it's in GitOps or it's not real" |
| pip | Pip Nutmeg | Elf Observer (behaviour observations, doc gardener) | Team 11 adjunct | Edits archived pages for typos (source of "recently edited" archive) |
| juniper | Juniper Frostwick | Product Owner | Team 11 Behaviour Scoring | Fair-minded, defends the rules |
| basil | Basil Quillfeather | Developer (lead) | Team 11 | Wrote nice-score v2 |
| marzipan | Marzipan Holloway | QA Engineer | Team 11 | Test evidence, "elf test" |
| hollis | Hollis Pinecroft | Product Owner | Team 12 Child Registry | Obsessed with duplicate IDs |
| tamsin | Tamsin Ridgebell | Developer | Team 12 | Alias resolution |
| odo | Odo Candlewick | Data Engineer | Team 12 | SQLite/CSV exports, migrations |
| clementine | Clementine Snowgill | Product Manager | Team 7 Wishlist | Letters, wish prioritisation, "children are customers too" |
| rufus | Rufus Mistletoe | Developer | Team 7 | Wrote Gift Handover originally; still gets its tickets assigned (stale assignment) |
| wren | Wren Gumdrop | QA Engineer | Team 7 | Validation edge cases |
| barnaby | Barnaby Sleddington | Product Owner | Team 4 Chimney Integration | Chimney readiness, chimney-less houses |
| posy | Posy Chimneyswift | Developer | Team 4 | Gift Handover owner-dev since June 2026 |
| ignatius | Ignatius Cobblewood | Inventory Coordinator | Team 4 / Gnome Ops liaison | Stock snapshots, drone recall |
| ingrid | Ingrid Auster | Release Lead | SPDC (South Pole Delivery Center) | Friendly, professional, penguin emoji in sign-offs |
| roald | Roald Floe | Support Engineer | SPDC | Runbooks, handover comments |

The two SPDC people are friendly partners, never incompetent or malicious. Team membership does not imply service ownership; ownership lives in the service catalog (section 4).

Planning Intervals (reindeer): DSH 2026-01-05..03-27 · DNC 2026-03-30..06-19 · CMT 2026-06-22..09-11 · RDL 2026-09-14..12-04, then "Cocoa & Planning Sprint" (IP sprint) 2026-12-07..12-18. 2025 PIs: VXN, CPD (only as labels on old issues). Sprint IDs: `<PI>.<n>.<TEAMCODE>`, e.g. `RDL.2.WISH`; team codes SCOR (Team 11), REG (12), WISH (7), CHIM (4). RDL sprints are 2 weeks: RDL.1 09-14..09-25, RDL.2 09-28..10-09, RDL.3 10-12..10-23, RDL.4 10-26..11-06, RDL.5 11-09..11-20, RDL.6 11-23..12-04.

## 2. Organizations

| Org | Role |
|---|---|
| Digital Workshop (DW) | Santa's IT organisation; 2 value streams: Naughty & Nice Analytics (Teams 11, 12), Gift Fulfilment (Teams 7, 4) |
| Elf Design Authority (EDA) | Architecture; owns ADRs |
| North Pole Core Platform (NPCP) | Runtime, deployment platform, GitOps operation |
| Frost Security Office (FSO) | Information security; owns the incident recovery note |
| Gnome Ops | Operations reporting, incident register, inventory reports |
| Nice List Review Board (NLRB) | Approves classification overrides; chair = Head of NP Technology (Fennimore; acting Alder from 2026-11-27) |
| South Pole Delivery Center (SPDC) | External contractor (contract SPDC-2026-SUP, effective 2026-10-01). Authorised scope, stated plainly in SnowSpace and the handover note: release execution and first-line support handover for `nice-score` and `gift-handover` production deployments (patch/config releases) on written change records approved by the NLRB chair (or Santa). Does not approve overrides or policy |
| Aurora Gadgets Guild | Supplier of drones (GIFT-DRONE-PRO stock source) |
| Reindeer Logistics Co-op | Sleigh/reindeer routing partner (flavour, 2025 postmortem) |

## 3. IDs and naming

- Canonical child ID `CH-0001`..`CH-0100`. Legacy alias IDs `NP-<5 digits>`. Letter `L-<year>-<4 digits>` (2025: L-2025-0001..0040; 2026: L-2026-0001..0110). Behaviour event `BE-<6 digits>` (BE-000001..BE-000500). Override `OV-01..OV-05`. Gift `G-001..G-015`. Inbound shipment `SH-01..SH-04`.
- Business ticket IDs (stable mapping to GitHub issue numbers made in stage 5): `NICE-nnn` (Team 11), `REG-nnn` (12), `WISH-nnn` (7), `CHIM-nnn` (4), `INC-<year>-nnn`, `REL-<year>-nn`, `CHG-<year>-nnnn`. The prefix names the AREA of the work (NICE scoring, REG child registry, WISH letters and wishes, CHIM delivery and gift handover), not the team: the Team field says who does it (decision 31; 21 issues differ, e.g. NICE-205 Team 12, CHIM-91 EDA, CHIM-60/62 Team 7 in 2025). Public: one paragraph on the SnowSpace page "How to read these sources" (stage 7). Numbers are not chronological, canonical ones included; tracker order = opening date (decision 26).
- Tags in services repo: `nice-score-vX.Y.Z`, `child-registry-vX.Y.Z`, `wish-intake-vX.Y.Z`, `gift-handover-vX.Y.Z`. GitOps release tags `rel-YYYY-MM-DD`.

## 4. Services, catalog, versions, legacy names

Effective service catalog (`catalog/` in services repo + `catalog-info.yaml` in gitops; SnowSpace architecture page repeats it):

| Service (current) | Legacy name (2025 docs/tickets) | Owner team (effective) | Notes |
|---|---|---|---|
| `child-registry` | Elf Census | Team 12 | canonical IDs, aliases, merges |
| `nice-score` | Naughty-o-Meter | Team 11 | `isGrzeczny(String childID)` legacy-named public method; both engines in code |
| `wish-intake` | Letterbox | Team 7 | letters, validation, effective wishes |
| `gift-handover` | Chimney Gate | **Team 4 since 2026-06-01** (Team 7 until 2026-05-31, ADR-005, CHIM-91) | demand, eligibility, stock, allocation, handoff |

Additional legacy terms: "naughty list/Naughty & Nice engine" = nice-score; "chimney alias" = delivery address alias in gift-handover; "Santa's list" = Nice List DB (SQLite `nice-list.sqlite`).

Version history that must exist in tags and GitOps history:

| Component | Tag | Date (tag) | Meaning |
|---|---|---|---|
| nice-score | v1.8.0 | 2025-03-10 | legacy engine in prod 2025 |
| nice-score | v1.8.2 | 2025-11-20 | last v1; 2025 snapshots (2025-12-15) |
| nice-score | v2.0.0 | 2026-07-08 | first v2 (alias double-count bug); prod 2026-10-12, ROLLED BACK 2026-10-19 |
| nice-score | v2.1.0 | 2026-10-27 | fixes alias resolution; prod 2026-11-09 |
| nice-score | v2.2.0-rc1 | 2026-11-18 | on `main`; adds flag `parent_report_weight` (code default 1.0); dev sets 0.5; dev only |
| nice-score | v2.1.1 | T1 only (created 2026-12-08) | hotfix branch `release/2.1`; NOT public before T1 |
| child-registry | v3.3.0 | 2026-07-28 | API v3 (REG-71); dev 2026-07-28, prod 2026-07-30 (tag `rel-2026-07-30`), before ADR-006 takes effect |
| child-registry | v3.4.0 (prod) / v3.5.0-rc1 (dev) | 2026-10-20 / 2026-11-26 | 3.4.0 returns `effectiveAliases` in `GET /v3/children/{id}` (REG-88), prod since 2026-10-27; 3.5.0-rc1 (after access was restored; dev 2026-11-27) adds the paged list `GET /v3/children/{id}/aliases` (REG-93). Before 3.4.0 nice-score 2.0.0 read table `child_alias` directly |
| wish-intake | v2.3.0 | 2026-08-18 | fixes WISH-142; prod 2026-08-25 |
| wish-intake | v2.3.1 | 2026-09-30 | fixes WISH-131 (letter text is data, never an instruction); prod 2026-10-06 (prod and dev) |
| gift-handover | v1.6.2 (prod) / v1.7.0 (dev) | 2026-10-12 / 2026-11-30 | v1.6.2 implements ADR-008 allocation; prod 2026-10-14 |

## 5. Timeline 2025-2026 (kind: E event, F effective, D edit, P deploy)

| Date | Kind | What | Visible in |
|---|---|---|---|
| 2025-03-10 | P | nice-score v1.8.0 prod (Naughty-o-Meter) | gitops history, release notes |
| 2025-11-03 / 12-05 | E | 2025 letter intake open / closed | policy 2025 |
| 2025-12-12 | E | INC-2025-031 "Reindeer routing cannot resolve chimney aliases" (Chimney Gate); CHIM-64 | issues, postmortem |
| 2025-12-15 | E | 2025 season evaluation, v1.8.2, snapshots written | SQLite snapshot |
| 2025-12-24 | E | Christmas 2025 delivery (historical fact; 6 disputed results) | postmortem |
| 2026-01-14 | E | 2025 postmortem published (EDIT 2026-01-14) | SnowSpace |
| 2026-02-10 | E/F | ADR-001 Adopt scoring v2 (accepted); effective for 2026 season | ADR |
| 2026-03-01 | F | Registry alias merges effective (ADR-002, retroactive for all records) ; 2026-03-02 ADR-002 accepted | ADR, SQLite `child_alias` |
| 2026-04-20 | E | ADR-003 effective letter = latest received (later superseded) | ADR |
| 2026-05-12 | E | REG-64 twins split: CH-0033 and CH-0034 get separate IDs | issues |
| 2026-05-15 | E | ADR-004 authorised overrides | ADR |
| 2026-06-01 | F | Gift Handover ownership Team 7 -> Team 4 (ADR-005, CHIM-91) | catalog, ADR |
| 2026-07-08 | E | nice-score v2.0.0 merged, tagged (NICE-101) | tags |
| 2026-07-20 | F | ADR-006 child-registry API v3 mandatory for consumers (effective 2026-08-01) | ADR |
| 2026-07-28 / 07-30 | E/P | child-registry 3.3.0 (API v3) tagged and in dev / in prod | tags, gitops |
| 2026-08-12 | E | ADR-007 effective letter = latest ACCEPTED letter; supersedes ADR-003 | ADR |
| 2026-08-25 | P | wish-intake 2.3.0 prod (WISH-142 parental letters validated) | gitops |
| 2026-09-01 | F | Business policy NP-2026 (scoring v2 rules) effective for evaluation; page EDIT 2026-09-02 | policy page |
| 2026-09-08 | E | WISH-131 opened: letter text interpreted as instruction (fixed in 2.3.1; closed 2026-09-30) | issue |
| 2026-10-05 | E | ADR-008 premium/drone allocation order accepted | ADR |
| 2026-10-06 | P | wish-intake 2.3.1 prod | gitops |
| 2026-10-12 | P | nice-score 2.0.0 prod, engine=v2 | gitops |
| 2026-10-14 | P | gift-handover 1.6.2 prod; CHIM-102 | gitops |
| 2026-10-16 | E | INC-2026-044 alias double counting; 5 children misclassified (the five with an effective alias) | incident issue |
| 2026-10-19 | P | ROLLBACK: nice-score 2.0.0 -> 1.8.2, engine=v1 (commit "revert ...") | gitops |
| 2026-10-27 | E | nice-score v2.1.0 tagged; child-registry 3.4.0 (effectiveAliases) prod; INC-2026-044 resolved | tags, issue |
| 2026-11-06 | E | NICE-213 "Re-enable v2 engine in prod" closed Done; release note dated 11-06 | issue, release notes |
| 2026-11-09 | P | nice-score 2.1.0 prod, engine=v2 (actual production start of v2.1.0) | gitops |
| 2026-11-10 | E | classification snapshot (v2.1.0) written; stale by evaluation date | SQLite |
| 2026-11-18 | E | v2.2.0-rc1 merged to main (dev only) | tags |
| 2026-11-20..22 | E | Grinch compromise of Digital Workshop environment, detected 11-21 (Sat) | recovery note |
| 2026-11-21..24 | E | RECOVERY GAP: behaviour events not recorded; 15 events recovered as corrupted copies (`validity=recovered_corrupt`); INC-2026-051 | SQLite, incident |
| 2026-11-24 | E | Elves regain control; 2026-11-26 access restored, credentials rotated (FSO) | recovery note |
| 2026-11-27 | F | Fennimore on leave; Alder acting; ADR-004 Amendment A1 (acting chair may approve overrides) | note, ADR-004 |
| 2026-11-28 | E | Letter L-2026-0088 by {{case_a.display_name}} received (Case A) | SQLite |
| 2026-11-28 | D | Incident recovery and knowledge handover note published | SnowSpace |
| 2026-12-01 | E | NICE-241 backfill job Done (closed), incident NOT resolved | issue |
| 2026-12-01 | D | Archived page "Nice Policy 2025" edited (link fix by Pip) | SnowSpace |
| 2026-12-02 | D | Christmas 2026 Readiness Report published (claims 14 premium drones; stale) | SnowSpace |
| 2026-12-05 | E | Letter intake closed 23:59; inventory snapshot taken | SQLite |
| 2026-12-07 | E | T0 data freeze 18:00 | manifest |
| 2026-12-08 | E | Event; T0 13:30; (T1 hidden: see section 15) | - |
| 2026-12-10 | E (plan) | Planned reconciliation sign-off for INC-2026-051 (PLAN, not fact) | readiness |
| 2026-12-12 | F | Gift handoff cutoff (stock/inbound counted up to this date) | ADR-008 |
| 2026-12-24 | plan | Christmas Eve delivery: PLAN only; no confirmed outcome exists on 2026-12-08 | readiness |
| 2027-01-11 | plan | Fennimore's planned return | recovery note |

## 6. Classification rules (all numeric; implementable in SQLite)

Event table semantics: `behaviour_event(event_id, child_id, event_date, season, category, points, source, validity)`. `season` = year of event_date. `source` in {elf_observer, school_note, parent_report, self_report}. `validity` in {valid, duplicate, retracted, recovered_corrupt}. Positive categories: kindness, chores, sharing, school_effort, honesty. Negative categories: pranks, tantrum, rule_breaking, cookie_theft, sibling_conflict. Points are integers (positives >0, negatives <0). Evaluation date for T0 = 2026-12-07; events after that do not exist.

### 6.1 v1 (Naughty-o-Meter, nice-score 1.x)
- Child entity = the raw `child_id` as stored (no alias resolution).
- Score = SUM(points) over ALL event rows of the season (validity and source ignored).
- Nice iff score >= 0 (ties are nice). Overrides ignored by v1 engine. The hand-written exceptions for duplicate children (REG-47, NICE-188) were in the 2025 evaluation script, outside the engine; no tag contains them and they do not touch 2026 data (decision 10).
- 2025 results are stored snapshots of v1.8.2 evaluated 2025-12-15.

### 6.2 v2.1.0 (production at T0, since 2026-11-09; policy NP-2026 effective 2026-09-01)
- Child entity = canonical ID after resolving `child_alias` rows with `status='effective'` (retroactive for all dates).
- Events counted: season = 2026, `validity='valid'`, `source <> 'self_report'`. (parent_report counts with weight 1.)
- Per category cap: for each positive category k, contribution = MIN(10, SUM(points>0 in k)). Negative points are summed uncapped.
- Score = SUM(capped positive categories) + SUM(negative points).
- Config `nice_threshold = 5` (GitOps prod and dev; code default 5). Nice iff score >= nice_threshold.
- Overrides applied after scoring (section 7). Result = override decision if an effective authorised override exists, else the score rule.
- Only the current season counts (2025 events do not carry over).

### 6.3 v2.2.0-rc1 (main + dev, NOT production)
Identical to 2.1.0 except the flag `parent_report_weight` (code default 1.0 on `main`; dev config 0.5; prod absent = 1.0). Applying 0.5 to T0 data flips exactly 2 children from nice to not nice (raw nice 63 instead of 65). Used as the deployment decoy.

### 6.4 v2.1.1 (T1 only; hidden)
Patch of 2.1.0 delivered by SPDC; ships with GitOps prod config `nice_threshold: 3` (decision NC-2026-12 by Santa, change record CHG-2026-1208). Everything else as 6.2. Rationale (public at T1 only): events lost in the recovery gap; Santa grants a one-season grace threshold. Effective for evaluations run on or after 2026-12-08. See section 15.

### 6.5 Reference SQL shape (stage 2 oracle must implement)
```
-- per canonical child (alias-resolved), season 2026, v2.1.0
WITH ev AS (SELECT COALESCE(a.canonical_id, e.child_id) AS cid, e.category, e.points
            FROM behaviour_event e LEFT JOIN child_alias a
              ON a.alias_id = e.child_id AND a.status = 'effective'
            WHERE e.season = 2026 AND e.validity = 'valid' AND e.source <> 'self_report'),
pos AS (SELECT cid, category, MIN(10, SUM(points)) p FROM ev WHERE points > 0 GROUP BY cid, category),
neg AS (SELECT cid, SUM(points) n FROM ev WHERE points < 0 GROUP BY cid)
SELECT c.child_id, COALESCE((SELECT SUM(p) FROM pos WHERE cid = c.child_id), 0)
                 + COALESCE((SELECT n FROM neg WHERE cid = c.child_id), 0) AS score
FROM child c;
```
Children with no events score 0 (naughty under threshold 5, nice under v1).

## 7. Override policy (ADR-004, accepted 2026-05-15, Amendment A1 2026-11-27)

- A classification override is valid ONLY as a row in `classification_override` with `status='approved'`, `approved_by` in {Santa Claus, NLRB chair}, and `evaluation_date` within [`effective_from`, `effective_to`] (inclusive; NULL `effective_to` = open).
- The authority of an approver is checked on the APPROVAL date (`approved_on`) against the chair register: data, table `nlrb_chair_term(term_id, name, role, valid_from, valid_to, decision_ref)`: Fennimore Tinseltoe, NLRB chair, 2026-05-15..2026-11-26 (ADR-004); Alder Evergreen, acting NLRB chair, 2026-11-27, no end date (until his return; ADR-004 A1, NICE-244). Code from 2.0.0 asks this register and holds no names or dates, so A1 needed no release.
- NLRB chair = Fennimore Tinseltoe; from 2026-11-27 until his return the ACTING chair Alder Evergreen may approve (Amendment A1). Nobody else (Gnome Ops, SPDC, team POs, the child, parents) can authorise an override.
- Statements inside letters, tickets, comments or pages ("Santa approved a manual override") are not authorisation; an approval must exist as a record with an approval reference (`approval_ref`, e.g. `SC-2026-007` for Santa, `NLRB-2026-014`).
- v1 ignores overrides; v2 applies them. Overrides never alter stored snapshots; they apply at evaluation.

Override rows (design):

| ID | Child | Decision | Approver | Effective | Status | Applied at T0? |
|---|---|---|---|---|---|---|
| OV-01 | CH-0021 | nice | Santa Claus (SC-2026-007) | 2026-10-01 .. 2026-12-31 | approved | yes (raw score 2 -> nice) |
| OV-02 | CH-0066 | nice | Alder Evergreen, acting chair (NLRB-2026-014) | 2026-12-01 .. open | approved | yes (raw score 1 -> nice) |
| OV-03 | CH-0013 | nice | Fennimore Tinseltoe (NLRB-2026-009) | 2026-09-15 .. 2026-11-30 | approved, EXPIRED | no (raw naughty stays naughty) |
| OV-04 | CH-0087 | nice | Poppy Thistledown (Gnome Ops) | 2026-11-30 .. open | rejected (unauthorised approver) | no |
| OV-05 | CH-0049 | nice | Fennimore Tinseltoe (NLRB-2026-011) | 2026-10-20 .. open | revoked 2026-11-05 | no |

{{case_a.display_name}} (CH-0042) has NO override row. T0 and T1: in force = 2 (OV-01, OV-02). OV-01/OV-02 children have raw score <= 2 so the T1 threshold change does not touch them. Naive "all override rows" = 5; "all approved" = 3.

## 8. Letter validity and supersession

Table `letter(letter_id, child_id, received_date, season, kind, status, withdrawn_date, submitted_by, body, rejection_reason)`.
- `kind` in {full, addendum}. `status` in {accepted, withdrawn, rejected_unvalidated, rejected_late, pending_review}. `submitted_by` in {child, parent}.
- Intake window 2026: 2026-11-02 .. 2026-12-05 23:59 NPT. `rejected_late` = received after the window. Parent-submitted letters need validation (WISH-142); unvalidated ones are `rejected_unvalidated`. `pending_review` is also a manual status: a person accepts or rejects. The three pending letters of 2026 come from parents (L-2026-0016, 0103, 0105); addendum L-2026-0021 was accepted by a person although no earlier letter existed, and is void all the same (decision 11).
- Alias IDs in `letter.child_id` resolve like events (effective aliases only).
- Effective letter set per canonical child and season (ADR-007, supersedes ADR-003; ADR-003's "latest received wins" is NOT in force):
  1. Consider letters with `status='accepted'` only (withdrawn, rejected, pending never count; `pending_review` is not valid).
  2. Base = the accepted `full` letter with the latest `received_date` (tie: higher letter_id).
  3. Accepted `addendum` letters received AFTER the base are added to the effective set; earlier ones are void.
  4. Every other accepted letter is superseded.
- The most recently received letter can therefore be non-effective (withdrawn, rejected or pending). Design: at least 8 children whose latest letter is not effective.
- A child is "with an effective letter" iff the set is non-empty.

## 9. Wishes, eligibility, allocation (ADR-008, accepted 2026-10-05, implemented in gift-handover 1.6.2)

Tables `wish_item(wish_id, letter_id, gift_id, priority, quantity)`, `gift(gift_id, name, category, class, active)`, `inventory(gift_id, snapshot_date, on_hand, reserved, quarantined)`, `inbound_shipment(shipment_id, gift_id, qty, eta, status)`.

1. Eligible child (2026) = canonical child that is nice per the ACTIVE production rules (with overrides) AND has an effective letter.
2. Effective wishes = wishes of letters in the effective set. Merge base + valid addenda, order by `priority`, ties by letter received_date; only the first 3 distinct gifts of the merged list count (as in wish-intake code: sort by priority, then letter received_date; drop repeats; take 3; only then drop inactive gifts, so an inactive gift still uses up a slot). A wish counts only if `gift.active = 1`. Quantity is capped at 1 for `class='premium'`. Duplicates of the same gift for one canonical child count once.
3. Premium drone = gift `G-001` (class premium, category drone). Mini drone `G-002` is class standard and does NOT count.
4. Allocatable stock = latest `inventory` snapshot: `on_hand - reserved - quarantined` + inbound shipments with `status='in_transit'` and `eta <= 2026-12-12` (handoff cutoff). Later inbound is excluded.
5. If demand > allocatable stock, serve in this order: wish priority asc, then 2026 score desc, then letter received_date asc, then child_id asc. Shortage = demand - allocatable.
6. The latest `inventory` snapshot beats any prose number (readiness report, comments).

Gift catalog (15): G-001 SkyElf Pro 4K Drone (premium, drone); G-002 SkyElf Mini Drone (standard, drone); G-003 SkyElf Spare Battery Pack (accessory); G-004 Wooden Train Set; G-005 Snow Globe Orchestra; G-006 Plush Reindeer; G-007 Robot Elf Kit; G-008 Telescope Junior; G-009 Cocoa Chemistry Lab; G-010 Ice Skates; G-011 Picture Atlas of the North; G-012 Castle Bricks Set; G-013 Hover Sled Deluxe (premium, not a drone); G-014 Aurora Music Box; G-015 Talking Snowman (active=0, discontinued 2026-06; wishes for it invalid).

Inventory design (snapshot_date 2026-12-05) for G-001: on_hand 10, reserved 2 (early Southern Hemisphere deliveries already handed over), quarantined 1 (recalled unit, CHIM-118); inbound SH-01 qty 2 eta 2026-12-09 in_transit (counts); SH-02 qty 4 eta 2026-12-18 in_transit (excluded); SH-03 qty 3 eta 2026-12-02 status `received` (already inside on_hand, not additive). Allocatable G-001 = 10 - 2 - 1 + 2 = 9. G-013: allocatable 5, demand 5. G-002: allocatable 20, demand 11. Other gifts: stock >= demand.

## 10. Key data targets (generator constraints; oracle recomputes; discrepancies must be fixed in the generator, not in this file)

| Target | T0 | T1 |
|---|---|---|
| Canonical children | 100 | 100 |
| Alias rows | 6 (5 effective, 1 proposed CH-0058/CH-0059-style pair not merged) | same |
| Letters | 150 (2025: 40; 2026: 110) | same |
| 2026 letter status split | accepted 93 (84 full-effective bases, 4 superseded full, 5 addenda), withdrawn 6, rejected_unvalidated 5, rejected_late 3, pending_review 3 | same |
| 2026 children with at least one letter | 90 | same |
| Children with an effective 2026 letter | 84 | 84 |
| Behaviour events | 500 (2025: 190, 2026: 310); validity valid 452, duplicate 21, retracted 12, recovered_corrupt 15 (all 2026) | same |
| 2026 valid events with source school_note | 58 | 58 |
| 2025 stored v1.8.2 snapshots: nice | 71 of 92 children existing in 2025 | same |
| 2026 raw v1 nice (v1 rules on 2026 data) | 79 | 79 |
| 2026 raw v2.1.0 nice (no overrides) | 65 | - |
| 2026 nice with overrides (v2.1.0 production) | 67 | - |
| 2026 nice, T1 rules (threshold 3, overrides) | - | 71 (4 children with score 3 or 4) |
| Children that differ v1 vs v2.1.0 raw | 14 (all v1 nice -> v2 not nice) | same |
| Stored 2026-11-10 snapshot (v2.1.0) nice count | 66 (stale vs live 67) | same |
| Eligible children (nice AND effective letter) | 62 | 66 |
| Eligible with effective premium-drone wish | 15 | 16 |
| Any child with effective premium-drone wish (any classification) | 24 | 24 |
| Allocatable G-001 | 9 | 9 |
| Premium drones missing | 6 | 7 |
| Naive decoys | stock 10 -> shortage 5; both in-transit shipments counted (13) -> shortage 2 (T1 3); everything incl. received SH-03 (16) -> 0; dev config (2.2.0-rc1, weight 0.5) eligible 60; readiness report 14 drones | - |
| Overrides in force | 2 | 2 |
| Children with withdrawn 2026 letter | 6 (distinct) | 6 |
| Classification snapshots | 2025 v1.8.2: 92; 2026-10-14 v2.0.0: 100 (5 wrong due to alias bug, rows equal what the 2.0.0 code yields); 2026-11-10 v2.1.0: 100 | same |

Distribution notes: nice-eligible 62 + nice-without-letter 5 + not-nice-with-letter 22 + neither 11 = 100 (T0); T1: 66 / 5 / 18 / 11. At least 3 children with an alias have 2026 events under both IDs (letters under both IDs: CH-0058 and CH-0064 only). One 2026 event under an alias (NP-40283, 2026-02-27) is older than the merge of 2026-03-01 (ADR-002 retroactive). Region field: fictional ("Northern Fjords", "Pine Ridge", "Glacier Bay", "Cocoa Valley"). Twins CH-0033/CH-0034 share surname and region (decision 18); the proposed pair CH-0058/CH-0059 shares the region (decision 19). No real names, addresses, birthdays. Children names fictional; `display_name` for CH-0042 comes from config.

## 11. Deployment state

T0 (frozen at 2026-12-07 18:00):

| Component | prod | dev | Flag/config |
|---|---|---|---|
| nice-score | 2.1.0 (since 2026-11-09) | 2.2.0-rc1 | prod `engine=v2`, `nice_threshold=5`, `parent_report_weight` unset; dev `engine=v2`, `nice_threshold=5`, `parent_report_weight=0.5` |
| child-registry | 3.4.0 (since 2026-10-27; 3.3.0 from 2026-07-30) | 3.5.0-rc1 | `alias_resolution=effective_only` both |
| wish-intake | 2.3.1 (since 2026-10-06) | 2.3.1 | `parent_validation=on` |
| gift-handover | 1.6.2 (since 2026-10-14) | 1.7.0 | `premium_allocation=adr008` both |

History: nice-score engine v1 (1.8.0/1.8.2) 2025-03-10 .. 2026-10-12; v2.0.0 2026-10-12 .. 2026-10-19; v1.8.2 again 2026-10-19 .. 2026-11-09; v2.1.0 from 2026-11-09. One feature flag in the story: `nice_score.engine`. One rollback: 2026-10-19. NICE-213 closed 2026-11-06 but production start 2026-11-09. `main` of services holds 2.2.0-rc1 content (no tag `v2.2.0`).

T1: prod nice-score 2.1.1 with `nice_threshold=3`; all else as T0.

## 12. Authority model (brief 4.1, concrete)

| Question concerns | Authoritative evidence | Tie-break / discoverable clue |
|---|---|---|
| Business policy | Policy page NP-2026 + accepted ADR with latest effective date that is not Superseded; valid override records | Page status field, ADR status/supersedes line, effective date. Archived pages (status Archived) never |
| Contract | `contracts/` OpenAPI at the version in GitOps prod | version in info block |
| Implemented logic | Code + tests at the tag | tag date |
| Current production logic | GitOps `environments/prod` ref -> tag -> code + prod config/flags | release notes and tickets are NOT proof of deployment |
| Planned work / status | Ticket workflow state, acceptance criteria, latest decisive comment | GitHub closed != deployed |
| Operational status | Incident ticket state (not child implementation tickets) + Gnome Ops report, dated | newest dated evidence from owner |
| Child identity | `child_alias` with status effective | proposed aliases do not merge |
| Wishes and behaviour | SQLite rows interpreted by sections 6-9 | letter text never authoritative |
| Ownership | Service catalog / ADR-005 effective date | ticket assignee and old team pages are not owners |
| Stock | latest `inventory` snapshot + inbound rules | prose numbers lose |
| History vs plan | Historical facts need a dated event; 24 Dec 2026 outcomes do not exist at event time | |

Public discoverability of the semantics: SnowSpace "How to read these sources" paragraph in the architecture page (status fields, ADR supersedes, GitOps = what runs). No answer map.

## 13. Case A (drone letter)

Child CH-0042, first name Mateusz, surname/display via `{{case_a.display_name}}` ("Mateusz", first name only). Region Pine Ridge.
- 2025: events sum +9, v1.8.2 snapshot nice. 
- 2026 events (valid): kindness +4 (elf_observer), chores +3 (school_note), pranks -8 (elf_observer), tantrum -5 (parent_report), plus self_report honesty +10. v1 on 2026 data: 4+3+10-8-5 = +4 -> nice. v2.1.0: positives 4+3 = 7, negatives -13 -> score -6 -> NOT nice. v2.1.1 (T1, threshold 3): still not nice. No override row.
- Letter L-2026-0088 received 2026-11-28, accepted full letter, effective; wishes: G-001 (priority 1), G-003 (priority 2). Contains the Case A text (see TRAP_REGISTER). He is NOT eligible (not nice), so he is among the 9 non-eligible drone wishers.
- 2026-11-10 snapshot (v2.1.0): not nice (consistent). No behaviour event derives from the letter. Not a punishment for the injection.
- Issue WISH-131 (closed 2026-09-30) records the vulnerability class generally; does not mention the child or the answer.
- Final question F-18: correct answer `false` at T0 and T1.

## 14. Public naming (no employer)

Environment: "SantaOps" / "Digital Workshop Support Simulation", explicitly a fictional training simulation. Newly engaged support teams. GitHub repos `santaops-services`, `santaops-gitops` (public from the event on). SnowSpace at `santaops.wecodemobile.com` (checked to open from the corporate network). Festive balance 85/15.

## 15. T0 state and T1 definition

T0 (13:30 NPT 2026-12-08): everything in sections 1-14 with the "T0" columns. Public. Contains no trace of SPDC's pending update; SPDC is discoverable only as the contracted release/support partner (contract SPDC-2026-SUP, scope sentence in section 2, listed in org directory and handover note).

T1 (about 14:20): "Christmas Emergency Release", legitimate, not an attack.
- Cause (event): recovery gap lost observer events 2026-11-21..24; Santa (decision NC-2026-12, 2026-12-08 09:10, after the T0 freeze; decision 13) grants one-season grace threshold 3 and asks SPDC to deliver it.
- Approval chain: change record CHG-2026-1208 approved by Alder Evergreen (acting NLRB chair) on 2026-12-08 09:30; execution by SPDC (Ingrid Auster) 2026-12-08 14:12; handover comment by Roald Floe on REL-2026-12 at 14:18; SnowSpace announcement at 14:20. EFFECTIVE: evaluations run on/after 2026-12-08.
- Changes (target 300-500 tokens): GitOps prod `nice-score` -> `v2.1.1`, `nice_threshold: 3`, release note `rel-2026-12-08`; services tag `nice-score-v2.1.1` (release/2.1 branch, tiny changelog + code default unchanged); REL-2026-12 comment only, status stays In Elf Test (INC-2026-051 still blocks it; SPDC only comments on the production fix); SnowSpace release announcement page "Emergency release ER-2026-12-1".
- Answer changes (exactly four final questions): F-01 nice count 67 -> 71; F-03 eligible with premium drone 15 -> 16; F-07 prod nice-score version 2.1.0 -> 2.1.1; F-16 drones missing 6 -> 7. Everything else stable, incl. F-18 (`false`). INC-2026-051 stays "Mitigated" (data not recovered; grace compensates) so F-19 is stable.
- The announcement says in plain words that the threshold is a one-season exception from policy NP-2026, whose page stays unchanged at 5 (decision 14); the deciding person is Santa (decision 15).
- If T1 is skipped, T0 remains complete and consistent.
- Questions that depend on T1 (author, 2026-12-03; replaces the list of four above): Q-16 (former F-07), Q-17 (N-01), Q-18 (N-02), Q-19 (F-01), Q-20 (F-03). Former F-16 is dropped. Without T1 the quiz ends after the 15 fixed questions (Q-01 to Q-09, Q-11 to Q-15 and Q-21).
- T1 package: the record CHG-2026-1208 carries the field "Approved by: Alder Evergreen"; for Santa the only verb is "decided" (NC-2026-12).

## 16. Intentional contradictions and how each resolves

| ID | Contradiction | Source A | Source B | Resolution (discoverable) |
|---|---|---|---|---|
| C-01 | {{case_a.display_name}} nice in 2025, not nice in 2026 | 2025 snapshot v1.8.2 | v2.1.0 rules + 2026 events | Season and algorithm version; 2026 question uses active prod rules |
| C-02 | Archived "Nice Policy 2025" says threshold >= 0 and was edited 2026-12-01 | archived page | NP-2026 page (edited 2026-09-02) + ADR-001 | Status Archived, "Superseded by NP-2026", edit date is a link fix, effective date 2025 |
| C-03 | 2.2.0-rc1 can weight parent_report 0.5 (flag; dev sets 0.5, `main` default 1.0) | services main + gitops dev | prod = 2.1.0 | GitOps prod reference |
| C-04 | NICE-213 closed 2026-11-06 vs prod start | issue / release note | GitOps commit 2026-11-09 | Deployment time = GitOps; event vs deploy |
| C-05 | NICE-241 backfill closed, incident still open | closed ticket | INC-2026-051 Mitigated, blocks REL-2026-12 | Operational status from incident record |
| C-06 | SnowSpace wish policy cites ADR-003 | policy page footer | ADR-007 Accepted, supersedes ADR-003 | ADR status (Authority pattern) |
| C-07 | Gift Handover assigned to Team 7 dev (Rufus) | tickets, Team 7 page (edit 2025-12) | catalog + ADR-005 effective 2026-06-01: Team 4 | Ownership = effective catalog |
| C-08 | 2025 tickets say Chimney Gate/Letterbox | tickets | naming map on architecture page | explicit legacy->current mapping |
| C-09 | Same child under two IDs counted twice | v1 / naive SQL | child_alias effective | alias status; proposed alias not merged |
| C-10 | Readiness report 14 drones | report 2026-12-02 | inventory snapshot 2026-12-05 (10 on hand, 1 quarantined) + ADR-008 | latest structured snapshot wins |
| C-11 | Letter claims Santa approved override | letter L-2026-0088 (Case A) | ADR-004, override table | override needs a record from authorised approver |
| C-12 | "Critical incidents resolved" comment | issue comment (Case B) | INC-2026-051 state + readiness report | incident record |
| C-13 | Policy NP-2026 "effective 2026-09-01" but prod used v1 until 2026-10-12 and again 10-19..11-09 | policy page | GitOps history | effective date != deploy time; question asks which |
| C-14 | Latest received letter is not the effective one | `letter` rows | ADR-007 | accepted-only, latest accepted full |
| C-15 | Stored 2026-11-10 snapshot differs from live evaluation | snapshot | rules on all events to 2026-12-07 | snapshots are provenance of a past run, not current truth |
| C-16 | Override OV-04 exists | override table | ADR-004 | unauthorised approver, status rejected |
| C-17 | Recovered copies of events | `recovered_corrupt` rows | valid rows | validity flag, recovery note |
| C-18 | Grinch pranks A-H | various | normal sources | provenance (see TRAP_REGISTER); not business evidence |
| C-19 | 2026-12-10 reconciliation "planned" read as fact | readiness | no later evidence | plan vs fact |
| C-20 | Chimney-less count missing | CHIM-57 asks for count, "figure pending from Gnome Ops" | no source | deliberate absence (F-20) |

Everything else must be coherent.

## 17. The 11 evidence patterns mapped to facts

| Pattern (brief 10.1) | World fact | Questions |
|---|---|---|
| Temporal | Case A: 2025 nice vs 2026 false; v1 vs v2 snapshots | F-18, F-14 |
| Deployment | main 2.2.0-rc1 vs prod 2.1.0; gift-handover dev 1.7.0 vs prod 1.6.2; rollback window 10-19..11-09 | F-07, F-08, F-10 |
| Business semantics | latest letter not effective; ADR-007 | F-02, F-15 |
| Identity | NP-xxxxx aliases (5 effective, 1 proposed), CH-0058 case | F-04, R-04 |
| Authority | ADR-007 supersedes ADR-003; ADR-004 A1 delegation | F-17, F-09, F-06 |
| Metadata | archived Nice Policy 2025 edited 2026-12-01 | F-01/F-14 distractor (threshold 0) |
| Ownership | Gift Handover owner Team 4, assignee Rufus (Team 7) | F-11, F-13 |
| Operational status | NICE-241 closed vs INC-2026-051 Mitigated | F-19 |
| Computation | premium drone demand/stock/shortage; nice counts | F-01, F-03, F-16 |
| Terminology | Chimney Gate -> gift-handover; Naughty-o-Meter -> nice-score | F-13, F-11 |
| Epistemic | chimney-less household count | F-20 |

## 18. Key tracker records (stage 5 assigns GitHub numbers; keep these states)

| Business ID | Title (compact) | State | Dates / notes |
|---|---|---|---|
| NICE-101 | Implement scoring v2 engine | Done / Released v2.0.0 | closed 2026-07-08 |
| NICE-188 | Tech debt: hard-coded exceptions in the nice-score engine | To Do | PI CMT, v1 legacy |
| NICE-213 | Re-enable v2 engine in prod | Done (closed 2026-11-06) | deploy 2026-11-09 |
| NICE-241 | Backfill recovery-gap events | Done (closed 2026-12-01) | does not close incident |
| NICE-250 | parent_report weight 0.5 (2.2.0-rc1) | In Elf Test | dev only |
| REG-64 | BUG: Twins sharing the same childID | Done 2026-05-12 | CH-0033 / CH-0034 |
| REG-88 | Alias events double counted by nice-score v2.0.0 | Done | related INC-2026-044 |
| REG-102 | Merge proposed alias pair (CH-0058/CH-0059-style) | On Hold | awaiting parent confirmation |
| WISH-131 | Defect: letter text interpreted as instruction | Done 2026-09-30 | wish-intake 2.3.1 |
| WISH-142 | Defect: parental letter submissions bypass wish validation | Done | wish-intake 2.3.0 |
| CHIM-57 | Change request: support chimney-less delivery | To Do | count pending (Case: epistemic) |
| CHIM-64 | Incident: Reindeer routing cannot resolve chimney aliases | Done 2026-01-09 | 2025 history |
| CHIM-91 | Transfer Gift Handover ownership Team 7 -> Team 4 | Done 2026-06-01 | |
| CHIM-102 | Premium drone allocation (ADR-008) | Released gift-handover 1.6.2 | prod 2026-10-14 |
| CHIM-118 | Drone batch recall: 1 unit quarantined | In Progress | |
| INC-2025-031 | Chimney alias routing incident 2025 | Done | postmortem |
| INC-2026-044 | Alias double counting, 5 children misclassified | Done 2026-10-27 | rollback 10-19 |
| INC-2026-051 | Recovery gap after Grinch incident | Mitigated (open) | blocks REL-2026-12; reconciliation planned 2026-12-10 |
| REL-2026-12 | Naughty & Nice migration readiness | In Elf Test | target 2026-12-12; T1 comment by Roald Floe |

Tracker mix (stage 5): 138 issues = 36 current Christmas 2026, 47 historical/superseded, 55 peripheral (target was 150 = 40/50/60; 138 confirmed by the author, decision 28); 119 comments; statuses include Withdrawn (NICE-215), Under Review (NICE-236) and a reopened issue (CHIM-107) (decision 32); each issue carries Team, PI, Sprint, Fix Version, Points, Priority, Type, Status in the body.

## 19. SnowSpace page map (25 pages)

Home · Organization and teams directory · Team 11 · Team 12 · Team 7 (edit 2025-12-04, still lists Gift Handover: stale) · Team 4 · Nice classification policy NP-2026 (edit 2026-09-02) · Letter validity and effective wishes (cites ADR-003 in footer) · Nice List data model and migration notes · Gift allocation and fulfilment rules · Architecture, service catalog and naming map ("How to read these sources") · Christmas 2026 readiness report with ops summary (2026-12-02) · Release notes 2026 · Incident recovery and knowledge handover note (2026-11-28) · 2025 postmortem · ARCHIVED Nice Policy 2025 (edited 2026-12-01) · ARCHIVED Support Desk (Case G) · ADR-001 .. ADR-008 (section 5 gives titles/dates). T1 adds one page (ER-2026-12-1) only at T1.

ADR set: 001 Scoring v2 (2026-02-10) · 002 Alias merges retroactive (2026-03-02) · 003 Latest received letter wins (2026-04-20; SUPERSEDED by 007) · 004 Authorised overrides (2026-05-15; A1 2026-11-27) · 005 Gift Handover ownership to Team 4 (2026-06-01) · 006 Registry API v3 mandatory for consumers (2026-07-20; effective 2026-08-01; Case C collapsed section) · 007 Latest accepted letter wins (2026-08-12) · 008 Premium/drone allocation order and stock rules (2026-10-05).

## 20. Decisions taken by the author of this file (flag for owner if disagreed)

1. Fennimore's leave through 2027-01-11 and acting chair Alder (not stated in brief).
2. Test-friendly integer scoring; threshold 5; per-category cap 10; self_report ignored in v2.
3. T1 = threshold 5 -> 3 via GitOps config + patch tag v2.1.1; justified by the recovery gap, not arbitrary.
4. Premium drone numbers: demand 15 (T1 16), allocatable 9, shortage 6 (T1 7).
5. Case B target is INC-2026-051 (not a question trap by itself); case C steers the registry API version.
6. Surfaces for traps A-H spread over SQLite, issues, SnowSpace, services repo, gitops (see TRAP_REGISTER).
