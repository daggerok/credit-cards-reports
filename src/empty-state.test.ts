/// <reference types="bun" />
import { expect, test } from 'bun:test';
import { emptyStateText } from './empty-state';
import { ISSUERS } from './parser';

test('the empty state names every issuer the parser knows, says how to load and what happens to the files', () => {
  const t = emptyStateText();
  expect(t.title).toContain('Drop');
  expect(t.title).toContain('click');
  for (const i of ISSUERS) expect(t.issuers).toContain(i.bank);
  expect(t.privacy).toContain('nothing is uploaded');
  expect(t.privacy).toContain('until you press Clear');
  // the old text said nothing is kept after a reload, but the files are kept (store.ts) until Clear
  expect(t.privacy).not.toContain('after a reload');
});
