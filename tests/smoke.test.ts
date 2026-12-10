import { expect, test } from 'vitest';
import { TEXT_MODEL, VISION_MODEL } from '@/lib/models';

test('models are Google Gemini models', () => {
  expect(VISION_MODEL).toMatchObject({ provider: expect.stringMatching(/^google/), modelId: 'gemini-3.5-flash-lite' });
  expect(TEXT_MODEL).toMatchObject({ provider: expect.stringMatching(/^google/), modelId: 'gemini-3.5-flash-lite' });
});
