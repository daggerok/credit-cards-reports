/// <reference lib="esnext" />
// The Guide's state, one for the app (owner 2026-12-09: "make the same full screen Guide with the ⓘ jump and bilingual
// search"; accounts app/guide.ts): open or not, the search, and the entry a jump asked for. main.tsx opens the window,
// Guide.tsx draws it, HelpMark.tsx jumps into it. `jump` counts the jumps, so the same one again scrolls again
import { useSyncExternalStore } from 'react';

/** what a jump into the Guide asks: the search to type and the entry to scroll to and mark */
export interface GuideAsk { query: string; target: string }
export interface GuideState { open: boolean; query: string; target: string; jump: number }

let state: GuideState = { open: false, query: '', target: '', jump: 0 };
const listeners = new Set<() => void>();
const set = (next: (s: GuideState) => GuideState): void => { state = next(state); listeners.forEach(l => l()); };

export const getGuideState = (): GuideState => state;
export const useGuideState = (): GuideState => useSyncExternalStore(cb => { listeners.add(cb); return () => { listeners.delete(cb); }; }, getGuideState);

/** open the Guide: as it was left (📖), or searched for an item and scrolled to its entry (ⓘ) */
export function openGuide(ask?: GuideAsk): void {
  set(s => (ask ? { open: true, query: ask.query, target: ask.target, jump: s.jump + 1 } : { ...s, open: true, target: '' }));
}
export const closeGuide = (): void => set(s => ({ ...s, open: false }));
export const setGuideQuery = (query: string): void => set(s => ({ ...s, query }));
/** the jump was used: a search typed later and cleared again does not scroll back to it */
export const spendTarget = (target: string): void => set(s => (s.target === target ? { ...s, target: '' } : s));
/** back to the start (tests) */
export const resetGuide = (): void => set(() => ({ open: false, query: '', target: '', jump: 0 }));

/** the entry to mark: the target when the search left it in view, else none */
export const markTarget = (shown: readonly string[], target: string): string | null => (target && shown.indexOf(target) >= 0 ? target : null);
