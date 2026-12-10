import { expect, test } from 'vitest';
import { TEXT_MODEL, VISION_MODEL } from '@/lib/models';

test('models are gateway model strings', () => {
  expect(VISION_MODEL).toContain('/');
  expect(TEXT_MODEL).toContain('/');
});
