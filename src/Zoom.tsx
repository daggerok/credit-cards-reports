/// <reference lib="esnext" />
// A window on top of the page (the Guide): ✕, a press on the dim page or Esc closes it; the page dims under it and the
// window grows in, with reduced motion asked by the system it simply appears. `tools` sit next to the title. A modal
// window: the focus moves to ✕, Tab stays inside, and on close the focus goes back to what opened it. The body scrolls
// under a sticky head, so the title, the tools and ✕ stay in view
// copied from accounts src/viewer/ui/Zoom.tsx (pattern zoom-window), its size="wide" form only (owner 2026-12-09: the Guide
// is full screen): the whole viewport but the gutter (p-4, p-6 from lg up); no i18n and no growing out of a card here (nothing
// on this page zooms)
import * as React from 'react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { trapIndex } from './focus';
import { watchScrollFade } from './scroll-fade';

const EASE = 'cubic-bezier(.2,.8,.2,1)';
const MS = 280;

// what Tab can reach inside the window: no disabled controls, no tabindex -1, nothing inert or hidden
const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]';
const focusables = (root: HTMLElement): HTMLElement[] =>
  Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(el => el.tabIndex >= 0 && !el.closest('[inert]') && el.getClientRects().length > 0);

export function Zoom({ open, title, onClose, children, tools }: { open: boolean; title: string; onClose: () => void; children: React.ReactNode; tools?: React.ReactNode }) {
  const [mounted, setMounted] = useState(open);
  const panel = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLDivElement>(null);
  useEffect(() => { if (open) setMounted(true); }, [open]);
  useLayoutEffect(() => {
    const p = panel.current;
    const b = back.current;
    if (!mounted || !p || !b) return undefined;
    if (typeof p.animate !== 'function') { if (!open) setMounted(false); return undefined; }
    const start: Keyframe = { transform: 'scale(.95)', opacity: 0 };
    const end: Keyframe = { transform: 'none', opacity: 1 };
    const reduced = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const opts: KeyframeAnimationOptions = { duration: reduced ? 0 : MS, easing: 'linear', fill: 'both' };
    // the window stays solid while it moves and fades only in the first (or last) quarter, as in fundamentals
    const grow = p.animate(open ? [{ ...start, easing: EASE }, { opacity: 1, offset: 0.25 }, end] : [{ ...end, easing: EASE }, { opacity: 1, offset: 0.75 }, start], opts);
    const dim = b.animate(open ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0 }], opts);
    let done = false;
    grow.onfinish = () => {
      done = true;
      if (open) { grow.cancel(); dim.cancel(); } else setMounted(false);
    };
    // a reopen while it shrinks stops the old animation
    return () => { if (!done) { grow.cancel(); dim.cancel(); } };
  }, [open, mounted]);
  // the focus moves to ✕ when the window is drawn, Tab and Shift+Tab go round inside it (trapIndex), and on close it goes
  // back to what opened the window
  const closeButton = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (open) {
      const active = document.activeElement;
      if (active instanceof HTMLElement && !panel.current?.contains(active)) opener.current = active;
      closeButton.current?.focus({ preventScroll: true });
      return;
    }
    const was = opener.current;
    opener.current = null;
    if (was?.isConnected) was.focus({ preventScroll: true });
  }, [open, mounted]);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'Tab' && panel.current) {
        const list = focusables(panel.current);
        const to = trapIndex(list.length, list.indexOf(document.activeElement as HTMLElement), e.shiftKey);
        if (to !== null) { e.preventDefault(); list[to].focus(); }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose, mounted]);
  // the page stays still under the window
  useEffect(() => {
    if (!open) return undefined;
    const html = document.documentElement;
    const was = html.style.overflow;
    html.style.overflow = 'hidden';
    return () => { html.style.overflow = was; };
  }, [open]);
  if (!mounted) return null;
  // drawn into <body>, above the sticky top panels of the page (z-40)
  return createPortal((
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 lg:p-6" role="dialog" aria-modal="true" aria-label={title}>
      <div ref={back} className="absolute inset-0 bg-slate-950/60" onClick={onClose} />
      <div ref={panel} className="relative flex h-full max-h-full w-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white text-slate-900 shadow-xl dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" style={{ transformOrigin: 'top center' }}>
        {/* the window keeps its border and background, the box in it scrolls and fades at its edges (scroll-fade.ts) */}
        <div ref={watchScrollFade} className="themed-scroll flex min-h-0 flex-1 flex-col gap-3 overflow-auto px-6 pb-6 pt-5">
        {/* the head stays in view while the body scrolls under it; a phone: ✕ stays on the title's line, the tools go below */}
        <div data-scroll-head className="sticky -top-5 z-10 -mx-6 -mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-slate-200 bg-white px-6 pb-3 pt-5 dark:border-slate-700 dark:bg-slate-800">
          <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">{title}</h2>
          {tools ? <span className="order-3 flex w-full flex-wrap items-center justify-end gap-2 sm:order-2 sm:ml-auto sm:w-auto">{tools}</span> : null}
          <button ref={closeButton} type="button" title="Close" aria-label="Close" onClick={onClose}
            className={`order-2 !ml-auto grid flex-none place-items-center rounded-lg p-1 text-slate-500 outline-none transition-colors hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-slate-400 dark:hover:text-white ${tools ? 'sm:order-3 sm:!ml-0' : ''}`}>
            <svg className="size-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
          </button>
        </div>
        {children}
        </div>
      </div>
    </div>
  ), document.body);
}
