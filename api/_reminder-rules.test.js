import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeDaysList,
  normalizeTaskTypeCategory,
  resolveReminderRules,
  shouldNotifyTask,
  getIsoWeekNumber,
  resolveActiveTimetableWeek,
  buildTimetableToday,
  calculateGoalNeededGrade,
  filterPlannerTasks,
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

test('buildTimetableToday resolves subject names, colors, slot order, A/B week, and metadata', () => {
  const tt = { mo: ['s1', 'missing', 's2'] };
  const weekB = { mo: ['s2'] };
  const subs = {
    s1: { id: 's1', name: 'Mathe', color: '#2d694c', isLK: true },
    s2: { id: 's2', name: 'Physik', color: '#2563eb', isLK: false },
  };
  assert.deepEqual(buildTimetableToday(tt, subs, 'mo'), [
    { id: 's1', name: 'Mathe', color: '#2d694c', isLK: true, slot: 1 },
    { id: 's2', name: 'Physik', color: '#2563eb', isLK: false, slot: 3 },
  ]);

  const weekBLessons = buildTimetableToday(tt, subs, 'mo', {
    abEnabled: true,
    activeWeekMode: 'B',
    weekB,
    slotMeta: {
      'B__mo__s2': { time: '09:45', room: 'Ph2', teacher: 'Fr. Becker' },
    },
  });
  assert.deepEqual(weekBLessons, [
    { id: 's2', name: 'Physik', color: '#2563eb', isLK: false, slot: 1, time: '09:45', room: 'Ph2', teacher: 'Fr. Becker' },
  ]);
});

test('resolveActiveTimetableWeek maps ISO odd/even weeks cleanly in auto mode', () => {
  // 2026-01-05 is ISO Week 2 (even -> B), 2026-01-12 is ISO Week 3 (odd -> A)
  assert.equal(getIsoWeekNumber(new Date('2026-01-05T12:00:00Z')), 2);
  assert.equal(resolveActiveTimetableWeek({ timetableABEnabled: false }, new Date('2026-01-05T12:00:00Z')), 'A');
  assert.equal(resolveActiveTimetableWeek({ timetableABEnabled: true, timetableActiveWeekMode: 'auto' }, new Date('2026-01-05T12:00:00Z')), 'B');
  assert.equal(resolveActiveTimetableWeek({ timetableABEnabled: true, timetableActiveWeekMode: 'auto' }, new Date('2026-01-12T12:00:00Z')), 'A');
  assert.equal(resolveActiveTimetableWeek({ timetableABEnabled: true, timetableActiveWeekMode: 'A' }, new Date('2026-01-05T12:00:00Z')), 'A');
});

test('calculateGoalNeededGrade handles 1-6 decimals and multi-grade horizon', () => {
  const resSingle = calculateGoalNeededGrade({
    grades: [{ type: 'Sonstige Leistung', points: 3 }],
    examWeight: 0,
    category: 'other',
    target: 2.0,
    upcomingCount: 1,
    gradeSystem: '6',
  });
  assert.equal(resSingle.status, 'ok');
  assert.equal(resSingle.neededAvg, 1);

  const resMulti = calculateGoalNeededGrade({
    grades: [{ type: 'Sonstige Leistung', points: 4 }],
    examWeight: 0,
    category: 'other',
    target: 2.5,
    upcomingCount: 2,
    gradeSystem: '6',
  });
  // (2.5 * 3 - 4) / 2 = 1.75
  assert.equal(resMulti.status, 'ok');
  assert.equal(Number(resMulti.neededAvg.toFixed(2)), 1.75);
});

test('filterPlannerTasks filters Hausaufgaben individually and matches search queries', () => {
  const sample = [
    { id: '1', title: 'Analysis Klausur', type: 'Klausur', subject: { name: 'Mathe' }, notes: 'Integrale' },
    { id: '2', title: 'Vokabeln S. 42', type: 'Hausaufgabe', subject: { name: 'Englisch' }, notes: 'Unit 4' },
    { id: '3', title: 'Optik WÜ', type: 'Test', subject: { name: 'Physik' }, notes: 'Linsen' },
  ];
  assert.deepEqual(filterPlannerTasks(sample, ['Hausaufgabe'], '').map((t) => t.id), ['2']);
  assert.deepEqual(filterPlannerTasks(sample, ['Klausur', 'Test', 'Hausaufgabe'], 'physik').map((t) => t.id), ['3']);
  assert.deepEqual(filterPlannerTasks(sample, ['Klausur', 'Test', 'Hausaufgabe'], 'unit 4').map((t) => t.id), ['2']);
});

test('computeAverageProgressRatio scales both 0-15 and 1-6 grading systems', () => {
  assert.equal(computeAverageProgressRatio(15, '15', true), 1);
  assert.equal(computeAverageProgressRatio(7.5, '15', true), 0.5);
  assert.equal(computeAverageProgressRatio(1.0, '6', true), 1);
  assert.equal(computeAverageProgressRatio(6.0, '6', true), 0.05);
  assert.equal(computeAverageProgressRatio(12, '15', false), 0);
});

