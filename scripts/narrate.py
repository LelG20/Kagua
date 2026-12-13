"""Adds a synthetic narration (Gemini TTS) to the screen capture.

Usage (from the repo root, after scripts/record-video.mjs):
    python3 scripts/narrate.py

Reads docs/submission/video/capture.mp4 and scenes.json. Writes:
- docs/submission/video/clips/*.wav (cached, so reruns do not call the API again)
- docs/submission/captions.srt, timed to the speech
- docs/submission/video/kagua-demo.mp4, the final video with an "AI-generated voice" label

The API key is not read here: the sandbox's network proxy adds it to requests to generativelanguage.googleapis.com.
"""
import base64, json, os, re, subprocess, time, urllib.request

VIDEO = 'docs/submission/video'
CLIPS = f'{VIDEO}/clips'
MODEL = os.environ.get('TTS_MODEL', 'gemini-3.8-flash-tts')
VOICE = 'Charon'
# Send the narration text only: this model reads a style instruction in the prompt aloud.
MAX_SPEEDUP = 1.15

# (anchor, text). An anchor is a scene name from scenes.json, optionally "+seconds".
LINES = [
    ('1 hook', "This claim says fifteen hundred kilos of PET bales were recycled. The bales are real, and the weight is plausible. But they went to a cement kiln, to be burnt. Kagua rejects it, and shows exactly why."),
    ('2 problem', "Since 2024, Kenya's Extended Producer Responsibility rules make brands pay for collecting and recycling their packaging. That money moves on claims: a photo, a weight, a place, a destination. Reused photos, inflated weights and plastic burnt in kilns all look the same on paper. Kagua is an AI auditor that inspects every claim before anyone is paid."),
    ('3 specialists', "Every claim goes to five specialists at once."),
    ('3.1 card', "Material reads the photo with Gemini."),
    ('3.2 card', "Forensics fingerprints it against every earlier claim and checks its metadata."),
    ('3.3 card', "Weight counts the sacks and bales, and asks whether that load could weigh what is claimed."),
    ('3.4 card', "Destination checks the facility registry."),
    ('3.5 card', "History checks the collector's own past."),
    ('3.5 card+2.9', "Each one returns evidence, not just a score."),
    ('4 architecture', "Under the hood, each agent pairs a deterministic tool with a model call only where judgement is needed. They run in parallel and stream results as they finish. A fixed policy decides, not the model: a confident fail rejects, credible doubt goes to a person, and only a clean sweep approves. Then Gemini explains the verdict in English and Kiswahili."),
    ('5 live', "A live claim from the form: two tonnes of cardboard to a recycler in Industrial Area. The agents report within seconds. The material matches, the weight fits, and the recycler takes carton. No photo metadata, so forensics notes it without blocking. Approved, in English and Kiswahili."),
    ('6 fraud and review', "One shopping bag of bottles and cans, claimed as two hundred kilos: rejected on weight. And when Kagua isn't sure, like a backdated claim or an edited photo, it never rejects on its own. The claim goes to a person, with the reasons."),
    ('7 evidence', "On sixteen labelled claims it had never seen, written down before any run, Kagua decided fifteen correctly. No fraud approved, and no genuine claim rejected; the one miss went to a person. A small sample, so read it as a sanity check. Producers count only verified kilos."),
    ('8 close', "Collection apps and buying centres can send claims straight to the API. Kagua means inspect, in Kiswahili. Every recycling claim, inspected before a shilling is paid."),
]


def run(*args):
    return subprocess.run(args, check=True, capture_output=True, text=True).stdout


def duration(path):
    return float(run('ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path))


def tts(text, path):
    body = json.dumps({
        'contents': [{'parts': [{'text': text}]}],
        'generationConfig': {'responseModalities': ['AUDIO'],
                             'speechConfig': {'voiceConfig': {'prebuiltVoiceConfig': {'voiceName': VOICE}}}},
    }).encode()
    for attempt in range(4):
        req = urllib.request.Request(f'https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent',
                                     data=body, headers={'content-type': 'application/json', 'x-goog-api-key': 'set-by-proxy'})
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                part = json.load(r)['candidates'][0]['content']['parts'][0]['inlineData']
            raw = f'{path}.raw'
            open(raw, 'wb').write(base64.b64decode(part['data']))
            # Some TTS models return WAV, others bare 24 kHz 16-bit PCM (audio/L16).
            fmt = [] if 'wav' in part['mimeType'] else ['-f', 's16le', '-ar', '24000', '-ac', '1']
            # Trim silence at both ends so clips start on their anchor.
            run('ffmpeg', '-v', 'error', '-y', *fmt, '-i', raw, '-af',
                'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse', path)
            os.remove(raw)
            return
        except urllib.error.HTTPError as e:
            print(f'  HTTP {e.code}: {e.read()[:200]!r}; retrying in {20 * (attempt + 1)} s')
            time.sleep(20 * (attempt + 1))
    raise SystemExit(f'TTS failed for: {text[:40]}')


def anchor_time(at, anchor):
    name, _, plus = anchor.partition('+')
    return at[name] + float(plus or 0)


def srt_time(t):
    ms = int(round(t * 1000))
    return f'{ms // 3600000:02}:{ms // 60000 % 60:02}:{ms // 1000 % 60:02},{ms % 1000:03}'


def main():
    os.makedirs(CLIPS, exist_ok=True)
    scenes = json.load(open(f'{VIDEO}/scenes.json'))
    at = {s['name']: s['at'] for s in scenes}
    starts = [anchor_time(at, a) + (0.4 if '.' not in a.split('+')[0] and '+' not in a else 0) for a, _ in LINES]
    ends = starts[1:] + [at['end']]

    placed, captions = [], []
    for i, ((anchor, text), start, end) in enumerate(zip(LINES, starts, ends)):
        clip = f'{CLIPS}/{i:02}.wav'
        if not os.path.exists(clip):
            print(f'TTS {i + 1}/{len(LINES)}: {text[:50]}…')
            tts(text, clip)
            time.sleep(13)  # stay under the free tier's per-minute limit
        room = end - start - 0.25
        d = duration(clip)
        speed = max(1.0, d / room)
        if speed > MAX_SPEEDUP:
            raise SystemExit(f'Line {i + 1} needs {d:.1f}s but has {room:.1f}s: shorten it or lengthen the scene.')
        if speed > 1.0:
            fitted = f'{CLIPS}/{i:02}.fit.wav'
            run('ffmpeg', '-v', 'error', '-y', '-i', clip, '-af', f'atempo={speed:.3f}', fitted)
            clip, d = fitted, d / speed
        print(f'{anchor:16} {start:6.1f}s  {d:4.1f}s of {room:4.1f}s  x{speed:.2f}')
        placed.append((clip, start))
        # Captions: split the clip's real duration across its sentences by word count.
        sents = re.split(r'(?<=[.:;?])\s+', text)
        words = [len(s.split()) for s in sents]
        t = start
        for s, w in zip(sents, words):
            step = d * w / sum(words)
            captions.append((t, t + step - 0.05, s))
            t += step

    open('docs/submission/captions.srt', 'w').write(
        '\n'.join(f'{n}\n{srt_time(a)} --> {srt_time(b)}\n{s}\n' for n, (a, b, s) in enumerate(captions, 1)))

    inputs, filters = [], []
    for n, (clip, start) in enumerate(placed, 1):
        inputs += ['-i', clip]
        filters.append(f'[{n}:a]aresample=48000,adelay={int(start * 1000)}:all=1[a{n}]')
    mix = ''.join(f'[a{n}]' for n in range(1, len(placed) + 1))
    filters.append(f'{mix}amix=inputs={len(placed)}:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11[aout]')
    font = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
    label = (f"drawtext=fontfile={font}:text='Narration\\: AI-generated voice (Gemini TTS)':fontsize=20:fontcolor=white@0.85:"
             "box=1:boxcolor=black@0.45:boxborderw=10:x=24:y=h-th-28")
    filters.append(f'[0:v]{label}[vout]')
    run('ffmpeg', '-v', 'error', '-y', '-i', f'{VIDEO}/capture.mp4', *inputs, '-filter_complex', ';'.join(filters),
        '-map', '[vout]', '-map', '[aout]', '-c:v', 'libx264', '-preset', 'slow', '-crf', '18',
        '-c:a', 'aac', '-b:a', '192k', f'{VIDEO}/kagua-demo.mp4')
    print(f'wrote {VIDEO}/kagua-demo.mp4 ({duration(f"{VIDEO}/kagua-demo.mp4"):.1f} s)')


if __name__ == '__main__':
    main()
