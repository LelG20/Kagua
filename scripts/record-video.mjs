// Records the demo video's screen capture against a running Kagua (default http://localhost:3100).
// Usage: PW_CHROMIUM=/opt/pw-browsers/chromium node scripts/record-video.mjs
// Writes docs/submission/video/capture.mp4 (1920x1080, H.264) and scenes.json (scene start times, for narration and captions).
// Frames come from Chrome's screencast and are encoded with the system ffmpeg.
// Scene 5 submits a real claim and calls Gemini; its claim id is logged so it can be removed afterwards.
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const BASE = process.env.BASE_URL ?? 'http://localhost:3100';
const OUT = 'docs/submission/video';
const W = 1600, H = 900;
const FRAMES = `${OUT}/frames`;
rmSync(FRAMES, { recursive: true, force: true });
mkdirSync(FRAMES, { recursive: true });

const browser = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
// 1600x900 CSS pixels rendered at 1.2x gives native 1920x1080 frames.
const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1.2 });

// A visible cursor (headless Chromium draws none) and a corner label for honesty notes.
await context.addInitScript(() => {
  addEventListener('DOMContentLoaded', () => {
    const c = document.createElement('div');
    c.id = '__cursor';
    Object.assign(c.style, { position: 'fixed', left: '0', top: '0', width: '20px', height: '20px', margin: '-10px 0 0 -10px', borderRadius: '50%',
      border: '2px solid #eef7ea', background: 'rgba(181,244,107,.35)', zIndex: '99999', pointerEvents: 'none', transform: 'translate(-60px,-60px)', transition: 'scale .12s' });
    document.body.appendChild(c);
    addEventListener('mousemove', (e) => { c.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; }, true);
    addEventListener('mousedown', () => { c.style.scale = '0.7'; }, true);
    addEventListener('mouseup', () => { c.style.scale = '1'; }, true);
  });
});

const page = await context.newPage();
const frames = [];
const cdp = await context.newCDPSession(page);
cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
  const file = `${FRAMES}/${String(frames.length).padStart(6, '0')}.jpg`;
  writeFileSync(file, Buffer.from(data, 'base64'));
  frames.push({ file, t: metadata.timestamp });
  cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
});
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 1920, maxHeight: 1080 });
const scenes = [];
const scene = (name) => { scenes.push({ name, epoch: Date.now() / 1000 }); console.log(`${name}`); };
const wait = (ms) => page.waitForTimeout(ms);
let mouse = { x: W / 2, y: H / 2 };
const moveTo = async (x, y, steps = 25) => { await page.mouse.move(x, y, { steps }); mouse = { x, y }; };
const moveToEl = async (locator, steps = 25) => { const b = await locator.boundingBox(); if (b) await moveTo(b.x + b.width / 2, b.y + b.height / 2, steps); };

/** Eased scroll so the motion reads on video. */
const scrollTo = (y, ms = 1200) => page.evaluate(([y, ms]) => new Promise((done) => {
  const from = scrollY, start = performance.now(), ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
  const step = (now) => { const t = Math.min(1, (now - start) / ms); scrollTo(0, from + (y - from) * ease(t)); t < 1 ? requestAnimationFrame(step) : done(); };
  requestAnimationFrame(step);
}), [y, ms]);
const scrollToEl = async (selector, offset = 90, ms = 1200) =>
  scrollTo(await page.evaluate(([s, o]) => document.querySelector(s).getBoundingClientRect().top + scrollY - o, [selector, offset]), ms);

const label = (text) => page.evaluate((text) => {
  let l = document.getElementById('__label');
  if (!l) {
    l = document.createElement('div'); l.id = '__label';
    Object.assign(l.style, { position: 'fixed', right: '20px', bottom: '18px', zIndex: '99998', padding: '6px 12px', borderRadius: '999px',
      font: '600 12px/1.4 system-ui, sans-serif', letterSpacing: '.02em', color: '#0a2b20', background: 'rgba(181,244,107,.92)' });
    document.body.appendChild(l);
  }
  l.textContent = text; l.style.display = text ? 'block' : 'none';
}, text);
const DEMO_LABEL = 'Demo case · replay of a recorded run of the real agents · sample data';

/** Replaces the page body with a slide, keeping the site's fonts, colours and cursor glow. */
const slide = (html) => page.evaluate((html) => {
  document.querySelector('.topbar').style.display = 'none';
  document.querySelector('footer').style.display = 'none';
  const main = document.querySelector('main');
  main.innerHTML = html; main.style.minHeight = '100vh'; main.style.display = 'grid'; main.style.alignContent = 'center';
  scrollTo(0, 0);
}, html);

const ARCH = `
<style>
  .arch { display: grid; grid-template-columns: 1fr 1.45fr 1fr 1fr; gap: 30px; align-items: center; }
  .arch > * { opacity: 0; animation: rise .6s both; }
  .arch .col2 { animation-delay: .8s } .arch .col3 { animation-delay: 2.4s } .arch .col4 { animation-delay: 3.6s }
  .box { border: 1px solid var(--line); border-radius: 16px; padding: 18px 20px; background: var(--panel-strong); }
  .box h4 { margin: 0 0 8px; font-size: 16px; letter-spacing: .12em; text-transform: uppercase; color: var(--accent); }
  .box p { margin: 0; color: var(--muted); font-size: 20px; line-height: 1.45; }
  .agents-col { display: grid; gap: 10px; }
  .ag { display: flex; justify-content: space-between; align-items: center; gap: 12px; border: 1px solid var(--line); border-radius: 12px; padding: 14px 18px; background: rgba(4,24,17,.5); font-size: 22px; }
  .tag { font: 700 14px var(--mono); padding: 3px 8px; border-radius: 999px; border: 1px solid var(--line); color: var(--muted); white-space: nowrap; }
  .tag.g { color: #0a2b20; background: var(--accent); border-color: var(--accent); }
  .policy { background: var(--accent); color: #0a2b20; } .policy h4 { color: #0a2b20 } .policy p { color: #0a2b20 }
  .foot { margin-top: 40px; display: flex; gap: 14px; flex-wrap: wrap; opacity: 0; animation: rise .6s 4.6s both; }
  .chip { border: 1px solid var(--line); border-radius: 999px; padding: 10px 18px; font-size: 18px; color: var(--muted); }
</style>
<p class="eyebrow"><span class="dot-live"></span>Architecture</p>
<h2 class="section-title" style="margin-top:12px; font-size:3.4rem">Tools check, models <em>judge</em>, policy decides</h2>
<div class="arch">
  <div class="box"><h4>Claim</h4><p>Photo, collector, material, weight, place, time, destination. From the form or <code>POST /api/audit</code>.</p></div>
  <div class="agents-col col2">
    <div class="ag">Material <span class="tag g">Gemini vision</span></div>
    <div class="ag">Photo forensics <span class="tag">fingerprint · EXIF</span></div>
    <div class="ag">Weight <span><span class="tag g">Gemini vision</span> <span class="tag">load table</span></span></div>
    <div class="ag">Destination <span class="tag">facility registry</span></div>
    <div class="ag">Collector history <span class="tag">past claims</span></div>
  </div>
  <div class="box policy col3"><h4>Fixed policy</h4><p>Confident fail → reject.<br>Credible doubt → a person.<br>Clean sweep → approve.</p></div>
  <div class="box col4"><h4>Verdict</h4><p>Reasons plus a summary in English and Kiswahili, written by Gemini after the decision.</p></div>
</div>
<div class="foot">
  <span class="chip">Agents run in parallel, streamed as NDJSON</span>
  <span class="chip">Text written on a photo is ignored</span>
  <span class="chip">Next.js 16 · AI SDK · Vercel</span>
  <span class="chip">Neon Postgres: claims, photos, fingerprints</span>
</div>`;

const END = `
<div style="text-align:center; display:grid; justify-items:center; gap:22px">
  <p class="eyebrow"><span class="dot-live"></span>Kagua · Kiswahili for “inspect”</p>
  <h1 style="font-size:clamp(3rem,6vw,5.2rem); font-weight:300; letter-spacing:-.04em; max-width:15em; margin:0">Every recycling claim, inspected before a shilling is <em>paid</em>.</h1>
  <p style="font:500 22px var(--sans); color:var(--fg); margin:10px 0 0">kagua-eight.vercel.app</p>
  <p style="font:15px var(--mono); color:var(--muted); margin:0">github.com/LelG20/Kagua · sample data · photos from Wikimedia Commons</p>
</div>`;

try {
  // 1. Hook: a claim that is burnt, not recycled.
  scene('1 hook');
  await page.goto(`${BASE}/audit?case=cement-kiln`);
  await label(DEMO_LABEL);
  await moveTo(560, 420, 10);
  await page.getByRole('heading', { name: /^Verdict/ }).waitFor({ timeout: 90_000 });
  await wait(2500);
  await scrollToEl('[aria-label="Destination"]', 140, 1600);
  await moveToEl(page.getByLabel('Destination', { exact: true }));
  await wait(3500);
  await scrollToEl('.verdict', 220, 1400);
  await wait(3500);

  // 2. The problem.
  scene('2 problem');
  await page.goto(`${BASE}/`);
  await label('');
  await moveTo(1100, 380, 40);
  await wait(7000);
  await scrollToEl('.essence', 260, 1800);
  await moveTo(900, 470, 40);
  await wait(10500);

  // 3. Five specialists.
  scene('3 specialists');
  await scrollToEl('.showcase', 140, 1600);
  await moveTo(500, 450, 30);
  await scrollToEl('.panel-stack', 120, 1200);
  // Each card stays lit for as long as its sentence takes to say.
  const dwell = [2700, 5000, 7300, 2400, 3800];
  const cards = await page.locator('.stack li').all();
  for (const [i, card] of cards.entries()) { await moveToEl(card, 14); scene(`3.${i + 1} card`); await wait(dwell[i]); }
  await moveTo(1450, 300, 20);
  await wait(2200);

  // 4. Architecture.
  scene('4 architecture');
  await slide(ARCH);
  await moveTo(1400, 780, 30);
  await wait(25500);

  // 5. A live claim from the form.
  scene('5 live');
  await page.goto(`${BASE}/audit`);
  await label('Live run · Gemini 3.5 Flash-Lite');
  await moveToEl(page.locator('.dropzone'), 25);
  await page.getByLabel('Photo', { exact: true }).setInputFiles('data/photos/carton-bales.jpg');
  await wait(1200);
  const typeInto = async (name, value) => {
    const f = page.getByLabel(name, { exact: true });
    await moveToEl(f, 12); await f.click(); await f.fill(''); await f.pressSequentially(value, { delay: 55 });
  };
  await typeInto('Collector ID', 'sample-wanjiru');
  await moveToEl(page.getByLabel('Material', { exact: true }), 12);
  await page.getByLabel('Material', { exact: true }).selectOption('carton');
  await typeInto('Weight (kg)', '2000');
  await typeInto('Latitude', '-1.3086');
  await typeInto('Longitude', '36.8507');
  await moveToEl(page.getByLabel('Destination', { exact: true }), 12);
  await page.getByLabel('Destination', { exact: true }).selectOption('rec-industrial-area');
  await wait(900);
  const submit = page.getByRole('button', { name: /Audit this claim/ });
  await moveToEl(submit, 15);
  const claimEvent = page.waitForResponse((r) => r.url().endsWith('/api/audit')).then((r) => r.text()).catch(() => '');
  const started = Date.now();
  await submit.click();
  await page.getByRole('heading', { name: /^Verdict/ }).waitFor({ timeout: 120_000 });
  console.log(`live audit took ${((Date.now() - started) / 1000).toFixed(1)} s`);
  const claimLine = (await claimEvent).split('\n').find((l) => l.includes('"claim"'));
  if (claimLine) console.log('live claim id:', JSON.parse(claimLine).claimId);
  await wait(2000);
  await scrollToEl('.verdict', 260, 1400);
  await moveToEl(page.locator('.verdict h2'), 20);
  await wait(6000);

  // 6. Fraud, and people in the loop.
  scene('6 fraud and review');
  await page.goto(`${BASE}/audit?case=inflated-weight`);
  await label(DEMO_LABEL);
  await page.getByRole('heading', { name: /^Verdict/ }).waitFor({ timeout: 90_000 });
  await scrollToEl('[aria-label="Weight"]', 160, 1300);
  await moveToEl(page.getByLabel('Weight', { exact: true }), 20);
  await wait(5500);
  await page.goto(`${BASE}/review`);
  await label('Sample data');
  await moveTo(900, 420, 30);
  await wait(2500);
  await scrollTo(380, 2200);
  await wait(4500);

  // 7. Evidence.
  scene('7 evidence');
  await page.goto(`${BASE}/`);
  await label('');
  await scrollToEl('.evidence-band', 40, 10);
  await wait(600);
  await moveTo(400, 500, 30);
  await wait(9000);
  await page.goto(`${BASE}/producer`);
  await label('Sample data');
  await moveTo(700, 380, 30);
  await wait(7000);

  // 8. Close.
  scene('8 close');
  await page.goto(`${BASE}/docs`);
  await label('');
  await moveTo(800, 400, 30);
  await scrollTo(260, 2000);
  await wait(3000);
  await page.goto(`${BASE}/`);
  await slide(END);
  await moveTo(W - 120, H - 120, 30);
  await wait(8000);
  scene('end');
} finally {
  await cdp.send('Page.stopScreencast').catch(() => {});
  await context.close();
  await browser.close();
  // Each frame is shown until the next one arrives (the screencast only sends frames when pixels change).
  const end = Date.now() / 1000;
  const list = frames.map((f, i) => `file '${f.file.split('/').pop()}'\nduration ${(((frames[i + 1]?.t ?? end) - f.t)).toFixed(4)}`);
  writeFileSync(`${FRAMES}/list.txt`, `${list.join('\n')}\nfile '${frames.at(-1).file.split('/').pop()}'\n`);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', `${FRAMES}/list.txt`,
    '-vf', 'fps=30,scale=1920:1080:flags=lanczos,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', `${OUT}/capture.mp4`]);
  const t0 = frames[0].t;
  writeFileSync(`${OUT}/scenes.json`, JSON.stringify(scenes.map((sc) => ({ name: sc.name, at: +(sc.epoch - t0).toFixed(1) })), null, 2));
  console.log(`${frames.length} frames, ${(end - t0).toFixed(1)} s`);
}
