/// <reference lib="esnext" />
// A themed tooltip over the page at its anchor (accounts ui/Tip.tsx, text only): on the side of the anchor with more room,
// kept inside the window and following the anchor on a scroll or a resize. It goes into the window that holds the anchor
// (the Guide), else into the body. The owner of the anchor decides when it shows and wires `id` into aria-describedby
import * as React from 'react';
import { useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { tipSpot, type TipSpot } from './tip-spot';

export const TIP_CLASS = 'fixed z-[60] flex flex-col gap-1.5 overflow-auto rounded-xl border border-slate-200 bg-white/95 px-4 py-3 text-xs text-slate-600 shadow-lg backdrop-blur dark:border-slate-700 dark:bg-slate-800/95 dark:text-slate-300 pointer-events-none';

export function Tip({ id, anchor, width = 320, children, ...data }: { id: string; anchor: HTMLElement | null; width?: number; children: React.ReactNode } & { [k: `data-${string}`]: string | boolean | undefined }) {
  const [spot, setSpot] = useState<TipSpot | null>(null);
  const [wide, setWide] = useState(width);
  useLayoutEffect(() => {
    if (!anchor) return undefined;
    let frame = 0;
    const place = () => {
      frame = 0;
      const w = Math.min(width, window.innerWidth - 16);
      setWide(w);
      setSpot(tipSpot({ anchor: anchor.getBoundingClientRect(), width: w, view: { width: window.innerWidth, height: window.innerHeight } }));
    };
    const later = () => { if (!frame) frame = requestAnimationFrame(place); };
    place();
    window.addEventListener('scroll', later, true);
    window.addEventListener('resize', later);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener('scroll', later, true);
      window.removeEventListener('resize', later);
    };
  }, [anchor, width]);
  if (!anchor || !spot) return null;
  return createPortal(
    <div id={id} role="tooltip" className={TIP_CLASS} style={{ left: spot.left, top: spot.top, bottom: spot.bottom, maxHeight: spot.maxHeight, width: wide }} {...data}>
      {children}
    </div>,
    anchor.closest('[role="dialog"]') ?? document.body,
  );
}
