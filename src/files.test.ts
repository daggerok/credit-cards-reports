/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import { addFiles, applySaved, loadStatus, settle, uniqueName, withoutRepeats, type Entry } from './files';
import { buildIcs, reminderFor } from './calendar';
import { FIXTURES } from './fixtures';
import { parseStatement } from './parser';
import { dueTotal } from './report';

const TODAY = '2026-10-20';
const read = (name: string, text: string): Entry => ({ name, status: 'done', text, statement: parseStatement(name, text) });
const failed = (name: string, text = ''): Entry => ({ name, status: 'error', text, error: 'Could not read the PDF' });

/** One load of the page: the places first, then the files in the order pdf.js finishes them. */
function load(entries: Entry[], picked: Entry[], order = picked.map((_, i) => i)) {
  const added = addFiles(entries, picked.map(e => e.name));
  let list = added.entries;
  const outcomes = order.map(i => {
    const outcome = settle(list, added.slots[i], picked[i]);
    list = outcome.entries;
    return outcome;
  });
  return { list, repeated: outcomes.filter(o => o.repeated).length, renamed: outcomes.flatMap(o => o.renamed ?? []) };
}
const names = (list: Entry[]) => list.map(e => e.name);
const issuers = (list: Entry[]) => list.map(e => e.statement?.issuer);
const statements = (list: Entry[]) => list.flatMap(e => e.statement ?? []);

const chase = read('statement.pdf', FIXTURES.chase);
const capitalOne = read('statement.pdf', FIXTURES.capitalOne);

describe('different statements with one file name', () => {
  test('in one load, whichever is read first: both cards, each once', () => {
    for (const order of [[0, 1], [1, 0]]) {
      const { list, repeated } = load([], [chase, capitalOne], order);
      expect(names(list)).toEqual(['statement.pdf', 'statement #2.pdf']);
      expect(issuers(list)).toEqual(['chase', 'capital-one']);
      expect(statements(list).map(s => s.fileName)).toEqual(names(list));
      expect(repeated).toBe(0);
    }
  });

  test('in two loads: the second does not replace the first', () => {
    const { list } = load(load([], [chase]).list, [capitalOne]);
    expect(issuers(list)).toEqual(['chase', 'capital-one']);
  });

  test('two months of one card are two statements', () => {
    const next = read('statement.pdf', FIXTURES.chase.replace('09/05/26 - 10/04/26', '10/05/26 - 11/04/26'));
    expect(load([], [chase, next]).list).toHaveLength(2);
  });

  test('cards with no digits on the statement are told apart by the text', () => {
    const apple = read('statement.pdf', FIXTURES.apple);
    const other = read('statement.pdf', `${FIXTURES.apple}\nDemo`);
    expect(apple.statement?.last4).toBe('');
    expect(load([], [apple, other]).list).toHaveLength(2);
    expect(load([], [apple, apple]).list).toHaveLength(1);
  });
});

describe('one statement loaded twice', () => {
  test('x.pdf and x (1).pdf, whichever is read first: one entry, the total and the event once', () => {
    for (const order of [[0, 1], [1, 0]]) {
      const { list, repeated, renamed } = load([], [read('x.pdf', FIXTURES.chase), read('x (1).pdf', FIXTURES.chase)], order);
      expect(names(list)).toEqual(['x.pdf']);
      expect(repeated).toBe(1);
      expect(renamed).toEqual([{ from: 'x (1).pdf', to: 'x.pdf' }]);
      expect(dueTotal(statements(list), 'statementBalance', TODAY)).toEqual({ cents: 16400, unknown: 0 });
      const ics = buildIcs(statements(list).flatMap(s => reminderFor(s, 'balance') ?? []), new Date('2026-10-20T00:00:00Z'));
      expect(ics.match(/^UID:/gm)).toHaveLength(1);
    }
  });

  test('the same file again keeps its name and place and takes the new text', () => {
    const before = load([], [chase, capitalOne]).list;
    const { list } = load(before, [read('statement.pdf', `${FIXTURES.chase}\nDemo`)]);
    expect(names(list)).toEqual(names(before));
    expect(list[0].text).toEndWith('Demo');
    expect(list[0].statement?.fileName).toBe('statement.pdf');
  });

  test('a list saved with the statement twice comes back with it once', () => {
    const list = withoutRepeats([read('x (1).pdf', FIXTURES.chase), read('y.pdf', FIXTURES.capitalOne), read('x.pdf', FIXTURES.chase), failed('z.pdf', 'Demo')]);
    expect(names(list)).toEqual(['x (1).pdf', 'y.pdf', 'z.pdf']);
  });
});

describe('files that failed', () => {
  test('a file of the same name loaded later takes the place of the failed one', () => {
    const { list } = load([failed('statement.pdf'), read('y.pdf', FIXTURES.capitalOne)], [chase]);
    expect(names(list)).toEqual(['y.pdf', 'statement.pdf']);
    expect(list.every(e => e.status === 'done')).toBe(true);
  });

  test('a failed file never removes a statement, and two failed ones both stay', () => {
    expect(load([chase], [failed('statement.pdf')]).list.map(e => e.status)).toEqual(['done', 'error']);
    expect(load([], [failed('statement.pdf'), failed('statement.pdf')]).list).toHaveLength(2);
  });
});

test('Clear while a file is read: it does not come back, not even into a new place of the same name', () => {
  const old = addFiles([], ['statement.pdf']);
  const fresh = addFiles([], ['statement.pdf']);
  expect(settle([], old.slots[0], chase).entries).toEqual([]);
  expect(settle(fresh.entries, old.slots[0], chase).entries).toEqual(fresh.entries);
});

test('a free name', () => {
  expect(uniqueName('a.pdf', new Set())).toBe('a.pdf');
  expect(uniqueName('a.pdf', new Set(['a.pdf', 'a #2.pdf']))).toBe('a #3.pdf');
  expect(uniqueName('a', new Set(['a']))).toBe('a #2');
});

test('the status line', () => {
  expect(loadStatus([chase], 0)).toBe('1 file read');
  expect(loadStatus([chase, capitalOne], 0)).toBe('2 files read');
  const bad = read('bad.pdf', FIXTURES.chase.replace('Fees Charged  $0.00', 'Fees Charged  $9.00'));
  expect(loadStatus([bad, bad, failed('z.pdf')], 1)).toBe('3 files read, 1 already loaded, counted once, 1 unverified, 1 not recognized');
});

describe('the list changed in another tab', () => {
  const parse = (name: string, text: string) => read(name, text);
  const saved = (...list: Entry[]) => list.map(e => ({ name: e.name, text: e.text }));
  const other = { ...capitalOne, name: 'other.pdf' };

  test('a file loaded there appears here, what is being read here stays', () => {
    const reading: Entry = { name: 'other.pdf', status: 'parsing', text: '' };
    const list = applySaved([chase, reading], saved(chase), saved(chase, other), parse);
    expect(names(list)).toEqual(['statement.pdf', 'other.pdf', 'other #2.pdf']);
    expect(list[1]).toBe(reading);
  });

  test('a file cleared there is gone here, one that was never saved stays', () => {
    const broken = failed('broken.pdf');
    expect(applySaved([chase, broken], saved(chase), [], parse)).toEqual([broken]);
  });

  test('nothing new: the same list, so nothing is written back', () => {
    const list = [chase];
    expect(applySaved(list, [], saved(chase), parse)).toBe(list);
  });
});
