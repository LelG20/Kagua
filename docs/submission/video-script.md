# Kagua demo video: script

One video for both entries: **2:52**. Arbiter allows 2–3 minutes; Zyrelyx asks for an end-to-end walkthrough.

**How it is made:**
- `scripts/record-video.mjs` plays the scenes against a running Kagua.
- It writes `docs/submission/video/capture.mp4` (1920×1080, silent) and `scenes.json` (the real scene times).
- `docs/submission/captions.srt` holds the narration below, timed to that capture. Upload it to YouTube as captions.
- Narration reads at 110–150 words a minute. In scene 3, each sentence starts when its agent's card lights up.

**On-screen honesty labels (burned into the capture):**
- Demo cases show "Demo case · replay of a recorded run of the real agents · sample data".
- The form run shows "Live run · Gemini 3.5 Flash-Lite". It is a real call: it took 2.9 s in the final take and approved, with forensics noting the missing photo metadata.

---

## 1. Hook (0:00–0:16) · `/audit?case=cement-kiln`

**On screen:** the cement-kiln claim streams in, the REJECTED stamp lands, then the Destination card and the verdict.

> This claim says fifteen hundred kilos of PET bales were recycled. The bales are real, and the weight is plausible. But they went to a cement kiln, to be burnt. Kagua rejects it, and shows exactly why.

## 2. The problem (0:16–0:40) · home

**On screen:** the hero ribbon draws in, then "Why it matters".

> Since 2024, Kenya's Extended Producer Responsibility rules make brands pay for collecting and recycling their packaging. That money moves on claims: a photo, a weight, a place, a destination. Reused photos, inflated weights and plastic burnt in kilns all look the same on paper. Kagua is an AI auditor that inspects every claim before anyone is paid.

## 3. Five specialists (0:40–1:12) · home

**On screen:** the replayed claim with the spinning sticker, then each inspection-panel card lights up as it is named.

> Every claim goes to five specialists at once. Material reads the photo with Gemini. Forensics fingerprints it against every earlier claim and checks its metadata. Weight counts the sacks and bales and asks whether that load could weigh what is claimed. Destination checks the facility registry. History checks the collector's own past. Each one returns evidence, not just a score.

## 4. Architecture (1:12–1:38) · slide

**On screen:** the architecture diagram builds left to right.

> Under the hood, each agent pairs a deterministic tool with a model call only where judgement is needed. They run in parallel and stream results as they finish. A fixed policy decides, not the model: a confident fail rejects, credible doubt goes to a person, and only a clean sweep approves. Then Gemini explains the verdict in English and Kiswahili.

## 5. A live claim (1:38–1:59) · `/audit`

**On screen:** a photo of cardboard bales is dropped in, the form is filled in (2,000 kg of carton to the Industrial Area recycler), the agents report, and the claim is approved.

> A live claim from the form: two tonnes of cardboard to a recycler in Industrial Area. The agents report within seconds. The material matches, the weight fits, and the recycler takes carton. No photo metadata, so forensics notes it without blocking. Approved, in English and Kiswahili.

## 6. Fraud, and people in the loop (1:59–2:19) · `/audit?case=inflated-weight`, then `/review`

**On screen:** the inflated-weight case rejects, then the review queue.

> One shopping bag of bottles and cans, claimed as two hundred kilos: rejected on weight. And when Kagua isn't sure, like a backdated claim or an edited photo, it never rejects on its own. The claim goes to a person, with the reasons.

## 7. Evidence (2:19–2:38) · home evaluation band, then `/producer`

**On screen:** the lime 15/16 band, then the producer totals.

> On sixteen labelled claims it had never seen, written down before any run, Kagua decided fifteen correctly. No fraud approved, no genuine claim rejected; the one miss went to a person. A small sample, so read it as a sanity check. Producers count only verified kilos.

## 8. Close (2:38–2:52) · `/docs`, then end card

**On screen:** the API docs, then the end card with the live URL and the repo.

> Collection apps and buying centres can send claims straight to the API. Kagua means "inspect" in Kiswahili. Every recycling claim, inspected before a shilling is paid.

---

Every number above comes from `eval/results.md`, the demo data or the recorded run. Collectors, facilities and weights are sample data; photos are from Wikimedia Commons (see `CREDITS.md`).
