/// <reference lib="esnext" />
// The Guide (owner 2026-12-04: "similarly to Stocks or investments we must add a guide for fundamentals ... and we will be
// doing the same everywhere"; workspace pattern in-app-guide, React version of fundamentals): how the page works, then
// the reference of every field a report shows with the statement labels each issuer reads it from, both found by one
// search field. Pure data and rules, drawn by Guide.tsx (its own name: guide.ts would clash with Guide.tsx on a case-insensitive disk). The reference and every list of banks or fields in the topics
// come from parser.ts (ISSUERS, FIELD_LABELS, DATE_LABELS), the same table the parser runs, so the Guide never tells
// another story than the reports
import { DATE_LABELS, FIELD_LABELS, ISSUERS, fieldSources, noPaymentBanks, type DateKey, type FieldKey } from './parser';
import { REMIND_DAYS_BEFORE } from './calendar';

// ---- search ------------------------------------------------------------------------------------------

/** The words of a query, lower case; an empty query has none and matches everything. */
export const queryWords = (query: string): string[] => query.toLowerCase().split(/\s+/).filter(Boolean);

/** The texts hold every word of the query, in any order and case, inside words too. */
export function matches(words: readonly string[], texts: ReadonlyArray<string | undefined>): boolean {
  if (!words.length) return true;
  const hay = texts.filter(Boolean).join(' ').toLowerCase();
  return words.every(w => hay.includes(w));
}

// ---- generated pieces ----------------------------------------------------------------------------------

/** "A, B and C" */
export function listText(items: readonly string[]): string {
  return items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

const FIELD_KEYS = Object.keys(FIELD_LABELS) as FieldKey[];
const DATE_KEYS = Object.keys(DATE_LABELS) as DateKey[];
const L = FIELD_LABELS;

/** The balance check as the reports compute it (parser.ts verify). */
export const BALANCE_FORMULA = `${L.newBalance} = ${L.previousBalance} − ${L.payments} + ${L.purchases} + ${L.fees} + ${L.interest}`;

const banks = (): string[] => ISSUERS.map(i => i.bank);
/** "3 days and 1 day" */
const days = listText(REMIND_DAYS_BEFORE.map(d => `${d} day${d === 1 ? '' : 's'}`));

// ---- How it works ----------------------------------------------------------------------------------------

export type Topic = { id: string; title: string; body: string[] };

/** The topics in the order a newcomer meets the page. */
export function guideTopics(): Topic[] {
  return [
    { id: 'load', title: 'Load statements', body: [
      'Press Load files or drop PDF statements anywhere on the page. Every file is read in this browser with pdf.js, at most 3 at a time; more loads add files and a file with the same name replaces the old one',
      'A password-protected PDF has to be saved without the password first. A scanned statement (a picture with no text) cannot be read',
    ] },
    { id: 'issuers', title: 'Supported issuers', body: [
      `${listText(banks())}. Page 1 of the statement decides the issuer; any other statement is shown as "Unknown issuer" and the Input tab still shows the text that was read`,
      'There is no AI: each issuer has a fixed table of the labels its statements print, listed in the field reference below',
    ] },
    { id: 'fields', title: 'What is read from a statement', body: [
      `The dates ${listText(DATE_KEYS.map(k => DATE_LABELS[k]))}, the amounts ${listText(FIELD_KEYS.map(k => FIELD_LABELS[k]))}, the card name and the last 4 digits of the card number (Apple Card prints none)`,
      'Money is kept in whole cents, so the check below is exact. A field can add up several lines of the statement, for example purchases plus cash advances',
    ] },
    { id: 'check', title: 'The balance check', body: [
      `${BALANCE_FORMULA}, to the cent. Payments are subtracted whatever sign the bank prints`,
      `VALIDATED: the sum equals the ${L.newBalance} of the PDF, every field was found and the ${L.statementBalance} lies between $0.00 and the ${L.newBalance}`,
    ] },
    { id: 'unverified', title: 'PARSING ERROR / UNVERIFIED', body: [
      'The numbers did not add up, a field was not found or a value is impossible. The report then opens its Parsed raw data & math check panel by itself: every field, the lines it came from and what went wrong',
      'A difference means a missed line or a wrong sign; a value outside its range means a wrong column was read. Check those amounts in the statement itself before paying',
    ] },
    { id: 'missing', title: 'A field not found', body: [
      'Shown in red as "not found in the PDF", never as $0.00 or "nothing to pay". In the Upcoming payments the amount reads ? and the total becomes "$X + ?"',
      `A statement whose ${DATE_LABELS.dueDate} was not found is listed first with a ⚠ Due date not found badge, and the subtitle counts such statements`,
    ] },
    { id: 'output', title: 'Output: All and the reports', body: [
      'All shows the Upcoming payments: due dates not found first, then the nearest due date, past ones greyed, with the totals of the statement balances and minimums still due. A click on a row opens its report',
      'The sub tabs 1, 2, ... show one report each; ⚠ on a tab marks a file that was not recognized or not validated',
    ] },
    { id: 'report', title: 'A report', body: [
      `Four facts on top: ${DATE_LABELS.closingDate}, ${DATE_LABELS.dueDate} with the days left, ${L.statementBalance} and ${L.minimumPayment}`,
      `Scenario 1 (in Russian): pay the minimum by the due date and there is no Late Fee. Scenario 2: pay the full ${L.statementBalance} by the due date and there is no interest; purchases after the closing date belong to the next statement`,
    ] },
    { id: 'no-payment', title: 'Payment Not Required', body: [
      `${listText(noPaymentBanks())} may print "Payment Not Required" in place of the due date. With a $0.00 minimum the report says there is nothing to pay instead of a missing date`,
    ] },
    { id: 'calendar', title: 'Calendar reminders', body: [
      `Apple Calendar / Outlook / iCal (.ics): one all-day event on the ${DATE_LABELS.dueDate} with alarms at 09:00 ${days} before. The Google and Outlook.com links cannot carry alarms, so each one is an event at 09:00 that many days before`,
      'An unverified statement gets ⚠ in the title of its reminder. No reminder when the due date or the amount was not found (the report says which one to look up) or when the due date has passed',
    ] },
    { id: 'remind', title: 'Remind to pay and Add all payments', body: [
      'Remind to pay switches the amount in every reminder: the statement balance (no interest) or the minimum (no Late Fee)',
      'Add all payments to calendar downloads one .ics with every upcoming payment; statements without a due date or an amount are left out and counted in the status line',
    ] },
    { id: 'input', title: 'Input: the lines the parser saw', body: [
      'One sub tab per file with its text lines (line, page, text); the lines a field came from are marked with the field name. Search lines shows the lines that hold every word typed',
    ] },
    { id: 'storage', title: 'Where the data stays', body: [
      'Nothing is uploaded. The name and the text of each loaded file stay in the storage of this browser and are parsed again on the next visit, so a parser fix applies to them too; Clear forgets them',
      'The theme, the main tab and the reminder amount are kept the same way. Do not load statements on a shared computer',
    ] },
    { id: 'theme', title: 'Theme', body: [
      'The ☀️ or 🌙 button shows the theme in use. A click moves Light, then Dark, then Auto. An A on the icon means Auto: the page follows the theme of your system (macOS, Windows, phone) and changes with it at once, without a reload. The choice is kept in this browser, for this app only',
    ] },
    { id: 'not-advice', title: 'What the numbers are', body: [
      'Everything is read from your PDFs: the statement and the bank are the final word on what is due and when. This page is not financial advice',
    ] },
  ];
}

// ---- Field reference ------------------------------------------------------------------------------------

export type RefEntry = { key: string; name: string; about: string; sources: string[] };
export type RefGroup = { id: string; title: string; entries: RefEntry[] };

/** What each field is and what it does in the report; typed by the parser's keys, so a new field cannot be left out. */
const ABOUT: Record<FieldKey | DateKey, string> = {
  closingDate: 'The last day of the statement period: purchases after it belong to the next statement',
  dueDate: 'The day the payment must arrive: the reminders, the days left and the order of the Upcoming payments come from it',
  previousBalance: 'The balance of the last statement, the start of the balance check',
  payments: 'Payments and credits of the period, subtracted in the balance check whatever sign the bank prints',
  purchases: 'New charges of the period, added in the balance check',
  fees: 'Fees charged in the period, added in the balance check',
  interest: 'Interest charged for the period, added in the balance check',
  newBalance: `The total owed at the closing date; must equal ${L.previousBalance} − ${L.payments} + ${L.purchases} + ${L.fees} + ${L.interest}`,
  minimumPayment: 'Paid by the due date it avoids a Late Fee (Scenario 1); the reminder amount when Remind to pay is minimum',
  statementBalance: `Paid in full by the due date it avoids interest (Scenario 2); must lie between $0.00 and the ${L.newBalance}`,
};

/** "Chase: Purchases + Cash Advances (if printed) + ...", or the note of a field the issuer does not print. */
function sourceLines(key: FieldKey): string[] {
  return fieldSources(key).map(({ bank, parts }) => {
    if (!parts) return `${bank}: same as the ${L.newBalance}`;
    return `${bank}: ${parts.map(p => p.note ?? `${p.name}${p.optional ? ' (if printed)' : ''}`).join(' + ')}`;
  });
}

/** The reference: the dates, the amounts with the labels of every issuer, then the issuers. */
export function referenceGroups(): RefGroup[] {
  return [
    { id: 'dates', title: 'Dates', entries: DATE_KEYS.map(k => ({ key: k, name: DATE_LABELS[k], about: ABOUT[k], sources: [] })) },
    { id: 'amounts', title: 'Amounts and the statement labels they are read from', entries: FIELD_KEYS.map(k => ({ key: k, name: FIELD_LABELS[k], about: ABOUT[k], sources: sourceLines(k) })) },
    { id: 'issuers', title: 'Issuers', entries: ISSUERS.map(i => ({
      key: i.id,
      name: i.bank,
      about: `${i.fields.statementBalance ? `${L.statementBalance} read from its own label` : `${L.statementBalance} = ${L.newBalance}`}${i.noPayment ? '; understands "Payment Not Required"' : ''}`,
      sources: [],
    })) },
  ];
}
