/// <reference types="bun" />
import { expect, test } from 'bun:test';
import { BALANCE_FORMULA, guideTopics, listText, matches, queryWords, referenceGroups } from './guide-data';
import { DATE_LABELS, FIELD_LABELS, ISSUERS, fieldSources } from './parser';

test('the Guide search: every word typed, in any order and case, inside words too; an empty query shows everything', () => {
  expect(queryWords('  Due  DATE ')).toEqual(['due', 'date']);
  expect(queryWords('')).toEqual([]);
  const texts = ['Payment Due Date', 'The day the payment must arrive', undefined];
  expect(matches(queryWords('date payment'), texts)).toBe(true);
  expect(matches(queryWords('arriv'), texts)).toBe(true);
  expect(matches(queryWords('date interest'), texts)).toBe(false);
  expect(matches([], texts)).toBe(true);
});

test('listText joins with commas and "and"', () => {
  expect(listText([])).toBe('');
  expect(listText(['A'])).toBe('A');
  expect(listText(['A', 'B'])).toBe('A and B');
  expect(listText(['A', 'B', 'C'])).toBe('A, B and C');
});

test('the topics: unique ids, every one with a title and a body, the issuers named from the parser table', () => {
  const topics = guideTopics();
  expect(topics.length).toBeGreaterThanOrEqual(8);
  expect(topics.length).toBeLessThanOrEqual(15);
  expect(new Set(topics.map(t => t.id)).size).toBe(topics.length);
  for (const t of topics) { expect(t.title).not.toBe(''); expect(t.body.length).toBeGreaterThan(0); }
  const issuers = topics.find(t => t.id === 'issuers')!.body.join(' ');
  for (const i of ISSUERS) expect(issuers).toContain(i.bank);
  expect(topics.find(t => t.id === 'check')!.body[0]).toContain(BALANCE_FORMULA);
});

test('the field reference is generated: every date, every amount with one line per issuer, every issuer', () => {
  const [dates, amounts, issuers] = referenceGroups();
  expect(dates.entries.map(e => e.name)).toEqual(Object.values(DATE_LABELS));
  expect(amounts.entries.map(e => e.name)).toEqual(Object.values(FIELD_LABELS));
  for (const e of [...dates.entries, ...amounts.entries]) expect(e.about).not.toBe('');
  for (const e of amounts.entries) expect(e.sources.length).toBe(ISSUERS.length);
  expect(issuers.entries.map(e => e.name)).toEqual(ISSUERS.map(i => i.bank));
});

test('the source lines follow the parser: optional parts, a constant note, the Statement Balance fallback', () => {
  const purchases = referenceGroups()[1].entries.find(e => e.key === 'purchases')!.sources;
  const chase = fieldSources('purchases').find(s => s.bank === 'Chase')!;
  expect(chase.parts!.some(p => p.optional)).toBe(true);
  expect(purchases.find(l => l.startsWith('Chase:'))).toContain('(if printed)');
  const appleFees = fieldSources('fees').find(s => s.bank === 'Apple')!.parts!;
  expect(appleFees[0].note).toBeTruthy();
  expect(referenceGroups()[1].entries.find(e => e.key === 'fees')!.sources.find(l => l.startsWith('Apple:'))).toBe(`Apple: ${appleFees[0].note}`);
  // only Apple reads its own Statement Balance; every other issuer's is the New Balance
  const own = fieldSources('statementBalance').filter(s => s.parts).map(s => s.bank);
  expect(own).toEqual(['Apple']);
  expect(referenceGroups()[1].entries.find(e => e.key === 'statementBalance')!.sources.find(l => l.startsWith('Chase:'))).toBe('Chase: same as the New Balance');
});
