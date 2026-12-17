# Kagua demo video: script

One video for both entries: **2:27**. Arbiter allows 2–3 minutes; Zyrelyx asks for an end-to-end walkthrough.

**How it is made (the voice sets the pace):**
- `python3 scripts/narrate.py voice` speaks each line with Gemini TTS (voice Charon), cuts long pauses, and writes `lines.json` with real durations.
- `node scripts/record-video.mjs` plays the scenes against a running Kagua, holding each one until its line is spoken. Cards, slide parts and page changes wait for their sentence.
- `python3 scripts/narrate.py mix` lays the voice on the capture and writes `docs/submission/video/kagua-demo.mp4` plus `docs/submission/captions.srt`. Upload the captions to YouTube.
- The video is labelled "Narration: AI-generated voice (Gemini TTS)" throughout.

**On-screen honesty labels (burned into the capture):**
- Demo cases show "Demo case · replay of a recorded run of the real agents · sample data".
- The form run shows "Live run · Gemini 3.5 Flash-Lite". It is a real call: it took 3.4 s in the final take and approved, with forensics noting the missing photo metadata. The recording browser's location is simulated at the Industrial Area sample centre, so the device check reads 0.0 km.

---

## 0. Opening (0:00–0:07) · home

**On screen:** the hero headline and the ribbon drawing in.

> Kagua means inspect, in Kiswahili. Every recycling claim, inspected before a shilling is paid.

## 1. Hook (0:07–0:20) · `/audit?case=cement-kiln`

**On screen:** the cement-kiln claim streams in, the REJECTED stamp lands, then the Destination card and the verdict.

> This claim says fifteen hundred kilos of PET bales were recycled. The bales are real, and the weight is plausible. But they went to a cement kiln, to be burnt. Kagua rejects it, and shows exactly why.

## 2. The problem (0:20–0:41) · home

**On screen:** the hero, then "Why it matters", then the replayed claim.

> Since 2024, Kenya's Extended Producer Responsibility rules make brands pay for collecting and recycling their packaging. That money moves on claims: a photo, a weight, a place, a destination. Reused photos, inflated weights and plastic burnt in kilns all look the same on paper. Kagua is an AI auditor that inspects every claim before anyone is paid.

## 3. Five specialists (0:41–1:06) · home

**On screen:** each inspection-panel card lights up as it is named.

> Every claim goes to five specialists at once. Material reads the photo with Gemini. Forensics fingerprints it against every earlier claim and checks its metadata. Weight counts the sacks and bales and asks whether that load could weigh what is claimed. Destination checks the facility registry. History checks the collector's own past. Each one returns evidence, not just a score.

## 4. Architecture (1:06–1:27) · slide

**On screen:** the architecture diagram builds left to right, one part per sentence.

> Under the hood, each agent pairs a deterministic tool with a model call only where judgement is needed. They run in parallel and stream results as they finish. A fixed policy decides, not the model: a confident fail rejects, credible doubt goes to a person, and only a clean sweep approves. Then Gemini explains the verdict in English and Kiswahili.

## 5. A live claim (1:27–1:44) · `/audit`

**On screen:** a photo of cardboard bales is dropped in, the form is filled in (2,000 kg of carton), "Find the centre nearest me" picks the Industrial Area centre 0.0 km away, the destination is the Industrial Area recycler, the agents report, and the claim is approved.

> A live claim from the form: two tonnes of cardboard to a recycler in Industrial Area. The agents report within seconds. The material matches, the weight fits, and the recycler takes carton. No photo metadata, so forensics notes it without blocking. Approved, in English and Kiswahili.

## 6. Fraud, and people in the loop (1:44–1:58) · `/audit?case=inflated-weight`, then `/review`

**On screen:** the inflated-weight case rejects, then the review queue.

> One shopping bag of bottles and cans, claimed as two hundred kilos: rejected on weight. And when Kagua isn't sure, like a backdated claim or an edited photo, it never rejects on its own. The claim goes to a person, with the reasons.

## 7. Evidence (1:58–2:18) · home evaluation band, then `/producer`

**On screen:** the lime 15/16 band, then the producer totals.

> On sixteen labelled claims it had never seen, written down before any run, Kagua decided fifteen correctly. No fraud approved, no genuine claim rejected; the one miss went to a person. A small sample, so read it as a sanity check. Producers count only verified kilos.

## 8. Close (2:18–2:27) · `/docs`, then end card

**On screen:** the API docs, then the end card with the live URL and the repo, held in silence for 3.5 s.

> Collection apps and buying centres can send claims straight to the API.

---

Every number above comes from `eval/results.md`, the demo data or the recorded run. Collectors, facilities and weights are sample data; photos are from Wikimedia Commons (see `CREDITS.md`).
