/// <reference types="bun" />
import { expect, test } from 'bun:test';
import { trapIndex } from './focus';

test('Tab stays inside the window: the last control goes to the first, Shift+Tab back, an outside focus comes in', () => {
  expect(trapIndex(3, 2, false)).toBe(0);
  expect(trapIndex(3, 0, true)).toBe(2);
  expect(trapIndex(3, 1, false)).toBeNull();
  expect(trapIndex(3, 1, true)).toBeNull();
  expect(trapIndex(3, -1, false)).toBe(0);
  expect(trapIndex(3, -1, true)).toBe(2);
  expect(trapIndex(0, -1, false)).toBeNull();
});
