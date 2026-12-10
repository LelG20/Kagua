# Kagua: design

*Kagua* is Swahili for "inspect". Kagua is an AI auditor for waste-collection claims. One project, entered in two Devpost hackathons.

Date: 2026-12-10. Status: draft, waiting for approval.

## 1. Intent and why

**The goal:** win cash prizes. The two targets are Arbiter Hacks V1 (Theme track: waste reduction, sorting or recycling) and the Zyrelyx Global AI Hackathon. Both are open to Kenyan entrants and cost nothing to enter. The user is in Kenya and submits from their own Devpost account.

**The problem:** Kenya's 2024 Extended Producer Responsibility (EPR) rules make producers pay for collecting their packaging waste. Informal waste pickers do most of that collecting, for roughly KSh 19–29 per kg. Logging collections and paying pickers is already done by others (M-Taka, Matxchange, Plastic Bank). The weak point that nobody addresses is **checking that a collection claim is real before money moves**. Plastic-credit schemes worldwide have been criticised for:

- backdated claims;
- waste sent to burning in cement kilns rather than recycled;
- claims that can't be checked.

Kenyan advocates also say EPR gives pickers no fair payment path.

**The product:** a platform (a collection app, a producer scheme or a buying centre) sends Kagua a claim: photo, weight, location, time, collector and destination. A team of agents investigates the claim and returns a verdict with evidence: **approve**, **reject** or **send to human review**.

## 2. What the judges score

Every design choice should serve one of these.

| Arbiter Theme track | Weight | Zyrelyx | Weight |
|---|---|---|---|
| Impact on the waste problem | 35 | Technical architecture and engineering depth (multi-agent, tool use, state and memory, latency, code quality) | 35 |
| Technical execution | 25 | Innovation and originality | 25 |
| Feasibility | 20 | Real-world utility and scalability (including security and guardrails) | 25 |
| Presentation and demo clarity | 20 | Execution and demo clarity | 15 |

**Hard requirements:**

- **Arbiter:**
  - public repo;
  - demo video of 2–3 minutes on YouTube or Vimeo;
  - description covering what it does, how it was built, and what's next;
  - a Theme paragraph: the specific waste problem and how we'd measure whether it worked.
  - Missing the repo or the video makes the entry ineligible.
- **Zyrelyx:**
  - working build deployed live;
  - source code;
  - technical walkthrough video showing the system end to end;
  - architecture and setup summary covering design, model and tool integrations, edge-case handling, and how to test it.
  - All core code must be built inside the window, which it is: we start on Dec 10.
  - Third-party parts must be credited.
  - Made-up benchmarks or demo results mean disqualification.

**Deadlines:**

| Hackathon | Deadline (organiser's time) | Kenya time |
|---|---|---|
| Arbiter | Dec 20, 9:00pm PST | Dec 21, 08:00 EAT |
| Zyrelyx | Dec 31, 8:45pm IST | Dec 31, 18:15 EAT |

**Build target:** submission-ready by **Dec 19**, leaving a day of slack for Arbiter.

## 3. Goals, non-goals, anti-goals

**Goals**

1. A live web app where anyone can:
   - watch the agents audit a claim in real time;
   - run the six ready-made test claims;
   - upload their own claim.
2. A clean JSON API (`POST /api/audit`) so any collection platform could plug Kagua in. This is the "it's infrastructure, not an app" story.
3. An **honest, measured evaluation**: a labelled set of test claims run through the auditor, with the accuracy and the review rate that actually came out, published in the README.
4. Persistent memory: each collector's claim history and every photo fingerprint ever seen, so the agents can catch reuse and unusual patterns across claims.
5. A producer view: verified kilograms toward a (sample) EPR target, where every kilogram links back to its claim, photo and verdict.

**Non-goals**

- Real payments: no M-Pesa or Safaricom developer account. A verified claim is just marked "payable".
- A mobile app, a blockchain, or a custom-trained model.
- Real integrations with KEPRO, PAKPRO or any producer.
- User accounts. The demo is open, with rate limits.

**Anti-goals** (any of these makes it a failure even if the app works)

- Any number presented as real-world data when it isn't. All sample collectors, prices, producer targets and claims are visibly labelled **"Sample data"**.
- Naming any real company or person as a fraudster.
- An auditor that silently auto-rejects poor collectors. Anything the agents are unsure about goes to a human, with reasons. This protects pickers, the people the product is meant to help.
- A thin prompt wrapper. Each agent must use a real tool, not just "ask the AI".

## 4. Approaches considered

| Approach | Trade-off | Chosen? |
|---|---|---|
| **A. Specialist agents run in parallel; a lead auditor weighs their evidence.** Each specialist combines a deterministic tool with a model call where judgement is needed. | Clear to show in the video, fast (parallel), and each agent's evidence is easy to check. More moving parts. | **Yes** |
| B. A single model call with all the tools attached | Simplest, but scores low on "multi-agent orchestration". One opaque decision, weak for an audit trail. | No |
| C. Agents debating over several rounds | Impressive on paper, but slow (minutes per claim), costly, and hard to demo in 3 minutes. | No |

## 5. The design

### 5.1 The agents

They run in parallel. Each returns `{finding, severity: ok|warn|fail, confidence 0–1, evidence[]}`.

| Agent | Tool it uses (deterministic part) | Model's part | Catches |
|---|---|---|---|
| **Material inspector** | None beyond vision | Vision model identifies the material (PET, HDPE, PP, carton, metal, glass, mixed) and estimates contamination | Wrong or mixed material; claimed material ≠ photo |
| **Photo forensics** | Perceptual hash compared with every stored hash (memory); EXIF read (capture time, GPS, editing software) | Explains the anomalies it found | Reused photos, edited photos, photo time or place ≠ claim |
| **Weight check** | A plausibility table: typical kg per bale or bag per material (sources cited in the repo) | Vision estimates the visible volume and count | "80 kg" from a photo of one sack |
| **Destination check** | Lookup in a (sample) registry of receiving facilities and their type: recycler, cement kiln, landfill, incinerator | Reads free-text destination notes | Material sent to burning or co-processing being claimed as recycling |
| **History check** | Statistics on the collector's stored claims: volume spikes, claims dated before their enrolment, impossible travel between claim locations | Summarises the pattern | Backdating, volume spikes, location hopping |
| **Lead auditor** | Policy thresholds (any `fail` above a confidence level → reject; any uncertain `warn` → human review) | Writes the verdict and a plain-language reason, in English and Swahili | Turns the evidence into a decision |

The policy thresholds are code, not model judgement. That way the model can't talk itself past a hard failure.

Many phones and messaging apps strip EXIF data. Missing EXIF is therefore at most a `warn`, never a `fail` on its own. *(Builder's call.)*

### 5.2 What the user sees

1. **Home:** the one-line pitch, a "Run a test claim" picker (6 cases), and "Submit your own claim".
2. **Live audit:** the photo and claim details on the left. On the right, six agent cards fill in live as each one finishes, each with its evidence. Then the verdict banner.
3. **Review queue:** claims sent to a human, each with its reasons, and buttons to approve or reject.
4. **Producer view:** verified kg toward a sample target. Each row links to its claim.
5. **API page:** the request and response example for `POST /api/audit`.

### 5.3 The six test claims

These are the demo spine. Each has a known correct answer, so they double as the evaluation set.

| # | Case | Expected verdict |
|---|---|---|
| 1 | Genuine PET claim; weight, location and time all consistent | approve |
| 2 | The same photo as an earlier claim | reject (reused photo) |
| 3 | Photo edited, or its capture date is weeks before the claim | reject or review |
| 4 | 1 sack, claimed 80 kg | reject (weight) |
| 5 | Destination is a cement kiln, claimed as recycling | reject (destination) |
| 6 | New collector whose claims are dated before enrolment and spike 10× | review |

**The evaluation set:** these 6, plus about 14 more variations (about 20 labelled claims in total). We publish the confusion table exactly as measured. If a case fails, we report it rather than hide it.

### 5.4 Photos

Openly licensed photos only, from Wikimedia Commons (CC0, CC BY or CC BY-SA). Each is credited in `CREDITS.md` with its source link, author and licence. Edited and reused variants are made by us, marked as derivatives, and described in the credits.

### 5.5 Stack (builder's calls, stated)

- **App:** Next.js (App Router, TypeScript) on the user's Vercel account.
- **AI:** AI SDK through Vercel AI Gateway, using the gateway's model strings.
  - One vision-capable model for the material and weight agents.
  - A cheaper model for the text-only agents.
  - Exact models are the builder's pick, based on cost and quality on the evaluation set.
- **Storage:** Neon Postgres (connected already) holds claims, collectors, photo hashes and verdicts. Photos go in Vercel Blob.
- **Live progress:** each agent's result streams to the browser as it finishes.
- **Guardrails:**
  - rate limit per IP;
  - upload size and type limits;
  - a spending cap on the AI Gateway;
  - text found inside photos is treated as data, never as instructions to the agents;
  - no personal data beyond a pseudonymous collector ID.
- **Licence:** MIT. Public repo under the user's GitHub account. The GitHub login in this environment isn't working, so the user will need to create the repo or give access.

### 5.6 The submission package (produced by Claude; the user submits)

- **README:** the pitch; an architecture diagram; how each agent works; how to run it locally; evaluation results; credits; and what's next (pilot with a buying centre, an SMS channel, sending verified claims to KEPRO and PAKPRO).
- **Devpost texts:** separate versions for Arbiter (including the Theme paragraph and how we'd measure success) and for Zyrelyx (architecture-heavy).
- **Video script:** under 3 minutes. A live claim being caught in the first 15 seconds, then the agents, the evaluation and the impact.
  - Claude records the screen with Playwright.
  - Narration is either the user's voice (preferred) or a clearly disclosed synthetic voice. Neither hackathon requires the entrant's own voice.
- **Screenshots.**

## 6. Measuring success (for Arbiter's Theme paragraph)

**In the demo:** accuracy on the labelled evaluation set, and what share of claims go to human review.

**In a real pilot:**

- share of claims rejected or flagged;
- kg of verified material per month;
- time from claim to payout;
- collector income per kg compared with the baseline.

## 7. Risks

| Risk | Mitigation |
|---|---|
| Model gets materials wrong on photos | The deterministic checks (hash, EXIF, history, destination) don't depend on the model. The evaluation reports real accuracy. |
| Prize money runs out on AI calls during judging | Gateway spending cap, rate limit, and cached results for the six test claims |
| Zyrelyx prize legitimacy unconfirmed | Same project reused, so there's no extra build cost |
| GitHub access | User to create the repo or give a token before Dec 18 |

## 8. Left to the builder

- exact model choices;
- UI styling;
- database schema details;
- the hash algorithm (dHash or pHash);
- the weight-table figures (each sourced);
- how the evaluation runner is written.
