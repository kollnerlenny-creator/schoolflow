const REMINDER_CATEGORIES = ['Klausur', 'Test', 'Hausaufgabe'];

export function normalizeDaysList(rawList, fallback = 1) {
  const arr = Array.isArray(rawList)
    ? Array.from(
        new Set(
          rawList
            .map((n) => Number(n))
            .filter((n) => Number.isInteger(n) && n >= 0 && n <= 30)
        )
      )
    : [];
  if (arr.length > 0) {
    return arr.sort((a, b) => b - a);
  }
  if (Array.isArray(fallback)) {
    const fbArr = Array.from(
      new Set(
        fallback
          .map((n) => Number(n))
          .filter((n) => Number.isInteger(n) && n >= 0 && n <= 30)
      )
    );
    return (fbArr.length > 0 ? fbArr : [1]).sort((a, b) => b - a);
  }
  const fb = Number(fallback);
  return [Number.isInteger(fb) && fb >= 0 && fb <= 30 ? fb : 1];
}

export function normalizeTaskTypeCategory(rawType) {
  const val = String(rawType || '').trim().toLowerCase();
  if (val === 'klausur' || val === 'klausuren') return 'Klausur';
  if (val === 'test' || val === 'tests') return 'Test';
  if (val === 'hausaufgabe' || val === 'hausaufgaben' || val === 'hausaufg.') return 'Hausaufgabe';
  return null;
}

export function resolveReminderRules(config = {}) {
  const legacySingle = Number.isFinite(Number(config?.examReminderDays))
    ? Number(config.examReminderDays)
    : 1;
  const legacyDays = normalizeDaysList(config?.examReminderDaysList, legacySingle);
  const rawRules = config?.examReminderRules && typeof config.examReminderRules === 'object'
    ? config.examReminderRules
    : {};

  const klausurRaw = rawRules.Klausur && typeof rawRules.Klausur === 'object' ? rawRules.Klausur : {};
  const testRaw = rawRules.Test && typeof rawRules.Test === 'object' ? rawRules.Test : {};
  const hwRaw = rawRules.Hausaufgabe && typeof rawRules.Hausaufgabe === 'object' ? rawRules.Hausaufgabe : {};

  return {
    Klausur: {
      enabled: typeof klausurRaw.enabled === 'boolean' ? klausurRaw.enabled : true,
      daysList: normalizeDaysList(klausurRaw.daysList, legacyDays),
    },
    Test: {
      enabled: typeof testRaw.enabled === 'boolean' ? testRaw.enabled : true,
      daysList: normalizeDaysList(testRaw.daysList, legacyDays),
    },
    Hausaufgabe: {
      enabled: typeof hwRaw.enabled === 'boolean' ? hwRaw.enabled : false,
      daysList: normalizeDaysList(hwRaw.daysList, [1, 0]),
    },
  };
}

export function shouldNotifyTask(task, daysUntil, config = {}) {
  if (!config || config.examRemindersEnabled !== true) {
    return { shouldNotify: false, category: null };
  }
  if (!task || task.done) {
    return { shouldNotify: false, category: null };
  }
  if (!Number.isFinite(daysUntil) || daysUntil < 0) {
    return { shouldNotify: false, category: null };
  }
  const category = normalizeTaskTypeCategory(task.type);
  if (!category || !REMINDER_CATEGORIES.includes(category)) {
    return { shouldNotify: false, category: null };
  }
  const rules = resolveReminderRules(config);
  const rule = rules[category];
  if (!rule || rule.enabled !== true) {
    return { shouldNotify: false, category };
  }
  return {
    shouldNotify: rule.daysList.includes(daysUntil),
    category,
  };
}

export function getIsoWeekNumber(dateInput = new Date()) {
  const base = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(base.getTime())) return 1;
  const d = new Date(Date.UTC(base.getFullYear(), base.getMonth(), base.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
}

export function resolveActiveTimetableWeek(config = {}, dateInput = new Date()) {
  if (!config || config.timetableABEnabled !== true) return 'A';
  const mode = String(config.timetableActiveWeekMode || 'auto').toUpperCase();
  if (mode === 'A' || mode === 'B') return mode;
  const isoWeek = getIsoWeekNumber(dateInput);
  return isoWeek % 2 === 1 ? 'A' : 'B';
}

export function buildTimetableSlotMetaKey(week, weekdayKey, subjectId) {
  return `${week === 'B' ? 'B' : 'A'}__${weekdayKey}__${subjectId}`;
}

export function buildTimetableToday(timetableObj, subjectsById = {}, weekdayKey = 'mo', options = {}) {
  const activeWeek = options?.abEnabled
    ? resolveActiveTimetableWeek(
        {
          timetableABEnabled: true,
          timetableActiveWeekMode: options?.activeWeekMode || 'auto',
        },
        options?.date || new Date()
      )
    : 'A';

  const sourceMap = activeWeek === 'B' && options?.weekB && typeof options.weekB === 'object'
    ? options.weekB
    : timetableObj;

  if (!sourceMap || typeof sourceMap !== 'object') return [];
  const rawIds = Array.isArray(sourceMap[weekdayKey]) ? sourceMap[weekdayKey] : [];
  const slotMeta = options?.slotMeta && typeof options.slotMeta === 'object' ? options.slotMeta : {};
  const lessons = [];
  rawIds.forEach((sid, idx) => {
    const subj = subjectsById[sid];
    if (!subj) return;
    const metaKey = buildTimetableSlotMetaKey(activeWeek, weekdayKey, sid);
    const legacyKey = `${weekdayKey}__${sid}`;
    const meta = slotMeta[metaKey] || slotMeta[legacyKey] || {};
    const lesson = {
      id: String(subj.id || sid),
      name: String(subj.name || 'Fach'),
      color: String(subj.color || '#2d694c'),
      isLK: Boolean(subj.isLK),
      slot: idx + 1,
    };
    if (meta.time) lesson.time = String(meta.time).trim();
    if (meta.room) lesson.room = String(meta.room).trim();
    if (meta.teacher) lesson.teacher = String(meta.teacher).trim();
    lessons.push(lesson);
  });
  return lessons;
}

export function calculateGoalNeededGrade({
  grades = [],
  examWeight = 50,
  category = 'other',
  target = 10,
  upcomingCount = 1,
  gradeSystem = '15',
} = {}) {
  const validGrades = Array.isArray(grades) ? grades.filter((g) => g && !g.pending && Number.isFinite(Number(g.points))) : [];
  const wE = (Number(examWeight ?? 50)) / 100;
  const wO = 1 - wE;
  const resolvedCategory = wE === 0 ? 'other' : wO === 0 ? 'exam' : category;
  if (resolvedCategory === 'exam' && wE === 0) return { status: 'not-applicable', category: resolvedCategory };
  if (resolvedCategory === 'other' && wO === 0) return { status: 'not-applicable', category: resolvedCategory };
  if (validGrades.length === 0) return { status: 'no-data', category: resolvedCategory };

  const count = Math.max(1, Math.min(5, parseInt(upcomingCount, 10) || 1));
  const exams = validGrades.filter((g) => g.type === 'Klausur');
  const others = validGrades.filter((g) => g.type !== 'Klausur');
  const sumE = exams.reduce((a, b) => a + Number(b.points), 0);
  const nE = exams.length;
  const sumO = others.reduce((a, b) => a + Number(b.points), 0);
  const nO = others.length;
  const targetNum = Number(target);

  let neededAvg;
  if (resolvedCategory === 'exam') {
    const otherAvg = nO > 0 ? sumO / nO : null;
    const newN = nE + count;
    const neededTotalE = otherAvg === null || wO === 0
      ? targetNum * newN - sumE
      : ((targetNum - otherAvg * wO) / wE) * newN - sumE;
    neededAvg = neededTotalE / count;
  } else {
    const examAvg = nE > 0 ? sumE / nE : null;
    const newN = nO + count;
    const neededTotalO = examAvg === null || wE === 0
      ? targetNum * newN - sumO
      : ((targetNum - examAvg * wE) / wO) * newN - sumO;
    neededAvg = neededTotalO / count;
  }

  const best = gradeSystem === '6' ? 1 : 15;
  const worst = gradeSystem === '6' ? 6 : 0;
  const isUnreachable = gradeSystem === '6' ? neededAvg < best - 1e-9 : neededAvg > best + 1e-9;
  const isTrivial = gradeSystem === '6' ? neededAvg > worst + 1e-9 : neededAvg < worst - 1e-9;
  if (isUnreachable) return { status: 'unreachable', category: resolvedCategory, upcomingCount: count };

  const clamped = gradeSystem === '6'
    ? Math.max(best, Math.min(worst, neededAvg))
    : Math.min(best, Math.max(worst, neededAvg));
  return {
    status: isTrivial ? 'trivial' : 'ok',
    neededAvg: clamped,
    category: resolvedCategory,
    upcomingCount: count,
    wE,
    wO,
  };
}

export function filterPlannerTasks(tasks = [], allowedTypes = ['Klausur', 'Test', 'Hausaufgabe'], searchQuery = '') {
  const list = Array.isArray(tasks) ? tasks : [];
  const types = Array.isArray(allowedTypes) ? allowedTypes : [];
  const q = String(searchQuery || '').trim().toLowerCase();

  return list.filter((t) => {
    if (!t) return false;
    if (types.length > 0 && types.length < 3) {
      if (!types.includes(t.type)) return false;
    }
    if (!q) return true;
    const hay = [
      t.title,
      t.type,
      t.notes,
      t.subject?.name,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return hay.includes(q);
  });
}

export function computeAverageProgressRatio(avgValue, gradeSystem, hasGrades) {
  if (!hasGrades || !Number.isFinite(Number(avgValue))) return 0;
  const num = Number(avgValue);
  const raw = gradeSystem === '6'
    ? (6 - num) / 5
    : num / 15;
  return Number(Math.max(0.05, Math.min(1, raw)).toFixed(3));
}

