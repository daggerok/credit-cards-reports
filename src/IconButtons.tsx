/// <reference lib="esnext" />
// The icon buttons of the top panel (🌙 ☀️ theme, 📖 Guide): one look for all of them (rules/reusable-components.md)
import * as React from 'react';

export const ICON_BUTTON = 'p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 transition text-base leading-none';

/** 📖 opens the Guide (pattern in-app-guide: after the settings, before the language and the theme) */
export function GuideButton({ open, onOpen }: { open: boolean; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} title="Guide and field reference" aria-label="Guide and field reference" aria-haspopup="dialog"
      aria-expanded={open} className={`${ICON_BUTTON} ${open ? 'ring-2 ring-blue-500' : ''}`} data-guide-button>
      📖
    </button>
  );
}
