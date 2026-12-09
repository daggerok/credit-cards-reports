/// <reference lib="esnext" />
// A table head or a field label with its explanation (owner 2026-12-09: "make the same full screen Guide with the ⓘ jump
// and bilingual search"; accounts ui/ColumnHelp.tsx): the entry's text in the themed tooltip while the pointer rests on
// the name or on its ⓘ, or the keys bring the focus to the ⓘ; a click or a tap on the ⓘ opens the Guide with that item
// searched, scrolled to and marked. The name keeps its own click. On a desktop the ⓘ shows on hover and on a key focus,
// on a touch screen it always shows (index.css .guide-link), there is no hover there. One component for every head and label
import * as React from 'react';
import { useEffect, useId, useRef, useState } from 'react';
import { entryFor, type ColumnKey } from './guide-data';
import { openGuide } from './guide-state';
import type { DateKey, FieldKey } from './parser';
import { Tip } from './Tip';

const REST_MS = 300; // the pointer rests on the name this long before the tooltip shows, so a pass over the heads shows nothing

/** the ⓘ: a small ring with an i */
const RING = 'grid size-3 place-items-center rounded-full border border-current text-[0.5rem] font-semibold not-italic leading-none';

/** the search a jump types: the entry's English name (the Russian one is found as well, the search reads both) */
export const askFor = (k: FieldKey | DateKey | ColumnKey) => ({ query: entryFor(k).name, target: k });

export function HelpMark({ k, children, className = '' }: { k: FieldKey | DateKey | ColumnKey; children: React.ReactNode; className?: string }) {
  const entry = entryFor(k);
  const [shown, setShown] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const id = useId();
  const show = (wait: number) => { clearTimeout(timer.current); if (wait) timer.current = setTimeout(() => setShown(true), wait); else setShown(true); };
  const hide = () => { clearTimeout(timer.current); setShown(false); };
  useEffect(() => {
    if (!shown) return undefined;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') hide(); };
    window.addEventListener('keydown', key);
    window.addEventListener('scroll', hide, true);
    return () => { window.removeEventListener('keydown', key); window.removeEventListener('scroll', hide, true); };
  }, [shown]);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <span ref={box} className={`guide-host inline-flex items-center gap-1 ${className}`} data-help={k}
      onPointerEnter={e => { if (e.pointerType === 'mouse') show(REST_MS); }} onPointerLeave={e => { if (e.pointerType === 'mouse') hide(); }}>
      <span aria-describedby={shown ? id : undefined}>{children}</span>
      <button type="button" className="guide-link flex-none normal-case text-slate-400 outline-none hover:text-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500 rounded-full dark:text-slate-500 dark:hover:text-blue-400"
        aria-label={`${entry.name} in the Guide`} aria-describedby={shown ? id : undefined} data-tip-open={shown ? '' : undefined} data-guide-link={k}
        onFocus={() => show(0)} onBlur={hide}
        onClick={e => { e.stopPropagation(); hide(); openGuide(askFor(k)); }}>
        <span aria-hidden className={RING}>i</span>
      </button>
      {shown && (
        <Tip id={id} anchor={box.current} data-help-tip>
          <span className="normal-case tracking-normal font-normal">{entry.about}</span>
          <span className="normal-case tracking-normal font-normal text-slate-500 dark:text-slate-400">{entry.aboutRu}</span>
          <span className="normal-case tracking-normal font-normal text-slate-400 dark:text-slate-500" data-help-tip-guide>ⓘ opens it in the Guide</span>
        </Tip>
      )}
    </span>
  );
}
