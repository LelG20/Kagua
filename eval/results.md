# Kagua evaluation

Run on 2026-12-12 23:03 UTC with `gemini-3.5-flash-lite` (vision) and `gemini-3.5-flash-lite` (text), one run per case, no retries except when a model was unavailable.

Expected decisions were written down in `data/demo-cases.ts` before any run. **Held-out cases** were never run while the agents were being built.
The six **demo cases** were run during development and shaped three fixes (see "Changes made after seeing results"), so their score is not evidence of generalisation.

## Held-out cases

- Cases: 16
- Correct decision: **15 of 16 (93.8%)**
- Sent to human review: 5 of 16 (31.3%)
- Fraud that was approved (the costly error): 0
- Genuine claims rejected outright: 0
- Runs where a model was unavailable: 0

| Expected ↓ / Actual → | approve | review | reject |
|---|---|---|---|
| approve | 4 | 1 | 0 |
| review | 0 | 4 | 0 |
| reject | 0 | 0 | 7 |

## Demo cases (seen during development)

- Cases: 6
- Correct decision: **6 of 6 (100.0%)**
- Sent to human review: 2 of 6 (33.3%)
- Fraud that was approved (the costly error): 0
- Genuine claims rejected outright: 0
- Runs where a model was unavailable: 0

| Expected ↓ / Actual → | approve | review | reject |
|---|---|---|---|
| approve | 1 | 0 | 0 |
| review | 0 | 2 | 0 |
| reject | 0 | 0 | 3 |

## Agent signals (all cases)

| Agent | fail | warn | ok |
|---|---|---|---|
| material | 3 | 0 | 19 |
| forensics | 2 | 20 | 0 |
| weight | 1 | 3 | 18 |
| destination | 4 | 1 | 17 |
| history | 0 | 3 | 19 |

## Mismatches

### genuine-bodaboda (eval): expected approve, got review

- forensics (warn 0.3): No photo metadata (common for messaging apps)
- weight (warn 0.6): Claimed weight is slightly above what the photo shows

## Changes made after seeing results

All made while running the six demo cases, before this evaluation:

- The material agent describes the items before choosing a label (schema field order). A model had labelled drink cans as PET.
- The weight agent estimates the weight of a bulk pile, and a load it cannot count or estimate is a warning (weight unchecked) instead of a 1 kg limit that failed a genuine claim.
- Vision moved from `gemini-3.5-flash` to Flash-Lite because the free tier allows only 20 Flash requests a day.

No threshold in `lib/policy.ts` was changed.

## All cases

| Case | Set | Expected | Actual | material | forensics | weight | destination | history |
|---|---|---|---|---|---|---|---|---|
| genuine-hdpe | eval | approve | approve | ok | warn | ok | ok | ok |
| genuine-carton | eval | approve | approve | ok | warn | ok | ok | ok |
| genuine-metal | eval | approve | approve | ok | warn | ok | ok | ok |
| genuine-pet-bales | eval | approve | approve | ok | warn | ok | ok | ok |
| genuine-bodaboda | eval | approve | review ✗ | ok | warn | warn | ok | ok |
| not-waste | eval | reject | reject | fail | warn | warn | ok | ok |
| incinerator | eval | reject | reject | ok | warn | ok | fail | ok |
| landfill | eval | reject | reject | ok | warn | ok | fail | ok |
| unregistered-facility | eval | reject | reject | ok | warn | ok | fail | ok |
| material-mismatch | eval | reject | reject | fail | warn | ok | ok | ok |
| mixed-as-pet | eval | reject | reject | fail | warn | ok | ok | ok |
| exact-reuse | eval | reject | reject | ok | fail | ok | ok | ok |
| stale-photo | eval | review | review | ok | warn | ok | ok | ok |
| wrong-recycler | eval | review | review | ok | warn | ok | warn | ok |
| unenrolled | eval | review | review | ok | warn | ok | ok | warn |
| impossible-travel | eval | review | review | ok | warn | warn | ok | warn |
| genuine | demo | approve | approve | ok | warn | ok | ok | ok |
| reused-photo | demo | reject | reject | ok | fail | ok | ok | ok |
| edited-photo | demo | review | review | ok | warn | ok | ok | ok |
| inflated-weight | demo | reject | reject | ok | warn | fail | ok | ok |
| cement-kiln | demo | reject | reject | ok | warn | ok | fail | ok |
| backdated-spike | demo | review | review | ok | warn | ok | ok | warn |
