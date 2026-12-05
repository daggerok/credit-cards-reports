/// <reference lib="esnext" />
// The Guide window (pattern in-app-guide, React version of fundamentals src/ui/Guide.tsx): "How it works", then the
// field reference with the statement labels every issuer reads, both found by one search field. A modal window of
// Zoom.tsx (✕, a press on the dim page and Esc close it, Tab stays inside, the focus goes back to the 📖 that opened it).
// The texts and the reference come from guide-data.ts (generated from parser.ts); this file only draws them
import * as React from 'react';
import { useState } from 'react';
import { guideTopics, matches, queryWords, referenceGroups } from './guide-data';
import { Zoom } from './Zoom';

const MUTED = 'text-slate-500 dark:text-slate-400';

export function Guide({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [query, setQuery] = useState('');
  const words = queryWords(query);
  const topics = guideTopics().filter(g => matches(words, [g.title, ...g.body]));
  const found = referenceGroups()
    .map(g => ({ ...g, entries: g.entries.filter(e => matches(words, [e.name, e.about, ...e.sources, g.title])) }))
    .filter(g => g.entries.length);
  const search = (
    <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search topics and fields…" aria-label="Search topics and fields"
      autoComplete="off" spellCheck={false} data-guide-search
      className="w-full sm:w-72 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 outline-none focus:border-blue-500 transition" />
  );
  return (
    <Zoom open={open} title="Guide" onClose={onClose} tools={search}>
      <div className="flex flex-col gap-6 text-sm leading-6" data-guide>
        {topics.length > 0 && (
          <section className="flex flex-col gap-4" aria-labelledby="guide-how">
            <h3 id="guide-how" className="text-base font-semibold">How it works</h3>
            {topics.map(g => (
              <div key={g.id} className="flex flex-col gap-1.5" data-guide-topic={g.id}>
                <h4 className="font-semibold">{g.title}</h4>
                {g.body.map((p, i) => <p key={i} className="text-slate-700 dark:text-slate-300">{p}</p>)}
              </div>
            ))}
          </section>
        )}
        {found.length > 0 && (
          <section className="flex flex-col gap-4" aria-labelledby="guide-fields">
            <div className="flex flex-col gap-1">
              <h3 id="guide-fields" className="text-base font-semibold">Field reference</h3>
              <p className={`text-xs ${MUTED}`}>Read from the parser's own table, the same one every report uses; the first label found on the statement wins</p>
            </div>
            {found.map(g => (
              <div key={g.id} className="flex flex-col gap-2" data-guide-group={g.id}>
                <h4 className="font-semibold">{g.title} <span className={`text-xs font-normal ${MUTED}`}>{g.entries.length}</span></h4>
                <dl className="flex flex-col divide-y divide-slate-200 dark:divide-slate-700">
                  {g.entries.map(e => (
                    <div key={e.key} className="flex flex-col gap-0.5 py-2" data-guide-field={e.key}>
                      <dt className="font-medium">{e.name}</dt>
                      <dd className="text-slate-700 dark:text-slate-300">{e.about}</dd>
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
        {!topics.length && !found.length && <p className={MUTED} data-guide-empty>Nothing found</p>}
      </div>
    </Zoom>
  );
}
