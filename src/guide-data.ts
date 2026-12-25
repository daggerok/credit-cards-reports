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

/** A text as the search compares it: lower case, ё read as е (Russian words are found either way). */
export const fold = (s: string): string => s.toLowerCase().replace(/ё/g, 'е');

/** The words of a query, folded; an empty query has none and matches everything. */
export const queryWords = (query: string): string[] => fold(query).split(/\s+/).filter(Boolean);

/** The texts hold every word of the query, in any order and case, inside words too. */
export function matches(words: readonly string[], texts: ReadonlyArray<string | undefined>): boolean {
  if (!words.length) return true;
  const hay = fold(texts.filter(Boolean).join(' '));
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

/** A topic in English with its Russian twin: the Guide shows both and the search reads both, whatever the query's language. */
export type Topic = { id: string; title: string; body: string[]; titleRu: string; bodyRu: string[] };

/** The Russian twin of each topic (same ids, same order of thought; the lists of banks and fields stay as the parser names them). */
const TOPICS_RU: Record<string, { title: string; body: string[] }> = {
  load: { title: 'Загрузка выписок', body: [
    'Нажмите Load files или перетащите PDF-выписки на страницу. Каждый файл читается в этом браузере через pdf.js, не больше 3 одновременно; новая загрузка добавляет файлы',
    'Каждая выписка показывается и считается один раз: та же выписка, загруженная снова (тот же банк, карта, последние 4 цифры и дата закрытия), заменяет первую, как бы ни назывался файл, а другая с занятым именем файла становится "statement #2.pdf"',
    'PDF с паролем нужно сначала сохранить без пароля. Сканированную выписку (картинку без текста) прочитать нельзя',
  ] },
  issuers: { title: 'Поддерживаемые банки', body: [
    `${banks().join(', ')}. Банк определяется по странице 1 выписки; любая другая выписка показывается как "Unknown issuer", а вкладка Input всё равно показывает прочитанный текст`,
    'ИИ не используется: у каждого банка есть фиксированная таблица подписей, которые печатаются в его выписках; они перечислены в справочнике полей ниже',
  ] },
  fields: { title: 'Что читается из выписки', body: [
    'Две даты (закрытия выписки и срока платежа), восемь сумм (предыдущий баланс, платежи, покупки, комиссии, проценты, новый баланс, минимальный платёж, баланс выписки), название карты и последние 4 цифры её номера (у Apple Card их нет)',
    'Деньги хранятся в целых центах, поэтому проверка ниже точна. Поле может складываться из нескольких строк выписки, например покупки плюс снятие наличных',
  ] },
  check: { title: 'Проверка баланса', body: [
    'Новый баланс = Предыдущий баланс - Платежи + Покупки + Комиссии + Проценты, с точностью до цента. Платежи вычитаются и с минусом, и без знака; платёж с явным плюсом считается возвращённым и прибавляется обратно',
    'VALIDATED: сумма равна новому балансу из PDF, все поля найдены, баланс выписки и минимальный платёж лежат между $0.00 и новым балансом, а срок платежа не раньше даты закрытия',
  ] },
  unverified: { title: 'PARSING ERROR / UNVERIFIED', body: [
    'Числа не сошлись, поле не найдено или значение невозможно. Тогда отчёт сам раскрывает панель Parsed raw data & math check: каждое поле, строки, из которых оно прочитано, и что пошло не так',
    'Разница означает пропущенную строку или неверный знак; значение вне диапазона означает, что прочитан не тот столбец. Сверьте эти суммы с самой выпиской до оплаты',
  ] },
  missing: { title: 'Поле не найдено', body: [
    'Показывается красным как "not found in the PDF", никогда как $0.00 и не как "платить нечего". В Upcoming payments сумма выглядит как ?, а итог становится "$X + ?"',
    'Выписка без срока платежа идёт первой с пометкой ⚠ Due date not found, а подзаголовок считает такие выписки',
  ] },
  output: { title: 'Вывод: All и отчёты', body: [
    'All показывает ближайшие платежи: сначала выписки без срока платежа, затем ближайший срок, прошедшие серым, с итогами баланса выписки и минимальных платежей, которые ещё предстоит внести. Клик по строке открывает её отчёт',
    'Подвкладки 1, 2, ... показывают по одному отчёту; ⚠ на вкладке отмечает файл, который не распознан или не прошёл проверку',
  ] },
  report: { title: 'Отчёт', body: [
    'Четыре факта сверху: дата закрытия выписки, срок платежа с числом оставшихся дней, баланс выписки и минимальный платёж',
    'Сценарий 1: заплатить минимум к сроку - не будет штрафа за просрочку (Late Fee). Сценарий 2: заплатить весь баланс выписки к сроку - не будет процентов; покупки после даты закрытия относятся к следующей выписке',
  ] },
  'no-payment': { title: 'Payment Not Required', body: [
    `${listText(noPaymentBanks())} могут печатать "Payment Not Required" вместо срока платежа. При минимуме $0.00 и новом балансе не выше $0.00 отчёт говорит, что платить нечего, а не что дата потеряна`,
  ] },
  calendar: { title: 'Напоминания в календаре', body: [
    'Apple Calendar / Outlook / iCal (.ics): одно событие на весь день в срок платежа с напоминаниями в 09:00 за 3 дня и за 1 день. Ссылки Google и Outlook.com не умеют напоминаний, поэтому каждая - событие в 09:00 за столько-то дней',
    'У непроверенной выписки в названии напоминания стоит ⚠. Напоминания нет, если срок или сумма не найдены (отчёт скажет, что искать) или срок уже прошёл',
  ] },
  remind: { title: 'Remind to pay и Add all payments', body: [
    'Remind to pay переключает сумму во всех напоминаниях: баланс выписки (без процентов) или минимум (без штрафа Late Fee)',
    'Add all payments to calendar скачивает один .ics со всеми ближайшими платежами; выписки без срока или суммы пропускаются и считаются в строке состояния',
  ] },
  input: { title: 'Input: строки, которые увидел парсер', body: [
    'Одна подвкладка на файл с его строками текста (строка, страница, текст); строки, из которых взято поле, помечены именем поля. Search lines показывает строки, содержащие все введённые слова',
  ] },
  storage: { title: 'Где хранятся данные', body: [
    'Ничего не отправляется на сервер. Имя и текст каждого загруженного файла остаются в хранилище этого браузера и разбираются заново при следующем визите, поэтому исправление парсера применяется и к ним; Clear их забывает',
    'Тема, главная вкладка и сумма напоминания хранятся так же. Не загружайте выписки на чужом компьютере',
  ] },
  theme: { title: 'Тема', body: [
    'Кнопка ☀️ или 🌙 показывает используемую тему. Клик переключает Light, затем Dark, затем Auto. Буква A на значке означает Auto: страница следует теме вашей системы (macOS, Windows, телефон) и меняется вместе с ней сразу, без перезагрузки. Выбор хранится в этом браузере, только для этого приложения',
  ] },
  'not-advice': { title: 'Что означают числа', body: [
    'Всё читается из ваших PDF: выписка и банк - последнее слово о том, сколько и когда платить. Эта страница не является финансовой консультацией',
  ] },
};

/** The topics in the order a newcomer meets the page. */
export function guideTopics(): Topic[] {
  return topicsEn().map(t => ({ ...t, titleRu: TOPICS_RU[t.id].title, bodyRu: TOPICS_RU[t.id].body }));
}

function topicsEn(): Pick<Topic, 'id' | 'title' | 'body'>[] {
  return [
    { id: 'load', title: 'Load statements', body: [
      'Press Load files or drop PDF statements anywhere on the page. Every file is read in this browser with pdf.js, at most 3 at a time; more loads add files',
      'Each statement is shown and counted once: the same one loaded again (same bank, card, last 4 digits and closing date) replaces the first whatever the file is called, and a different one with a taken file name becomes "statement #2.pdf"',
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
      `${BALANCE_FORMULA}, to the cent. Payments are subtracted with a minus or with no sign; one printed with an explicit plus is a returned payment and is added back`,
      `VALIDATED: the sum equals the ${L.newBalance} of the PDF, every field was found, the ${L.statementBalance} and the ${L.minimumPayment} lie between $0.00 and the ${L.newBalance}, and the ${DATE_LABELS.dueDate} is not before the ${DATE_LABELS.closingDate}`,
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
      `${listText(noPaymentBanks())} may print "Payment Not Required" in place of the due date. With a $0.00 minimum and a ${L.newBalance} of $0.00 or less the report says there is nothing to pay instead of a missing date`,
    ] },
    { id: 'calendar', title: 'Calendar reminders', body: [
      `Apple Calendar / Outlook / iCal (.ics): one all-day event on the ${DATE_LABELS.dueDate} with alarms at 09:00 ${days} before. The Google and Outlook.com links cannot carry alarms, so each one is an event at 09:00 that many days before. A time that has already passed gets no alarm and no link; when both have passed, the report says it is too late and to pay now`,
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

/** One line of the reference in both languages. `about` and `aboutRu` are what the tooltips and the ⓘ show too. */
export type RefEntry = { key: string; name: string; nameRu: string; about: string; aboutRu: string; sources: string[] };
export type RefGroup = { id: string; title: string; titleRu: string; entries: RefEntry[] };

/** Typed by the parser's keys, so a new field cannot be left out. */
const NAME_RU: Record<FieldKey | DateKey, string> = {
  closingDate: 'Дата закрытия выписки',
  dueDate: 'Срок платежа',
  previousBalance: 'Предыдущий баланс',
  payments: 'Платежи и кредиты',
  purchases: 'Покупки и начисления',
  fees: 'Комиссии',
  interest: 'Проценты',
  newBalance: 'Новый баланс',
  minimumPayment: 'Минимальный платёж',
  statementBalance: 'Баланс выписки',
};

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

const ABOUT_RU: Record<FieldKey | DateKey, string> = {
  closingDate: 'Последний день периода выписки: покупки после него попадают в следующую выписку',
  dueDate: 'День, к которому платёж должен поступить: от него считаются напоминания, оставшиеся дни и порядок в Upcoming payments',
  previousBalance: 'Баланс прошлой выписки, начало проверки баланса',
  payments: 'Платежи и кредиты за период, вычитаются при проверке баланса при любом знаке, который печатает банк',
  purchases: 'Новые покупки и начисления за период, прибавляются при проверке баланса',
  fees: 'Комиссии, начисленные за период, прибавляются при проверке баланса',
  interest: 'Проценты, начисленные за период, прибавляются при проверке баланса',
  newBalance: 'Общий долг на дату закрытия выписки; должен равняться предыдущему балансу минус платежи плюс покупки, комиссии и проценты',
  minimumPayment: 'Оплаченный к сроку, он избавляет от штрафа Late Fee (Сценарий 1); сумма напоминания, когда Remind to pay выбран как минимум',
  statementBalance: 'Оплаченный полностью к сроку, он избавляет от процентов (Сценарий 2); должен лежать между $0.00 и новым балансом',
};

/** The columns of the tables that are not a field of the statement. Typed by key so the tables and the Guide stay in step. */
export const COLUMN_KEYS = ['when', 'card', 'check', 'rawField', 'rawValue', 'rawParts', 'line', 'page', 'usedFor', 'text'] as const;
export type ColumnKey = (typeof COLUMN_KEYS)[number];

const COLUMNS: Record<ColumnKey, { name: string; nameRu: string; about: string; aboutRu: string }> = {
  when: { name: 'When', nameRu: 'Когда',
    about: 'How many days are left until the Payment Due Date, or how many days ago it passed; past statements are greyed out',
    aboutRu: 'Сколько дней осталось до срока платежа или сколько дней назад он прошёл; прошедшие выписки показаны серым' },
  card: { name: 'Card', nameRu: 'Карта',
    about: 'The bank and the card name from the statement, with the last 4 digits of the card number when the statement prints them',
    aboutRu: 'Банк и название карты из выписки, с последними 4 цифрами номера карты, если выписка их печатает' },
  check: { name: 'Check', nameRu: 'Проверка',
    about: 'The result of the balance check of the statement: validated or not validated; open the report to see why. A file that was not recognized has no row: the line above the table names it',
    aboutRu: 'Итог проверки баланса выписки: проверена или не проверена; откройте отчёт, чтобы увидеть причину. У нераспознанного файла строки нет: его называет строка над таблицей' },
  rawField: { name: 'Field', nameRu: 'Поле',
    about: 'The name of the date or the amount the parser looked for in this statement, as the reports and the Guide call it',
    aboutRu: 'Название даты или суммы, которую парсер искал в этой выписке, так, как её называют отчёты и Guide' },
  rawValue: { name: 'Value', nameRu: 'Значение',
    about: 'What the parser read for the field, in whole cents; red "not found" means no label of this issuer matched on the statement',
    aboutRu: 'Что парсер прочитал для поля, в целых центах; красное "not found" означает, что ни одна подпись этого банка не совпала' },
  rawParts: { name: 'Parts and where they were found', nameRu: 'Части и где они найдены',
    about: 'The statement lines each part of the value was read from, with the line number, so a wrong number can be checked in the PDF',
    aboutRu: 'Строки выписки, из которых прочитана каждая часть значения, с номером строки, чтобы неверное число можно было сверить с PDF' },
  line: { name: 'Line', nameRu: 'Строка',
    about: 'The number of the text line in the file, counted from the top of the first page, as the parser saw it',
    aboutRu: 'Номер строки текста в файле, считая от верха первой страницы, так, как её увидел парсер' },
  page: { name: 'Page', nameRu: 'Страница',
    about: 'The page of the PDF the line belongs to; page 1 decides which issuer the statement is from',
    aboutRu: 'Страница PDF, к которой относится строка; страница 1 решает, от какого банка выписка' },
  usedFor: { name: 'Used for', nameRu: 'Использовано для',
    about: 'The fields of the statement that were read from this line; an empty cell means the parser ignored the line',
    aboutRu: 'Поля выписки, которые прочитаны из этой строки; пустая ячейка означает, что парсер строку проигнорировал' },
  text: { name: 'Text', nameRu: 'Текст',
    about: 'The text of the line exactly as pdf.js extracted it from the PDF; Search lines shows only the lines with every word typed',
    aboutRu: 'Текст строки в точности так, как его извлёк pdf.js из PDF; Search lines показывает только строки со всеми введёнными словами' },
};

/** "Chase: Purchases + Cash Advances (if printed) + ...", or the note of a field the issuer does not print. */
function sourceLines(key: FieldKey): string[] {
  return fieldSources(key).map(({ bank, parts }) => {
    if (!parts) return `${bank}: same as the ${L.newBalance}`;
    return `${bank}: ${parts.map(p => p.note ?? `${p.name}${p.optional ? ' (if printed)' : ''}`).join(' + ')}`;
  });
}

const field = (k: FieldKey | DateKey, name: string, sources: string[]): RefEntry => ({ key: k, name, nameRu: NAME_RU[k], about: ABOUT[k], aboutRu: ABOUT_RU[k], sources });

/** The reference: the dates, the amounts with the labels of every issuer, the columns of the tables, then the issuers. */
export function referenceGroups(): RefGroup[] {
  return [
    { id: 'dates', title: 'Dates', titleRu: 'Даты', entries: DATE_KEYS.map(k => field(k, DATE_LABELS[k], [])) },
    { id: 'amounts', title: 'Amounts and the statement labels they are read from', titleRu: 'Суммы и подписи выписки, из которых они читаются', entries: FIELD_KEYS.map(k => field(k, FIELD_LABELS[k], sourceLines(k))) },
    { id: 'columns', title: 'Table columns', titleRu: 'Столбцы таблиц', entries: COLUMN_KEYS.map(k => ({ key: k, ...COLUMNS[k], sources: [] })) },
    { id: 'issuers', title: 'Issuers', titleRu: 'Банки', entries: ISSUERS.map(i => ({
      key: i.id,
      name: i.bank,
      nameRu: i.bank,
      about: `${i.fields.statementBalance ? `${L.statementBalance} read from its own label` : `${L.statementBalance} = ${L.newBalance}`}${i.noPayment ? '; understands "Payment Not Required"' : ''}`,
      aboutRu: `${i.fields.statementBalance ? 'Баланс выписки читается из собственной подписи' : 'Баланс выписки равен новому балансу'}${i.noPayment ? '; понимает "Payment Not Required"' : ''}`,
      sources: [],
    })) },
  ];
}

/** The entry a field or a column shows its hint from; throws on a key that has none, so a mistyped key fails a test. */
export function entryFor(key: FieldKey | DateKey | ColumnKey): RefEntry {
  for (const g of referenceGroups()) { const e = g.entries.find(x => x.key === key); if (e) return e; }
  throw new Error(`no Guide entry for ${key}`);
}

/** The texts of a reference entry the search reads: both languages, the group titles included. */
export const entryTexts = (g: RefGroup, e: RefEntry): string[] => [e.name, e.nameRu, e.about, e.aboutRu, ...e.sources, g.title, g.titleRu];
export const topicTexts = (t: Topic): string[] => [t.title, t.titleRu, ...t.body, ...t.bodyRu];
