import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeDaysList,
  normalizeTaskTypeCategory,
  resolveReminderRules,
  shouldNotifyTask,
  buildTimetableToday,
  computeAverageProgressRatio,
} from './_reminder-rules.js';

test('normalizeDaysList deduplicates, filters bounds, and sorts descending', () => {
  assert.deepEqual(normalizeDaysList([1, 7, 1, 2, 99, -1]), [7, 2, 1]);
  assert.deepEqual(normalizeDaysList([], 3), [3]);
  assert.deepEqual(normalizeDaysList(null, [0, 2]), [2, 0]);
});

test('resolveReminderRules falls back cleanly for legacy configs', () => {
  const rules = resolveReminderRules({
    examRemindersEnabled: true,
    examReminderDays: 2,
    examReminderDaysList: [7, 2],
  });
  assert.deepEqual(rules.Klausur, { enabled: true, daysList: [7, 2] });
  assert.deepEqual(rules.Test, { enabled: true, daysList: [7, 2] });
  assert.deepEqual(rules.Hausaufgabe, { enabled: false, daysList: [1, 0] });
});

test('shouldNotifyTask differentiates Klausur, Test, and Hausaufgabe independently', () => {
  const cfg = {
    examRemindersEnabled: true,
    examReminderRules: {
      Klausur: { enabled: true, daysList: [7, 2] },
      Test: { enabled: false, daysList: [2, 1] },
      Hausaufgabe: { enabled: true, daysList: [1, 0] },
    },
  };

  assert.deepEqual(shouldNotifyTask({ type: 'Klausur', done: false }, 7, cfg), {
    shouldNotify: true,
    category: 'Klausur',
  });
  assert.deepEqual(shouldNotifyTask({ type: 'Klausur', done: false }, 1, cfg), {
    shouldNotify: false,
    category: 'Klausur',
  });
  assert.deepEqual(shouldNotifyTask({ type: 'Test', done: false }, 2, cfg), {
    shouldNotify: false,
    category: 'Test',
  });
  assert.deepEqual(shouldNotifyTask({ type: 'Hausaufgabe', done: false }, 0, cfg), {
    shouldNotify: true,
    category: 'Hausaufgabe',
  });
  assert.deepEqual(shouldNotifyTask({ type: 'Hausaufgabe', done: true }, 0, cfg), {
    shouldNotify: false,
    category: null,
  });
});

test('normalizeTaskTypeCategory maps task variants safely', () => {
  assert.equal(normalizeTaskTypeCategory('Klausur'), 'Klausur');
  assert.equal(normalizeTaskTypeCategory('Test'), 'Test');
  assert.equal(normalizeTaskTypeCategory('Hausaufgabe'), 'Hausaufgabe');
  assert.equal(normalizeTaskTypeCategory('Hausaufgaben'), 'Hausaufgabe');
  assert.equal(normalizeTaskTypeCategory('Projekt'), null);
});

test('buildTimetableToday resolves subject names, colors, and slot order', () => {
  const tt = { mo: ['s1', 'missing', 's2'] };
  const subs = {
    s1: { id: 's1', name: 'Mathe', color: '#2d694c', isLK: true },
    s2: { id: 's2', name: 'Physik', color: '#2563eb', isLK: false },
  };
  assert.deepEqual(buildTimetableToday(tt, subs, 'mo'), [
    { id: 's1', name: 'Mathe', color: '#2d694c', isLK: true, slot: 1 },
    { id: 's2', name: 'Physik', color: '#2563eb', isLK: false, slot: 3 },
  ]);
});

test('computeAverageProgressRatio scales both 0-15 and 1-6 grading systems', () => {
  assert.equal(computeAverageProgressRatio(15, '15', true), 1);
  assert.equal(computeAverageProgressRatio(7.5, '15', true), 0.5);
  assert.equal(computeAverageProgressRatio(1.0, '6', true), 1);
  assert.equal(computeAverageProgressRatio(6.0, '6', true), 0.05);
  assert.equal(computeAverageProgressRatio(12, '15', false), 0);
});
