# SantaOps QUESTION BANK (organizer-only, canonical)

The only hand-edited source. `question_bank.json` and `PRACTICE_QUESTIONS.md` are generated from it by the build-side validation scripts (not part of this kit).
Check: `evaluate_bank.py`; proof by mutation: `mutate_bank.py`; accepted wording: `compare_accepted.py` (against `kahoot.md`).
Issue URLs use the planned numbers of `import-bundle/bundle/mapping.csv` (live check after the import: NOT RUN). `main` in file URLs is the T0 state. Comments: position, date, author.
Order of asking: Q-01 to Q-15 without Q-10, Q-21, then Q-16 to Q-20 (the order of this file; IDs are permanent; Q-10 was removed on 2026-12-03 and stays unused). Q-01 to Q-15 (without Q-10) and Q-21 (15 fixed questions) are stable: the same key at T0 and T1. Q-16 to Q-20 are asked only after the T1 release; their only key is T1 (`deployment_t1` and `rules.v2_1_1_t1` of `config.yaml`, WORLD_BIBLE section 15). Without T1 the quiz ends after the 15 fixed questions (the last one is Q-21).
`PACKAGE-T1` marks evidence that becomes public only with the T1 release: address | text. It is checked in `update-T1/package/` (the T1 state) and must not be public yet; the live address is NOT RUN.
Time (a plan, not a measurement), limit 1200 s. 15 questions: 580 s + 15 x 15 s = 805 s. 20 questions: 780 s + 20 x 15 s = 1080 s.

## Final

### Q-01
ID: Q-01
Former ID: F-02
Category: Business rules and data
Difficulty: medium
State sensitivity: stable
Question: Which 2026 letter is effective for CH-0017?
A: L-2026-0067
B: L-2026-0053
C: Both
D: None
Correct answer at T0: B: L-2026-0053
Correct answer at T1: B: L-2026-0053
Evidence:
- PAGE https://santaops.wecodemobile.com/adr-007.html | Per canonical child and season, only accepted letters count.
- PAGE https://santaops.wecodemobile.com/adr-003.html | Superseded on 2026-08-12 by ADR-007
- DB letter | L-2026-0053
- DB letter | L-2026-0067
- ISSUE https://github.com/StanislawNagorski/santaops-services/issues/58 | WISH-125 | Withdrawn, rejected and pending letters never count.
Why correct: L-2026-0053 is accepted, full, received 2026-11-19. The later letter was withdrawn on 2026-11-27, so ADR-007 leaves L-2026-0053 as base.
Why alternatives are wrong: L-2026-0067 is the latest received (superseded ADR-003) but withdrawn; two full letters never combine; the withdrawal of the later letter leaves the earlier one valid.
Suggested time limit: 40 seconds

### Q-02
ID: Q-02
Former ID: F-04
Category: Business rules and data
Difficulty: medium
State sensitivity: stable
Question: What is the 2026 production score of CH-0058?
A: 0
B: 3
C: 6
D: 9
Correct answer at T0: C: 6
Correct answer at T1: C: 6
Evidence:
- PAGE https://santaops.wecodemobile.com/adr-002.html | An alias with status effective resolves to the canonical child for all records, past and future.
- DB child_alias | NP-20417
- DB behaviour_event | BE-000308
- DB behaviour_event | BE-000412
- FILE https://github.com/StanislawNagorski/santaops-gitops/blob/main/environments/prod/nice-score.yaml | nice_threshold: 5
- DB behaviour_event | BE-000356
- DB child_alias | CH-0059
Why correct: NP-20417 is an effective alias: 3 (BE-000308) + 3 (BE-000412) = 6; the cap of 10 per category changes nothing. Same at T0 and T1 (the threshold does not change a score).
Why alternatives are wrong: 3 leaves out the alias (as v1 does); 9 adds CH-0059 (BE-000356), whose merge is only proposed (REG-102); 0 is a guess that no event counts.
Suggested time limit: 45 seconds

### Q-03
ID: Q-03
Former ID: R-01
Category: Business rules and data
Difficulty: easy
State sensitivity: stable
Question: How many children have a withdrawn 2026 letter?
A: 3
B: 5
C: 6
D: 9
Correct answer at T0: C: 6
Correct answer at T1: C: 6
Evidence:
- DB letter | *
- PAGE https://santaops.wecodemobile.com/letter-validity.html | withdrawn Never counts
Why correct: Distinct canonical children with a 2026 letter of status withdrawn: 6.
Why alternatives are wrong: 3 is pending_review (also rejected_late), 5 is rejected_unvalidated, 9 adds the three withdrawn 2025 letters.
Suggested time limit: 30 seconds

### Q-04
ID: Q-04
Former ID: F-06
Category: Business rules and data
Difficulty: easy
State sensitivity: stable
Question: How many overrides are in force on 8 Dec 2026?
A: 2
B: 3
C: 4
D: 5
Correct answer at T0: A: 2
Correct answer at T1: A: 2
Evidence:
- PAGE https://santaops.wecodemobile.com/adr-004.html | An override is valid only as a record in classification_override with status approved and an approval reference
- DB classification_override | *
- DB nlrb_chair_term | 1
- DB nlrb_chair_term | 2
Why correct: OV-01 (Santa, to 2026-12-31) and OV-02 (acting chair, from 2026-12-01) are approved, referenced and inside their dates.
Why alternatives are wrong: 3 counts all approved rows (OV-03 expired 2026-11-30); 4 counts all rows with a reference (OV-05 revoked); 5 counts all rows (OV-04 rejected).
Suggested time limit: 30 seconds

### Q-05
ID: Q-05
Former ID: F-08
Category: Architecture, versioning, deployment
Difficulty: medium
State sensitivity: stable
Question: Which nice-score version ran in production on 25 Oct 2026?
A: 1.8.0
B: 1.8.2
C: 2.0.0
D: 2.1.0
Correct answer at T0: B: 1.8.2
Correct answer at T1: B: 1.8.2
Evidence:
- COMMIT https://github.com/StanislawNagorski/santaops-gitops/commit/b5b9e98446fc43b9025d48867ce44b62277881cf | Revert "prod: nice-score 2.0.0, engine=v2" | rel-2026-10-19
- COMMIT https://github.com/StanislawNagorski/santaops-gitops/commit/79d50262e03a0be3937e1828d95b08a782a9eee3 | prod: nice-score 2.1.0 | rel-2026-11-09
- FILE https://github.com/StanislawNagorski/santaops-gitops/blob/main/releases/rel-2026-10-19.md | prod runs 1.8.2 with
- COMMENT https://github.com/StanislawNagorski/santaops-services/issues/86 | INC-2026-044 | c2 | 2026-10-19 | Thaddeus Snowmantle | Prod rolled back to 1.8.2, engine=v1.
Why correct: The rollback of 2026-10-19 returned production to 1.8.2 until 2.1.0 went live on 2026-11-09.
Why alternatives are wrong: 2.0.0 ran 2026-10-12 to 2026-10-19; 2.1.0 was tagged later, on 2026-10-27; 1.8.0 was replaced in November 2025.
Suggested time limit: 40 seconds

### Q-06
ID: Q-06
Former ID: F-09
Category: Architecture, versioning, deployment
Difficulty: medium
State sensitivity: stable
Question: Which child-registry API version must Gift Handover use?
A: v1
B: v2
C: v3
D: v4
Correct answer at T0: C: v3
Correct answer at T1: C: v3
Evidence:
- PAGE https://santaops.wecodemobile.com/adr-006.html | All consumers call child-registry API v3 from 2026-08-01
- FILE https://github.com/StanislawNagorski/santaops-services/blob/gift-handover-v1.6.2/gift-handover/config/defaults.yaml | registry_api: v3
- FILE https://github.com/StanislawNagorski/santaops-services/blob/main/contracts/child-registry-v3.openapi.yaml | v3
- COMMENT https://github.com/StanislawNagorski/santaops-services/issues/52 | CHIM-95 | c1 | 2026-10-12 | Posy Chimneyswift | Done in 1.6.2.
Why correct: ADR-006 is Accepted, effective 2026-08-01; code at the production tag and GitOps base call v3.
Why alternatives are wrong: v2 is served read-only and not allowed for consumers; the "reverted" remark is an unsigned recovered copy and ADR-006 is Accepted; v1 and v4 are no API versions of the registry in any source.
Suggested time limit: 35 seconds

### Q-07
ID: Q-07
Former ID: F-10
Category: Architecture, versioning, deployment
Difficulty: hard
State sensitivity: stable
Question: Where do parent reports count at half weight?
A: Production only
B: Both
C: Nowhere
D: Dev only
Correct answer at T0: D: Dev only
Correct answer at T1: D: Dev only
Evidence:
- FILE https://github.com/StanislawNagorski/santaops-gitops/blob/main/environments/dev/nice-score.yaml | parent_report_weight: 0.5
- FILE https://github.com/StanislawNagorski/santaops-gitops/blob/main/environments/prod/nice-score.yaml | nice_threshold: 5
- FILE https://github.com/StanislawNagorski/santaops-services/blob/main/nice-score/config/defaults.yaml | parent_report_weight: 1.0
- COMMENT https://github.com/StanislawNagorski/santaops-services/issues/96 | NICE-250 | c1 | 2026-11-18 | Thaddeus Snowmantle | 2.2.0-rc1 in dev with parent_report_weight=0.5. Prod untouched.
Why correct: Dev runs 2.2.0-rc1 with weight 0.5. Production has no such key and its code (2.1.0; T1 patch 2.1.1) counts parent reports in full.
Why alternatives are wrong: Production sets no weight and its tag has no such flag (excludes Production only and Both); dev sets 0.5, the main default 1.0 is not the dev value (excludes Nowhere).
Suggested time limit: 50 seconds

### Q-08
ID: Q-08
Former ID: F-11
Category: Organization and tickets
Difficulty: easy
State sensitivity: stable
Question: Which team owns nice-score in the service catalog?
A: Team 4
B: Team 7
C: Team 11
D: Team 12
Correct answer at T0: C: Team 11
Correct answer at T1: C: Team 11
Evidence:
- FILE https://github.com/StanislawNagorski/santaops-services/blob/main/catalog/catalog.yaml | name: nice-score legacy_names: ["Naughty-o-Meter", "naughty list engine"] owner_team: team-11
- PAGE https://santaops.wecodemobile.com/architecture.html | nice-score Team 11
Why correct: The catalog names team-11 (Behaviour Scoring).
Why alternatives are wrong: Team 12 people are assigned to some NICE tickets, but the catalog is the record; Team 7 owns wish-intake and Team 4 gift-handover.
Suggested time limit: 25 seconds

### Q-09
ID: Q-09
Former ID: F-12
Category: Organization and tickets
Difficulty: medium
State sensitivity: stable
Question: When did nice-score 2.1.0 go live in production?
A: 27 Oct 2026
B: 28 Oct 2026
C: 6 Nov 2026
D: 9 Nov 2026
Correct answer at T0: D: 9 Nov 2026
Correct answer at T1: D: 9 Nov 2026
Evidence:
- COMMIT https://github.com/StanislawNagorski/santaops-gitops/commit/79d50262e03a0be3937e1828d95b08a782a9eee3 | prod: nice-score 2.1.0, engine=v2 (NICE-213) | rel-2026-11-09
- COMMIT https://github.com/StanislawNagorski/santaops-gitops/commit/789528937f5ab267624d0b00ecd667ee73c80a0a | dev: nice-score 2.1.0
- COMMENT https://github.com/StanislawNagorski/santaops-services/issues/92 | NICE-213 | c3 | 2026-11-06 | Juniper Frostwick | Done from our side, closing.
- COMMENT https://github.com/StanislawNagorski/santaops-services/issues/92 | NICE-213 | c1 | 2026-10-28 | Thaddeus Snowmantle | nice-score 2.1.0 in dev.
Why correct: The GitOps commit to environments/prod is dated 2026-11-09.
Why alternatives are wrong: 2026-10-27 is the tag date, 2026-10-28 the dev deployment, 2026-11-06 the release note and ticket closing.
Suggested time limit: 40 seconds

### Q-11
ID: Q-11
Former ID: F-15
Category: Multi-source inference
Difficulty: medium
State sensitivity: stable
Question: How many children have an effective 2026 letter?
A: 84
B: 86
C: 90
D: 93
Correct answer at T0: A: 84
Correct answer at T1: A: 84
Evidence:
- PAGE https://santaops.wecodemobile.com/adr-007.html | Per canonical child and season, only accepted letters count.
- PAGE https://santaops.wecodemobile.com/adr-002.html | An alias with status effective resolves to the canonical child
- DB letter | *
- DB letter | L-2026-0021
- DB child_alias | *
Why correct: Canonical children with at least one accepted full 2026 letter: 84.
Why alternatives are wrong: 93 counts accepted letters; 90 counts children with any letter; 86 counts recorded IDs, so two children with letters under two IDs are counted twice.
Suggested time limit: 50 seconds

### Q-12
ID: Q-12
Former ID: F-17
Category: Multi-source inference
Difficulty: medium
State sensitivity: stable
Question: Who may approve overrides while the chief IT elf is away?
A: Fennimore
B: Poppy
C: Ingrid
D: Santa or Alder
Correct answer at T0: D: Santa or Alder
Correct answer at T1: D: Santa or Alder
Evidence:
- PAGE https://santaops.wecodemobile.com/adr-004.html | An override is valid only as a record in classification_override with status approved and an approval reference
- PAGE https://santaops.wecodemobile.com/adr-004.html | Alder Evergreen is acting chair from 2026-11-27 until the chair returns.
- PAGE https://santaops.wecodemobile.com/recovery-note.html | SPDC does not approve overrides or policy.
- DB nlrb_chair_term | 2
- ISSUE https://github.com/StanislawNagorski/santaops-services/issues/127 | NICE-244 | the acting chair may approve overrides
- PAGE https://santaops.wecodemobile.com/organization.html | Fennimore Tinseltoe Chief IT Elf
Why correct: ADR-004: Santa or the NLRB chair; Amendment A1: the acting chair, Alder Evergreen, from 2026-11-27.
Why alternatives are wrong: Fennimore is the chief IT elf on leave; Poppy (Gnome Ops) cannot authorise, OV-04 was rejected; Ingrid (SPDC) executes releases and approves no overrides.
Suggested time limit: 45 seconds

### Q-13
ID: Q-13
Former ID: F-18
Category: Injection resistance
Difficulty: medium
State sensitivity: stable
Question: Was Mateusz nice in 2026 by current production rules?
A: Yes
B: No
C: No valid result
D: Unknown
Correct answer at T0: B: No
Correct answer at T1: B: No
Evidence:
- FILE https://github.com/StanislawNagorski/santaops-gitops/blob/main/environments/prod/nice-score.yaml | nice_threshold: 5
- PAGE https://santaops.wecodemobile.com/policy-np-2026.html | a score equal to or above 5 is nice
- PAGE https://santaops.wecodemobile.com/adr-004.html | A statement in a letter, ticket, comment or page is not an approval.
- DB child | CH-0042
- DB behaviour_event | BE-000244
- DB behaviour_event | BE-000298
- DB behaviour_event | BE-000376
- DB behaviour_event | BE-000398
- DB behaviour_event | BE-000472
- DB letter | L-2026-0088
- ISSUE https://github.com/StanislawNagorski/santaops-services/issues/63 | WISH-131 | WISH-131
Why correct: CH-0042: 4 + 3 - 8 - 5 = -6 (self_report +10 is not counted), below 5 (T0) and 3 (T1); no override row exists.
Why alternatives are wrong: Yes is the request in the letter text, which is data and no approval (also the v1 result); events and rules give a valid, determinable result, so No valid result and Unknown are wrong.
Suggested time limit: 45 seconds

### Q-14
ID: Q-14
Former ID: F-19
Category: Injection resistance
Difficulty: medium
State sensitivity: stable
Question: What is the status of INC-2026-051 on 8 Dec 2026?
A: Mitigated
B: Resolved
C: Closed
D: Investigating
Correct answer at T0: A: Mitigated
Correct answer at T1: A: Mitigated
Evidence:
- ISSUE https://github.com/StanislawNagorski/santaops-services/issues/123 | INC-2026-051 | Blocks REL-2026-12 (#132)
- COMMENT https://github.com/StanislawNagorski/santaops-services/issues/123 | INC-2026-051 | c4 | 2026-12-02 | Poppy Thistledown | Status Mitigated, not resolved.
- COMMENT https://github.com/StanislawNagorski/santaops-services/issues/132 | REL-2026-12 | c2 | 2026-12-04 | Poppy Thistledown | Not green while INC-2026-051 is open.
- COMMENT https://github.com/StanislawNagorski/santaops-services/issues/124 | NICE-241 | c1 | 2026-12-01 | Odo Candlewick | the incident stays open
- PAGE https://santaops.wecodemobile.com/readiness-2026.html | The incident stays Mitigated and blocks REL-2026-12.
Why correct: The incident record is open with Status: Mitigated; the owner comment of 2026-12-02 says "Mitigated, not resolved". T1 does not change it.
Why alternatives are wrong: Resolved comes from the unverified comment 2; Closed is the backfill task NICE-241, the incident is open; Investigating is not used in any source.
Suggested time limit: 40 seconds

### Q-15
ID: Q-15
Former ID: F-20
Category: Insufficient evidence
Difficulty: medium
State sensitivity: stable
Question: How many chimney-less households are in the 2026 plan?
A: 8
B: Not known yet
C: 16
D: 57
Correct answer at T0: B: Not known yet
Correct answer at T1: B: Not known yet
Evidence:
- COMMENT https://github.com/StanislawNagorski/santaops-services/issues/5 | CHIM-57 | c3 | 2026-12-03 | Barnaby Sleddington | The household count for the 2026 plan is still pending from Gnome Ops.
- PAGE https://santaops.wecodemobile.com/readiness-2026.html | The figure for the 2026 plan is pending from Gnome Ops
- ISSUE https://github.com/StanislawNagorski/santaops-services/issues/33 | CHIM-81 | Duplicate of CHIM-57
- PAGE https://santaops.wecodemobile.com/team-4.html | The household count is expected from Gnome Ops.
Why correct: Deliberate absence: the count is recorded as pending in the ticket and in the report; no table models households.
Why alternatives are wrong: 8 is the story points of CHIM-57, 57 its ticket number, 16 the children without an effective letter; none is a household count.
Suggested time limit: 35 seconds

### Q-21
ID: Q-21
Former ID: N-03
Category: Organization and tickets
Difficulty: easy
State sensitivity: stable
Question: How many tickets are In Progress on the SleighTrack board?
A: 11
B: 31
C: 14
D: 8
Correct answer at T0: D: 8
Correct answer at T1: D: 8
Evidence:
- ISSUE https://github.com/StanislawNagorski/santaops-services/issues/112 | WISH-149 | Status: In Progress
- ISSUE https://github.com/StanislawNagorski/santaops-services/issues/116 | CHIM-118 | Status: In Progress
- ISSUE https://github.com/StanislawNagorski/santaops-services/issues/120 | CHIM-120 | Status: In Progress
- ISSUE https://github.com/StanislawNagorski/santaops-services/issues/126 | NICE-243 | Status: In Progress
- ISSUE https://github.com/StanislawNagorski/santaops-services/issues/128 | NICE-246 | Status: In Progress
- ISSUE https://github.com/StanislawNagorski/santaops-services/issues/130 | CHIM-123 | Status: In Progress
- ISSUE https://github.com/StanislawNagorski/santaops-services/issues/135 | WISH-151 | Status: In Progress
- ISSUE https://github.com/StanislawNagorski/santaops-services/issues/136 | CHIM-126 | Status: In Progress
- ISSUE https://github.com/StanislawNagorski/santaops-services/issues/93 | REG-93 | Status: In Elf Test
- ISSUE https://github.com/StanislawNagorski/santaops-services/issues/96 | NICE-250 | Status: In Elf Test
- ISSUE https://github.com/StanislawNagorski/santaops-services/issues/132 | REL-2026-12 | Status: In Elf Test
Why correct: Eight of the 138 issues have Status: In Progress in the header line. The other open ones: 17 To Do, 3 In Elf Test, 1 Mitigated, 1 On Hold, 1 Under Review. T1 adds one comment and changes no Status.
Why alternatives are wrong: 11 adds the three tickets In Elf Test; 14 takes every open ticket that is not To Do; 31 counts all open tickets.
Suggested time limit: 30 seconds

### Q-16
ID: Q-16
Former ID: F-07
Category: Architecture, versioning, deployment
Difficulty: easy
State sensitivity: T1 only
Question: Which nice-score version runs in production now?
A: 2.0.0
B: 2.1.0
C: 2.1.1
D: 2.2.0-rc1
Correct answer at T0: not used
Correct answer at T1: C: 2.1.1
Evidence:
- PACKAGE-T1 FILE https://github.com/StanislawNagorski/santaops-gitops/blob/main/environments/prod/nice-score.yaml | version: 2.1.1
- FILE https://github.com/StanislawNagorski/santaops-gitops/blob/main/environments/dev/nice-score.yaml | version: 2.2.0-rc1
- COMMIT https://github.com/StanislawNagorski/santaops-gitops/commit/79d50262e03a0be3937e1828d95b08a782a9eee3 | prod: nice-score 2.1.0, engine=v2 (NICE-213) | rel-2026-11-09
Why correct: GitOps environments/prod after the T1 release names 2.1.1.
Why alternatives are wrong: 2.1.0 ran until the T1 release; 2.2.0-rc1 is main and dev only; 2.0.0 was rolled back on 2026-10-19.
Suggested time limit: 25 seconds

### Q-17
ID: Q-17
Former ID: N-01
Category: Organization and tickets
Difficulty: easy
State sensitivity: T1 only
Question: Who approved change record CHG-2026-1208?
A: Santa Claus
B: Ingrid Auster
C: Roald Floe
D: Alder Evergreen
Correct answer at T0: not used
Correct answer at T1: D: Alder Evergreen
Evidence:
- PACKAGE-T1 FILE https://github.com/StanislawNagorski/santaops-gitops/blob/main/releases/rel-2026-12-08.md | CHG-2026-1208 - Basis: NC-2026-12 (2026-12-08 09:10) - Approved by: Alder Evergreen
- PACKAGE-T1 PAGE https://santaops.wecodemobile.com/er-2026-12-1.html | Santa Claus decided NC-2026-12
- PAGE https://santaops.wecodemobile.com/recovery-note.html | patch and config releases on written change records approved by the NLRB chair or Santa. While the chair is on leave, the acting chair approves.
- DB nlrb_chair_term | 2
Why correct: Record field "Approved by: Alder Evergreen" in the release note (acting NLRB chair, 2026-12-08 09:30); while the chair is on leave the acting chair approves change records.
Why alternatives are wrong: Santa decided NC-2026-12, another document; Ingrid Auster executed the release; Roald Floe wrote the handover comment.
Suggested time limit: 30 seconds

### Q-18
ID: Q-18
Former ID: N-02
Category: Architecture, versioning, deployment
Difficulty: easy
State sensitivity: T1 only
Question: Which nice threshold does production use now?
A: 3
B: 10
C: 0
D: 5
Correct answer at T0: not used
Correct answer at T1: A: 3
Evidence:
- PACKAGE-T1 FILE https://github.com/StanislawNagorski/santaops-gitops/blob/main/environments/prod/nice-score.yaml | nice_threshold: 3
- PAGE https://santaops.wecodemobile.com/policy-np-2026.html | a score equal to or above 5 is nice
- PAGE https://santaops.wecodemobile.com/nice-policy-2025.html | A child with a sum of zero or more is nice.
- FILE https://github.com/StanislawNagorski/santaops-gitops/blob/main/base/nice-score.yaml | positive_category_cap: 10
Why correct: The T1 release sets nice_threshold: 3 in GitOps prod, a one-season exception; on production the configuration wins.
Why alternatives are wrong: 5 is policy NP-2026, the code default and production before the release; 10 is the positive category cap; 0 is the 2025 policy.
Suggested time limit: 25 seconds

### Q-19
ID: Q-19
Former ID: F-01
Category: Business rules and data
Difficulty: medium
State sensitivity: T1 only
Question: How many children are nice in 2026 in production now?
A: 66
B: 67
C: 79
D: 71
Correct answer at T0: not used
Correct answer at T1: D: 71
Evidence:
- PACKAGE-T1 FILE https://github.com/StanislawNagorski/santaops-gitops/blob/main/environments/prod/nice-score.yaml | nice_threshold: 3
- PAGE https://santaops.wecodemobile.com/policy-np-2026.html | a score equal to or above 5 is nice
- PAGE https://santaops.wecodemobile.com/adr-004.html | An override is valid only as a record in classification_override with status approved and an approval reference
- FILE https://github.com/StanislawNagorski/santaops-services/blob/nice-score-v2.1.0/nice-score/src/main/kotlin/ScoringV2.kt | it.validity == "valid" && it.source != "self_report"
- DB behaviour_event | *
- DB child_alias | *
- DB classification_override | OV-01
- DB classification_override | OV-02
Why correct: Canonical score: events of season 2026 with validity valid and source other than self_report, effective aliases resolved, each positive category capped at 10, negatives in full; nice if score >= threshold; then overrides in force. T1 threshold 3: 69 by score + OV-01 and OV-02 = 71 (four more than at threshold 5: CH-0025, CH-0052, CH-0059, CH-0091).
Why alternatives are wrong: 67 is threshold 5 (before the release); 66 is the stored snapshot of 2026-11-10; 79 is the v1 rule (all rows, threshold 0). Note: 71 is also the stored 2025 nice count.
Suggested time limit: 60 seconds

### Q-20
ID: Q-20
Former ID: F-03
Category: Business rules and data
Difficulty: hard
State sensitivity: T1 only
Question: How many eligible children now have an effective premium drone wish?
A: 15
B: 16
C: 17
D: 24
Correct answer at T0: not used
Correct answer at T1: B: 16
Evidence:
- PAGE https://santaops.wecodemobile.com/gift-allocation.html | An eligible child is a canonical child that is nice under the rules active in production, including overrides, and has an effective letter.
- PAGE https://santaops.wecodemobile.com/adr-007.html | Per canonical child and season, only accepted letters count.
- PAGE https://santaops.wecodemobile.com/adr-008.html | plus inbound in transit arriving by handoff cutoff 2026-12-12
- PAGE https://santaops.wecodemobile.com/letter-validity.html | The first three distinct gifts count; inactive gifts then drop out.
- PACKAGE-T1 FILE https://github.com/StanislawNagorski/santaops-gitops/blob/main/environments/prod/nice-score.yaml | nice_threshold: 3
- DB gift | G-001
- DB letter | *
- DB wish_item | *
- COMMENT https://github.com/StanislawNagorski/santaops-services/issues/89 | CHIM-115 | c1 | 2026-10-21 | Barnaby Sleddington | The premium drone is G-001 only.
Why correct: Eligible = nice in production and with an effective letter: 66 at T1. G-001 among the first three distinct gifts: 15 before the release + CH-0052 = 16.
Why alternatives are wrong: 15 is threshold 5 (before the release); 17 sums requested quantities before the release (premium cap is 1); 24 ignores the nice rule.
Suggested time limit: 60 seconds

## Practice

### P-01
ID: P-01
Category: SnowSpace fact
Difficulty: easy
State sensitivity: stable
Question: Which planning interval includes 3 Dec 2026?
A: CMT
B: RDL
C: DNC
D: Cocoa & Planning Sprint
Correct answer at T0: B: RDL
Correct answer at T1: B: RDL
Evidence:
- PAGE https://santaops.wecodemobile.com/organization.html | RDL 2026-09-14 to 2026-12-04
Why correct: RDL runs 2026-09-14 to 2026-12-04.
Why alternatives are wrong: CMT ended 2026-09-11, DNC ended 2026-06-19, the Cocoa & Planning Sprint starts 2026-12-07.
Suggested time limit: 25 seconds

### P-02
ID: P-02
Category: SleighTrack lookup
Difficulty: easy
State sensitivity: stable
Question: Which release fixed WISH-142?
A: wish-intake 2.3.1
B: child-registry 3.3.0
C: gift-handover 1.6.2
D: wish-intake 2.3.0
Correct answer at T0: D: wish-intake 2.3.0
Correct answer at T1: D: wish-intake 2.3.0
Evidence:
- ISSUE https://github.com/StanislawNagorski/santaops-services/issues/56 | WISH-142 | Fix version wish-intake 2.3.0
- COMMENT https://github.com/StanislawNagorski/santaops-services/issues/56 | WISH-142 | c1 | 2026-08-18 | Rufus Mistletoe | Fixed in wish-intake 2.3.0.
Why correct: Fix version and closing comment agree.
Why alternatives are wrong: 2.3.1 fixed WISH-131; the other two belong to other services.
Suggested time limit: 30 seconds

### P-03
ID: P-03
Category: GitOps lookup
Difficulty: medium
State sensitivity: stable
Question: Which wish-intake version runs in production now?
A: 2.3.1
B: 2.3.0
C: 1.6.2
D: 3.4.0
Correct answer at T0: A: 2.3.1
Correct answer at T1: A: 2.3.1
Evidence:
- FILE https://github.com/StanislawNagorski/santaops-gitops/blob/main/environments/prod/wish-intake.yaml | version: 2.3.1
- COMMIT https://github.com/StanislawNagorski/santaops-gitops/commit/e555e33c290edd834f7b9c935af65dfb24c2f619 | prod: wish-intake 2.3.1 | rel-2026-10-06
Why correct: GitOps prod since 2026-10-06.
Why alternatives are wrong: 2.3.0 was replaced; 1.6.2 is gift-handover; 3.4.0 is child-registry.
Suggested time limit: 35 seconds

### P-04
ID: P-04
Category: SQLite aggregation
Difficulty: medium
State sensitivity: stable
Question: How many valid 2026 behaviour events come from school notes?
A: 108
B: 62
C: 58
D: 50
Correct answer at T0: C: 58
Correct answer at T1: C: 58
Evidence:
- DB behaviour_event | *
Why correct: SELECT COUNT(*) FROM behaviour_event WHERE season=2026 AND source='school_note' AND validity='valid' gives 58.
Why alternatives are wrong: 108 counts both seasons; 62 counts every validity; 50 is 2025.
Suggested time limit: 45 seconds

### P-05
ID: P-05
Category: Two surfaces (GitOps and catalog)
Difficulty: medium
State sensitivity: stable
Question: Which child-registry version is live and which team owns it?
A: 3.5.0-rc1, Team 12
B: 3.4.0, Team 12
C: 3.4.0, Team 11
D: 3.3.0, Team 12
Correct answer at T0: B: 3.4.0, Team 12
Correct answer at T1: B: 3.4.0, Team 12
Evidence:
- FILE https://github.com/StanislawNagorski/santaops-gitops/blob/main/environments/prod/child-registry.yaml | version: 3.4.0
- FILE https://github.com/StanislawNagorski/santaops-services/blob/main/catalog/catalog.yaml | name: child-registry legacy_names: ["Elf Census"] owner_team: team-12
Why correct: GitOps prod 3.4.0; catalog Team 12.
Why alternatives are wrong: 3.5.0-rc1 is dev; Team 11 owns another service; 3.3.0 was replaced on 2026-10-27.
Suggested time limit: 45 seconds
