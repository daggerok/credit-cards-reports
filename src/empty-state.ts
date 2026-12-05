// The text of the page before any statement is loaded. The issuers come from the parser table (ISSUERS), so a new
// issuer shows up here without anyone remembering to edit a sentence; the privacy line says what the app really does.
import { listText } from './guide-data';
import { ISSUERS } from './parser';

export function emptyStateText(): { title: string; issuers: string; privacy: string } {
  return {
    title: 'Drop credit card statements (PDF) here or click to load them',
    issuers: `Supported: ${listText(ISSUERS.map(i => i.bank))}`,
    privacy: 'Read in this browser with fixed patterns, no AI: nothing is uploaded. The files stay in this browser until you press Clear',
  };
}
