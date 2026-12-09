/// <reference types="bun" />
import { beforeEach, expect, test } from 'bun:test';
import { closeGuide, getGuideState, markTarget, openGuide, resetGuide, setGuideQuery, spendTarget } from './guide-state';
import { askFor } from './HelpMark';
import { tipSpot } from './tip-spot';

beforeEach(resetGuide);

test('📖 opens the Guide as it was left; a jump types the search and names the entry, again scrolls again', () => {
  setGuideQuery('interest');
  openGuide();
  expect(getGuideState()).toEqual({ open: true, query: 'interest', target: '', jump: 0 });
  closeGuide();
  openGuide(askFor('dueDate'));
  expect(getGuideState()).toEqual({ open: true, query: 'Payment Due Date', target: 'dueDate', jump: 1 });
  openGuide(askFor('dueDate'));
  expect(getGuideState().jump).toBe(2);
  spendTarget('dueDate');
  expect(getGuideState().target).toBe('');
  spendTarget('other');
  expect(getGuideState().query).toBe('Payment Due Date');
});

test('the target is marked only when the search left its entry in view', () => {
  expect(markTarget(['dueDate', 'fees'], 'fees')).toBe('fees');
  expect(markTarget(['dueDate'], 'fees')).toBeNull();
  expect(markTarget(['fees'], '')).toBeNull();
});

test('a tooltip opens on the side with more room, inside the window, no taller than that room', () => {
  const view = { width: 1000, height: 800 };
  const low = tipSpot({ anchor: { left: 400, top: 600, bottom: 620 }, width: 320, view });
  expect(low).toEqual({ left: 400, bottom: 206, maxHeight: 586 });
  const high = tipSpot({ anchor: { left: 900, top: 100, bottom: 120 }, width: 320, view });
  expect(high).toEqual({ left: 672, top: 126, maxHeight: 666 });
});
