import test from 'node:test';
import assert from 'node:assert/strict';
import {
    normalizeYmdDate,
    diffYmdDays,
    isExamTaskType,
    computePendingGradesList,
} from '../src/pending-grades-engine.js';

test('normalizeYmdDate handles ISO, unpadded ISO, timestamps, and German DD.MM.YYYY / DD.MM. formats', () => {
    assert.equal(normalizeYmdDate('2026-12-09'), '2026-12-09');
    assert.equal(normalizeYmdDate('2026-12-9'), '2026-12-09');
    assert.equal(normalizeYmdDate('2026-12-05T14:30:00.000Z'), '2026-12-05');
    assert.equal(normalizeYmdDate('05.12.2026'), '2026-12-05');
    assert.equal(normalizeYmdDate('5.12.2026'), '2026-12-05');
    assert.equal(normalizeYmdDate('5.12.26'), '2026-12-05');
    assert.equal(normalizeYmdDate('5.12.', 2026), '2026-12-05');
    assert.equal(normalizeYmdDate('31.02.2026'), '');
    assert.equal(normalizeYmdDate(''), '');
    assert.equal(normalizeYmdDate(null), '');
});

test('diffYmdDays computes exact calendar day difference', () => {
    assert.equal(diffYmdDays('2026-12-09', '2026-12-05'), 4);
    assert.equal(diffYmdDays('2026-12-09', '2026-12-09'), 0);
    assert.equal(diffYmdDays('2026-12-09', '2026-12-12'), -3);
});

test('isExamTaskType recognizes Klausur and Test case-insensitively and ignores Hausaufgabe', () => {
    assert.equal(isExamTaskType('Klausur'), true);
    assert.equal(isExamTaskType('Test'), true);
    assert.equal(isExamTaskType(' klausur '), true);
    assert.equal(isExamTaskType('Hausaufgabe'), false);
    assert.equal(isExamTaskType('Sonstige Leistung'), false);
});

test('includes overdue Tests and Klausuren whose date has passed, excludes future exams and Hausaufgaben', () => {
    const subjects = [
        { id: 'mathe', name: 'Mathe', color: '#2d694c', grades: [] },
        { id: 'eng', name: 'Englisch', color: '#3b82f6', grades: [] },
    ];
    const tasks = [
        { id: 't-past-test', title: 'Vokabeltest Unit 3', type: 'Test', subjectId: 'eng', date: '2026-12-04', done: false },
        { id: 't-past-klausur', title: 'Analysis Klausur', type: 'Klausur', subjectId: 'mathe', date: '2026-11-28', done: true },
        { id: 't-today-test', title: 'Integral Test', type: 'Test', subjectId: 'mathe', date: '2026-12-09', done: false },
        { id: 't-future-klausur', title: 'Stochastik Klausur', type: 'Klausur', subjectId: 'mathe', date: '2026-12-15', done: false },
        { id: 't-past-hw', title: 'Arbeitsblatt S. 12', type: 'Hausaufgabe', subjectId: 'mathe', date: '2026-12-02', done: false },
    ];

    const list = computePendingGradesList({
        subjects,
        tasks,
        selectedHalfYear: '11/1',
        todayStr: '2026-12-09',
    });

    assert.deepEqual(
        list.map((i) => i.taskId),
        ['t-today-test', 't-past-test', 't-past-klausur'],
    );
    assert.equal(list[0].isToday, true);
    assert.equal(list[0].isOverdue, false);
    assert.equal(list[1].isOverdue, true);
    assert.equal(list[1].overdueDays, 5);
    assert.equal(list[2].isOverdue, true);
    assert.equal(list[2].overdueDays, 11);
});

test('keeps overdue Tests/Klausuren visible across half-year transitions and class/selectedHalfYear mismatches', () => {
    const subjects = [
        { id: 'bio', name: 'Biologie', color: '#10b981', grades: [], reportCardGrades: {} },
    ];
    const tasks = [
        // Task dated in 11/1 while user is now viewing 11/2 or 12/1
        { id: 't-prev-hj', title: 'Genetik Klausur', type: 'Klausur', subjectId: 'bio', date: '2026-01-20', done: false },
        // Task dated in current school year while determineSemesterFromDate returns 11/1 for a class 11 user on 12/1 tab
        { id: 't-mismatch', title: 'Ökologie Test', type: 'Test', subjectId: 'bio', date: '2026-12-01', done: false },
    ];

    const list = computePendingGradesList({
        subjects,
        tasks,
        selectedHalfYear: '12/1',
        todayStr: '2026-12-09',
        determineSemesterFromDate: (d) => (d.startsWith('2026-01') ? '11/1' : '11/1'),
    });

    assert.deepEqual(list.map((i) => i.taskId), ['t-mismatch', 't-prev-hj']);
});

test('handles German DD.MM.YYYY / unpadded task dates without dropping overdue exams', () => {
    const subjects = [{ id: 'de', name: 'Deutsch', color: '#ef4444', grades: [] }];
    const tasks = [
        { id: 't-de', title: 'Erörterung', type: 'Klausur', subjectId: 'de', date: '5.12.2026', done: false },
        { id: 't-short', title: 'Kurztest', type: 'Test', subjectId: 'de', date: '2.12.', done: false },
    ];

    const list = computePendingGradesList({
        subjects,
        tasks,
        selectedHalfYear: '11/1',
        todayStr: '2026-12-09',
    });

    assert.deepEqual(list.map((i) => i.taskId), ['t-de', 't-short']);
    assert.equal(list[0].date, '2026-12-05');
    assert.equal(list[1].date, '2026-12-02');
});

test('omits overdue tasks once graded via sourceTaskId (even across semesters) or matching manual grade, but preserves pending grades', () => {
    const subjects = [
        {
            id: 'physik',
            name: 'Physik',
            color: '#f59e0b',
            grades: [
                { id: 'g1', points: 12, type: 'Klausur', label: 'Mechanik', date: '2026-11-10', sourceTaskId: 't-linked', semester: '11/1', pending: false },
                { id: 'g2', points: 11, type: 'Klausur', label: 'Optik', date: '2026-11-20', pending: false },
                { id: 'g3', points: 13, type: 'Sonstige Leistung', label: 'Mitarbeit', date: '2026-12-01', pending: false },
                { id: 'g4', points: 0, type: 'Klausur', label: 'Wärmelehre', date: '2026-12-03', sourceTaskId: 't-pending-linked', pending: true },
            ],
        },
    ];
    const tasks = [
        { id: 't-linked', title: 'Mechanik', type: 'Klausur', subjectId: 'physik', date: '2026-11-10' },
        { id: 't-manual-klausur', title: 'Optik Klausur', type: 'Klausur', subjectId: 'physik', date: '2026-11-20' },
        { id: 't-oral-same-day', title: 'Schwingungen Test', type: 'Test', subjectId: 'physik', date: '2026-12-01' },
        { id: 't-pending-linked', title: 'Wärmelehre', type: 'Klausur', subjectId: 'physik', date: '2026-12-03' },
    ];

    const list = computePendingGradesList({
        subjects,
        tasks,
        selectedHalfYear: '11/2',
        todayStr: '2026-12-09',
    });

    // t-linked & t-manual-klausur are graded; t-pending-linked shows once via g4 (pending: true);
    // t-oral-same-day still shows because random 'Mitarbeit' on same day doesn't hide 'Schwingungen Test'.
    assert.deepEqual(
        list.map((i) => i.key),
        ['pg-physik-g4', 'pt-t-oral-same-day'],
    );
    assert.equal(list[0].isOverdue, true);
    assert.equal(list[1].isOverdue, true);
});

test('does not resurface unlinked legacy exams from semesters closed by reportCardGrades', () => {
    const subjects = [
        {
            id: 'ges',
            name: 'Geschichte',
            color: '#8b5cf6',
            grades: [],
            reportCardGrades: { '11/1': 12 },
        },
    ];
    const tasks = [
        { id: 't-closed', title: 'Weimar Test', type: 'Test', subjectId: 'ges', date: '2025-11-15' },
        { id: 't-open', title: 'Nachkriegszeit', type: 'Klausur', subjectId: 'ges', date: '2026-12-02' },
    ];

    const list = computePendingGradesList({
        subjects,
        tasks,
        selectedHalfYear: '12/1',
        todayStr: '2026-12-09',
        determineSemesterFromDate: (d) => (d.startsWith('2025-') ? '11/1' : '12/1'),
    });

    assert.deepEqual(list.map((i) => i.taskId), ['t-open']);
});

test('supports subject fallback by name when subjectId differs and skips deleted-stage subjects', () => {
    const subjects = [
        { id: 'new-chemie', name: 'Chemie', color: '#06b6d4', grades: [] },
    ];
    const tasks = [
        { id: 't-name-match', title: 'Säuren Test', type: 'Test', subjectId: 'old-id', subjectName: 'chemie', date: '2026-12-06' },
        { id: 't-deleted', title: 'Kunst Klausur', type: 'Klausur', subjectId: 'deleted-kunst', date: '2026-12-05' },
    ];

    const list = computePendingGradesList({
        subjects,
        tasks,
        selectedHalfYear: '11/1',
        todayStr: '2026-12-09',
    });

    assert.deepEqual(list.map((i) => i.taskId), ['t-name-match']);
    assert.equal(list[0].subjectId, 'new-chemie');
});
