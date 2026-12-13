const WEEKDAY_KEYS_MON_SUN = ['mo', 'di', 'mi', 'do', 'fr', 'sa', 'so'];
const JS_DOW_TO_KEY = ['so', 'mo', 'di', 'mi', 'do', 'fr', 'sa'];
const KEY_TO_LABEL = {
    mo: 'Montag',
    di: 'Dienstag',
    mi: 'Mittwoch',
    do: 'Donnerstag',
    fr: 'Freitag',
    sa: 'Samstag',
    so: 'Sonntag'
};

const SUBJECT_ALIASES = {
    ma: 'mathe',
    mathe: 'mathematik',
    mathematik: 'mathe',
    de: 'deutsch',
    deu: 'deutsch',
    en: 'englisch',
    eng: 'englisch',
    fr: 'französisch',
    franz: 'französisch',
    es: 'spanisch',
    la: 'latein',
    ru: 'russisch',
    ph: 'physik',
    phy: 'physik',
    ch: 'chemie',
    che: 'chemie',
    bi: 'biologie',
    bio: 'biologie',
    ge: 'geschichte',
    ges: 'geschichte',
    geo: 'geografie',
    ek: 'erdkunde',
    grw: 'grw',
    po: 'politik',
    eth: 'ethik',
    rel: 'religion',
    reli: 'religion',
    inf: 'informatik',
    info: 'informatik',
    sp: 'sport',
    ku: 'kunst',
    mu: 'musik',
    astro: 'astronomie',
    phil: 'philosophie',
    philo: 'philosophie'
};

export function toLocalYmd(date) {
    const d = date instanceof Date ? date : new Date(date);
    if (Number.isNaN(d.getTime())) return '';
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function addDaysToYmd(baseYmd, deltaDays) {
    const parts = String(baseYmd || '').split('-').map(Number);
    const d = (parts.length === 3 && parts.every(Number.isFinite))
        ? new Date(parts[0], parts[1] - 1, parts[2])
        : new Date();
    d.setDate(d.getDate() + deltaDays);
    return toLocalYmd(d);
}

function normalizeToken(str) {
    return String(str || '')
        .toLowerCase()
        .replace(/ä/g, 'ae')
        .replace(/ö/g, 'oe')
        .replace(/ü/g, 'ue')
        .replace(/ß/g, 'ss')
        .replace(/[^a-z0-9]/g, '');
}

export function matchSubjectFromToken(token, subjects = []) {
    const clean = String(token || '').trim();
    if (!clean || !Array.isArray(subjects) || subjects.length === 0) return null;
    const low = clean.toLowerCase();
    const norm = normalizeToken(clean);
    const aliasTarget = SUBJECT_ALIASES[low] || SUBJECT_ALIASES[norm] || '';
    const aliasNorm = aliasTarget ? normalizeToken(aliasTarget) : '';

    // 1. Exakt
    for (const s of subjects) {
        const sLow = String(s.name || '').trim().toLowerCase();
        if (sLow === low || normalizeToken(sLow) === norm) return s;
    }
    // 2. Alias exakt
    if (aliasNorm) {
        for (const s of subjects) {
            const sNorm = normalizeToken(s.name || '');
            if (sNorm === aliasNorm || sNorm.startsWith(aliasNorm) || aliasNorm.startsWith(sNorm)) {
                return s;
            }
        }
    }
    // 3. Präfix (mind. 3 Zeichen)
    if (norm.length >= 3) {
        for (const s of subjects) {
            const sNorm = normalizeToken(s.name || '');
            if (sNorm.startsWith(norm) || norm.startsWith(sNorm)) return s;
        }
    }
    return null;
}

function nextWeekdayYmd(baseYmd, targetJsDow, forceNextWeek = false) {
    const parts = String(baseYmd || '').split('-').map(Number);
    const base = (parts.length === 3 && parts.every(Number.isFinite))
        ? new Date(parts[0], parts[1] - 1, parts[2])
        : new Date();
    const currentDow = base.getDay();
    let diff = (targetJsDow - currentDow + 7) % 7;
    if (diff === 0 && forceNextWeek) diff = 7;
    base.setDate(base.getDate() + diff);
    return toLocalYmd(base);
}

/**
 * Lokaler Quick-Capture-Parser für natürliche Schuleingaben:
 * z.B. "Mathe Test 13 Punkte heute", "Physik HA S. 42 Nr. 3 bis Fr", "Englisch Klausur 14.12. Textanalyse"
 */
export function parseQuickCaptureInput(rawText, subjects = [], todayYmd = '', gradeSystem = '15', timetableContext = null) {
    const text = String(rawText || '').replace(/\s+/g, ' ').trim();
    const effectiveToday = todayYmd || toLocalYmd(new Date());
    if (!text) {
        return {
            ok: false,
            kind: 'task',
            subjectId: timetableContext?.activeSubjectId || subjects?.[0]?.id || '',
            subjectName: '',
            type: 'Hausaufgabe',
            title: '',
            points: null,
            date: effectiveToday,
            previewSummary: ''
        };
    }

    let working = text;

    // 1. Datum erkennen
    let detectedDate = '';
    const isoMatch = working.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
    if (isoMatch) {
        detectedDate = isoMatch[1];
        working = working.replace(isoMatch[0], ' ');
    }
    const dmyMatch = !detectedDate && working.match(/(?:^|\s)(\d{1,2})\.(\d{1,2})\.(20\d{2}|\d{2})?(?=\s|$|[,!?:;])/);
    if (dmyMatch) {
        const day = Number(dmyMatch[1]);
        const month = Number(dmyMatch[2]);
        if (day >= 1 && day <= 31 && month >= 1 && month <= 12) {
            const baseParts = effectiveToday.split('-').map(Number);
            let year = baseParts[0] || new Date().getFullYear();
            if (dmyMatch[3]) {
                year = dmyMatch[3].length === 2 ? 2000 + Number(dmyMatch[3]) : Number(dmyMatch[3]);
            } else {
                const candidate = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                if (candidate < effectiveToday) {
                    const diffDays = (new Date(effectiveToday) - new Date(candidate)) / 86400000;
                    if (diffDays > 120) year += 1;
                }
            }
            detectedDate = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            working = working.replace(dmyMatch[0], ' ');
        }
    }

    if (!detectedDate) {
        if (/\bübermorgen\b/i.test(working)) {
            detectedDate = addDaysToYmd(effectiveToday, 2);
            working = working.replace(/\bübermorgen\b/i, ' ');
        } else if (/\bmorgen\b/i.test(working)) {
            detectedDate = addDaysToYmd(effectiveToday, 1);
            working = working.replace(/\bmorgen\b/i, ' ');
        } else if (/\bheute\b/i.test(working)) {
            detectedDate = effectiveToday;
            working = working.replace(/\bheute\b/i, ' ');
        } else {
            const wdMatch = working.match(/\b(?:bis|am|für|fuer|auf)?\s*(montag|mo|dienstag|di|mittwoch|mi|donnerstag|do|freitag|fr|samstag|sa|sonntag|so)\b/i);
            if (wdMatch) {
                const key = wdMatch[1].slice(0, 2).toLowerCase();
                const jsDow = JS_DOW_TO_KEY.indexOf(key);
                if (jsDow !== -1) {
                    detectedDate = nextWeekdayYmd(effectiveToday, jsDow, true);
                    working = working.replace(wdMatch[0], ' ');
                }
            }
        }
    }

    // 2. Typ erkennen
    let detectedType = '';
    if (/\bklausur(?:en)?\b|\bkla\b|\bvorprüfung\b/i.test(working)) {
        detectedType = 'Klausur';
        working = working.replace(/\b(klausur(?:en)?|kla)\b/i, ' ');
    } else if (/\btest(?:s)?\b|\bka\b|\bkurzarbeit\b|\bvokabeltest\b/i.test(working)) {
        detectedType = 'Test';
        working = working.replace(/\b(vokabeltest|kurzarbeit|tests?)\b/i, (m) => (/vokabel/i.test(m) ? 'Vokabeln' : ' '));
    } else if (/\b(ha|hausaufgabe(?:n)?|hü|übungsblatt)\b/i.test(working)) {
        detectedType = 'Hausaufgabe';
        working = working.replace(/\b(ha|hausaufgaben?|hü)\b/i, ' ');
    } else if (/\b(mündlich|vortrag|präsentation|referat|sonstige(?:\s+leistung)?|mitarbeit|stunde)\b/i.test(working)) {
        detectedType = 'Sonstige Leistung';
        working = working.replace(/\b(sonstige(?:\s+leistung)?)\b/i, ' ');
    } else if (/\baufgabe\b/i.test(working)) {
        detectedType = 'Aufgabe';
        working = working.replace(/\baufgabe\b/i, ' ');
    }

    // 3. Fach erkennen (Multi-Wort & Einzelwort prüfen)
    let matchedSubject = null;
    const words = working.trim().split(/\s+/).filter(Boolean);
    // Erst mehrwortige Fachnamen prüfen
    for (const s of (subjects || [])) {
        const sName = String(s.name || '').trim();
        if (!sName) continue;
        const escaped = sName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const re = new RegExp(`(?:^|\\s)${escaped}(?=\\s|$|[.,!?:])`, 'i');
        if (re.test(working)) {
            matchedSubject = s;
            working = working.replace(re, ' ').trim();
            break;
        }
    }
    if (!matchedSubject) {
        for (let i = 0; i < words.length; i++) {
            const candidate = matchSubjectFromToken(words[i], subjects);
            if (candidate) {
                matchedSubject = candidate;
                words.splice(i, 1);
                working = words.join(' ');
                break;
            }
        }
    }

    // "bis nächste Stunde" über Stundenplan-Kontext auflösen
    if (!detectedDate && matchedSubject && /\b(nächste(?:r|n)?\s+stunde|nächste\s+mal)\b/i.test(working)) {
        const nextForSubj = timetableContext?.nextLessonDateBySubject?.[matchedSubject.id];
        if (nextForSubj) {
            detectedDate = nextForSubj;
            working = working.replace(/\b(bis|auf)?\s*(nächste(?:r|n)?\s+stunde|nächste\s+mal)\b/i, ' ');
        }
    }

    // 4. Note / Punkte erkennen
    let detectedPoints = null;
    let hasExplicitGradeMarker = false;
    const maxScore = gradeSystem === '6' ? 6 : 15;
    const minScore = gradeSystem === '6' ? 1 : 0;

    const explicitPtsMatch = working.match(/\b(\d{1,2}(?:[.,]\d)?)\s*(?:punkte|pkt\.?|p\.?|notenpunkte)\b/i)
        || working.match(/\b(?:note|noten)\s*(\d{1,2}(?:[.,]\d)?)\b/i)
        || working.match(/\b(\d{1,2})p\b/i);
    if (explicitPtsMatch) {
        const val = Number(explicitPtsMatch[1].replace(',', '.'));
        if (Number.isFinite(val) && val >= minScore && val <= maxScore) {
            detectedPoints = Math.round(val);
            hasExplicitGradeMarker = true;
            working = working.replace(explicitPtsMatch[0], ' ');
        }
    } else if (detectedType !== 'Hausaufgabe' && detectedType !== 'Aufgabe') {
        // Standalone Zahl am Ende/Mitte bei Test/Klausur/Sonstige (nicht nach "S.", "Nr.", "Seite")
        const cleanForNumber = working.replace(/\b(s\.?|seite|nr\.?|aufgabe|kap\.?|kapitel)\s*\d+/gi, '');
        const standaloneMatch = cleanForNumber.match(/(?:^|\s)(\d{1,2})(?=\s|$)/);
        if (standaloneMatch && (detectedType === 'Klausur' || detectedType === 'Test' || detectedType === 'Sonstige Leistung' || matchedSubject)) {
            const val = Number(standaloneMatch[1]);
            if (Number.isFinite(val) && val >= minScore && val <= maxScore) {
                detectedPoints = val;
                hasExplicitGradeMarker = Boolean(detectedType === 'Klausur' || detectedType === 'Test' || detectedType === 'Sonstige Leistung');
                working = working.replace(new RegExp(`(^|\\s)${standaloneMatch[1]}(?=\\s|$)`), ' ');
            }
        }
    }

    // Führende Füllwörter säubern
    const cleanTitle = working
        .replace(/\b(?:bis|am|für|fuer)\s*$/i, '')
        .replace(/^[:\-–,\s]+|[:\-–,\s]+$/g, '')
        .replace(/\s+/g, ' ')
        .trim();

    // 5. Klasse bestimmen: Note vs. Aufgabe
    const isFutureTaskDate = Boolean(detectedDate && detectedDate > effectiveToday);
    let kind = 'task';
    if (detectedPoints !== null && (!isFutureTaskDate || hasExplicitGradeMarker)) {
        kind = 'grade';
    } else if (detectedType === 'Sonstige Leistung' && !isFutureTaskDate && detectedPoints !== null) {
        kind = 'grade';
    }

    const finalSubject = matchedSubject
        || (timetableContext?.activeSubjectId ? (subjects || []).find(s => s.id === timetableContext.activeSubjectId) : null)
        || (subjects || [])[0]
        || null;

    const resolvedDate = detectedDate || (kind === 'grade' ? effectiveToday : addDaysToYmd(effectiveToday, 1));
    const finalType = detectedType || (kind === 'grade' ? 'Test' : 'Hausaufgabe');
    const fallbackTitle = kind === 'grade'
        ? (cleanTitle || finalType)
        : (cleanTitle || (finalSubject ? `${finalType} ${finalSubject.name}` : finalType));

    const unitLabel = gradeSystem === '6' ? 'Note' : 'Pkt.';
    const previewSummary = kind === 'grade'
        ? `Note: ${finalSubject?.name || 'Fach'} · ${detectedPoints} ${unitLabel} (${finalType})`
        : `Termin: ${finalSubject?.name || 'Fach'} · ${finalType} am ${resolvedDate.split('-').reverse().slice(0, 2).join('.')}.`;

    return {
        ok: Boolean(finalSubject && (cleanTitle || detectedPoints !== null || detectedType || detectedDate)),
        kind,
        subjectId: finalSubject?.id || '',
        subjectName: finalSubject?.name || '',
        subjectColor: finalSubject?.color || '#2d694c',
        type: finalType,
        title: fallbackTitle,
        points: detectedPoints,
        date: resolvedDate,
        previewSummary
    };
}

export function getTimeOfDayFocusMode(now = new Date()) {
    const d = now instanceof Date ? now : new Date(now);
    const mins = d.getHours() * 60 + d.getMinutes();
    if (mins < 13 * 60 + 30) {
        return {
            mode: 'morning',
            badge: 'Schultag',
            title: 'Fokus heute',
            subtitle: 'Unterricht & heutige Termine im Blick',
            tomorrowPreviewRecommended: false
        };
    }
    if (mins < 19 * 60) {
        return {
            mode: 'afternoon',
            badge: 'Nachmittag',
            title: 'Nachmittag & Aufgaben',
            subtitle: 'Hausaufgaben festhalten & offene Noten prüfen',
            tomorrowPreviewRecommended: false
        };
    }
    return {
        mode: 'evening',
        badge: 'Abend-Check',
        title: 'Was muss morgen mit?',
        subtitle: 'Fächer & Abgaben für den nächsten Schultag',
        tomorrowPreviewRecommended: true
    };
}

export function getTomorrowSchoolPreview({
    timetable = {},
    timetableWeekB = {},
    timetableABEnabled = false,
    timetableActiveWeekMode = 'A',
    timetableSlotMeta = {},
    subjects = [],
    tasks = [],
    now = new Date(),
    resolveWeekForDateFn = null
} = {}) {
    const base = now instanceof Date ? new Date(now.getTime()) : new Date(now);
    const target = new Date(base.getFullYear(), base.getMonth(), base.getDate() + 1);
    let labelPrefix = 'Morgen';
    // Wenn morgen Samstag/Sonntag ist, automatisch auf Montag vorausblicken
    if (target.getDay() === 6) {
        target.setDate(target.getDate() + 2);
        labelPrefix = 'Montag';
    } else if (target.getDay() === 0) {
        target.setDate(target.getDate() + 1);
        labelPrefix = 'Montag';
    }
    const targetYmd = toLocalYmd(target);
    const dowKey = JS_DOW_TO_KEY[target.getDay()];
    const activeWeek = resolveWeekForDateFn
        ? resolveWeekForDateFn(target)
        : (timetableABEnabled ? (timetableActiveWeekMode || 'A') : 'A');
    const weekMap = (timetableABEnabled && activeWeek === 'B') ? (timetableWeekB || {}) : (timetable || {});
    const slotIds = Array.isArray(weekMap[dowKey]) ? weekMap[dowKey] : [];

    const lessons = slotIds.map((id, idx) => {
        const subj = (subjects || []).find(s => s.id === id);
        if (!subj) return null;
        const key = `${activeWeek}:${dowKey}:${id}`;
        const meta = timetableSlotMeta?.[key] || timetableSlotMeta?.[`A:${dowKey}:${id}`] || {};
        return {
            ...subj,
            slotIndex: idx + 1,
            time: meta.time || '',
            room: meta.room || '',
            teacher: meta.teacher || ''
        };
    }).filter(Boolean);

    const dueTasks = (tasks || []).filter(t => !t.done && t.date === targetYmd).map(t => {
        const subj = (subjects || []).find(s => s.id === t.subjectId) || null;
        return { ...t, subject: subj };
    });

    return {
        targetLabel: `${labelPrefix} · ${KEY_TO_LABEL[dowKey] || ''}`,
        weekdayKey: dowKey,
        weekdayLabel: KEY_TO_LABEL[dowKey] || '',
        dateStr: targetYmd,
        activeWeek,
        lessons,
        dueTasks
    };
}

function parseTimeRangeMinutes(timeStr) {
    const m = String(timeStr || '').match(/(\d{1,2}):(\d{2})\s*(?:[-–—bis]+\s*(\d{1,2}):(\d{2}))?/i);
    if (!m) return null;
    const start = Number(m[1]) * 60 + Number(m[2]);
    const end = (m[3] !== undefined && m[4] !== undefined)
        ? Number(m[3]) * 60 + Number(m[4])
        : start + 45;
    return { start, end };
}

export function suggestTimetableContext({
    timetable = {},
    timetableWeekB = {},
    timetableABEnabled = false,
    timetableActiveWeekMode = 'A',
    timetableSlotMeta = {},
    subjects = [],
    now = new Date(),
    resolveWeekForDateFn = null
} = {}) {
    const d = now instanceof Date ? now : new Date(now);
    const nowMins = d.getHours() * 60 + d.getMinutes();
    const todayKey = JS_DOW_TO_KEY[d.getDay()];
    const activeWeek = resolveWeekForDateFn
        ? resolveWeekForDateFn(d)
        : (timetableABEnabled ? (timetableActiveWeekMode || 'A') : 'A');
    const todayMap = (timetableABEnabled && activeWeek === 'B') ? (timetableWeekB || {}) : (timetable || {});
    const todayIds = Array.isArray(todayMap[todayKey]) ? todayMap[todayKey] : [];

    let activeSubjectId = '';
    let activeSubjectName = '';
    for (const id of todayIds) {
        const meta = timetableSlotMeta?.[`${activeWeek}:${todayKey}:${id}`] || timetableSlotMeta?.[`A:${todayKey}:${id}`] || {};
        const range = parseTimeRangeMinutes(meta.time);
        if (range && nowMins >= range.start - 5 && nowMins <= range.end + 30) {
            const subj = (subjects || []).find(s => s.id === id);
            if (subj) {
                activeSubjectId = subj.id;
                activeSubjectName = subj.name;
                break;
            }
        }
    }
    if (!activeSubjectId && todayIds.length > 0 && d.getHours() >= 7 && d.getHours() <= 17) {
        const approxSlot = Math.min(todayIds.length - 1, Math.max(0, Math.floor((d.getHours() - 8))));
        const fallbackSubj = (subjects || []).find(s => s.id === todayIds[approxSlot]);
        if (fallbackSubj) {
            activeSubjectId = fallbackSubj.id;
            activeSubjectName = fallbackSubj.name;
        }
    }

    // Nächste Stunde pro Fach (nächste 1..10 Tage)
    const nextLessonDateBySubject = {};
    for (let offset = 1; offset <= 10; offset++) {
        const candidate = new Date(d.getFullYear(), d.getMonth(), d.getDate() + offset);
        const wkKey = JS_DOW_TO_KEY[candidate.getDay()];
        if (wkKey === 'sa' || wkKey === 'so') continue;
        const wkMode = resolveWeekForDateFn
            ? resolveWeekForDateFn(candidate)
            : (timetableABEnabled ? (timetableActiveWeekMode || 'A') : 'A');
        const map = (timetableABEnabled && wkMode === 'B') ? (timetableWeekB || {}) : (timetable || {});
        const ids = Array.isArray(map[wkKey]) ? map[wkKey] : [];
        const ymd = toLocalYmd(candidate);
        for (const id of ids) {
            if (!nextLessonDateBySubject[id]) {
                nextLessonDateBySubject[id] = ymd;
            }
        }
    }

    return {
        activeSubjectId,
        activeSubjectName,
        nextLessonDateBySubject
    };
}

export function buildExamPrepSubtasks(existingSteps = []) {
    const defaults = [
        { id: 'prep-1', title: 'Stoff & Themen eingrenzen', done: false },
        { id: 'prep-2', title: 'Übungsaufgaben durchrechnen', done: false },
        { id: 'prep-3', title: 'Kurz wiederholen & testen', done: false }
    ];
    if (Array.isArray(existingSteps) && existingSteps.length > 0) {
        return existingSteps.map((st, idx) => ({
            id: st.id || `prep-${idx + 1}`,
            title: String(st.title || defaults[idx]?.title || `Schritt ${idx + 1}`),
            done: Boolean(st.done)
        }));
    }
    return defaults;
}

export function computeSubjectTrend({
    subject,
    selectedHalfYear,
    halfYears = [],
    getExamWeightForFn = null,
    determineSemesterFromDateFn = null,
    currentClass = 12
} = {}) {
    if (!subject) return { hasTrend: false, delta: 0, formattedDelta: '', direction: 'flat', label: '' };

    const calcSemAvg = (hy) => {
        if (!hy) return null;
        if (subject.reportCardGrades && subject.reportCardGrades[hy] !== undefined && subject.reportCardGrades[hy] !== null) {
            return Number(subject.reportCardGrades[hy]);
        }
        let relSems = [hy];
        const [cls, hj] = String(hy).split('/').map(Number);
        if (currentClass <= 10 && hj === 2) relSems = [`${cls}/1`, `${cls}/2`];
        const grades = (subject.grades || []).filter(g => {
            if (g.pending) return false;
            const gSem = g.semester || (g.date && determineSemesterFromDateFn ? determineSemesterFromDateFn(g.date) : '');
            return relSems.includes(gSem);
        });
        if (!grades.length) return null;
        const exams = grades.filter(g => g.type === 'Klausur');
        const others = grades.filter(g => g.type !== 'Klausur');
        const wE = (getExamWeightForFn ? getExamWeightForFn(subject, hy) : (Number(subject.examWeight) || 50)) / 100;
        const wO = 1 - wE;
        const avgE = exams.length ? exams.reduce((a, b) => a + Number(b.points), 0) / exams.length : null;
        const avgO = others.length ? others.reduce((a, b) => a + Number(b.points), 0) / others.length : null;
        if (avgE !== null && avgO !== null) return (avgE * wE) + (avgO * wO);
        if (avgE !== null) return avgE;
        return avgO;
    };

    const hyIdx = (halfYears || []).indexOf(selectedHalfYear);
    const currAvg = calcSemAvg(selectedHalfYear);
    if (currAvg !== null && hyIdx > 0) {
        const prevHy = halfYears[hyIdx - 1];
        const prevAvg = calcSemAvg(prevHy);
        if (prevAvg !== null) {
            const delta = Math.round((currAvg - prevAvg) * 10) / 10;
            const sign = delta > 0 ? '+' : '';
            return {
                hasTrend: true,
                delta,
                formattedDelta: `${sign}${delta.toFixed(1).replace('.', ',')}`,
                direction: delta > 0.05 ? 'up' : (delta < -0.05 ? 'down' : 'flat'),
                label: `vs. ${prevHy}`
            };
        }
    }

    // Intra-Semester Verlauf (neueste Note vs Durchschnitt davor)
    const currGrades = (subject.grades || [])
        .filter(g => !g.pending && (g.semester === selectedHalfYear || (!g.semester && g.date && determineSemesterFromDateFn && determineSemesterFromDateFn(g.date) === selectedHalfYear)))
        .slice()
        .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
    if (currGrades.length >= 2) {
        const latest = Number(currGrades[currGrades.length - 1].points);
        const earlier = currGrades.slice(0, -1);
        const earlierAvg = earlier.reduce((s, g) => s + Number(g.points), 0) / earlier.length;
        const delta = Math.round((latest - earlierAvg) * 10) / 10;
        const sign = delta > 0 ? '+' : '';
        return {
            hasTrend: true,
            delta,
            formattedDelta: `${sign}${delta.toFixed(1).replace('.', ',')}`,
            direction: delta > 0.05 ? 'up' : (delta < -0.05 ? 'down' : 'flat'),
            label: 'Verlauf'
        };
    }

    return { hasTrend: false, delta: 0, formattedDelta: '', direction: 'flat', label: '' };
}

export function getDeadlineUrgency(daysUntil) {
    const n = Number(daysUntil);
    if (!Number.isFinite(n)) return { level: 'calm', label: '', isUrgent: false };
    if (n <= 1) {
        return {
            level: 'critical',
            label: n <= 0 ? 'Heute' : 'Morgen',
            isUrgent: true
        };
    }
    if (n <= 5) {
        return {
            level: 'soon',
            label: `in ${n} Tagen`,
            isUrgent: true
        };
    }
    return {
        level: 'calm',
        label: `in ${n} Tagen`,
        isUrgent: false
    };
}

export function evaluateAbiturSafeCheck(saxonResult, semesterSubjects = [], gradeSystem = '15') {
    if (gradeSystem !== '15') {
        return { status: 'ok', zeroSubjects: [], under5Count: 0, lkUnder5Count: 0, headline: '', detail: '' };
    }
    const eingebracht = Array.isArray(saxonResult?.eingebrachte_kurse) ? saxonResult.eingebrachte_kurse : [];
    const zeroSet = new Set();
    let under5Count = 0;
    let lkUnder5Count = 0;

    if (eingebracht.length > 0) {
        for (const c of eingebracht) {
            const pts = Number(c.punkte);
            if (!Number.isFinite(pts)) continue;
            if (pts === 0) zeroSet.add(`${c.fach} (${c.halbjahr})`);
            if (pts < 5) {
                under5Count++;
                if (c.isLK) lkUnder5Count++;
            }
        }
    } else {
        for (const s of (semesterSubjects || [])) {
            const val = s.reportCardGrade !== null && s.reportCardGrade !== undefined ? s.reportCardGrade : s.finalPoints;
            if (val === null || val === undefined) continue;
            const rounded = Math.round(Number(val));
            if (rounded === 0) zeroSet.add(s.name);
            if (rounded < 5) {
                under5Count++;
                if (s.isLK) lkUnder5Count++;
            }
        }
    }

    const zeroSubjects = [...zeroSet];
    if (zeroSubjects.length > 0) {
        return {
            status: 'danger',
            zeroSubjects,
            under5Count,
            lkUnder5Count,
            headline: `Achtung: 0 Punkte in ${zeroSubjects.slice(0, 2).join(', ')}`,
            detail: 'Ein Halbjahreskurs mit 0 Punkten gilt als nicht belegt und gefährdet die Abitur-Zulassung.'
        };
    }
    if (lkUnder5Count > 3 || under5Count > 8) {
        return {
            status: 'danger',
            zeroSubjects,
            under5Count,
            lkUnder5Count,
            headline: `Unterpunktungs-Limit überschritten (${under5Count}/8 Kurse < 5 Pkt.)`,
            detail: `Aktuell ${lkUnder5Count} LK- und ${under5Count - lkUnder5Count} GK-Kurse unter 5 Punkten.`
        };
    }
    if (under5Count > 0) {
        return {
            status: 'warn',
            zeroSubjects,
            under5Count,
            lkUnder5Count,
            headline: `${under5Count} Unterpunktung${under5Count > 1 ? 'en' : ''} (< 5 Pkt.) erkannt`,
            detail: lkUnder5Count > 0
                ? `${lkUnder5Count}/3 LK-Unterpunktungen · ${under5Count}/8 Kurse gesamt im Blick behalten.`
                : `Aktuell ${under5Count}/8 erlaubten Kursen unter 5 Punkten.`
        };
    }
    return {
        status: 'ok',
        zeroSubjects: [],
        under5Count: 0,
        lkUnder5Count: 0,
        headline: 'Abitur-Check unauffällig',
        detail: 'Keine Kurse mit 0 Punkten oder Unterpunktungen.'
    };
}

/**
 * Importiert Stundenpläne aus .ics (iCalendar), CSV/TSV ("Mo;08:00-08:45;Mathe;R.204") oder Textlisten ("Montag: Mathe, Englisch").
 */
export function parseTimetableImportText(rawText, subjects = []) {
    const text = String(rawText || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
    const daysMap = { mo: [], di: [], mi: [], do: [], fr: [] };
    const slotMeta = {};
    const unmatchedSet = new Set();
    let totalParsed = 0;

    if (!text) return { daysMap, slotMeta, matchedCount: 0, totalParsed: 0, unmatchedNames: [] };

    const addLesson = (dayKey, subject, time = '', room = '') => {
        if (!dayKey || !daysMap[dayKey] || !subject) return false;
        if (!daysMap[dayKey].includes(subject.id)) {
            daysMap[dayKey].push(subject.id);
        }
        if (time || room) {
            slotMeta[`${dayKey}:${subject.id}`] = {
                time: String(time || '').trim(),
                room: String(room || '').trim(),
                teacher: ''
            };
        }
        return true;
    };

    const resolveDayKey = (token) => {
        const low = String(token || '').trim().toLowerCase();
        if (/^(mo|mon|montag|monday)/.test(low)) return 'mo';
        if (/^(di|tue|dienstag|tuesday)/.test(low)) return 'di';
        if (/^(mi|wed|mittwoch|wednesday)/.test(low)) return 'mi';
        if (/^(do|thu|donnerstag|thursday)/.test(low)) return 'do';
        if (/^(fr|fri|freitag|friday)/.test(low)) return 'fr';
        return '';
    };

    // Format A: iCalendar (.ics)
    if (/BEGIN:VCALENDAR/i.test(text) || /BEGIN:VEVENT/i.test(text)) {
        const blocks = text.split(/BEGIN:VEVENT/i).slice(1);
        for (const block of blocks) {
            const summaryMatch = block.match(/^SUMMARY(?:;[^:]*)?:(.+)$/im);
            const dtStartMatch = block.match(/^DTSTART(?:;[^:]*)?:(\d{8}(?:T\d{4,6}Z?)?)/im);
            const dtEndMatch = block.match(/^DTEND(?:;[^:]*)?:(\d{8}(?:T\d{4,6}Z?)?)/im);
            const locMatch = block.match(/^LOCATION(?:;[^:]*)?:(.+)$/im);
            if (!summaryMatch || !dtStartMatch) continue;
            totalParsed++;

            const rawDt = dtStartMatch[1];
            const yr = Number(rawDt.slice(0, 4));
            const mo = Number(rawDt.slice(4, 6)) - 1;
            const dy = Number(rawDt.slice(6, 8));
            const dateObj = new Date(yr, mo, dy);
            const dayKey = JS_DOW_TO_KEY[dateObj.getDay()];
            if (!daysMap[dayKey]) continue;

            let timeRange = '';
            const tStart = rawDt.match(/T(\d{2})(\d{2})/);
            const tEnd = dtEndMatch?.[1]?.match(/T(\d{2})(\d{2})/);
            if (tStart) {
                timeRange = tEnd
                    ? `${tStart[1]}:${tStart[2]}-${tEnd[1]}:${tEnd[2]}`
                    : `${tStart[1]}:${tStart[2]}`;
            }
            const summary = summaryMatch[1].replace(/\\,/g, ',').trim();
            const room = locMatch ? locMatch[1].replace(/\\,/g, ',').trim() : '';
            const subj = matchSubjectFromToken(summary, subjects)
                || matchSubjectFromToken(summary.split(/[\s\-–:/(]/)[0], subjects);
            if (subj) {
                addLesson(dayKey, subj, timeRange, room);
            } else {
                unmatchedSet.add(summary);
            }
        }
    } else {
        const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
        for (const line of lines) {
            // Format B: CSV / TSV / Pipe (z.B. "Mo;08:00-08:45;Mathe;R.204" oder "Mo,Mathe")
            if (/[;\t|]/.test(line) || (line.includes(',') && resolveDayKey(line.split(',')[0]))) {
                const sep = line.includes(';') ? ';' : (line.includes('\t') ? '\t' : (line.includes('|') ? '|' : ','));
                const cols = line.split(sep).map(c => c.trim());
                const dayKey = resolveDayKey(cols[0]);
                if (!dayKey) continue;
                let time = '';
                let room = '';
                let subjToken = '';
                for (let i = 1; i < cols.length; i++) {
                    const col = cols[i];
                    if (!col) continue;
                    if (!time && /\d{1,2}:\d{2}/.test(col)) {
                        time = col;
                    } else if (!subjToken) {
                        subjToken = col;
                    } else if (!room) {
                        room = col;
                    }
                }
                if (subjToken) {
                    totalParsed++;
                    const subj = matchSubjectFromToken(subjToken, subjects);
                    if (subj) addLesson(dayKey, subj, time, room);
                    else unmatchedSet.add(subjToken);
                }
                continue;
            }

            // Format C: "Montag: Mathe, Englisch, Geschichte"
            const colonMatch = line.match(/^([A-Za-zäöüÄÖÜ]+)\s*:\s*(.+)$/);
            if (colonMatch) {
                const dayKey = resolveDayKey(colonMatch[1]);
                if (!dayKey) continue;
                const items = colonMatch[2].split(/[,/]/).map(s => s.trim()).filter(Boolean);
                for (const item of items) {
                    totalParsed++;
                    const subj = matchSubjectFromToken(item, subjects)
                        || matchSubjectFromToken(item.split(/\s+/)[0], subjects);
                    if (subj) addLesson(dayKey, subj);
                    else unmatchedSet.add(item);
                }
            }
        }
    }

    const matchedCount = Object.values(daysMap).reduce((sum, arr) => sum + arr.length, 0);
    return {
        daysMap,
        slotMeta,
        matchedCount,
        totalParsed,
        unmatchedNames: [...unmatchedSet]
    };
}

export function applyPrivacyToFriendSubjects(friendProfile, friendSubjects = []) {
    const shareGrades = friendProfile?.shareGradesWithFriends !== false && friendProfile?.hideGradesFromFriends !== true;
    if (shareGrades) {
        return {
            gradesVisible: true,
            subjects: friendSubjects
        };
    }
    return {
        gradesVisible: false,
        subjects: (friendSubjects || []).map(s => ({
            ...s,
            grades: [],
            reportCardGrades: {}
        }))
    };
}

export function calculateSubjectGoal({
    grades = [],
    examWeight = 50,
    goalTargetPoints = 10,
    goalCategory = 'other',
    upcomingCount = 1,
    gradeSystem = '15'
} = {}) {
    const sys = gradeSystem === '6' ? '6' : '15';
    const rawW = Number(examWeight);
    const wE = (Number.isFinite(rawW) ? Math.min(100, Math.max(0, rawW)) : 50) / 100;
    const wO = 1 - wE;
    const category = (wE === 0) ? 'other' : (wO === 0) ? 'exam' : (goalCategory === 'exam' ? 'exam' : 'other');
    if (category === 'exam' && wE === 0) return { status: 'not-applicable', category };
    if (category === 'other' && wO === 0) return { status: 'not-applicable', category };

    const activeGrades = (grades || []).filter(g => g && !g.pending && Number.isFinite(Number(g.points)));
    const exams = activeGrades.filter(g => g.type === 'Klausur');
    const others = activeGrades.filter(g => g.type !== 'Klausur');
    const sumE = exams.reduce((a, b) => a + Number(b.points), 0);
    const nE = exams.length;
    const sumO = others.reduce((a, b) => a + Number(b.points), 0);
    const nO = others.length;

    const parsedTarget = Number(goalTargetPoints);
    const target = Number.isFinite(parsedTarget) ? parsedTarget : (sys === '6' ? 2 : 10);
    const count = [1, 2, 3].includes(Number(upcomingCount)) ? Number(upcomingCount) : 1;

    // Im 0–15-Punkte-System wird auf dem Zeugnis ab K - 0,50 auf K Punkte aufgerundet (z.B. 10,50 -> 11 Pkt.)
    const effectiveTarget = (sys === '15' && target >= 1)
        ? Math.max(0, target - 0.5)
        : target;

    let neededAvg;
    if (category === 'exam') {
        const otherAvg = nO > 0 ? sumO / nO : null;
        const newN = nE + count;
        const reqTotal = (otherAvg === null || wO === 0)
            ? (effectiveTarget * newN - sumE)
            : (((effectiveTarget - otherAvg * wO) / wE) * newN - sumE);
        neededAvg = reqTotal / count;
    } else {
        const examAvg = nE > 0 ? sumE / nE : null;
        const newN = nO + count;
        const reqTotal = (examAvg === null || wE === 0)
            ? (effectiveTarget * newN - sumO)
            : (((effectiveTarget - examAvg * wE) / wO) * newN - sumO);
        neededAvg = reqTotal / count;
    }

    const best = sys === '6' ? 1 : 15;
    const worst = sys === '6' ? 6 : 0;
    const eps = 1e-9;
    const isUnreachable = sys === '6' ? neededAvg < best - eps : neededAvg > best + eps;
    const isTrivial = sys === '6' ? neededAvg > worst + eps : neededAvg < worst - eps;
    if (isUnreachable) return { status: 'unreachable', category, count, effectiveTarget, reportCardTarget: target };

    const clamped = sys === '6'
        ? Math.max(best, Math.min(worst, neededAvg))
        : Math.min(best, Math.max(worst, neededAvg));
    const roundedDisplay = Math.round(clamped * 100) / 100;
    const minIntegerGrade = (sys === '15')
        ? Math.min(15, Math.max(0, Math.ceil(clamped - 1e-9)))
        : null;

    return {
        status: isTrivial ? 'trivial' : 'ok',
        neededAvg: roundedDisplay,
        minIntegerGrade,
        effectiveTarget,
        reportCardTarget: target,
        category,
        count,
        wE,
        wO
    };
}

