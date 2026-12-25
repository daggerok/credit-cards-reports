/// <reference lib="esnext" />
// The list of loaded files: every statement is in it exactly once, under a name of its own, however the files are
// called. The page (main.tsx) reads the PDFs and draws the list, the rules are here.
import type { Statement } from './parser';
import type { SavedFile } from './store';

export type Entry = { name: string; status: 'parsing' | 'done' | 'error'; text: string; statement?: Statement; error?: string };

/** What a read file did to the list; `renamed` = an entry that is gone and the one that took its place. */
export type Settled = { entries: Entry[]; repeated: boolean; renamed?: { from: string; to: string } };

/**
 * The same statement loaded twice: one bank, card, last 4 digits and closing date. Without the digits (Apple Card prints
 * none) or without the closing date two different cards look alike, so only the same text counts.
 */
export function sameStatement(a: Statement, b: Statement, textA: string, textB: string): boolean {
  if (textA === textB) return true;
  return !!a.last4 && !!a.closingDate
    && a.issuer === b.issuer && a.card === b.card && a.last4 === b.last4 && a.closingDate === b.closingDate;
}

/** "statement.pdf" -> "statement #2.pdf" (then #3, ...) while the name is taken. */
export function uniqueName(name: string, taken: ReadonlySet<string>): string {
  if (!taken.has(name)) return name;
  const dot = name.lastIndexOf('.');
  const [stem, ext] = dot > 0 ? [name.slice(0, dot), name.slice(dot)] : [name, ''];
  let n = 2;
  while (taken.has(`${stem} #${n}${ext}`)) n += 1;
  return `${stem} #${n}${ext}`;
}

/**
 * A place in the list for every picked file, under a free name: files of one name may be different cards. A file that
 * failed before is dropped when one of its name is loaded again.
 */
export function addFiles(entries: Entry[], names: string[]): { entries: Entry[]; slots: Entry[] } {
  const kept = entries.filter(e => !(e.status === 'error' && names.includes(e.name)));
  const taken = new Set(kept.map(e => e.name));
  const slots = names.map((picked): Entry => {
    const name = uniqueName(picked, taken);
    taken.add(name);
    return { name, status: 'parsing', text: '' };
  });
  return { entries: [...kept, ...slots], slots };
}

const named = (entry: Entry, name: string): Entry => ({ ...entry, name, ...(entry.statement ? { statement: { ...entry.statement, fileName: name } } : {}) });

/**
 * Puts a read file into its place. When its statement is in the list already, one entry stays: the place and the name of
 * the earlier one with what the later file says. A place that is gone (Clear was pressed meanwhile) changes nothing.
 */
export function settle(entries: Entry[], slot: Entry, read: Entry): Settled {
  const at = entries.indexOf(slot);
  if (at < 0) return { entries, repeated: false };
  const entry = named(read, slot.name);
  const next = entries.with(at, entry);
  const { statement } = entry;
  const twin = statement ? next.findIndex((e, i) => i !== at && !!e.statement && sameStatement(e.statement, statement, e.text, entry.text)) : -1;
  if (twin < 0) return { entries: next, repeated: false };
  const first = Math.min(at, twin);
  const last = Math.max(at, twin);
  const to = next[first].name;
  const from = next[last].name;
  return { entries: next.with(first, named(next[last], to)).toSpliced(last, 1), repeated: true, renamed: { from, to } };
}

/** The files of the last visit: a list saved with a statement in it twice comes back with it once. */
export const withoutRepeats = (entries: Entry[]): Entry[] =>
  entries.reduce<Entry[]>((list, e) => settle([...list, e], e, e).entries, []);

const files = (n: number): string => `${n} file${n === 1 ? '' : 's'}`;

/** The status line after a load: `read` is every picked file, `repeated` how many of them were in the list already. */
export function loadStatus(read: Entry[], repeated: number): string {
  const once = withoutRepeats(read);
  const unverified = once.filter(e => e.statement?.verification.status === 'UNVERIFIED').length;
  const failed = once.filter(e => !e.statement).length;
  return [
    `${files(read.length)} read`,
    ...(repeated ? [`${repeated} already loaded, counted once`] : []),
    ...(unverified ? [`${unverified} unverified`] : []),
    ...(failed ? [`${failed} not recognized`] : []),
  ].join(', ');
}

/**
 * Another tab changed the saved list from `before` to `after`: the same change here, so that this tab never writes back
 * a list without the files loaded there. Files are told apart by their text; `entries` itself = nothing to change.
 */
export function applySaved(entries: Entry[], before: SavedFile[], after: SavedFile[], parse: (name: string, text: string) => Entry): Entry[] {
  const was = new Set(before.map(f => f.text));
  const now = new Set(after.map(f => f.text));
  const gone = (e: Entry) => was.has(e.text) && !now.has(e.text);
  let list = entries.some(gone) ? entries.filter(e => !gone(e)) : entries;
  for (const f of after) {
    if (was.has(f.text) || list.some(e => e.text === f.text)) continue;
    const entry = parse(uniqueName(f.name, new Set(list.map(e => e.name))), f.text);
    list = settle([...list, entry], entry, entry).entries;
  }
  return list;
}
