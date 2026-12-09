/// <reference types="bun" />
import { expect, test } from 'bun:test';
import { BALANCE_FORMULA, COLUMN_KEYS, entryFor, entryTexts, fold, guideTopics, listText, matches, queryWords, referenceGroups, topicTexts } from './guide-data';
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
  const [dates, amounts, , issuers] = referenceGroups();
  expect(dates.entries.map(e => e.name)).toEqual(Object.values(DATE_LABELS));
  expect(amounts.entries.map(e => e.name)).toEqual(Object.values(FIELD_LABELS));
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

// Every field and column the Guide lists says more than its name, in English and in Russian (owner 2026-12-09), so a new
// one cannot come back without an explanation
const words = (t: string) => t.trim().split(/\s+/).length;
const listed = () => referenceGroups().filter(g => g.id !== 'issuers').flatMap(g => g.entries);

test('every date, amount and table column has a real explanation in English and in Russian', () => {
  expect(listed().length).toBe(Object.keys(DATE_LABELS).length + Object.keys(FIELD_LABELS).length + COLUMN_KEYS.length);
  const weak = listed().filter(e =>
    words(e.about) < 6 || words(e.aboutRu) < 6
    || [e.name, e.nameRu].some(n => n.trim().toLowerCase() === e.about.trim().toLowerCase())
    || e.about === e.aboutRu || !/[а-яё]/i.test(e.aboutRu) || !/[а-яё]/i.test(e.nameRu)).map(e => e.key);
  expect(weak).toEqual([]);
});

test('every topic has a Russian twin with a title and as many paragraphs as the English one', () => {
  for (const t of guideTopics()) {
    expect(t.titleRu).not.toBe('');
    expect(t.bodyRu.length).toBe(t.body.length);
    expect(/[а-яё]/i.test(t.titleRu + t.bodyRu.join(''))).toBe(true);
  }
});

test('the search reads both languages whatever the query is in, case and ё = е', () => {
  expect(fold('ЁЖ Ёлка')).toBe('еж елка');
  const hits = (q: string) => referenceGroups().flatMap(g => g.entries.filter(e => matches(queryWords(q), entryTexts(g, e))).map(e => e.key));
  // English words find the entry whose Russian text is the same thing, Russian words find the English one
  expect(hits('minimum payment')).toContain('minimumPayment');
  expect(hits('минимальный платёж')).toContain('minimumPayment');
  expect(hits('МИНИМАЛЬНЫЙ ПЛАТЕЖ')).toContain('minimumPayment');
  expect(hits('Срок платежа')).toContain('dueDate');
  expect(hits('due date')).toContain('dueDate');
  expect(hits('штрафа late fee')).toContain('minimumPayment');
  expect(hits('нет-такого-слова')).toEqual([]);
  const topics = (q: string) => guideTopics().filter(t => matches(queryWords(q), topicTexts(t))).map(t => t.id);
  expect(topics('календаре напоминания')).toContain('calendar');
  expect(topics('calendar reminders')).toContain('calendar');
  expect(topics('Тема')).toContain('theme');
});

test('entryFor finds a field, a date and a column and throws on a stranger', () => {
  expect(entryFor('dueDate').name).toBe(DATE_LABELS.dueDate);
  expect(entryFor('previousBalance').name).toBe(FIELD_LABELS.previousBalance);
  expect(entryFor('usedFor').name).toBe('Used for');
  expect(() => entryFor('nope' as never)).toThrow();
});
