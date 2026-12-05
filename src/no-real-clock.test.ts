/// <reference types="bun" />
import { expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// Fixtures and tests must never read the real date: a fixture whose due date passes would turn the reminders into
// "overdue" overnight. "Today" is an argument (paymentState, upcoming, dueTotal, todayIso(now), buildIcs(.., now)).
test('no test file and no fixture reads the real clock', () => {
  const files = readdirSync(__dirname).filter(f => f.endsWith('.test.ts') && f !== 'no-real-clock.test.ts').concat('fixtures.ts');
  const offenders = files.filter(f => /new Date\(\s*\)|Date\.now\(|performance\.now\(/.test(readFileSync(join(__dirname, f), 'utf8')));
  expect(offenders).toEqual([]);
});
