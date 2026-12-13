"""Synthetic narration (Gemini TTS) for the demo video. The voice sets the pace: the recording waits for each line.

Usage (from the repo root):
    python3 scripts/narrate.py voice     # 1. speak each line (cached) and write lines.json with real durations
    node scripts/record-video.mjs        # 2. record the site, holding each scene for as long as its line takes
    python3 scripts/narrate.py mix       # 3. lay the voice on the capture, write captions and the final video

Writes, under docs/submission/video/: clips/*.wav (named by a hash of the text, so editing a line re-speaks only that
line), lines.json, and kagua-demo.mp4 (with an "AI-generated voice" label). Also docs/submission/captions.srt.
The API key is not read here: the sandbox's network proxy adds it to requests to generativelanguage.googleapis.com.
"""
import base64, hashlib, json, os, re, subprocess, sys, time, urllib.request

VIDEO = 'docs/submission/video'
CLIPS = f'{VIDEO}/clips'
MODEL = os.environ.get('TTS_MODEL', 'gemini-3.8-flash-tts')
VOICE = 'Charon'
# Pauses inside a line are cut to about this long; TTS voices tend to linger at commas and full stops.
MAX_PAUSE = 0.3

# Spoken in this order; record-video.mjs calls say() once per line, in the same order.
# Send the narration text only: this model reads a style instruction in the prompt aloud.
LINES = [
    "Kagua means inspect, in Kiswahili. Every recycling claim, inspected before a shilling is paid.",
    "This claim says fifteen hundred kilos of PET bales were recycled. The bales are real, and the weight is plausible. But they went to a cement kiln, to be burnt. Kagua rejects it, and shows exactly why.",
    "Since 2024, Kenya's Extended Producer Responsibility rules make brands pay for collecting and recycling their packaging. That money moves on claims: a photo, a weight, a place, a destination. Reused photos, inflated weights and plastic burnt in kilns all look the same on paper. Kagua is an AI auditor that inspects every claim before anyone is paid.",
    "Every claim goes to five specialists at once.",
    "Material reads the photo with Gemini.",
    "Forensics fingerprints it against every earlier claim and checks its metadata.",
    "Weight counts the sacks and bales, and asks whether that load could weigh what is claimed.",
    "Destination checks the facility registry.",
    "History checks the collector's own past.",
    "Each one returns evidence, not just a score.",
    "Under the hood, each agent pairs a deterministic tool with a model call only where judgement is needed. They run in parallel and stream results as they finish. A fixed policy decides, not the model: a confident fail rejects, credible doubt goes to a person, and only a clean sweep approves. Then Gemini explains the verdict in English and Kiswahili.",
    "A live claim from the form: two tonnes of cardboard to a recycler in Industrial Area. The agents report within seconds. The material matches, the weight fits, and the recycler takes carton. No photo metadata, so forensics notes it without blocking. Approved, in English and Kiswahili.",
    "One shopping bag of bottles and cans, claimed as two hundred kilos: rejected on weight. And when Kagua isn't sure, like a backdated claim or an edited photo, it never rejects on its own. The claim goes to a person, with the reasons.",
    "On sixteen labelled claims it had never seen, written down before any run, Kagua decided fifteen correctly. No fraud approved, and no genuine claim rejected; the one miss went to a person. A small sample, so read it as a sanity check. Producers count only verified kilos.",
    "Collection apps and buying centres can send claims straight to the API.",
]


def run(*args):
    return subprocess.run(args, check=True, capture_output=True, text=True).stdout


def duration(path):
    return float(run('ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path))


def clip_path(text):
    return f'{CLIPS}/{hashlib.sha1(text.encode()).hexdigest()[:12]}.wav'


def sentences(text):
    return re.split(r'(?<=[.:;?])\s+', text)


def tidy(src, dst, fmt=()):
    """Trims silence at both ends, so a clip starts on its mark, and shortens long pauses inside it."""
    run('ffmpeg', '-v', 'error', '-y', *fmt, '-i', src, '-af',
        'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,'
        f'silenceremove=stop_periods=-1:stop_duration={MAX_PAUSE}:stop_threshold=-40dB:stop_silence={MAX_PAUSE}', dst)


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
            tidy(raw, path, [] if 'wav' in part['mimeType'] else ['-f', 's16le', '-ar', '24000', '-ac', '1'])
            os.remove(raw)
            return
        except urllib.error.HTTPError as e:
            err = e.read().decode(errors='replace')
            quota = re.findall(r'"quotaId": "([^"]+)"', err)
            wait = int(float((re.findall(r'"retryDelay": "([\d.]+)s"', err) or [20 * (attempt + 1)])[0])) + 2
            if wait > 300:
                raise SystemExit(f'HTTP {e.code} {quota}: retry in {wait / 3600:.1f} h. Rerun later, or set TTS_MODEL.')
            print(f'  HTTP {e.code} {quota or err[:200]}; retrying in {wait} s')
            time.sleep(wait)
    raise SystemExit(f'TTS failed for: {text[:40]}')


def sentence_starts(text, clip, d):
    """When each sentence starts: a word-count estimate, moved to the nearest pause in the audio if one is close."""
    pauses = [(float(a) + float(b)) / 2 for a, b in re.findall(
        r'silence_start: ([\d.]+)[\s\S]*?silence_end: ([\d.]+)',
        subprocess.run(['ffmpeg', '-hide_banner', '-i', clip, '-af', 'silencedetect=n=-40dB:d=0.15', '-f', 'null', '-'],
                       capture_output=True, text=True).stderr)]
    words = [len(s.split()) for s in sentences(text)]
    starts = [0.0]
    for i in range(1, len(words)):
        guess = d * sum(words[:i]) / sum(words)
        near = min(pauses, key=lambda p: abs(p - guess), default=guess)
        starts.append(round(near if abs(near - guess) < 1.2 else guess, 2))
    return starts


def voice():
    os.makedirs(CLIPS, exist_ok=True)
    lines = []
    for i, text in enumerate(LINES):
        clip = clip_path(text)
        if not os.path.exists(clip):
            print(f'TTS {i + 1}/{len(LINES)}: {text[:50]}…')
            tts(text, clip)
            time.sleep(13)  # stay under the free tier's per-minute limit
        d = duration(clip)
        lines.append({'text': text, 'clip': clip, 'dur': round(d, 2), 'sentences': sentence_starts(text, clip, d)})
        print(f'{i:2} {d:5.1f}s  {text[:60]}')
    json.dump(lines, open(f'{VIDEO}/lines.json', 'w'), indent=1)
    print(f'{sum(l["dur"] for l in lines):.1f} s of speech; wrote {VIDEO}/lines.json')


def srt_time(t):
    ms = int(round(t * 1000))
    return f'{ms // 3600000:02}:{ms // 60000 % 60:02}:{ms // 1000 % 60:02},{ms % 1000:03}'


def mix():
    lines = json.load(open(f'{VIDEO}/lines.json'))
    marks = json.load(open(f'{VIDEO}/marks.json'))  # from record-video.mjs: when each line starts, in capture time
    assert len(marks) == len(lines), f'{len(marks)} marks for {len(lines)} lines: record again after narrate.py voice'

    captions = []
    for line, at in zip(lines, marks):
        sents, starts = sentences(line['text']), line['sentences'] + [line['dur']]
        captions += [(at + a, at + b - 0.05, s) for s, a, b in zip(sents, starts, starts[1:])]
    open('docs/submission/captions.srt', 'w').write(
        '\n'.join(f'{n}\n{srt_time(a)} --> {srt_time(b)}\n{s}\n' for n, (a, b, s) in enumerate(captions, 1)))

    inputs, filters = [], []
    for n, (line, at) in enumerate(zip(lines, marks), 1):
        inputs += ['-i', line['clip']]
        filters.append(f'[{n}:a]aresample=48000,adelay={int(max(at, 0) * 1000)}:all=1[a{n}]')
    mix_in = ''.join(f'[a{n}]' for n in range(1, len(lines) + 1))
    filters.append(f'{mix_in}amix=inputs={len(lines)}:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11[aout]')
    font = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
    label = (f"drawtext=fontfile={font}:text='Narration\\: AI-generated voice (Gemini TTS)':fontsize=20:fontcolor=white@0.85:"
             "box=1:boxcolor=black@0.45:boxborderw=10:x=24:y=h-th-28")
    filters.append(f'[0:v]{label}[vout]')
    out = f'{VIDEO}/kagua-demo.mp4'
    run('ffmpeg', '-v', 'error', '-y', '-i', f'{VIDEO}/capture.mp4', *inputs, '-filter_complex', ';'.join(filters),
        '-map', '[vout]', '-map', '[aout]', '-c:v', 'libx264', '-preset', 'slow', '-crf', '18',
        '-c:a', 'aac', '-b:a', '192k', out)
    print(f'wrote {out} ({duration(out):.1f} s)')


if __name__ == '__main__':
    {'voice': voice, 'mix': mix}.get(sys.argv[1] if len(sys.argv) > 1 else '', lambda: sys.exit(__doc__))()
