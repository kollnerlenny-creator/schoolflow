// Pure pending-grades calculation shared between Web Dashboard & Android Widget API

/**
 * Formats a Date in local calendar time as YYYY-MM-DD.
 */
export function formatLocalYmd(date = new Date()) {
    const d = date instanceof Date ? date : new Date(date);
    if (Number.isNaN(d.getTime())) return '';
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * Normalizes various date inputs (YYYY-MM-DD, YYYY-M-D, ISO timestamp, DD.MM.YYYY, DD.MM.YY, DD.MM., Date, timestamp)
 * into a canonical YYYY-MM-DD string, or '' if invalid.
 */
export function normalizeYmdDate(dateInput, refYear = new Date().getFullYear()) {
    if (dateInput === null || dateInput === undefined || dateInput === '') return '';
    if (dateInput instanceof Date) {
        return formatLocalYmd(dateInput);
    }
    if (typeof dateInput === 'number' && Number.isFinite(dateInput)) {
        return formatLocalYmd(new Date(dateInput));
    }
    if (typeof dateInput !== 'string') return '';
    const str = dateInput.trim();
    if (!str || str === 'undefined' || str === 'null') return '';

    const buildValidatedYmd = (year, month, day) => {
        if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return '';
        if (month < 1 || month > 12 || day < 1 || day > 31) return '';
        const check = new Date(Date.UTC(year, month - 1, day));
        if (
            Number.isNaN(check.getTime()) ||
            check.getUTCFullYear() !== year ||
            check.getUTCMonth() + 1 !== month ||
            check.getUTCDate() !== day
        ) {
            return '';
        }
        return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    };

    // ISO or YYYY-M-D (with optional time suffix)
    const isoMatch = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:$|T|\s)/);
    if (isoMatch) {
        return buildValidatedYmd(Number(isoMatch[1]), Number(isoMatch[2]), Number(isoMatch[3]));
    }

    // German DD.MM.YYYY / D.M.YYYY / DD.MM.YY / DD.MM.
    const deMatch = str.match(/^(\d{1,2})\.(\d{1,2})\.?(?:\s*(\d{2,4}))?(?:$|\s)/);
    if (deMatch) {
        const day = Number(deMatch[1]);
        const month = Number(deMatch[2]);
        let year = deMatch[3] ? Number(deMatch[3]) : Number(refYear);
        if (deMatch[3] && deMatch[3].length <= 2) {
            year += 2000;
        }
        return buildValidatedYmd(year, month, day);
    }

    const fallback = new Date(str);
    return Number.isNaN(fallback.getTime()) ? '' : formatLocalYmd(fallback);
}

/**
 * Exact calendar day difference (laterYmd - earlierYmd) in whole days.
 */
export function diffYmdDays(laterYmd, earlierYmd) {
    const a = normalizeYmdDate(laterYmd);
    const b = normalizeYmdDate(earlierYmd);
    if (!a || !b) return NaN;
    const [ay, am, ad] = a.split('-').map(Number);
    const [by, bm, bd] = b.split('-').map(Number);
    const utcA = Date.UTC(ay, am - 1, ad);
    const utcB = Date.UTC(by, bm - 1, bd);
    return Math.round((utcA - utcB) / 86400000);
}

export function isExamTaskType(type) {
    const t = String(type || '').trim().toLowerCase();
    return t === 'klausur' || t === 'test';
}

function isTaskManuallyGradedOnSubject(task, taskDateYmd, subject) {
    const grades = Array.isArray(subject?.grades) ? subject.grades : [];
    if (grades.length === 0 || !taskDateYmd) return false;
    const taskType = String(task?.type || '').trim().toLowerCase();
    const taskTitle = String(task?.title || '').trim().toLowerCase();

    return grades.some((g) => {
        if (!g || g.pending) return false;
        const gDate = normalizeYmdDate(g.date);
        if (!gDate || gDate !== taskDateYmd) return false;

        const gType = String(g.type || '').trim().toLowerCase();
        const gLabel = String(g.label || '').trim().toLowerCase();

        if (taskTitle && gLabel && gLabel === taskTitle) return true;
        if (taskType === 'klausur' && gType === 'klausur') return true;
        if (taskType === 'test' && (gType === 'test' || (gType !== 'klausur' && gLabel.includes('test')))) return true;
        return false;
    });
}

/**
 * Computes all open/pending grade items for "Offene Noten":
 * 1. Grades explicitly marked `pending: true` across the user's active subjects.
 * 2. Planner tasks of type 'Klausur' or 'Test' whose scheduled date is today or already passed (`date <= todayStr`)
 *    and for which no grade has been recorded yet (including across half-year transitions & mismatched class settings).
 */
export function computePendingGradesList({
    subjects = [],
    tasks = [],
    selectedHalfYear = '',
    todayStr = '',
    determineSemesterFromDate = null,
} = {}) {
    const todayYmd = normalizeYmdDate(todayStr) || formatLocalYmd(new Date());
    const refYear = Number(todayYmd.slice(0, 4)) || new Date().getFullYear();
    const normalizedSelectedSem = String(selectedHalfYear || '').trim().replace('.', '/');

    const safeSubjects = Array.isArray(subjects) ? subjects : [];
    const safeTasks = Array.isArray(tasks) ? tasks : [];

    const subjectById = new Map();
    const subjectByName = new Map();
    const handledTaskIds = new Set();
    const items = [];
    const seenKeys = new Set();

    for (const s of safeSubjects) {
        if (!s || !s.id) continue;
        subjectById.set(String(s.id), s);
        const normName = String(s.name || '').trim().toLowerCase();
        if (normName && !subjectByName.has(normName)) {
            subjectByName.set(normName, s);
        }
    }

    // 1. Scan all grades on all active subjects for sourceTaskId links & explicitly pending grades
    for (const s of safeSubjects) {
        if (!s || !s.id) continue;
        const allGrades = Array.isArray(s.grades) && s.grades.length > 0
            ? s.grades
            : (Array.isArray(s.semesterGrades) ? s.semesterGrades : []);

        for (const g of allGrades) {
            if (!g) continue;
            if (g.sourceTaskId) {
                handledTaskIds.add(String(g.sourceTaskId));
            }
            if (g.pending) {
                const gDate = normalizeYmdDate(g.date, refYear);
                const key = `pg-${s.id}-${g.id || gDate || g.label || items.length}`;
                if (seenKeys.has(key)) continue;
                seenKeys.add(key);
                const isOverdue = Boolean(gDate && gDate < todayYmd);
                items.push({
                    key,
                    isFromPlanner: false,
                    taskId: g.sourceTaskId ? String(g.sourceTaskId) : '',
                    gradeId: g.id ? String(g.id) : '',
                    subjectId: String(s.id),
                    subjectName: String(s.name || ''),
                    subjectColor: String(s.color || '#2d694c'),
                    label: String(g.label || g.type || 'Offene Note'),
                    type: String(g.type || 'Klausur'),
                    date: gDate,
                    isOverdue,
                    isToday: gDate === todayYmd,
                    overdueDays: isOverdue ? diffYmdDays(todayYmd, gDate) : 0,
                    grade: g,
                });
            }
        }
    }

    // 2. Include all Tests & Klausuren whose scheduled date is today or already passed (<= todayYmd)
    for (const t of safeTasks) {
        if (!t || !isExamTaskType(t.type)) continue;
        const taskId = t.id !== undefined && t.id !== null ? String(t.id) : '';
        if (!taskId || handledTaskIds.has(taskId)) continue;

        const taskDate = normalizeYmdDate(t.date, refYear);
        if (!taskDate || taskDate > todayYmd) continue;

        let subj = t.subjectId ? subjectById.get(String(t.subjectId)) : null;
        if (!subj) {
            const fallbackName = String(t.subjectName || t.subject?.name || '').trim().toLowerCase();
            if (fallbackName) {
                subj = subjectByName.get(fallbackName) || null;
            }
        }
        if (!subj) continue;

        // Avoid duplicate open item if user already entered this grade manually on the same date without sourceTaskId
        if (isTaskManuallyGradedOnSubject(t, taskDate, subj)) continue;

        // If task belongs to a DIFFERENT half-year that already has a finalized report card grade (Zeugnisnote)
        // for this subject, don't resurface unlinked legacy exams from that closed semester.
        if (typeof determineSemesterFromDate === 'function' && normalizedSelectedSem) {
            const taskSem = String(determineSemesterFromDate(taskDate) || '').trim().replace('.', '/');
            if (taskSem && taskSem !== normalizedSelectedSem) {
                const rcg = subj.reportCardGrades?.[taskSem];
                if (rcg !== null && rcg !== undefined) continue;
            }
        }

        const key = `pt-${taskId}`;
        if (seenKeys.has(key)) continue;
        seenKeys.add(key);

        const isOverdue = taskDate < todayYmd;
        const normalizedType = String(t.type).trim().toLowerCase() === 'test' ? 'Test' : 'Klausur';
        items.push({
            key,
            isFromPlanner: true,
            taskId,
            gradeId: '',
            subjectId: String(subj.id),
            subjectName: String(subj.name || ''),
            subjectColor: String(subj.color || '#2d694c'),
            label: String(t.title || normalizedType),
            type: normalizedType,
            date: taskDate,
            isOverdue,
            isToday: taskDate === todayYmd,
            overdueDays: isOverdue ? diffYmdDays(todayYmd, taskDate) : 0,
        });
    }

    // Sort newest first, items without a date at the end, stable tiebreaker by key
    return items.sort((a, b) => {
        if (a.date && b.date) {
            const cmp = b.date.localeCompare(a.date);
            if (cmp !== 0) return cmp;
        } else if (a.date || b.date) {
            return a.date ? -1 : 1;
        }
        return String(a.key).localeCompare(String(b.key));
    });
}
