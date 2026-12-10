// Regenerates CREDITS.md from data/photos/credits.json and derived/derivatives.json.
import { readFileSync, writeFileSync } from 'node:fs';

const credits = JSON.parse(readFileSync('data/photos/credits.json', 'utf8'));
const derived = JSON.parse(readFileSync('data/photos/derived/derivatives.json', 'utf8'));
const lines = [
  '# Credits', '',
  'All photos are from [Wikimedia Commons](https://commons.wikimedia.org) under open licences. They were resized and re-saved as JPEG (removing their original metadata).',
  'They are used as **sample data** only: they do not show Kenyan collection claims, and the collectors, weights and destinations attached to them in Kagua are invented.', '',
  '| File | Title | Author | Licence | Source |', '|---|---|---|---|---|',
  ...Object.entries(credits).map(([f, c]: [string, any]) =>
    `| \`${f}\` | ${c.title} | ${c.author} | ${c.licenceUrl ? `[${c.licence}](${c.licenceUrl})` : c.licence} | [Commons](${c.source}) |`),
  ...Object.entries(credits).filter(([, c]: [string, any]) => c.note).flatMap(([f, c]: [string, any]) => ['', `**Note on \`${f}\`:** ${c.note}`]),
  '', '## Derivatives made for test cases', '',
  'These modified copies are released under the same licence as their original.', '',
  '| File | Made from | Change |', '|---|---|---|',
  ...Object.entries(derived).map(([f, d]: [string, any]) => `| \`derived/${f}\` | \`${d.from}\` | ${d.change} |`),
  '', '## Software', '',
  'Built with Next.js, the Vercel AI SDK, Neon serverless Postgres, sharp and exifr (see `package.json` for versions and their licences).', '',
];
writeFileSync('CREDITS.md', lines.join('\n'));
