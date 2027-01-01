/* ToreMate saf mantık: DOM, depolama, saat ve rastgelelik kullanmaz; girdileri değiştirmez. */
(function () {
  "use strict";

  const SCHEMA_VERSION = 1;
  const MUSCLES = Object.freeze(["chest", "back", "legs", "shoulders", "arms", "core"]);
  const LOCALES = Object.freeze(["ja", "en", "tr"]);
  const SET_TYPES = Object.freeze(["warmup", "normal", "drop", "failure"]);
  const LIMITS = Object.freeze({
    weight: 500,
    reps: 100,
    planSets: 20,
    nameLength: 60,
    items: 50,
    plans: 200,
    workouts: 10000,
    backupChars: 2000000,
    weeklyGoal: 7,
    restSeconds: 600,
  });
  const ID_PATTERN = /^[a-z0-9-]{1,64}$/;
  const DAY_MS = 86400000;
  const TOKYO_OFFSET_MS = 9 * 3600000; // Japonya'da yaz saati uygulaması yoktur.

  const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
  const isId = (value) => typeof value === "string" && ID_PATTERN.test(value);
  const isWeight = (value) => Number.isFinite(value) && value >= 0 && value <= LIMITS.weight;
  const isIntBetween = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
  const isTime = (value) => Number.isSafeInteger(value) && value >= 0;
  const isName = (value) => {
    if (typeof value !== "string") return false;
    const length = value.trim().length;
    return length >= 1 && length <= LIMITS.nameLength;
  };
  // İsteğe bağlı alan: yoksa geçerli, varsa denetlenir.
  const optional = (value, check) => value === undefined || check(value);

  // Array.from seyrek dizilerdeki boşlukları da denetlenir hale getirir.
  const isList = (value, min, max, check) =>
    Array.isArray(value) && value.length >= min && value.length <= max && Array.from(value).every(check);

  // Yalnız listedeki ve tanımlı alanları kopyalar; olmayan alan eklenmez.
  function withOptional(target, source, keys) {
    for (const key of keys) {
      if (source[key] !== undefined) target[key] = source[key];
    }
    return target;
  }

  function createState(locale = "ja") {
    return {
      schemaVersion: SCHEMA_VERSION,
      settings: { locale: LOCALES.includes(locale) ? locale : "ja" },
      plans: [],
      workouts: [],
    };
  }

  function isValidDate(value) {
    if (typeof value !== "string") return false;
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!match) return false;
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    if (month < 1 || month > 12 || day < 1) return false;
    const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    return day <= days[month - 1];
  }

  /* ---------- doğrulama ---------- */

  function validateSet(set) {
    return isObject(set)
      && isWeight(set.weight)
      && isIntBetween(set.reps, 1, LIMITS.reps)
      && typeof set.done === "boolean"
      && optional(set.type, (type) => SET_TYPES.includes(type));
  }

  function validatePlanItem(item) {
    return isObject(item)
      && isId(item.exerciseId)
      && isIntBetween(item.sets, 1, LIMITS.planSets)
      && isIntBetween(item.reps, 1, LIMITS.reps)
      && isWeight(item.weight);
  }

  const isDayList = (days) =>
    isList(days, 0, 7, (day) => isIntBetween(day, 0, 6)) && new Set(days).size === days.length;

  function validatePlan(plan) {
    return isObject(plan)
      && isId(plan.id)
      && isName(plan.name)
      && isList(plan.items, 1, LIMITS.items, validatePlanItem)
      && optional(plan.days, isDayList);
  }

  function validateEntry(entry) {
    return isObject(entry)
      && isId(entry.exerciseId)
      && isList(entry.sets, 1, LIMITS.items, validateSet);
  }

  const isPlanId = (value) => value === null || isId(value);

  function validateTimes({ startedAt, endedAt, pausedMs }) {
    if (startedAt === undefined && endedAt === undefined && pausedMs === undefined) return true;
    return isTime(startedAt) && isTime(endedAt) && isTime(pausedMs) && endedAt >= startedAt;
  }

  function validateWorkout(workout) {
    return isObject(workout)
      && isId(workout.id)
      && isValidDate(workout.date)
      && isPlanId(workout.planId)
      && optional(workout.name, isName)
      && validateTimes(workout)
      && isList(workout.entries, 1, LIMITS.items, validateEntry);
  }

  function validateActive(active) {
    return isObject(active)
      && isId(active.id)
      && isName(active.name)
      && isPlanId(active.planId)
      && isTime(active.startedAt)
      && isTime(active.pausedMs)
      && optional(active.pauseAt, (value) => isTime(value) && value >= active.startedAt)
      && optional(active.restUntil, isTime)
      && isList(active.entries, 0, LIMITS.items, validateEntry);
  }

  /* ---------- kopyalayıcılar: yalnız bilinen alanları alır ---------- */

  const copySet = (set) =>
    withOptional({ weight: set.weight, reps: set.reps, done: set.done }, set, ["type"]);

  const copyEntry = (entry) => ({ exerciseId: entry.exerciseId, sets: entry.sets.map(copySet) });

  function copyPlan(plan) {
    const copy = {
      id: plan.id,
      name: plan.name,
      items: plan.items.map(({ exerciseId, sets, reps, weight }) => ({ exerciseId, sets, reps, weight })),
    };
    if (plan.days !== undefined) copy.days = plan.days.slice();
    return copy;
  }

  function copyWorkout(workout) {
    const copy = withOptional(
      { id: workout.id, date: workout.date, planId: workout.planId },
      workout,
      ["name", "startedAt", "endedAt", "pausedMs"],
    );
    copy.entries = workout.entries.map(copyEntry);
    return copy;
  }

  function copyActive(active) {
    const copy = withOptional(
      {
        id: active.id,
        name: active.name,
        planId: active.planId,
        startedAt: active.startedAt,
        pausedMs: active.pausedMs,
      },
      active,
      ["pauseAt", "restUntil"],
    );
    copy.entries = active.entries.map(copyEntry);
    return copy;
  }

  /* ---------- durum değişiklikleri ---------- */

  function withCollections(state, changes) {
    const next = {
      schemaVersion: state.schemaVersion,
      settings: { ...state.settings },
      plans: state.plans.slice(),
      workouts: state.workouts.slice(),
    };
    if (state.active !== undefined) next.active = state.active;
    return { ...next, ...changes };
  }

  function upsert(list, record, limit, error) {
    const next = list.slice();
    const index = next.findIndex((item) => item.id === record.id);
    if (index >= 0) next[index] = record;
    else if (next.length < limit) next.push(record);
    else throw new Error(error);
    return next;
  }

  function upsertPlan(state, plan) {
    if (!validatePlan(plan)) throw new Error("INVALID_PLAN");
    return withCollections(state, {
      plans: upsert(state.plans, copyPlan(plan), LIMITS.plans, "INVALID_PLAN"),
    });
  }

  function removePlan(state, planId) {
    return withCollections(state, { plans: state.plans.filter((plan) => plan.id !== planId) });
  }

  function upsertWorkout(state, workout) {
    if (!validateWorkout(workout) || state.active?.id === workout.id) throw new Error("INVALID_WORKOUT");
    return withCollections(state, {
      workouts: upsert(state.workouts, copyWorkout(workout), LIMITS.workouts, "INVALID_WORKOUT"),
    });
  }

  function removeWorkout(state, workoutId) {
    return withCollections(state, {
      workouts: state.workouts.filter((workout) => workout.id !== workoutId),
    });
  }

  function setActive(state, active) {
    const next = withCollections(state, {});
    if (active === null) {
      delete next.active;
      return next;
    }
    if (!validateActive(active) || state.workouts.some((workout) => workout.id === active.id)) {
      throw new Error("INVALID_ACTIVE");
    }
    if (state.active && state.active.id !== active.id) throw new Error("ACTIVE_EXISTS");
    next.active = copyActive(active);
    return next;
  }

  /* ---------- tarih ve geçmiş ---------- */

  const dateOfUtc = (ms) => new Date(ms).toISOString().slice(0, 10);
  const utcOfDate = (date) => Date.parse(`${date}T00:00:00Z`);

  const tokyoDate = (ms) => dateOfUtc(ms + TOKYO_OFFSET_MS);
  const weekdayOf = (date) => new Date(utcOfDate(date)).getUTCDay();
  const weekStart = (date) => dateOfUtc(utcOfDate(date) - ((weekdayOf(date) + 6) % 7) * DAY_MS);

  const hasDoneSet = (workout) => workout.entries.some((entry) => entry.sets.some((set) => set.done));

  function weeklyCount(workouts, today) {
    const start = weekStart(today);
    const end = dateOfUtc(utcOfDate(start) + 7 * DAY_MS);
    return workouts.filter((workout) =>
      workout.date >= start && workout.date < end && hasDoneSet(workout)).length;
  }

  // Yeniden eskiye: tarih, başlangıç zamanı, dizi sırası.
  function recentWorkouts(workouts) {
    return workouts
      .map((workout, index) => ({ workout, index }))
      .sort((a, b) => b.workout.date.localeCompare(a.workout.date)
        || (b.workout.startedAt ?? 0) - (a.workout.startedAt ?? 0)
        || b.index - a.index)
      .map(({ workout }) => workout);
  }

  function latestSets(workouts, exerciseId) {
    for (const workout of recentWorkouts(workouts)) {
      const sets = workout.entries
        .filter((entry) => entry.exerciseId === exerciseId)
        .flatMap((entry) => entry.sets.filter((set) => set.done));
      if (sets.length > 0) return sets.map(copySet);
    }
    return [];
  }

  function plannedFor(plans, date) {
    const day = weekdayOf(date);
    return plans.find((plan) => plan.days?.includes(day)) ?? null;
  }

  function planMinutes(plan, rest = 90) {
    const seconds = plan.items.reduce((total, item) =>
      total + item.sets * 40 + (item.sets - 1) * rest + 65, 0);
    return Math.max(1, Math.round(seconds / 60));
  }

  /* ---------- aktif antrenman ---------- */

  function createActive({ id, now, name, planId = null, items = [] }, workouts) {
    const active = {
      id,
      name,
      planId,
      startedAt: now,
      pausedMs: 0,
      entries: items.map((item) => {
        const previous = latestSets(workouts, item.exerciseId);
        return {
          exerciseId: item.exerciseId,
          sets: Array.from({ length: item.sets }, (_, index) => ({
            weight: previous[index]?.weight ?? item.weight,
            reps: previous[index]?.reps ?? item.reps,
            done: false,
          })),
        };
      }),
    };
    if (!validateActive(active)) throw new Error("INVALID_ACTIVE");
    return active;
  }

  function repeatActive(workout, { id, now, name }) {
    const entries = workout.entries
      .map((entry) => ({
        exerciseId: entry.exerciseId,
        sets: entry.sets.filter((set) => set.done).map((set) => ({ ...copySet(set), done: false })),
      }))
      .filter((entry) => entry.sets.length > 0);
    if (entries.length === 0) throw new Error("NO_DONE_SETS");
    const active = { id, name, planId: workout.planId, startedAt: now, pausedMs: 0, entries };
    if (!validateActive(active)) throw new Error("INVALID_ACTIVE");
    return active;
  }

  function togglePause(active, now) {
    const next = copyActive(active);
    if (next.pauseAt === undefined) {
      next.pauseAt = Math.max(now, next.startedAt);
      return next;
    }
    const delta = Math.max(0, now - next.pauseAt);
    delete next.pauseAt;
    next.pausedMs += delta;
    if (next.restUntil !== undefined) next.restUntil += delta;
    return next;
  }

  function elapsedMs(session, now) {
    if (session.startedAt === undefined) return null;
    const end = session.endedAt ?? session.pauseAt ?? now;
    return Math.max(0, end - session.startedAt - (session.pausedMs ?? 0));
  }

  function startRest(active, seconds, now) {
    const next = copyActive(active);
    delete next.restUntil;
    if (seconds > 0) next.restUntil = (next.pauseAt ?? now) + seconds * 1000;
    return next;
  }

  function restLeft(active, now) {
    if (active.restUntil === undefined) return 0;
    return Math.max(0, Math.ceil((active.restUntil - (active.pauseAt ?? now)) / 1000));
  }

  function finishActive(state, now) {
    const { active } = state;
    if (!active) throw new Error("INVALID_ACTIVE");
    const entries = active.entries
      .map((entry) => ({ exerciseId: entry.exerciseId, sets: entry.sets.filter((set) => set.done) }))
      .filter((entry) => entry.sets.length > 0);
    if (entries.length === 0) throw new Error("NO_DONE_SETS");
    const endedAt = Math.max(now, active.startedAt);
    const openPause = active.pauseAt === undefined ? 0 : Math.max(0, endedAt - active.pauseAt);
    return upsertWorkout(setActive(state, null), {
      id: active.id,
      date: tokyoDate(active.startedAt),
      planId: active.planId,
      name: active.name,
      startedAt: active.startedAt,
      endedAt,
      pausedMs: active.pausedMs + openPause,
      entries,
    });
  }

  /* ---------- hesaplar ---------- */

  const roundOne = (value) => Math.round(value * 10) / 10;
  const epley = (weight, reps) => roundOne(weight * (1 + reps / 30));
  const canEstimate = (weight, reps) => isWeight(weight) && weight > 0 && isIntBetween(reps, 1, 12);

  function estimateOneRepMax(weight, reps) {
    if (!canEstimate(weight, reps)) return null;
    return reps === 1 ? roundOne(weight) : epley(weight, reps);
  }

  function workoutVolume(workout) {
    let total = 0;
    for (const entry of workout.entries) {
      for (const set of entry.sets) {
        if (set.done) total += set.weight * set.reps;
      }
    }
    return total;
  }

  function forEachDoneSet(workouts, exerciseId, visit) {
    for (const workout of workouts) {
      for (const entry of workout.entries) {
        if (entry.exerciseId !== exerciseId) continue;
        for (const set of entry.sets) {
          if (set.done) visit(set, workout.date);
        }
      }
    }
  }

  function progressSeries(workouts, exerciseId) {
    const days = new Map();
    forEachDoneSet(workouts, exerciseId, (set, date) => {
      let day = days.get(date);
      if (!day) {
        day = { date, maxWeight: 0, volume: 0, oneRepMax: null };
        days.set(date, day);
      }
      day.maxWeight = Math.max(day.maxWeight, set.weight);
      day.volume += set.weight * set.reps;
      const estimate = estimateOneRepMax(set.weight, set.reps);
      if (estimate !== null && (day.oneRepMax === null || estimate > day.oneRepMax)) day.oneRepMax = estimate;
    });
    return Array.from(days.values()).sort((a, b) => a.date.localeCompare(b.date));
  }

  function personalBest(workouts, exerciseId) {
    let best = null;
    forEachDoneSet(workouts, exerciseId, ({ weight, reps }, date) => {
      if (!best
        || weight > best.weight
        || (weight === best.weight && reps > best.reps)
        || (weight === best.weight && reps === best.reps && date < best.date)) {
        best = { weight, reps, date };
      }
    });
    return best;
  }

  // Türkçe aramada İ, I ve ı harfleri i sayılır.
  function normalizeText(value, locale) {
    let text = String(value).normalize("NFKC");
    if (locale === "tr") text = text.replace(/[İIı]/g, "i");
    return text.toLowerCase().trim();
  }

  function filterExercises(exercises, { query = "", muscle = "", locale = "ja" } = {}) {
    const language = LOCALES.includes(locale) ? locale : "ja";
    const needle = normalizeText(query, language);
    return exercises.filter((exercise) =>
      (!muscle || exercise.muscle === muscle)
      && normalizeText(exercise.name[language] ?? exercise.name.ja, language).includes(needle));
  }

  function chartPoints(values, width, height, padding = 16) {
    if (values.length === 0) return [];
    const min = values.reduce((a, b) => Math.min(a, b));
    const max = values.reduce((a, b) => Math.max(a, b));
    const innerWidth = width - padding * 2;
    const innerHeight = height - padding * 2;
    return values.map((value, index) => ({
      x: values.length === 1 ? width / 2 : padding + (index * innerWidth) / (values.length - 1),
      y: max === min ? height / 2 : height - padding - ((value - min) / (max - min)) * innerHeight,
    }));
  }

  /* ---------- yedek ---------- */

  const hasUniqueIds = (list) => new Set(list.map((item) => item.id)).size === list.length;

  function validateSettings(settings) {
    return isObject(settings)
      && LOCALES.includes(settings.locale)
      && optional(settings.weeklyGoal, (value) => isIntBetween(value, 1, LIMITS.weeklyGoal))
      && optional(settings.restSeconds, (value) => isIntBetween(value, 0, LIMITS.restSeconds));
  }

  // Ayrıştırılmış bir State'i doğrular ve temiz kopyasını döndürür; geçersizse null.
  function normalizeState(data) {
    if (!isObject(data) || data.schemaVersion !== SCHEMA_VERSION) return null;
    if (!validateSettings(data.settings)) return null;
    if (!isList(data.plans, 0, LIMITS.plans, validatePlan) || !hasUniqueIds(data.plans)) return null;
    if (!isList(data.workouts, 0, LIMITS.workouts, validateWorkout) || !hasUniqueIds(data.workouts)) return null;
    const { active } = data;
    if (active !== undefined
      && (!validateActive(active) || data.workouts.some((workout) => workout.id === active.id))) return null;
    const state = {
      schemaVersion: SCHEMA_VERSION,
      settings: withOptional({ locale: data.settings.locale }, data.settings, ["weeklyGoal", "restSeconds"]),
      plans: data.plans.map(copyPlan),
      workouts: data.workouts.map(copyWorkout),
    };
    if (active !== undefined) state.active = copyActive(active);
    return state;
  }

  function parseBackup(text) {
    let state = null;
    if (typeof text === "string" && text.length <= LIMITS.backupChars) {
      try {
        state = normalizeState(JSON.parse(text));
      } catch {
        state = null;
      }
    }
    if (!state) throw new Error("INVALID_BACKUP");
    return state;
  }

  const api = Object.freeze({
    MUSCLES,
    LOCALES,
    SET_TYPES,
    LIMITS,
    createState,
    isValidDate,
    validateSet,
    validatePlan,
    validateWorkout,
    validateActive,
    upsertPlan,
    removePlan,
    upsertWorkout,
    removeWorkout,
    setActive,
    tokyoDate,
    weekdayOf,
    weekStart,
    weeklyCount,
    recentWorkouts,
    latestSets,
    plannedFor,
    planMinutes,
    createActive,
    repeatActive,
    togglePause,
    elapsedMs,
    startRest,
    restLeft,
    finishActive,
    estimateOneRepMax,
    workoutVolume,
    progressSeries,
    personalBest,
    filterExercises,
    chartPoints,
    normalizeState,
    parseBackup,
  });

  if (typeof module === "object" && module.exports) module.exports = api;
  else globalThis.ToreCore = api;
})();
