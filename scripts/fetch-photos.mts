// Downloads the sample photos from Wikimedia Commons (open licences only) and records credits.
// Run: NODE_USE_ENV_PROXY=1 npx tsx scripts/fetch-photos.mts
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const ALLOWED = /^(CC0|Public domain|CC BY(-SA)? [0-9.]+)$/;
// local file name -> Commons title
export const PHOTOS: Record<string, string> = {
  'cans-sacks.jpg': 'File:Bagged plastic bottles in Seme.jpg',
  'pet-bag-2.jpg': 'File:Empty recyclable beverage containers in plastic bag.jpg',
  'pet-bodaboda.jpg': 'File:Bodaboda transporting empty bottles.jpg',
  'pet-bales.jpg': 'File:Bales of PET bottles.jpg',
  'pet-sorting.jpg': 'File:DFC 4507 A worker sorting recyclable plastic bottles into large collection sacks along a quiet urban street.jpg',
  'hdpe-bales.jpg': 'File:HDPE Jerry Can Bales.jpg',
  'carton-bales.jpg': 'File:Laborers unloading bales of scrap cardboard from truck Khulna.jpg',
  'metal-scrap.jpg': 'File:Seattle - metal piled up for recycling at Terminal 105.jpg',
  'not-waste-cat.jpg': 'File:Tabby cat with blue eyes-3336579.jpg',
};

const UA = { 'user-agent': 'kagua-hackathon-builder/0.1 (open-source demo)' };
const strip = (s = '') => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const CREDITS = 'data/photos/credits.json';
const credits: Record<string, object> = existsSync(CREDITS) ? JSON.parse(readFileSync(CREDITS, 'utf8')) : {};

// Commons rate-limits bursts: retry politely.
async function get(url: string): Promise<Response> {
  for (let i = 0; ; i++) {
    const res = await fetch(url, { headers: UA });
    if (res.ok && !/html/.test(res.headers.get('content-type') ?? '')) return res;
    if (i === 5) throw new Error(`${url}: HTTP ${res.status}`);
    await new Promise((r) => setTimeout(r, 5000 * (i + 1)));
  }
}

for (const [file, title] of Object.entries(PHOTOS)) {
  if (credits[file] && existsSync(`data/photos/${file}`)) continue;
  const api = `https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=1280&titles=${encodeURIComponent(title)}`;
  const page: any = Object.values((await (await get(api)).json()).query.pages)[0];
  if (!page.imageinfo) throw new Error(`${title}: not found on Commons`);
  const ii = page.imageinfo[0], m = ii.extmetadata;
  const licence = strip(m.LicenseShortName?.value);
  if (!ALLOWED.test(licence)) throw new Error(`${title}: licence "${licence}" not allowed`);
  const img = Buffer.from(await (await get(ii.thumburl)).arrayBuffer());
  // Re-encode: strips any original EXIF so test cases control metadata explicitly.
  writeFileSync(`data/photos/${file}`, await sharp(img).rotate().resize({ width: 1280, withoutEnlargement: true }).jpeg({ quality: 80 }).toBuffer());
  credits[file] = { title: title.slice(5), author: strip(m.Artist?.value) || 'Unknown', licence, licenceUrl: m.LicenseUrl?.value ?? null, source: ii.descriptionurl };
  writeFileSync(CREDITS, JSON.stringify(credits, null, 2) + '\n');
  console.log('ok', file, licence);
  await new Promise((r) => setTimeout(r, 3000));
}
