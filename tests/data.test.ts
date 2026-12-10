import { existsSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { DEMO_CASES, EVAL_CASES } from '@/data/demo-cases';
import { getFacility } from '@/lib/tools/facilities';

const credits = JSON.parse(readFileSync('data/photos/credits.json', 'utf8')) as Record<string, { licence: string; source: string }>;
const ALLOWED = /^(CC0|Public domain|CC BY(-SA)? [0-9.]+)$/;

test('six demo cases with unique ids', () => {
  expect(DEMO_CASES.map((c) => c.id)).toEqual(['genuine', 'reused-photo', 'edited-photo', 'inflated-weight', 'cement-kiln', 'backdated-spike']);
  expect(new Set([...DEMO_CASES, ...EVAL_CASES].map((c) => c.id)).size).toBe(DEMO_CASES.length + EVAL_CASES.length);
});

test.each([...DEMO_CASES, ...EVAL_CASES].map((c) => [c.id, c] as const))('%s has a photo and a credited source', (_, c) => {
  expect(existsSync(`data/photos/${c.photoFile}`)).toBe(true);
  const original = c.photoFile.startsWith('derived/') ? null : c.photoFile;
  if (original) expect(credits[original]).toBeDefined();
});

test.each([...DEMO_CASES, ...EVAL_CASES].filter((c) => c.id !== 'unregistered-facility').map((c) => [c.id, c] as const))(
  '%s points at a known facility', (_, c) => expect(getFacility(c.input.destinationFacilityId)).toBeDefined());

test('every credited photo has an open licence', () => {
  for (const [file, c] of Object.entries(credits)) {
    expect(c.licence, file).toMatch(ALLOWED);
    expect(c.source, file).toMatch(/^https:\/\/commons\.wikimedia\.org\//);
  }
});

test('every derived photo names its original in credits', () => {
  const derived = JSON.parse(readFileSync('data/photos/derived/derivatives.json', 'utf8')) as Record<string, { from: string; change: string }>;
  for (const c of [...DEMO_CASES, ...EVAL_CASES].filter((c) => c.photoFile.startsWith('derived/'))) {
    const d = derived[c.photoFile.slice('derived/'.length)];
    expect(d, c.photoFile).toBeDefined();
    expect(credits[d.from]).toBeDefined();
  }
});
