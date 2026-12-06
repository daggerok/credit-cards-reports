/// <reference lib="esnext" />
// The icon buttons of the top panel (☀️ 🌙 theme, 📖 Guide): one look for all of them (rules/reusable-components.md)
import * as React from 'react';
import { themeIcon, themeTitle, type ThemeMode } from './theme';

export const ICON_BUTTON = 'p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 transition text-base leading-none';

/** 📖 opens the Guide (pattern in-app-guide: right before ⚙️; this app has no ⚙️, so right before the theme) */
export function GuideButton({ open, onOpen }: { open: boolean; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} title="Guide and field reference" aria-label="Guide and field reference" aria-haspopup="dialog"
      aria-expanded={open} className={`${ICON_BUTTON} ${open ? 'ring-2 ring-blue-500' : ''}`} data-guide-button>
      📖
    </button>
  );
}

/** the theme: light -> dark -> system (Auto), the icon of theme.ts themeIcon (Auto carries an "A"); the title says what a click does */
export function ThemeButton({ theme }: { theme: { mode: ThemeMode; systemDark: boolean; cycle: () => void } }) {
  const icon = themeIcon(theme.mode, theme.systemDark);
  const text = themeTitle(theme.mode, theme.systemDark);
  return (
    <button type="button" onClick={theme.cycle} title={text} aria-label={text} data-theme-button={theme.mode} className={ICON_BUTTON}>
      <span aria-hidden="true" className="relative inline-flex">{icon.icon}{icon.auto && <span data-auto className="absolute -right-1 -top-1 text-[8px] font-bold leading-none">A</span>}</span>
    </button>
  );
}
