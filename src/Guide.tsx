/// <reference lib="esnext" />
// The Guide window (pattern in-app-guide, React version of fundamentals src/ui/Guide.tsx): "How it works", then the
// field reference with the statement labels every issuer reads and the table columns, both found by one search field in
// English and in Russian (ё = е). A full screen window of Zoom.tsx (✕, a press on the dim page and Esc close it, Tab stays
// inside, the focus goes back to what opened it); topics and entries flow in columns of about 26rem, none split. A jump from
// a table head or a field label (HelpMark.tsx, the ⓘ) types its name, scrolls to its entry and marks it for a moment.
// The texts and the reference come from guide-data.ts (generated from parser.ts); this file only draws them
import * as React from 'react';
import { useEffect, useRef, useState } from 'react';
import { entryTexts, guideTopics, matches, queryWords, referenceGroups, topicTexts } from './guide-data';
import { markTarget, setGuideQuery, spendTarget, useGuideState } from './guide-state';
import { Zoom } from './Zoom';

const MUTED = 'text-slate-500 dark:text-slate-400';
const MARK_MS = 2200;
// as many columns as fit, each at least ~26rem; an entry or a topic stays whole in one column
const FLOW = 'columns-1 gap-x-10 md:columns-[26rem]';

export function Guide({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { query, target, jump } = useGuideState();
  const words = queryWords(query);
  const topics = guideTopics().filter(g => matches(words, topicTexts(g)));
  const found = referenceGroups()
    .map(g => ({ ...g, entries: g.entries.filter(e => matches(words, entryTexts(g, e))) }))
    .filter(g => g.entries.length);
  const shownKeys = found.flatMap(g => g.entries.map(e => e.key));
  // a jump: scroll its entry into view and mark it for a moment (no smooth scroll when the system asks for less motion).
  // The target is used once: a search typed later and cleared again does not jump back to it
  const [marked, setMarked] = useState<string | null>(null);
  const body = useRef<HTMLDivElement>(null);
  const unmark = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const toMark = open ? markTarget(shownKeys, target) : null;
  useEffect(() => {
    if (!toMark) return undefined;
    let frame = 0;
    let tries = 0;
    // the window draws its body a moment after it opens: look again on the next frames until the entry is there
    const go = () => {
      const el = body.current?.querySelector<HTMLElement>(`[data-guide-field="${toMark}"]`);
      if (!el && ++tries < 20) { frame = requestAnimationFrame(go); return; }
      const reduced = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      el?.scrollIntoView?.({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
      setMarked(toMark);
      clearTimeout(unmark.current);
      unmark.current = setTimeout(() => setMarked(null), MARK_MS);
      spendTarget(toMark);
    };
    frame = requestAnimationFrame(go);
    return () => cancelAnimationFrame(frame);
  }, [toMark, jump]);
  useEffect(() => () => clearTimeout(unmark.current), []);
  const search = (
    <input type="search" value={query} onChange={e => setGuideQuery(e.target.value)} placeholder="Search (English or Russian)…" aria-label="Search topics and fields"
      autoComplete="off" spellCheck={false} data-guide-search
      className="w-full sm:w-80 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 outline-none focus:border-blue-500 transition" />
  );
  return (
    <Zoom open={open} title="Guide" onClose={onClose} tools={search}>
      <div ref={body} className="flex flex-col gap-6 text-sm leading-6" data-guide>
        {topics.length > 0 && (
          <section className="flex flex-col gap-4" aria-labelledby="guide-how">
            <h3 id="guide-how" className="text-base font-semibold">How it works <span className={`font-normal ${MUTED}`}>/ Как это работает</span></h3>
            <div className={FLOW}>
              {topics.map(g => (
                <article key={g.id} className="mb-5 flex break-inside-avoid flex-col gap-1.5" data-guide-topic={g.id}>
                  <h4 className="font-semibold">{g.title} <span className={`font-normal ${MUTED}`}>/ {g.titleRu}</span></h4>
                  {g.body.map((p, i) => <p key={i} className="text-slate-700 dark:text-slate-300">{p}</p>)}
                  {g.bodyRu.map((p, i) => <p key={i} className={MUTED} lang="ru">{p}</p>)}
                </article>
              ))}
            </div>
          </section>
        )}
        {found.length > 0 && (
          <section className="flex flex-col gap-4" aria-labelledby="guide-fields">
            <div className="flex flex-col gap-1">
              <h3 id="guide-fields" className="text-base font-semibold">Field reference <span className={`font-normal ${MUTED}`}>/ Справочник полей</span></h3>
              <p className={`text-xs ${MUTED}`}>Read from the parser's own table, the same one every report uses; the first label found on the statement wins</p>
            </div>
            {found.map(g => (
              <div key={g.id} className="flex flex-col gap-2" data-guide-group={g.id}>
                <h4 className="font-semibold">{g.title} <span className={`text-xs font-normal ${MUTED}`}>{g.entries.length} / {g.titleRu}</span></h4>
                <dl className={FLOW}>
                  {g.entries.map(e => (
                    <div key={e.key} className={`mb-2 flex break-inside-avoid flex-col gap-0.5 rounded-md border-t border-slate-200 px-2 py-2 transition-colors duration-700 motion-reduce:transition-none dark:border-slate-700 ${marked === e.key ? 'bg-blue-100 dark:bg-blue-900/40' : ''}`}
                      data-guide-field={e.key} data-marked={marked === e.key ? '' : undefined}>
                      <dt className="font-medium">{e.name}{e.nameRu !== e.name ? <span className={`font-normal ${MUTED}`}> / {e.nameRu}</span> : null}</dt>
                      <dd className="text-slate-700 dark:text-slate-300">{e.about}</dd>
                      <dd className={MUTED} lang="ru">{e.aboutRu}</dd>
                      {e.sources.length ? (
                        <dd className={`text-xs ${MUTED}`}>
                          <ul className="flex flex-col gap-0.5">{e.sources.map(s => <li key={s}>{s}</li>)}</ul>
                        </dd>
                      ) : null}
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </section>
        )}
        {!topics.length && !found.length && <p className={MUTED} data-guide-empty>Nothing found / Ничего не найдено</p>}
      </div>
    </Zoom>
  );
}
