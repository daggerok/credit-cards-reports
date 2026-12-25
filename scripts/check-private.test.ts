/// <reference types="bun" />
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { cardLikeLines, luhn } from './check-private';

// test numbers are built at run time so this file holds none of them
const visa = ['4111', '1111', '1111', '1111'];
const amex = ['3782', '822463', '10005'];

describe('card-number-like values', () => {
  test('Luhn', () => {
    expect(luhn(visa.join(''))).toBe(true);
    expect(luhn(amex.join(''))).toBe(true);
    expect(luhn('4111111111111112')).toBe(false);
  });

  test('grouped, plain and Amex-grouped numbers are found by line', () => {
    expect(cardLikeLines(`ok\nAccount# ${visa.join(' ')}\n${visa.join('')}\n${amex.join(' ')}\n${visa.join('-')}`)).toEqual([2, 3, 4, 5]);
  });

  test('masked numbers, failing checksums, decimals and longer digit runs are not', () => {
    expect(cardLikeLines(`Account Number: XXXX XXXX XXXX 1234\n4111 1111 1111 1112\n0.${visa.join('')}\n${visa.join('')}99999`)).toEqual([]);
  });
});

// the script runs in a repo of its own (its root is the folder above it), under the ignored node_modules
describe('file names git would quote', () => {
  const base = join(__dirname, '..', 'node_modules');
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_')));
  const pdf = 'Выписка Demo 1111.pdf';
  const note = 'заметка 2222.txt';
  let repo = '';

  const git = (...args: string[]) => {
    const run = Bun.spawnSync(['git', '-c', 'user.name=Demo', '-c', 'user.email=demo@example.com', '-c', 'commit.gpgsign=false', ...args], { cwd: repo, env });
    if (run.exitCode !== 0) throw new Error(run.stderr.toString());
  };
  const check = (mode: string) => {
    const run = Bun.spawnSync([process.execPath, join(repo, 'scripts', 'check-private.ts'), mode], { cwd: repo, env });
    return { code: run.exitCode, out: run.stdout.toString() };
  };
  const expectBoth = (mode: string) => {
    const { code, out } = check(mode);
    expect(code).toBe(1);
    expect(out).toContain(`${pdf}: a PDF`);
    expect(out).toContain(`${note}: card-number-like value`);
  };

  beforeAll(() => {
    mkdirSync(base, { recursive: true });
    repo = mkdtempSync(join(base, '.check-private-'));
    mkdirSync(join(repo, 'scripts'));
    copyFileSync(join(__dirname, 'check-private.ts'), join(repo, 'scripts', 'check-private.ts'));
    git('init', '-q');
    git('config', 'core.quotePath', 'true');
    git('config', 'core.hooksPath', '/dev/null');
    writeFileSync(join(repo, pdf), 'Demo');
    writeFileSync(join(repo, note), visa.join(' '));
  });
  afterAll(() => rmSync(repo, { recursive: true, force: true }));

  test('untracked files are checked', () => expectBoth('--check'));

  test('staged files are checked', () => {
    git('add', '-A');
    expectBoth('--pre-commit');
  });

  test('removed files stay found in the history, each version reported once', () => {
    git('commit', '-qm', 'add');
    git('commit', '-qm', 'same files', '--allow-empty');
    git('rm', '-q', pdf, note);
    git('commit', '-qm', 'remove');
    expectBoth('--check-history');
    expect(check('--check-history').out.match(/^PRIVATE /gm)).toHaveLength(2);
    expect(check('--check').code).toBe(0);
  });
});
