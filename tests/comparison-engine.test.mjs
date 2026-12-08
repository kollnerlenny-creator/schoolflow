import test from 'node:test';
import assert from 'node:assert/strict';
import {
    normalizeSubjectName,
    subjectNamesMatch,
    classifySubjectCategory,
    calculateSubjectSemesterStats,
    computeOverallAverageForSubjects,
    buildComparisonReport
} from '../src/comparison-engine.js';

test('normalizeSubjectName, subjectNamesMatch, and classifySubjectCategory avoid substring false positives', () => {
    assert.equal(normalizeSubjectName('Mathematik'), 'mathe');
    assert.equal(normalizeSubjectName('Ev. Religion'), 'religion');
    assert.equal(subjectNamesMatch('Mathe', 'Mathematik'), true);
    assert.equal(subjectNamesMatch('Englisch', 'English'), true);
    assert.equal(classifySubjectCategory('Mathematik'), 'mint');
    assert.equal(classifySubjectCategory('Informatik'), 'mint');
    assert.equal(classifySubjectCategory('IT'), 'mint');
    assert.equal(classifySubjectCategory('Politik'), 'social');
    assert.equal(classifySubjectCategory('Wirtschaft und Recht'), 'social');
    assert.equal(classifySubjectCategory('Englisch'), 'lang');
});

test('buildComparisonReport includes unmatched subjects, LK 2x weights, reportCardGrades, and examWeightByHalfYear', () => {
    const mySubjects = [
        {
            id: 'm1',
            name: 'Mathe',
            isLK: true,
            color: '#2d694c',
            finalPoints: 11.5,
            reportCardGrade: 13, // must override finalPoints
            weight: 2
        },
        {
            id: 'm2',
            name: 'Deutsch',
            isLK: false,
            color: '#6366f1',
            finalPoints: 10,
            reportCardGrade: null,
            weight: 1
        },
        {
            id: 'm3',
            name: 'Geschichte', // only user takes this
            isLK: false,
            color: '#f59e0b',
            finalPoints: 8,
            reportCardGrade: null,
            weight: 1
        }
    ];

    const friendSubjects = [
        {
            id: 'f1',
            name: 'Mathematik',
            isLK: true,
            examWeight: 50,
            examWeightByHalfYear: { '12/1': 40 },
            grades: [
                { id: 'g1', type: 'Klausur', points: 10, semester: '12.1' }, // dot format & weighted 40%
                { id: 'g2', type: 'Mündlich', points: '15', semester: '12/1' }, // string points weighted 60%
                { id: 'g3', type: 'Klausur', points: 2, semester: '12/1', pending: true } // ignored pending
            ]
        },
        {
            id: 'f2',
            name: 'Deutsch',
            isLK: false,
            examWeight: 50,
            reportCardGrades: { '12/1': 12 }, // report card overrides raw grades
            grades: [{ id: 'g4', type: 'Klausur', points: 9, semester: '12/1' }]
        },
        {
            id: 'f3',
            name: 'Chemie', // only friend takes this
            isLK: false,
            examWeight: 50,
            grades: [{ id: 'g5', type: 'Mündlich', points: 14, date: '2026-10-12' }] // uses date fallback
        }
    ];

    const report = buildComparisonReport({
        mySubjects,
        friendSubjects,
        halfYear: '12/1',
        myClass: 12,
        friendClass: 12,
        lkBonusActive: true,
        gradeSystem: '15',
        dateToSemesterFn: () => '12/1',
        usePrecomputedMyStats: true
    });

    // User true weighted GPA across all 3 subjects: (13*2 + 10*1 + 8*1) / 4 = 44 / 4 = 11.0
    assert.equal(report.summary.myOverall, 11);
    assert.equal(report.summary.mySubjectCount, 3);

    // Friend Mathe: 10*0.4 + 15*0.6 = 4 + 9 = 13 (weight 2)
    // Friend Deutsch: reportCard 12 (weight 1)
    // Friend Chemie: 14 (weight 1)
    // True weighted GPA: (13*2 + 12*1 + 14*1) / 4 = 52 / 4 = 13.0
    assert.equal(report.summary.friendOverall, 13);
    assert.equal(report.summary.friendSubjectCount, 3);
    assert.equal(report.summary.leader, 'friend');
    assert.equal(report.summary.leadAmount, 2);
    assert.equal(report.summary.unitLabel, 'Pkt');

    // Matched head-to-head rows (Mathe tie 13 vs 13, Deutsch 10 vs 12)
    assert.equal(report.rows.length, 2);
    assert.equal(report.rows[0].myAvg, 13);
    assert.equal(report.rows[0].friendAvg, 13);
    assert.equal(report.rows[0].leader, 'tie');
    assert.equal(report.rows[1].myAvg, 10);
    assert.equal(report.rows[1].friendAvg, 12);
    assert.equal(report.rows[1].leader, 'friend');
    assert.equal(report.summary.myWins, 0);
    assert.equal(report.summary.friendWins, 1);
    assert.equal(report.summary.ties, 1);
});

test('buildComparisonReport handles 1-6 grading system (lower is better) and cumulative class <= 10 HJ2', () => {
    const mySubjects = [
        {
            id: 'm1',
            name: 'Mathe',
            examWeight: 50,
            grades: [
                { type: 'Klausur', points: 2, semester: '10/1' },
                { type: 'Mündlich', points: 1, semester: '10/2' }
            ] // avg = (2 + 1)/2 = 1.5
        },
        {
            id: 'm2',
            name: 'Religion',
            examWeight: 50,
            grades: [{ type: 'Mündlich', points: 2, semester: '10/2' }]
        }
    ];

    const friendSubjects = [
        {
            id: 'f1',
            name: 'Mathe',
            examWeight: 50,
            grades: [{ type: 'Klausur', points: 3, semester: '10/1' }] // cumulative in 10/2 -> 3.0
        },
        {
            id: 'f2',
            name: 'Ethik', // equivalent pair to Religion
            examWeight: 50,
            grades: [{ type: 'Mündlich', points: 1, semester: '10/2' }]
        }
    ];

    const report = buildComparisonReport({
        mySubjects,
        friendSubjects,
        halfYear: '10/2',
        myClass: 10,
        friendClass: 10,
        lkBonusActive: false,
        gradeSystem: '6',
        usePrecomputedMyStats: false
    });

    assert.equal(report.summary.myOverall, 1.75);
    assert.equal(report.summary.friendOverall, 2.0);
    assert.equal(report.summary.leader, 'me');
    assert.ok(Math.abs(report.summary.leadAmount - 0.25) < 1e-9);
    assert.equal(report.summary.unitLabel, 'Noten');
    assert.equal(report.summary.myWins, 1);
    assert.equal(report.summary.friendWins, 1);

    const matheRow = report.rows.find(r => r.mySubjectName === 'Mathe');
    assert.equal(matheRow.myOutcome, 'better');
    assert.equal(matheRow.friendOutcome, 'worse');

    const ethicsRow = report.rows.find(r => r.subjectName === 'Religion / Ethik');
    assert.equal(ethicsRow.myOutcome, 'worse');
    assert.equal(ethicsRow.friendOutcome, 'better');

    // Category bars in 1-6: better (lower) grade must get >50% of the visual bar
    const mintCat = report.summary.categories.find(c => c.label === 'MINT-Fächer');
    assert.equal(mintCat.leader, 'me');
    assert.ok(mintCat.myBarPct > mintCat.friendBarPct);
});

test('filterRelevantCollectionSubjects deduplicates legacy subjects_lower when Oberstufe subjects exist', () => {
    const friendSubjects = [
        { id: 'old-m', name: 'Mathe', _sourceCol: 'subjects_lower', grades: [{ points: 2, semester: '10/1' }] },
        { id: 'new-m', name: 'Mathe', _sourceCol: 'subjects', grades: [{ points: 14, semester: '12/1' }] }
    ];
    const res = computeOverallAverageForSubjects(
        friendSubjects.filter(s => s._sourceCol === 'subjects' || s.grades.some(g => g.semester === '12/1')),
        { halfYear: '12/1', targetClass: 12 }
    );
    assert.equal(res.overall, 14);

    const report = buildComparisonReport({
        mySubjects: [{ id: 'my-m', name: 'Mathe', grades: [{ points: 12, semester: '12/1' }] }],
        friendSubjects,
        halfYear: '12/1',
        myClass: 12,
        friendClass: 12
    });
    assert.equal(report.summary.friendOverall, 14);
    assert.equal(report.summary.friendSubjectCount, 1);
});

test('calculateSubjectSemesterStats falls back safely when subject has no grades', () => {
    const stats = calculateSubjectSemesterStats({ name: 'Physik', grades: [] }, { halfYear: '12/1', targetClass: 12 });
    assert.equal(stats.effectiveGrade, null);
    assert.equal(stats.finalPoints, null);
    assert.equal(stats.reportCardGrade, null);
});

test('buildComparisonReport keeps matched subjects when only one student has grades yet', () => {
    const report = buildComparisonReport({
        mySubjects: [{ id: 'm1', name: 'Physik', finalPoints: 12, weight: 1 }],
        friendSubjects: [{ id: 'f1', name: 'Physik', grades: [] }],
        halfYear: '12/1',
        myClass: 12,
        friendClass: 12,
        usePrecomputedMyStats: true
    });
    assert.equal(report.rows.length, 1);
    assert.equal(report.rows[0].myAvg, 12);
    assert.equal(report.rows[0].friendAvg, null);
    assert.equal(report.summary.myOverall, 12);
    assert.equal(report.summary.friendOverall, null);
});
