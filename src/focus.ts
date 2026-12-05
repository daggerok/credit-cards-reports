/// <reference lib="esnext" />
// Keyboard rules of the modal window (Zoom.tsx), apart from the screen that uses them (rules/reusable-components.md)
// copied from fundamentals src/app/focus.ts (itself from accounts src/viewer/app/focus.ts): trapIndex only

/**
 * Tab and Shift+Tab inside a modal window: from the last control to the first and back, and an outside focus comes
 * in; null = the browser's own step inside
 */
export function trapIndex(count: number, current: number, back: boolean): number | null {
  if (count <= 0) return null;
  if (current < 0) return back ? count - 1 : 0;
  if (back && current === 0) return count - 1;
  if (!back && current === count - 1) return 0;
  return null;
}
