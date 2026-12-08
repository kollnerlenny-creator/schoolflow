// Pure comparison & weighted-average calculations for Schooly friend duels

export const SUBJECT_ALIASES = [
    ['mathe', 'mathematik', 'math'],
    ['deutsch', 'deutsche sprache', 'deu'],
    ['englisch', 'english', 'eng'],
    ['französisch', 'franzoesisch', 'französich', 'franz', 'français'],
    ['spanisch', 'español', 'span'],
    ['latein', 'lat'],
    ['physik', 'phy'],
    ['chemie', 'che'],
    ['biologie', 'bio'],
    ['geschichte', 'gesch', 'history'],
    ['geographie', 'geo', 'erdkunde', 'geogr', 'geography'],
    ['informatik', 'info', 'it'],
    ['musik', 'mus', 'mu'],
    ['kunst', 'bildende kunst', 'bk', 'bildkunst', 'ku'],
    ['sport', 'spo', 'sportkunde'],
    ['religion', 'reli', 'rel', 'religionslehre', 'ev. religion', 'kath. religion', 'evangelische religion', 'katholische religion', 'evangelische religionslehre', 'katholische religionslehre', 'ev religion', 'kath religion'],
    ['ethik', 'eth', 'ethiklehre', 'werte und normen'],
    ['wirtschaft', 'wirt', 'wirtschaftslehre', 'grw', 'wirtschaft und recht'],
    ['gemeinschaftskunde', 'gk', 'sozialkunde', 'sozi', 'gemeinschafts- und wirtschaftskunde'],
    ['politik', 'politikwissenschaft', 'pol'],
    ['philosophie', 'philo', 'phil'],
    ['theater', 'darstellendes spiel', 'ds'],
    ['pädagogik', 'päd', 'erziehungswissenschaft'],
    ['psychologie', 'psy']
];

export const EQUIVALENT_SUBJECT_PAIRS = [
    ['religion', 'ethik'],
    ['kunst', 'musik']
];

const MINT_NORMS = new Set(['mathe', 'physik', 'chemie', 'biologie', 'informatik', 'astronomie', 'technik', 'naturwissenschaften', 'nwt', 'mint']);
const MINT_TOKENS = new Set(['mathe', 'mathematik', 'math', 'physik', 'phy', 'chemie', 'che', 'biologie', 'bio', 'informatik', 'info', 'it', 'technik', 'nwt']);
const LANG_NORMS = new Set(['deutsch', 'englisch', 'französisch', 'spanisch', 'latein', 'russisch', 'italienisch', 'griechisch']);
const LANG_TOKENS = new Set(['deutsch', 'deu', 'englisch', 'english', 'eng', 'französisch', 'franzoesisch', 'franz', 'français', 'spanisch', 'español', 'span', 'latein', 'lat', 'russisch', 'italienisch']);

export function normalizeSemesterKey(sem) {
    return String(sem || '').trim().replace('.', '/');
}

export function parseClassFromHalfYear(halfYear) {
    const norm = normalizeSemesterKey(halfYear);
    if (!norm.includes('/')) return null;
    const cls = Number(norm.split('/')[0]);
    return Number.isFinite(cls) ? cls : null;
}

export function resolveRelevantSemesters(halfYear, targetClass = null) {
    const norm = normalizeSemesterKey(halfYear);
    if (!norm) return [];
    if (norm.includes('/')) {
        const [cls, hj] = norm.split('/').map(Number);
        const effectiveClass = (targetClass !== null && targetClass !== undefined && Number.isFinite(Number(targetClass)))
            ? Number(targetClass)
            : cls;
        if (hj === 2 && effectiveClass <= 10 && Number.isFinite(cls)) {
            return [`${cls}/1`, `${cls}/2`];
        }
    }
    return [norm];
}

export function normalizeSubjectName(name) {
    const n = String(name || '').toLowerCase().trim().replace(/\s+/g, ' ');
    const group = SUBJECT_ALIASES.find(g => g.some(alias => n === alias || n.startsWith(alias + ' ') || n.endsWith(' ' + alias)));
    return group ? group[0] : n;
}

export function findEquivalentPair(name) {
    const norm = normalizeSubjectName(name);
    return EQUIVALENT_SUBJECT_PAIRS.find(pair => pair.includes(norm)) || null;
}

export function subjectNamesMatch(a, b) {
    const na = String(a || '').toLowerCase().trim().replace(/\s+/g, ' ');
    const nb = String(b || '').toLowerCase().trim().replace(/\s+/g, ' ');
    if (!na || !nb) return false;
    if (na === nb) return true;
    const group = SUBJECT_ALIASES.find(g => g.includes(na) && g.includes(nb));
    if (group) return true;
    if (normalizeSubjectName(na) === normalizeSubjectName(nb)) return true;
    if (na.length >= 4 && nb.includes(na)) return true;
    if (nb.length >= 4 && na.includes(nb)) return true;
    return false;
}

export function classifySubjectCategory(name) {
    const raw = String(name || '').toLowerCase().trim().replace(/\s+/g, ' ');
    const norm = normalizeSubjectName(raw);
    if (MINT_NORMS.has(norm)) return 'mint';
    if (LANG_NORMS.has(norm)) return 'lang';
    const tokens = raw.split(/[\s/&,+()-]+/).filter(Boolean);
    if (tokens.some(t => MINT_TOKENS.has(t))) return 'mint';
    if (tokens.some(t => LANG_TOKENS.has(t))) return 'lang';
    if (['mathematik', 'physik', 'chemie', 'biologie', 'informatik'].some(k => raw.includes(k))) return 'mint';
    if (['deutsch', 'englisch', 'französisch', 'franzoesisch', 'spanisch', 'latein'].some(k => raw.includes(k))) return 'lang';
    return 'social';
}

export function resolveSubjectExamWeight(subject, halfYear) {
    if (!subject) return 50;
    const norm = normalizeSemesterKey(halfYear);
    const override = subject.examWeightByHalfYear?.[norm] ?? subject.examWeightByHalfYear?.[halfYear];
    if (override !== undefined && override !== null && override !== '' && Number.isFinite(Number(override))) {
        return Number(override);
    }
    if (subject.examWeight !== undefined && subject.examWeight !== null && subject.examWeight !== '' && Number.isFinite(Number(subject.examWeight))) {
        return Number(subject.examWeight);
    }
    return 50;
}

function toFiniteGradeNumber(val) {
    if (val === null || val === undefined || val === '') return null;
    const n = Number(val);
    return Number.isFinite(n) ? n : null;
}

export function calculateSubjectSemesterStats(subject, {
    halfYear,
    targetClass = null,
    lkBonusActive = true,
    dateToSemesterFn = null,
    usePrecomputedFinal = false
} = {}) {
    const normHalfYear = normalizeSemesterKey(halfYear);
    const relevantSems = resolveRelevantSemesters(normHalfYear, targetClass);

    let reportCardGrade = null;
    if (usePrecomputedFinal && subject && Object.prototype.hasOwnProperty.call(subject, 'reportCardGrade')) {
        reportCardGrade = toFiniteGradeNumber(subject.reportCardGrade);
    } else if (subject?.reportCardGrades && normHalfYear) {
        reportCardGrade = toFiniteGradeNumber(subject.reportCardGrades[normHalfYear] ?? subject.reportCardGrades[halfYear]);
    }

    let finalPoints = null;
    if (usePrecomputedFinal && subject && Object.prototype.hasOwnProperty.call(subject, 'finalPoints')) {
        finalPoints = toFiniteGradeNumber(subject.finalPoints);
    } else {
        const allGrades = subject?.grades || subject?.semesterGrades || [];
        const matchedGrades = allGrades.filter((g) => {
            if (!g || g.pending) return false;
            const pts = toFiniteGradeNumber(g.points);
            if (pts === null) return false;
            if (g.semester) {
                return relevantSems.includes(normalizeSemesterKey(g.semester));
            }
            if (g.date && typeof dateToSemesterFn === 'function') {
                const resolved = normalizeSemesterKey(dateToSemesterFn(g.date, targetClass));
                return relevantSems.includes(resolved);
            }
            return false;
        });

        if (matchedGrades.length > 0) {
            const examWeight = resolveSubjectExamWeight(subject, normHalfYear);
            const wE = examWeight / 100;
            const exams = matchedGrades.filter(g => g.type === 'Klausur');
            const others = matchedGrades.filter(g => g.type !== 'Klausur');
            const avgE = exams.length
                ? exams.reduce((acc, g) => acc + Number(g.points), 0) / exams.length
                : null;
            const avgO = others.length
                ? others.reduce((acc, g) => acc + Number(g.points), 0) / others.length
                : null;
            if (avgE !== null && avgO !== null) finalPoints = (avgE * wE) + (avgO * (1 - wE));
            else if (avgE !== null) finalPoints = avgE;
            else if (avgO !== null) finalPoints = avgO;
        }
    }

    const effectiveGrade = reportCardGrade !== null ? reportCardGrade : finalPoints;
    const isLK = Boolean(subject?.isLK);
    const weight = (usePrecomputedFinal && Number.isFinite(Number(subject?.weight)))
        ? Number(subject.weight)
        : ((isLK && lkBonusActive) ? 2 : 1);

    return {
        finalPoints,
        reportCardGrade,
        effectiveGrade,
        isLK,
        weight
    };
}

export function filterRelevantCollectionSubjects(subjects = [], halfYear) {
    const list = Array.isArray(subjects) ? subjects.filter(Boolean) : [];
    const halfYearClass = parseClassFromHalfYear(halfYear);
    if (halfYearClass === null) return list;
    const preferredCol = halfYearClass >= 11 ? 'subjects' : 'subjects_lower';
    const hasPreferredCol = list.some(s => s._sourceCol === preferredCol);
    if (!hasPreferredCol) return list;

    const seenPreferredNames = new Set(
        list
            .filter(s => s._sourceCol === preferredCol && s.name)
            .map(s => normalizeSubjectName(s.name))
    );

    return list.filter((s) => {
        if (!s._sourceCol || s._sourceCol === preferredCol) return true;
        // Opposite collection (e.g. legacy class 10 subjects_lower when viewing 12/1):
        // drop if preferred collection already defines the subject or it has no matching grades for this halfYear.
        if (s.name && seenPreferredNames.has(normalizeSubjectName(s.name))) return false;
        const stats = calculateSubjectSemesterStats(s, { halfYear, targetClass: halfYearClass });
        return stats.effectiveGrade !== null;
    });
}

export function computeOverallAverageForSubjects(subjects = [], options = {}) {
    const evaluated = (Array.isArray(subjects) ? subjects : []).map((s) => ({
        subject: s,
        ...calculateSubjectSemesterStats(s, options)
    }));
    const active = evaluated.filter(e => e.effectiveGrade !== null);
    let sump = 0;
    let sumW = 0;
    for (const item of active) {
        sump += item.effectiveGrade * item.weight;
        sumW += item.weight;
    }
    return {
        overall: sumW > 0 ? sump / sumW : null,
        activeCount: active.length,
        evaluated
    };
}

export function isGradeBetter(a, b, gradeSystem = '15', epsilon = 0.005) {
    if (a === null || b === null || a === undefined || b === undefined) return false;
    return gradeSystem === '6' ? (a < b - epsilon) : (a > b + epsilon);
}

export function compareGradesOutcome(myVal, friendVal, gradeSystem = '15', epsilon = 0.005) {
    if (myVal === null || friendVal === null || myVal === undefined || friendVal === undefined) {
        return { leader: null, myOutcome: null, friendOutcome: null };
    }
    if (Math.abs(myVal - friendVal) <= epsilon) {
        return { leader: 'tie', myOutcome: 'tie', friendOutcome: 'tie' };
    }
    const iLead = isGradeBetter(myVal, friendVal, gradeSystem, epsilon);
    return iLead
        ? { leader: 'me', myOutcome: 'better', friendOutcome: 'worse' }
        : { leader: 'friend', myOutcome: 'worse', friendOutcome: 'better' };
}

function computeBarPercentages(myAvg, friendAvg, gradeSystem = '15') {
    if (myAvg === null && friendAvg === null) return { myBarPct: 50, friendBarPct: 50 };
    if (myAvg === null) return { myBarPct: 0, friendBarPct: 100 };
    if (friendAvg === null) return { myBarPct: 100, friendBarPct: 0 };

    if (gradeSystem === '6') {
        const myStrength = Math.max(0.2, 7 - myAvg);
        const friendStrength = Math.max(0.2, 7 - friendAvg);
        const total = myStrength + friendStrength;
        return {
            myBarPct: total > 0 ? (myStrength / total) * 100 : 50,
            friendBarPct: total > 0 ? (friendStrength / total) * 100 : 50
        };
    }

    const total = Math.max(0, myAvg) + Math.max(0, friendAvg);
    if (total <= 0) return { myBarPct: 50, friendBarPct: 50 };
    return {
        myBarPct: (Math.max(0, myAvg) / total) * 100,
        friendBarPct: (Math.max(0, friendAvg) / total) * 100
    };
}

export function buildComparisonReport({
    mySubjects = [],
    friendSubjects = [],
    halfYear = '',
    myClass = null,
    friendClass = null,
    lkBonusActive = true,
    gradeSystem = '15',
    dateToSemesterFn = null,
    usePrecomputedMyStats = false
} = {}) {
    const cleanMySubjects = Array.isArray(mySubjects) ? mySubjects.filter(Boolean) : [];
    const scopedFriendSubjects = filterRelevantCollectionSubjects(friendSubjects, halfYear);
    const halfYearClass = parseClassFromHalfYear(halfYear);
    const effectiveFriendClass = (friendClass !== null && friendClass !== undefined && Number.isFinite(Number(friendClass)))
        ? Number(friendClass)
        : halfYearClass;

    const myStatsByIdx = cleanMySubjects.map((s) =>
        calculateSubjectSemesterStats(s, {
            halfYear,
            targetClass: myClass ?? halfYearClass,
            lkBonusActive,
            dateToSemesterFn,
            usePrecomputedFinal: usePrecomputedMyStats
        })
    );

    const friendStatsByIdx = scopedFriendSubjects.map((fs) =>
        calculateSubjectSemesterStats(fs, {
            halfYear,
            targetClass: effectiveFriendClass,
            lkBonusActive,
            dateToSemesterFn,
            usePrecomputedFinal: false
        })
    );

    const usedFriendKeys = new Set();
    const friendKey = (fs, idx) => fs?.id ? `id:${fs.id}` : `idx:${idx}`;
    const matchedFriendBySubjIdx = new Map();

    const pickBestFriendMatch = (predicate) => {
        let bestIdx = -1;
        let bestAvg = null;
        scopedFriendSubjects.forEach((fs, idx) => {
            if (usedFriendKeys.has(friendKey(fs, idx))) return;
            if (!predicate(fs)) return;
            const avg = friendStatsByIdx[idx]?.effectiveGrade ?? null;
            if (bestIdx === -1 || (bestAvg === null && avg !== null)) {
                bestIdx = idx;
                bestAvg = avg;
            }
        });
        return bestIdx;
    };

    // Pass 1: exact / alias / fuzzy matches
    cleanMySubjects.forEach((s, idx) => {
        const fIdx = pickBestFriendMatch(fs => subjectNamesMatch(fs.name, s.name));
        if (fIdx !== -1) {
            const fs = scopedFriendSubjects[fIdx];
            usedFriendKeys.add(friendKey(fs, fIdx));
            matchedFriendBySubjIdx.set(idx, { fs, fIdx, isCrossPair: false });
        }
    });

    // Pass 2: equivalent elective pairs (Religion <-> Ethik, Kunst <-> Musik)
    cleanMySubjects.forEach((s, idx) => {
        if (matchedFriendBySubjIdx.has(idx)) return;
        const pair = findEquivalentPair(s.name);
        if (!pair) return;
        const myNorm = normalizeSubjectName(s.name);
        const fIdx = pickBestFriendMatch((fs) => {
            const fNorm = normalizeSubjectName(fs.name);
            return pair.includes(fNorm) && fNorm !== myNorm;
        });
        if (fIdx !== -1) {
            const fs = scopedFriendSubjects[fIdx];
            usedFriendKeys.add(friendKey(fs, fIdx));
            matchedFriendBySubjIdx.set(idx, { fs, fIdx, isCrossPair: true });
        }
    });

    const rows = [];
    let myWins = 0;
    let friendWins = 0;
    let ties = 0;

    cleanMySubjects.forEach((s, idx) => {
        const match = matchedFriendBySubjIdx.get(idx);
        const friendSubject = match ? match.fs : null;
        const mySt = myStatsByIdx[idx];
        const friendSt = match ? friendStatsByIdx[match.fIdx] : null;
        const myAvg = mySt?.effectiveGrade ?? null;
        const friendAvg = friendSt?.effectiveGrade ?? null;

        if (match && (myAvg !== null || friendAvg !== null)) {
            const label = (match && match.isCrossPair && friendSubject?.name)
                ? `${s.name} / ${friendSubject.name}`
                : s.name;
            const { leader, myOutcome, friendOutcome } = compareGradesOutcome(myAvg, friendAvg, gradeSystem, 0.005);
            if (leader === 'me') myWins++;
            else if (leader === 'friend') friendWins++;
            else if (leader === 'tie') ties++;

            rows.push({
                subjectName: label,
                mySubjectName: s.name,
                friendSubjectName: friendSubject?.name || null,
                color: s.color || '#2d694c',
                myAvg,
                friendAvg,
                myIsLK: Boolean(mySt?.isLK),
                friendIsLK: Boolean(friendSt?.isLK),
                myHasReportCard: mySt?.reportCardGrade !== null,
                friendHasReportCard: friendSt?.reportCardGrade !== null,
                leader,
                myOutcome,
                friendOutcome,
                diff: (myAvg !== null && friendAvg !== null) ? (myAvg - friendAvg) : 0
            });
        }
    });

    // Overall GPA & Category Dominance computed across ALL active graded subjects of each student
    const categories = {
        mint: { label: 'MINT-Fächer', mySum: 0, myWeightSum: 0, friendSum: 0, friendWeightSum: 0 },
        lang: { label: 'Sprachen', mySum: 0, myWeightSum: 0, friendSum: 0, friendWeightSum: 0 },
        social: { label: 'Gesellschaft & Kreativ', mySum: 0, myWeightSum: 0, friendSum: 0, friendWeightSum: 0 }
    };

    let myOverallSum = 0;
    let myOverallWeight = 0;
    let mySubjectCount = 0;
    cleanMySubjects.forEach((s, idx) => {
        const st = myStatsByIdx[idx];
        if (!st || st.effectiveGrade === null) return;
        mySubjectCount++;
        myOverallSum += st.effectiveGrade * st.weight;
        myOverallWeight += st.weight;
        const cat = classifySubjectCategory(s.name);
        categories[cat].mySum += st.effectiveGrade * st.weight;
        categories[cat].myWeightSum += st.weight;
    });

    let friendOverallSum = 0;
    let friendOverallWeight = 0;
    let friendSubjectCount = 0;
    scopedFriendSubjects.forEach((fs, idx) => {
        const st = friendStatsByIdx[idx];
        if (!st || st.effectiveGrade === null) return;
        friendSubjectCount++;
        friendOverallSum += st.effectiveGrade * st.weight;
        friendOverallWeight += st.weight;
        const cat = classifySubjectCategory(fs.name);
        categories[cat].friendSum += st.effectiveGrade * st.weight;
        categories[cat].friendWeightSum += st.weight;
    });

    const myOverall = myOverallWeight > 0 ? (myOverallSum / myOverallWeight) : null;
    const friendOverall = friendOverallWeight > 0 ? (friendOverallSum / friendOverallWeight) : null;
    const diff = (myOverall !== null && friendOverall !== null) ? (myOverall - friendOverall) : 0;
    const leadAmount = Math.abs(diff);
    const overallComparison = compareGradesOutcome(myOverall, friendOverall, gradeSystem, 0.05);

    const categoryList = Object.values(categories).map((c) => {
        const myAvg = c.myWeightSum > 0 ? (c.mySum / c.myWeightSum) : null;
        const friendAvg = c.friendWeightSum > 0 ? (c.friendSum / c.friendWeightSum) : null;
        const catComparison = compareGradesOutcome(myAvg, friendAvg, gradeSystem, 0.005);
        const bars = computeBarPercentages(myAvg, friendAvg, gradeSystem);
        return {
            label: c.label,
            myAvg,
            friendAvg,
            leader: catComparison.leader,
            myOutcome: catComparison.myOutcome,
            friendOutcome: catComparison.friendOutcome,
            myBarPct: bars.myBarPct,
            friendBarPct: bars.friendBarPct
        };
    }).filter(c => c.myAvg !== null || c.friendAvg !== null);

    if (rows.length === 0 && myOverall === null && friendOverall === null) {
        return { rows: [], summary: null };
    }

    return {
        rows,
        summary: {
            myOverall,
            friendOverall,
            diff,
            leadAmount,
            leader: overallComparison.leader,
            unitLabel: gradeSystem === '6' ? 'Noten' : 'Pkt',
            gradeSystem: gradeSystem === '6' ? '6' : '15',
            myWins,
            friendWins,
            ties,
            totalSubjects: rows.length,
            matchedSubjects: rows.length,
            mySubjectCount,
            friendSubjectCount,
            categories: categoryList
        }
    };
}
