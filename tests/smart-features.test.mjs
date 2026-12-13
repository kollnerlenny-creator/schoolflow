import test from 'node:test';
import assert from 'node:assert/strict';
import {
    parseQuickCaptureInput,
    getTimeOfDayFocusMode,
    getTomorrowSchoolPreview,
    suggestTimetableContext,
    buildExamPrepSubtasks,
    computeSubjectTrend,
    getDeadlineUrgency,
    evaluateAbiturSafeCheck,
    parseTimetableImportText,
    applyPrivacyToFriendSubjects,
    calculateSubjectGoal
} from '../src/smart-features-engine.js';

const SAMPLE_SUBJECTS = [
    { id: 's-ma', name: 'Mathe', isLK: true, color: '#6366f1', examWeight: 50, grades: [] },
    { id: 's-en', name: 'Englisch', isLK: false, color: '#10b981', examWeight: 40, grades: [] },
    { id: 's-ph', name: 'Physik', isLK: true, color: '#f59e0b', examWeight: 50, grades: [] },
    { id: 's-ge', name: 'Geschichte', isLK: false, color: '#ec4899', examWeight: 40, grades: [] }
];

test('parseQuickCaptureInput erkennt Note mit Punkten & Typ', () => {
    const res = parseQuickCaptureInput('Mathe Test 13 Punkte heute', SAMPLE_SUBJECTS, '2026-12-13', '15');
    assert.equal(res.ok, true);
    assert.equal(res.kind, 'grade');
    assert.equal(res.subjectId, 's-ma');
    assert.equal(res.type, 'Test');
    assert.equal(res.points, 13);
    assert.equal(res.date, '2026-12-13');
});

test('parseQuickCaptureInput erkennt Hausaufgabe mit Wochentag "bis Fr"', () => {
    // 2026-12-13 ist ein Sonntag -> nächster Freitag = 2026-12-18
    const res = parseQuickCaptureInput('Physik HA S. 42 Nr. 3 bis Fr', SAMPLE_SUBJECTS, '2026-12-13', '15');
    assert.equal(res.ok, true);
    assert.equal(res.kind, 'task');
    assert.equal(res.subjectId, 's-ph');
    assert.equal(res.type, 'Hausaufgabe');
    assert.equal(res.date, '2026-12-18');
    assert.match(res.title, /S\. 42 Nr\. 3/);
});

test('parseQuickCaptureInput erkennt Klausur mit Datum DD.MM.', () => {
    const res = parseQuickCaptureInput('Englisch Klausur 14.12. Textanalyse', SAMPLE_SUBJECTS, '2026-12-01', '15');
    assert.equal(res.ok, true);
    assert.equal(res.kind, 'task');
    assert.equal(res.subjectId, 's-en');
    assert.equal(res.type, 'Klausur');
    assert.equal(res.date, '2026-12-14');
    assert.equal(res.title, 'Textanalyse');
});

test('getTimeOfDayFocusMode unterscheidet Vormittag, Nachmittag und Abend', () => {
    assert.equal(getTimeOfDayFocusMode(new Date(2026, 11, 14, 9, 15)).mode, 'morning');
    assert.equal(getTimeOfDayFocusMode(new Date(2026, 11, 14, 15, 30)).mode, 'afternoon');
    const evening = getTimeOfDayFocusMode(new Date(2026, 11, 14, 20, 0));
    assert.equal(evening.mode, 'evening');
    assert.equal(evening.tomorrowPreviewRecommended, true);
});

test('getTomorrowSchoolPreview zeigt am Freitagabend den Montag voraus', () => {
    const fridayNight = new Date(2026, 11, 11, 20, 30); // Freitag
    const preview = getTomorrowSchoolPreview({
        timetable: { mo: ['s-ma', 's-en'] },
        subjects: SAMPLE_SUBJECTS,
        tasks: [{ id: 't1', subjectId: 's-ma', title: 'Übungsblatt', date: '2026-12-14', done: false }],
        now: fridayNight
    });
    assert.equal(preview.weekdayKey, 'mo');
    assert.equal(preview.dateStr, '2026-12-14');
    assert.equal(preview.lessons.length, 2);
    assert.equal(preview.dueTasks.length, 1);
});

test('suggestTimetableContext findet laufendes Fach & nächstes Unterrichtsdatum', () => {
    const monMorning = new Date(2026, 11, 14, 8, 25); // Montag 08:25
    const ctx = suggestTimetableContext({
        timetable: { mo: ['s-ph'], mi: ['s-ph', 's-en'] },
        timetableSlotMeta: { 'A:mo:s-ph': { time: '08:00-09:30', room: '204' } },
        subjects: SAMPLE_SUBJECTS,
        now: monMorning
    });
    assert.equal(ctx.activeSubjectId, 's-ph');
    assert.equal(ctx.nextLessonDateBySubject['s-en'], '2026-12-16');
});

test('buildExamPrepSubtasks erzeugt 3 Vorbereitungs-Schritte', () => {
    const steps = buildExamPrepSubtasks([]);
    assert.equal(steps.length, 3);
    assert.equal(steps.every(s => s.done === false), true);
});

test('computeSubjectTrend berechnet Halbjahrestrend korrekt', () => {
    const subj = {
        id: 's-ma',
        name: 'Mathe',
        examWeight: 50,
        grades: [
            { id: '1', points: 10, type: 'Klausur', semester: '11/2', pending: false },
            { id: '2', points: 12, type: 'Klausur', semester: '12/1', pending: false }
        ]
    };
    const trend = computeSubjectTrend({
        subject: subj,
        selectedHalfYear: '12/1',
        halfYears: ['11/1', '11/2', '12/1', '12/2']
    });
    assert.equal(trend.hasTrend, true);
    assert.equal(trend.direction, 'up');
    assert.equal(trend.delta, 2);
    assert.equal(trend.formattedDelta, '+2,0');
});

test('getDeadlineUrgency und evaluateAbiturSafeCheck erkennen Dringlichkeit und 0-Punkte-Risiko', () => {
    assert.equal(getDeadlineUrgency(1).level, 'critical');
    assert.equal(getDeadlineUrgency(4).level, 'soon');
    assert.equal(getDeadlineUrgency(10).level, 'calm');

    const safeCheck = evaluateAbiturSafeCheck(
        { eingebrachte_kurse: [{ fach: 'Physik', halbjahr: '12/1', punkte: 0, isLK: true }] },
        [],
        '15'
    );
    assert.equal(safeCheck.status, 'danger');
    assert.equal(safeCheck.zeroSubjects.length, 1);
});

test('parseTimetableImportText unterstützt CSV, Textliste und ICS', () => {
    const csvRes = parseTimetableImportText(
        'Mo;08:00-09:30;Mathe;R.204\nDi;09:45-11:15;Englisch;R.102',
        SAMPLE_SUBJECTS
    );
    assert.deepEqual(csvRes.daysMap.mo, ['s-ma']);
    assert.deepEqual(csvRes.daysMap.di, ['s-en']);
    assert.equal(csvRes.slotMeta['mo:s-ma'].room, 'R.204');

    const icsRes = parseTimetableImportText(
        `BEGIN:VCALENDAR\nBEGIN:VEVENT\nDTSTART:20261214T080000\nDTEND:20261214T093000\nSUMMARY:Physik LK\nLOCATION:Hörsaal 1\nEND:VEVENT\nEND:VCALENDAR`,
        SAMPLE_SUBJECTS
    );
    assert.deepEqual(icsRes.daysMap.mo, ['s-ph']);
    assert.equal(icsRes.slotMeta['mo:s-ph'].room, 'Hörsaal 1');
});

test('applyPrivacyToFriendSubjects schützt Noten bei deaktivierter Notenfreigabe', () => {
    const hidden = applyPrivacyToFriendSubjects(
        { uid: 'u2', hideGradesFromFriends: true },
        [{ id: 's1', name: 'Mathe', grades: [{ points: 14 }], reportCardGrades: { '12/1': 14 } }]
    );
    assert.equal(hidden.gradesVisible, false);
    assert.deepEqual(hidden.subjects[0].grades, []);
    assert.deepEqual(hidden.subjects[0].reportCardGrades, {});
});

test('calculateSubjectGoal berücksichtigt Zeugnis-Rundung (ab K - 0,5 -> K Punkte)', () => {
    // Beispiel Ethik: 50/50 Wertung, 11 NP Klausur, 11 NP Sonstige -> Ziel 11 NP halten = mindestens 9 NP (ergibt 10,5 Ø -> gerundet 11)
    const ethikRes = calculateSubjectGoal({
        grades: [
            { points: 11, type: 'Klausur', pending: false },
            { points: 11, type: 'Sonstige Leistung', pending: false }
        ],
        examWeight: 50,
        goalTargetPoints: 11,
        goalCategory: 'other',
        upcomingCount: 1,
        gradeSystem: '15'
    });
    assert.equal(ethikRes.status, 'ok');
    assert.equal(ethikRes.effectiveTarget, 10.5);
    assert.equal(ethikRes.neededAvg, 9);
    assert.equal(ethikRes.minIntegerGrade, 9);

    // Ziel 0 Punkte in 15-Punkte-System bleibt bei 0 (kein falsy-Fallback auf 10)
    const zeroTarget = calculateSubjectGoal({
        grades: [{ points: 2, type: 'Klausur', pending: false }],
        examWeight: 50,
        goalTargetPoints: 0,
        goalCategory: 'other',
        upcomingCount: 1,
        gradeSystem: '15'
    });
    assert.equal(zeroTarget.reportCardTarget, 0);
    assert.equal(zeroTarget.status, 'trivial');

    // 1-6 Notensystem rechnet exakt auf Wunsch-Durchschnitt (z. B. 2.0)
    const sekRes = calculateSubjectGoal({
        grades: [
            { points: 2, type: 'Klausur', pending: false },
            { points: 3, type: 'Sonstige Leistung', pending: false }
        ],
        examWeight: 50,
        goalTargetPoints: 2.0,
        goalCategory: 'other',
        upcomingCount: 1,
        gradeSystem: '6'
    });
    assert.equal(sekRes.status, 'ok');
    assert.equal(sekRes.neededAvg, 1);
});

