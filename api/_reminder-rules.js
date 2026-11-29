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

export function buildTimetableToday(timetableObj, subjectsById = {}, weekdayKey = 'mo') {
  if (!timetableObj || typeof timetableObj !== 'object') return [];
  const rawIds = Array.isArray(timetableObj[weekdayKey]) ? timetableObj[weekdayKey] : [];
  const lessons = [];
  rawIds.forEach((sid, idx) => {
    const subj = subjectsById[sid];
    if (!subj) return;
    lessons.push({
      id: String(subj.id || sid),
      name: String(subj.name || 'Fach'),
      color: String(subj.color || '#2d694c'),
      isLK: Boolean(subj.isLK),
      slot: idx + 1,
    });
  });
  return lessons;
}

export function computeAverageProgressRatio(avgValue, gradeSystem, hasGrades) {
  if (!hasGrades || !Number.isFinite(Number(avgValue))) return 0;
  const num = Number(avgValue);
  const raw = gradeSystem === '6'
    ? (6 - num) / 5
    : num / 15;
  return Number(Math.max(0.05, Math.min(1, raw)).toFixed(3));
}
