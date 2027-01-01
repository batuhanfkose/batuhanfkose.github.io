/* Ekranlar ve olaylar. Kullanıcı verisi yalnız textContent/value ile yazılır. */
(function () {
  "use strict";

  const Core = globalThis.ToreCore;
  const Store = globalThis.ToreStore;
  const EXERCISES = globalThis.ToreExercises;
  const TEMPLATES = globalThis.ToreTemplates;
  const FIGURES = globalThis.ToreFigures;
  const I18N = globalThis.ToreI18n;
  const SVG_NS = "http://www.w3.org/2000/svg";
  const TIME_ZONE = "Asia/Tokyo";
  const DAY_MS = 86400000;
  const HISTORY_PAGE = 30;
  const ROUTINE_LIMIT = 4;
  const DEFAULT_WEEKLY_GOAL = 3;
  const DEFAULT_REST = 90;
  const REST_CHOICES = [0, 30, 60, 90, 120, 150, 180, 240, 300];
  const WEEKDAYS = [1, 2, 3, 4, 5, 6, 0];
  const REGIONS = ["hokkaido", "tohoku", "kanto", "chubu", "kinki", "chugoku", "shikoku", "kyushu"];
  const LEVELS = ["beginner", "intermediate", "advanced"];
  const GOALS = ["goalStrength", "goalMuscle", "goalHealth", "goalHabit"];

  const view = document.getElementById("view");
  const tabs = document.getElementById("tabs");
  const settingsLink = document.getElementById("settings-link");
  const banner = document.getElementById("banner");
  const statusLine = document.getElementById("status");

  let data = Store.load();
  let draft = null; // Plan editörünün kaydedilmemiş hali
  let exerciseQuery = "";
  let exerciseMuscle = "";
  let progressId = "";
  let progressMetric = "maxWeight";
  let historyLimit = HISTORY_PAGE;
  let saveFailed = false;
  // Partner kartı seçimleri yalnız bellekte tutulur, kaydedilmez.
  const partner = { region: "", level: LEVELS[0], goal: GOALS[0] };
  // Geçerli ekrana ait zamanlayıcılar; her render temizler.
  let ticker = null;
  let tick = null;
  let midnight = null;
  let homeDate = null;

  /* ---------- yardımcılar ---------- */

  function locale() {
    if (data.status === "ok") return data.state.settings.locale;
    const language = String(navigator.language || "").slice(0, 2);
    return Core.LOCALES.includes(language) ? language : "ja";
  }

  function t(key, params = {}) {
    return I18N[locale()][key].replace(/\{(\w+)\}/g, (match, name) =>
      (name in params ? String(params[name]) : match));
  }

  const muscleLabel = (muscle) => t(muscle === "back" ? "back_muscle" : muscle);
  const formatNumber = (value) => new Intl.NumberFormat(locale(), { maximumFractionDigits: 2 }).format(value);
  const formatDate = (ms, options) =>
    new Intl.DateTimeFormat(locale(), { ...options, timeZone: TIME_ZONE }).format(ms);
  // 2026-12-13 bir pazar günüdür.
  const weekdayLabel = (day) =>
    new Intl.DateTimeFormat(locale(), { weekday: "short", timeZone: "UTC" }).format(Date.UTC(2026, 11, 13 + day));
  const exerciseById = (id) => EXERCISES.find((exercise) => exercise.id === id);
  const exerciseName = (id) => exerciseById(id)?.name[locale()] ?? `${t("unknownExercise")} (${id})`;
  const toNumber = (text) => (String(text).trim() === "" ? NaN : Number(text));
  const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  const today = () => Core.tokyoDate(Date.now());
  const restSetting = () => data.state.settings.restSeconds ?? DEFAULT_REST;

  function clock(seconds) {
    const total = Math.floor(Math.max(0, seconds));
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor(total / 60) % 60;
    return `${hours ? `${hours}:` : ""}${String(minutes).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
  }

  function setAttributes(node, attributes) {
    for (const [key, value] of Object.entries(attributes)) {
      if (value === null || value === undefined || value === false) continue;
      if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
      else if (key === "value" || key === "checked") node[key] = value;
      else node.setAttribute(key, value === true ? "" : value);
    }
  }

  const present = (children) =>
    children.flat().filter((child) => child !== null && child !== undefined && child !== false);

  function el(tag, attributes = {}, ...children) {
    const node = document.createElement(tag);
    const { value, ...rest } = attributes;
    setAttributes(node, rest);
    node.append(...present(children));
    // select değeri seçenekler eklendikten sonra atanmalı.
    if (value !== undefined) node.value = value;
    return node;
  }

  function svg(tag, attributes = {}, ...children) {
    const node = document.createElementNS(SVG_NS, tag);
    setAttributes(node, attributes);
    node.append(...present(children));
    return node;
  }

  const button = (label, onclick, attributes = {}) =>
    el("button", { type: "button", onclick, ...attributes }, label);
  const field = (label, control) => el("label", { class: "field" }, el("span", {}, label), control);
  const heading = (text) => el("h2", { id: "view-title", tabindex: "-1" }, text);
  const option = (value, label) => el("option", { value }, label);
  const backLink = () => el("a", { class: "button", href: "#workout" }, t("back"));

  function focusOn(key) {
    view.querySelector(`[data-focus="${key}"]`)?.focus();
  }

  function announce(message) {
    statusLine.textContent = message;
  }

  function showBanner() {
    banner.hidden = !saveFailed;
    banner.textContent = saveFailed ? t("saveFailed") : "";
  }

  // Bellekteki durumu günceller ve hemen kaydeder.
  function commit(state) {
    data.state = state;
    saveFailed = !Store.save(state);
    showBanner();
    return !saveFailed;
  }

  function navigate(hash) {
    if (location.hash === hash) render(true);
    else location.hash = hash;
  }

  function download(name, text, type) {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const link = el("a", { href: url, download: name });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /* ---------- antrenman başlatma ---------- */

  // Tek başlatma yolu: aktif antrenman varken yenisi açılmaz.
  function startSession(build) {
    if (data.state.active) {
      announce(t("activeExists"));
      return;
    }
    let next;
    let active;
    try {
      active = build(newId(), Date.now());
      next = Core.setActive(data.state, active);
    } catch {
      announce(t("limitReached"));
      return;
    }
    commit(next);
    navigate(`#workout/${active.id}`);
  }

  const startItems = (name, planId, items) => startSession((id, now) =>
    Core.createActive({ id, now, name, planId, items }, data.state.workouts));
  const startFromPlan = (plan) => startItems(plan.name, plan.id, plan.items);
  const repeatWorkout = (workout) => startSession((id, now) =>
    Core.repeatActive(workout, { id, now, name: workoutTitle(workout) }));

  function planStartButton(plan, attributes = {}) {
    return button(t("start"), () => startFromPlan(plan), {
      class: "primary",
      "aria-label": `${t("start")}: ${plan.name}`,
      ...attributes,
    });
  }

  /* ---------- ortak kayıt parçaları ---------- */

  function planLabel(workout) {
    if (workout.planId === null) return t("noPlan");
    return data.state.plans.find((plan) => plan.id === workout.planId)?.name ?? t("deletedPlan");
  }

  const workoutTitle = (workout) => workout.name ?? planLabel(workout);
  const allSets = (workout) => workout.entries.flatMap((entry) => entry.sets);
  const doneCount = (workout) => allSets(workout).filter((set) => set.done).length;

  function doneSummary(workout) {
    return `${t("setsSummary", { done: doneCount(workout), total: allSets(workout).length })}`
      + ` · ${t("volume")} ${formatNumber(Core.workoutVolume(workout))} kg`;
  }

  // Geçerli her değişiklik anında kaydedilir.
  function recordEditor(find, store, summary) {
    return (change) => {
      const current = find();
      if (!current) return false;
      const copy = structuredClone(current);
      let next;
      try {
        change(copy);
        next = store(data.state, copy);
      } catch {
        return false;
      }
      commit(next);
      summary.textContent = doneSummary(copy);
      return true;
    };
  }

  function setRow(entryIndex, setIndex, set, count, { update, onDone }) {
    const n = setIndex + 1;
    const error = el("p", { class: "error", role: "alert", hidden: true });
    const setOf = (copy) => copy.entries[entryIndex].sets[setIndex];
    const numberInput = (property, label, attributes) => el("input", {
      type: "number",
      value: String(set[property]),
      "aria-label": t(label, { n }),
      "data-focus": `${property}-${entryIndex}-${setIndex}`,
      ...attributes,
      oninput(event) {
        const input = event.currentTarget;
        const value = toNumber(input.value);
        const ok = update((copy) => { setOf(copy)[property] = value; });
        if (ok) input.removeAttribute("aria-invalid");
        else input.setAttribute("aria-invalid", "true");
        const invalid = input.closest("li").querySelector("[aria-invalid]") !== null;
        error.hidden = !invalid;
        error.textContent = invalid ? t("invalidSet") : "";
      },
    });
    return el("li", {},
      el("div", { class: "set-row" },
        el("span", { class: "set-number", "aria-hidden": "true" }, String(n)),
        numberInput("weight", "setWeight", { min: "0", max: "500", step: "any", inputmode: "decimal" }),
        numberInput("reps", "setReps", { min: "1", max: "100", step: "1", inputmode: "numeric" }),
        el("label", { class: "check" },
          el("input", {
            type: "checkbox",
            checked: set.done,
            "aria-label": t("setDone", { n }),
            onchange(event) {
              const { checked } = event.currentTarget;
              update((copy) => {
                setOf(copy).done = checked;
                if (checked) onDone?.(copy);
              });
              tick?.();
            },
          })),
        button("×", () => {
          if (set.done && !confirm(t("confirmDeleteSet"))) return;
          update((copy) => { copy.entries[entryIndex].sets.splice(setIndex, 1); });
          render();
          focusOn(`add-${entryIndex}`);
        }, { class: "icon", "aria-label": t("removeSet", { n }), disabled: count === 1 })),
      el("div", { class: "set-extra" },
        el("select", {
          class: "set-type",
          value: set.type ?? "normal",
          "aria-label": t("setType", { n }),
          "data-focus": `type-${entryIndex}-${setIndex}`,
          onchange(event) {
            const { value } = event.currentTarget;
            update((copy) => { setOf(copy).type = value; });
          },
        }, Core.SET_TYPES.map((type) => option(type, t(type))))),
      error);
  }

  function entrySection(find, entry, entryIndex, editor, extra) {
    return el("section", { class: "card" },
      el("h3", {}, exerciseName(entry.exerciseId)),
      el("div", { class: "set-row set-head", "aria-hidden": "true" },
        el("span", {}, "#"), el("span", {}, t("weightKg")), el("span", {}, t("reps")), el("span", {}, t("done"))),
      el("ol", { class: "sets" }, entry.sets.map((set, setIndex) =>
        setRow(entryIndex, setIndex, set, entry.sets.length, editor))),
      button(t("addSet"), () => {
        const added = editor.update((copy) => {
          const { sets } = copy.entries[entryIndex];
          sets.push({ ...sets[sets.length - 1], done: false });
        });
        if (!added) {
          announce(t("limitReached"));
          return;
        }
        render();
        focusOn(`weight-${entryIndex}-${find().entries[entryIndex].sets.length - 1}`);
      }, { "data-focus": `add-${entryIndex}`, disabled: entry.sets.length >= Core.LIMITS.items }),
      extra);
  }

  /* ---------- ana ekran ---------- */

  function sessionBanner(date) {
    const { active, plans } = data.state;
    const planned = active ? null : Core.plannedFor(plans, date);
    let label = "quickStart";
    let title = t("todayWorkout");
    let detail = t("quickHint");
    let action;
    if (active) {
      label = "inProgress";
      title = active.name;
      detail = t("setsDone", { n: doneCount(active) });
      action = button(t("resumeWorkout"), () => navigate(`#workout/${active.id}`),
        { class: "primary", "data-focus": "resume" });
    } else if (planned) {
      label = "todayPlan";
      title = planned.name;
      detail = t("exerciseCount", { n: planned.items.length });
      action = button(t("startWorkout"), () => startFromPlan(planned), {
        class: "primary",
        "aria-label": `${t("start")}: ${planned.name}`,
        "data-focus": "start-planned",
      });
    } else {
      action = button(t("startWorkout"), () => startItems(t("todayWorkout"), null, []),
        { class: "primary", "data-focus": "quick-start" });
    }
    return el("section", { class: "session" },
      el("p", { class: "session-label" }, t(label)),
      el("h3", {}, title),
      el("p", {}, detail),
      action);
  }

  function lastWorkoutSection() {
    const last = Core.recentWorkouts(data.state.workouts).find((workout) => doneCount(workout) > 0);
    if (!last) return null;
    const duration = Core.elapsedMs(last, Date.now());
    const detail = [
      formatDate(Date.parse(`${last.date}T12:00:00+09:00`), { dateStyle: "medium" }),
      duration === null ? null : clock(duration / 1000),
      t("setsCount", { n: doneCount(last) }),
    ].filter(Boolean).join(" · ");
    return el("section", {},
      el("h3", {}, t("lastWorkout")),
      el("a", { class: "card link", href: `#workout/${last.id}` },
        el("strong", {}, workoutTitle(last)),
        el("span", { class: "muted" }, detail)),
      data.state.active ? null : button(t("repeatLast"), () => repeatWorkout(last),
        { class: "wide", "data-focus": "repeat-last" }));
  }

  function routineRow(name, items, startButton, extra) {
    const minutes = Core.planMinutes({ items }, restSetting());
    return el("li", { class: "routine" },
      el("details", { class: "card" },
        el("summary", {},
          el("strong", {}, name),
          el("span", { class: "muted" },
            `${t("exerciseCount", { n: items.length })} · ${t("aboutMinutes", { n: minutes })}`)),
        el("ul", { class: "muted" }, items.map((item) =>
          el("li", {}, `${exerciseName(item.exerciseId)} — ${item.sets} × ${item.reps}, ${formatNumber(item.weight)} kg`))),
        extra),
      startButton);
  }

  function saveTemplate(template) {
    let next;
    try {
      next = Core.upsertPlan(data.state, {
        id: newId(),
        name: template.name[locale()],
        days: template.days,
        items: template.items,
      });
    } catch {
      announce(t("limitReached"));
      return;
    }
    commit(next);
    render(true);
    announce(t("routineSaved"));
  }

  function routineSection() {
    const { plans, workouts, active } = data.state;
    if (plans.length === 0) {
      return el("section", {},
        el("h3", {}, t("starterRoutines")),
        el("ul", { class: "list" }, TEMPLATES.map((template) => {
          const name = template.name[locale()];
          return routineRow(name, template.items,
            active ? null : button(t("start"), () => startItems(name, null, template.items),
              { class: "primary", "aria-label": `${t("start")}: ${name}` }),
            button(t("saveAsRoutine"), () => saveTemplate(template),
              { class: "inset", "aria-label": `${t("saveAsRoutine")}: ${name}` }));
        })));
    }
    // Son kullanılan önce; hiç kullanılmayanlarda yeni olan önce.
    const order = new Map();
    for (const workout of Core.recentWorkouts(workouts)) {
      if (workout.planId !== null && !order.has(workout.planId)) order.set(workout.planId, order.size);
    }
    const rank = (plan) => order.get(plan.id) ?? order.size;
    const shown = plans.slice().reverse().sort((a, b) => rank(a) - rank(b)).slice(0, ROUTINE_LIMIT);
    return el("section", {},
      el("h3", {}, t("myRoutines")),
      el("ul", { class: "list" }, shown.map((plan) =>
        routineRow(plan.name, plan.items, active ? null : planStartButton(plan)))));
  }

  function renderHome() {
    const date = today();
    homeDate = date;
    const goal = data.state.settings.weeklyGoal ?? DEFAULT_WEEKLY_GOAL;
    view.append(...present([
      heading(t("tabWorkout")),
      el("div", { class: "day-heading" },
        el("strong", {}, formatDate(Date.now(), { month: "long", day: "numeric", weekday: "short" })),
        el("span", {}, `${t("weeklyGoal")} `,
          el("b", {}, `${Core.weeklyCount(data.state.workouts, date)} / ${goal}`))),
      sessionBanner(date),
      button(t("newRoutine"), () => { draft = null; navigate("#plans/new"); }, { class: "wide" }),
      lastWorkoutSection(),
      routineSection(),
      el("a", { class: "card link partner-link", href: "#partner" },
        el("strong", {}, t("partnerTitle")),
        el("span", { class: "muted" }, t("partnerLink"))),
    ]));
    // Tokyo gece yarısında tarih ve hedef yenilenir.
    const next = Date.parse(`${date}T00:00:00+09:00`) + DAY_MS;
    midnight = setTimeout(render, Math.max(1000, next - Date.now()));
  }

  /* ---------- aktif antrenman ---------- */

  function renderActive() {
    const { id } = data.state.active;
    const find = () => (data.state.active?.id === id ? data.state.active : undefined);
    const active = find();
    const paused = active.pauseAt !== undefined;
    const summary = el("p", { class: "muted" }, doneSummary(active));
    const update = recordEditor(find, Core.setActive, summary);
    const editor = {
      update,
      onDone(copy) {
        const { restUntil } = Core.startRest(copy, restSetting(), Date.now());
        if (restUntil === undefined) delete copy.restUntil;
        else copy.restUntil = restUntil;
      },
    };

    const time = el("strong", { class: "clock" });
    const restText = el("strong", {});
    const restBox = el("div", { class: "rest", hidden: true },
      restText,
      button(t("skipRest"), () => {
        commit(Core.setActive(data.state, Core.startRest(find(), 0, Date.now())));
        tick?.();
        focusOn("pause");
      }, { "data-focus": "skip-rest" }));

    const error = el("p", { class: "error", role: "alert", hidden: true });
    const fail = (message) => {
      error.textContent = message;
      error.hidden = false;
    };

    function finish() {
      const invalid = view.querySelector("[aria-invalid]");
      if (invalid) {
        fail(t("fixInvalid"));
        invalid.focus();
        return;
      }
      const current = find();
      if (!current) return;
      const open = allSets(current).length - doneCount(current);
      if (doneCount(current) === 0) {
        fail(t("noDoneSets"));
        return;
      }
      if (open > 0 && !confirm(t("confirmFinish", { n: open }))) return;
      let next;
      try {
        next = Core.finishActive(data.state, Date.now());
      } catch {
        fail(t("limitReached"));
        return;
      }
      commit(next);
      navigate(`#workout/${id}`);
    }

    const picker = el("select", { value: EXERCISES[0].id, "data-focus": "add-exercise" },
      EXERCISES.map((exercise) => option(exercise.id, exercise.name[locale()])));

    function addExercise() {
      const items = [{ exerciseId: picker.value, sets: 3, reps: 10, weight: 0 }];
      const added = update((copy) => {
        const { startedAt: now, name } = copy;
        copy.entries.push(Core.createActive({ id, now, name, items }, data.state.workouts).entries[0]);
      });
      if (!added) {
        announce(t("limitReached"));
        return;
      }
      render();
      focusOn(`weight-${find().entries.length - 1}-0`);
    }

    view.append(
      backLink(),
      heading(active.name),
      el("div", { class: "timer card" },
        el("div", { class: "timer-row" },
          el("span", { class: "grow" },
            el("span", { class: "muted" }, t(paused ? "paused" : "elapsed")),
            time),
          button(t(paused ? "resumeTimer" : "pause"), () => {
            commit(Core.setActive(data.state, Core.togglePause(find(), Date.now())));
            render();
            focusOn("pause");
          }, { "data-focus": "pause" })),
        restBox),
      summary,
      ...active.entries.map((entry, entryIndex) =>
        entrySection(find, entry, entryIndex, editor,
          button(t("removeItem"), () => {
            const hasDone = find().entries[entryIndex].sets.some((set) => set.done);
            if (hasDone && !confirm(t("confirmRemoveExercise"))) return;
            update((copy) => { copy.entries.splice(entryIndex, 1); });
            render();
            focusOn("add-exercise");
          }, { class: "inset danger", "aria-label": `${t("removeItem")}: ${exerciseName(entry.exerciseId)}` }))),
      el("section", { class: "card" },
        field(t("exercise"), picker),
        button(t("addExercise"), addExercise, { disabled: active.entries.length >= Core.LIMITS.items })),
      error,
      button(t("finish"), finish, { class: "primary wide", "data-focus": "finish" }),
      button(t("discard"), () => {
        if (!confirm(t("confirmDiscard"))) return;
        commit(Core.setActive(data.state, null));
        navigate("#workout");
      }, { class: "danger wide", "data-focus": "discard" }));

    // Zamanlayıcı yalnız metni günceller.
    tick = () => {
      const current = find();
      if (!current) return;
      const now = Date.now();
      time.textContent = clock(Core.elapsedMs(current, now) / 1000);
      const left = Core.restLeft(current, now);
      restBox.hidden = left === 0;
      restText.textContent = `${t("rest")} ${clock(left)}`;
      // Biten dinlenme kayıttan silinir; böylece yalnız bir kez duyurulur.
      if (left === 0 && current.restUntil !== undefined && current.pauseAt === undefined) {
        commit(Core.setActive(data.state, Core.startRest(current, 0, now)));
        announce(t("restDone"));
      }
    };
    tick();
    if (!paused) ticker = setInterval(tick, 500);
  }

  /* ---------- geçmiş kaydı ---------- */

  function renderWorkout(id) {
    const find = () => data.state.workouts.find((workout) => workout.id === id);
    const workout = find();
    const summary = el("p", { class: "muted" }, doneSummary(workout));
    const editor = { update: recordEditor(find, Core.upsertWorkout, summary) };
    const duration = Core.elapsedMs(workout, Date.now());

    view.append(...present([
      backLink(),
      heading(workoutTitle(workout)),
      field(t("date"), el("input", {
        type: "date",
        value: workout.date,
        onchange(event) {
          const input = event.currentTarget;
          if (!editor.update((copy) => { copy.date = input.value; })) {
            input.value = find().date;
            announce(t("invalidDate"));
          }
        },
      })),
      duration === null ? null : el("p", { class: "muted" }, `${t("duration")} ${clock(duration / 1000)}`),
      summary,
      ...workout.entries.map((entry, entryIndex) => entrySection(find, entry, entryIndex, editor)),
      button(t("deleteWorkout"), () => {
        if (!confirm(t("confirmDeleteWorkout"))) return;
        commit(Core.removeWorkout(data.state, id));
        navigate("#workout");
      }, { class: "danger wide" }),
    ]));
  }

  /* ---------- planlar ---------- */

  function renderPlans() {
    view.append(heading(t("tabPlans")),
      button(t("newPlan"), () => { draft = null; navigate("#plans/new"); }, { class: "primary" }));
    const { plans, active } = data.state;
    if (plans.length === 0) {
      view.append(el("p", { class: "muted" }, t("noPlans")));
      return;
    }
    view.append(el("ul", { class: "list" }, plans.map((plan) =>
      el("li", { class: "card" },
        el("h3", {}, plan.name),
        plan.days?.length
          ? el("p", { class: "muted" }, WEEKDAYS.filter((day) => plan.days.includes(day)).map(weekdayLabel).join(" · "))
          : null,
        el("ul", { class: "muted" }, plan.items.map((item) =>
          el("li", {}, `${exerciseName(item.exerciseId)} — ${item.sets} × ${item.reps}, ${formatNumber(item.weight)} kg`))),
        el("div", { class: "row" },
          active ? null : planStartButton(plan),
          button(t("edit"), () => { draft = null; navigate(`#plans/${plan.id}`); }, {
            "aria-label": `${t("edit")}: ${plan.name}`,
          }),
          button(t("remove"), () => {
            if (!confirm(t("confirmDeletePlan"))) return;
            commit(Core.removePlan(data.state, plan.id));
            draft = null;
            render(true);
          }, { class: "danger", "aria-label": `${t("deletePlan")}: ${plan.name}` }))))));
  }

  const blankItem = () => ({ exerciseId: EXERCISES[0].id, sets: "3", reps: "10", weight: "0" });

  function renderPlanEditor(key) {
    const existing = data.state.plans.find((plan) => plan.id === key);
    if (key !== "new" && !existing) {
      navigate("#plans");
      return;
    }
    if (!draft || draft.key !== key) {
      draft = existing
        ? {
          key,
          id: existing.id,
          name: existing.name,
          days: existing.days?.slice() ?? [],
          items: existing.items.map((item) => ({
            exerciseId: item.exerciseId,
            sets: String(item.sets),
            reps: String(item.reps),
            weight: String(item.weight),
          })),
        }
        : { key, id: newId(), name: "", days: [], items: [blankItem()] };
    }

    const error = el("p", { class: "error", role: "alert", hidden: true });
    const fail = (message) => {
      error.textContent = message;
      error.hidden = false;
    };

    function save(event) {
      event.preventDefault();
      const plan = {
        id: draft.id,
        name: draft.name.trim(),
        items: draft.items.map((item) => ({
          exerciseId: item.exerciseId,
          sets: toNumber(item.sets),
          reps: toNumber(item.reps),
          weight: toNumber(item.weight),
        })),
      };
      if (draft.days.length > 0) plan.days = draft.days.slice().sort((a, b) => a - b);
      if (plan.name.length < 1 || plan.name.length > Core.LIMITS.nameLength) return fail(t("invalidName"));
      if (!Core.validatePlan(plan)) return fail(t("invalidInput"));
      let next;
      try {
        next = Core.upsertPlan(data.state, plan);
      } catch {
        return fail(t("limitReached"));
      }
      commit(next);
      draft = null;
      navigate("#plans");
      return undefined;
    }

    const bind = (item, property, attributes) => el("input", {
      type: "number",
      value: item[property],
      ...attributes,
      oninput(event) { item[property] = event.currentTarget.value; },
    });

    const days = el("fieldset", { class: "card" },
      el("legend", {}, t("planDays")),
      el("div", { class: "days" }, WEEKDAYS.map((day) => el("label", { class: "day-toggle" },
        el("input", {
          type: "checkbox",
          checked: draft.days.includes(day),
          onchange(event) {
            draft.days = draft.days.filter((value) => value !== day);
            if (event.currentTarget.checked) draft.days.push(day);
          },
        }),
        el("span", {}, weekdayLabel(day))))));

    const items = draft.items.map((item, index) => {
      const known = EXERCISES.map((exercise) => option(exercise.id, exercise.name[locale()]));
      if (!exerciseById(item.exerciseId)) known.push(option(item.exerciseId, exerciseName(item.exerciseId)));
      return el("fieldset", { class: "card" },
        el("legend", {}, `${t("exercise")} ${index + 1}`),
        field(t("exercise"), el("select", {
          value: item.exerciseId,
          "data-focus": `item-${index}`,
          onchange(event) { item.exerciseId = event.currentTarget.value; },
        }, known)),
        el("div", { class: "triple" },
          field(t("sets"), bind(item, "sets", { min: "1", max: "20", step: "1", inputmode: "numeric" })),
          field(t("reps"), bind(item, "reps", { min: "1", max: "100", step: "1", inputmode: "numeric" })),
          field(t("weightKg"), bind(item, "weight", { min: "0", max: "500", step: "any", inputmode: "decimal" }))),
        button(t("removeItem"), () => {
          draft.items.splice(index, 1);
          render();
          focusOn("add-item");
        }, { class: "wide", disabled: draft.items.length === 1 }));
    });

    // novalidate: doğrulama ve yerelleştirilmiş hata mesajı uygulamada yapılır.
    view.append(
      heading(t(existing ? "editPlan" : "newPlan")),
      el("form", { novalidate: true, onsubmit: save },
        field(t("planName"), el("input", {
          type: "text",
          value: draft.name,
          maxlength: "60",
          autocomplete: "off",
          oninput(event) { draft.name = event.currentTarget.value; },
        })),
        // Gün seçimi hareketlerden sonra gelir; ilk fieldset hareket olarak kalır.
        items,
        button(t("addExercise"), () => {
          draft.items.push(blankItem());
          render();
          focusOn(`item-${draft.items.length - 1}`);
        }, { "data-focus": "add-item", disabled: draft.items.length >= Core.LIMITS.items }),
        days,
        error,
        el("div", { class: "row" },
          el("button", { type: "submit", class: "primary" }, t("save")),
          button(t("cancel"), () => { draft = null; navigate("#plans"); }))));
  }

  /* ---------- hareketler ---------- */

  // Açılar ana eklemine göre bağıl verilir; CSS --from ile --to arasında döndürür.
  function jointNode(joint, parentFrom, parentTo, weighted) {
    const node = svg("g", { class: "joint" },
      svg("line", { x1: 0, y1: 0, x2: joint.head ? 5 : joint.length, y2: 0, class: "bone" }),
      joint.head ? svg("circle", { cx: joint.length, cy: 0, r: 9, class: "head" }) : null,
      joint.load && weighted ? svg("circle", { cx: joint.length, cy: 0, r: 6, class: "load" }) : null,
      joint.parts.length
        ? svg("g", { transform: `translate(${joint.length} 0)` },
          joint.parts.map((part) => jointNode(part, joint.from, joint.to, weighted)))
        : null);
    node.style.setProperty("--from", `${joint.from - parentFrom}deg`);
    node.style.setProperty("--to", `${joint.to - parentTo}deg`);
    return node;
  }

  function figure(exercise) {
    const pattern = FIGURES.patterns[FIGURES.byExercise[exercise.id]];
    if (!pattern) return null;
    const [x, y] = pattern.anchor;
    return svg("svg", {
      viewBox: "0 -16 200 172",
      class: "figure",
      role: "img",
      "aria-label": t("figureLabel", { name: exercise.name[locale()] }),
    },
    svg("line", { x1: 8, y1: 153, x2: 192, y2: 153, class: "floor" }),
    pattern.props.map(([x1, y1, x2, y2]) => svg("line", { x1, y1, x2, y2, class: "prop" })),
    svg("g", { transform: `translate(${x} ${y})` },
      pattern.joints.map((joint) => jointNode(joint, 0, 0, exercise.equipment !== "bodyweight"))));
  }

  function exerciseCard(exercise) {
    return el("details", {
      class: "card",
      // Şekil yalnız kart açılınca oluşturulur, kapanınca kaldırılır.
      ontoggle(event) {
        const card = event.currentTarget;
        const drawn = card.querySelector("svg.figure");
        if (!card.open) drawn?.remove();
        else if (!drawn) {
          const node = figure(exercise);
          if (node) card.querySelector("summary").after(node);
        }
      },
    },
    el("summary", {},
      el("strong", {}, exercise.name[locale()]),
      el("span", { class: "muted" }, `${muscleLabel(exercise.muscle)} · ${t(exercise.equipment)}`)),
    el("h3", {}, t("steps")),
    el("ol", {}, exercise.steps[locale()].map((step) => el("li", {}, step))));
  }

  function renderExercises() {
    const results = el("div", {});

    function fill() {
      const found = Core.filterExercises(EXERCISES, {
        query: exerciseQuery,
        muscle: exerciseMuscle,
        locale: locale(),
      });
      results.replaceChildren(...(found.length === 0
        ? [el("p", { class: "muted" }, t("noResults"))]
        : found.map(exerciseCard)));
    }

    view.append(
      heading(t("tabExercises")),
      field(t("search"), el("input", {
        type: "search",
        value: exerciseQuery,
        oninput(event) {
          exerciseQuery = event.currentTarget.value;
          fill();
        },
      })),
      field(t("muscle"), el("select", {
        value: exerciseMuscle,
        onchange(event) {
          exerciseMuscle = event.currentTarget.value;
          fill();
        },
      }, option("", t("all")), Core.MUSCLES.map((muscle) => option(muscle, muscleLabel(muscle))))),
      el("p", { class: "muted" }, t("safetyNote")),
      results);
    fill();
  }

  /* ---------- ilerleme ---------- */

  function lineChart(rows, metric, name) {
    const width = 320;
    const height = 180;
    const values = rows.map((row) => row[metric]);
    const points = Core.chartPoints(values, width, height, 24);
    const label = t("chartLabel", {
      name,
      metric: t(metric),
      count: rows.length,
      first: rows[0].date,
      last: rows[rows.length - 1].date,
    });
    const max = values.reduce((a, b) => Math.max(a, b));
    const min = values.reduce((a, b) => Math.min(a, b));
    return svg("svg", { viewBox: `0 0 ${width} ${height}`, class: "chart", role: "img", "aria-label": label },
      svg("line", { x1: "24", y1: "156", x2: "296", y2: "156", class: "axis" }),
      svg("polyline", { points: points.map((p) => `${p.x},${p.y}`).join(" "), class: "line" }),
      points.map((p) => svg("circle", { cx: p.x, cy: p.y, r: "4", class: "dot" })),
      svg("text", { x: "4", y: "13" }, t("chartMax", { value: formatNumber(max) })),
      svg("text", { x: "316", y: "13", "text-anchor": "end" }, t("chartMin", { value: formatNumber(min) })),
      svg("text", { x: "4", y: "175" }, rows[0].date),
      svg("text", { x: "316", y: "175", "text-anchor": "end" }, rows[rows.length - 1].date));
  }

  function renderCharts() {
    const { workouts } = data.state;
    const ids = [...new Set(workouts.flatMap((workout) => workout.entries
      .filter((entry) => entry.sets.some((set) => set.done))
      .map((entry) => entry.exerciseId)))];
    if (ids.length === 0) {
      view.append(el("p", { class: "muted" }, t("noProgress")));
      return;
    }
    if (!ids.includes(progressId)) progressId = ids[0];

    const series = Core.progressSeries(workouts, progressId);
    const best = Core.personalBest(workouts, progressId);
    const plotted = series.filter((row) => row[progressMetric] !== null);
    const cell = (value) => (value === null ? "—" : formatNumber(value));

    const select = (label, key, value, options, onChange) => field(label, el("select", {
      value,
      "data-focus": key,
      onchange(event) {
        onChange(event.currentTarget.value);
        render();
        focusOn(key);
      },
    }, options));

    view.append(
      select(t("exercise"), "progress-exercise", progressId,
        ids.map((id) => option(id, exerciseName(id))), (value) => { progressId = value; }),
      select(t("metric"), "progress-metric", progressMetric,
        ["maxWeight", "volume", "oneRepMax"].map((metric) => option(metric, t(metric))),
        (value) => { progressMetric = value; }),
      el("p", { class: "card best" },
        el("strong", {}, `${t("personalBest")}: `),
        `${formatNumber(best.weight)} kg × ${best.reps} (${best.date})`),
      plotted.length === 0
        ? el("p", { class: "muted" }, t("noMetricData"))
        : lineChart(plotted, progressMetric, exerciseName(progressId)),
      el("div", { class: "table-wrap" },
        el("table", {},
          el("caption", {}, `${t("table")} (kg)`),
          el("thead", {}, el("tr", {},
            ["date", "maxWeight", "volume", "oneRepMax"].map((key) => el("th", { scope: "col" }, t(key))))),
          el("tbody", {}, series.slice().reverse().map((row) => el("tr", {},
            el("th", { scope: "row" }, row.date),
            el("td", {}, cell(row.maxWeight)),
            el("td", {}, cell(row.volume)),
            el("td", {}, cell(row.oneRepMax))))))));
  }

  function renderHistory() {
    view.append(el("h3", {}, t("history")));
    const ordered = Core.recentWorkouts(data.state.workouts);
    if (ordered.length === 0) {
      view.append(el("p", { class: "muted" }, t("noHistory")));
      return;
    }
    view.append(el("ul", { class: "list" }, ordered.slice(0, historyLimit).map((workout) =>
      el("li", {},
        el("a", { class: "card link", href: `#workout/${workout.id}` },
          el("strong", {}, `${workout.date} · ${workoutTitle(workout)}`),
          el("span", { class: "muted" }, doneSummary(workout)))))));
    if (ordered.length > historyLimit) {
      view.append(button(t("showMore"), () => {
        historyLimit += HISTORY_PAGE;
        render();
      }));
    }
  }

  function renderProgress() {
    view.append(heading(t("tabProgress")));
    renderCharts();
    renderHistory();
  }

  /* ---------- partner kartı ---------- */

  function renderPartner() {
    const label = (value) => (value ? t(value) : t("regionNone"));
    const cardText = () => [
      t("cardTitle"),
      `${t("region")}: ${label(partner.region)}`,
      `${t("level")}: ${label(partner.level)}`,
      `${t("goal")}: ${label(partner.goal)}`,
      t("partnerSafety"),
    ].join("\n");
    const preview = el("pre", { class: "card preview", tabindex: "0" }, cardText());

    const choice = (key, values) => field(t(key), el("select", {
      value: partner[key],
      "data-focus": `partner-${key}`,
      onchange(event) {
        partner[key] = event.currentTarget.value;
        preview.textContent = cardText();
        announce("");
      },
    }, values.map((value) => option(value, label(value)))));

    async function copy() {
      try {
        await navigator.clipboard.writeText(preview.textContent);
        announce(t("copied"));
      } catch {
        getSelection().selectAllChildren(preview);
        announce(t("copyManually"));
      }
    }

    function share() {
      // İptal (AbortError) hata sayılmaz.
      navigator.share({ text: preview.textContent }).catch((error) => {
        if (error.name !== "AbortError") announce(t("shareFailed"));
      });
    }

    view.append(...present([
      backLink(),
      heading(t("partnerTitle")),
      el("p", {}, t("partnerNoMatching")),
      el("p", { class: "muted" }, t("partnerPrivacy")),
      choice("region", ["", ...REGIONS]),
      choice("level", LEVELS),
      choice("goal", GOALS),
      el("h3", {}, t("preview")),
      preview,
      el("p", { class: "warning" }, t("partnerSafety")),
      el("div", { class: "row" },
        typeof navigator.share === "function" ? button(t("share"), share, { class: "primary" }) : null,
        button(t("copy"), copy, { "data-focus": "partner-copy" })),
    ]));
  }

  /* ---------- ayarlar ---------- */

  function exportData() {
    const text = JSON.stringify(data.state);
    download(`toremate-backup-${today()}.json`, text, "application/json");
    if (text.length > Core.LIMITS.backupChars) announce(t("backupTooLarge"));
  }

  async function importData(event) {
    const input = event.currentTarget;
    const file = input.files[0];
    if (!file) return;
    let next;
    try {
      // UTF-8 karakter başına en çok 4 bayt; daha büyüğü okumaya gerek yok.
      if (file.size > Core.LIMITS.backupChars * 4) throw new Error("INVALID_BACKUP");
      next = Core.parseBackup(await file.text());
    } catch {
      input.value = "";
      announce(t("invalidBackup"));
      return;
    }
    input.value = "";
    const message = data.state.active
      ? `${t("confirmImport")}\n\n${t("importReplacesActive")}`
      : t("confirmImport");
    if (!confirm(message)) return;
    // Kayıt başarısızsa mevcut veri yerinde kalır.
    if (!Store.save(next)) {
      announce(t("saveFailed"));
      return;
    }
    data.state = next;
    saveFailed = false;
    draft = null;
    render(true);
    announce(t("imported"));
  }

  function changeSetting(key, value, focusKey) {
    commit({ ...data.state, settings: { ...data.state.settings, [key]: value } });
    announce("");
    render();
    focusOn(focusKey);
  }

  function renderSettings() {
    const rest = restSetting();
    const restChoices = REST_CHOICES.includes(rest) ? REST_CHOICES : [...REST_CHOICES, rest].sort((a, b) => a - b);
    view.append(
      heading(t("settings")),
      field(t("language"), el("select", {
        value: locale(),
        "data-focus": "language",
        onchange(event) { changeSetting("locale", event.currentTarget.value, "language"); },
      }, option("ja", "日本語"), option("en", "English"), option("tr", "Türkçe"))),
      field(t("weeklyGoal"), el("select", {
        value: String(data.state.settings.weeklyGoal ?? DEFAULT_WEEKLY_GOAL),
        "data-focus": "weekly-goal",
        onchange(event) { changeSetting("weeklyGoal", Number(event.currentTarget.value), "weekly-goal"); },
      }, [1, 2, 3, 4, 5, 6, 7].map((count) => option(String(count), String(count))))),
      field(t("restSetting"), el("select", {
        value: String(rest),
        "data-focus": "rest-seconds",
        onchange(event) { changeSetting("restSeconds", Number(event.currentTarget.value), "rest-seconds"); },
      }, restChoices.map((seconds) =>
        option(String(seconds), seconds === 0 ? t("restOff") : t("secondsValue", { n: seconds }))))),
      el("section", { class: "card" },
        el("h3", {}, t("backup")),
        button(t("exportData"), exportData, { class: "primary" }),
        field(t("importData"), el("input", {
          type: "file",
          accept: ".json,application/json",
          onchange: importData,
        }))),
      el("section", { class: "card" },
        el("h3", {}, t("deleteData")),
        button(t("deleteAll"), () => {
          const confirmMessage = JSON.stringify(data.state).length > Core.LIMITS.backupChars
            ? `${t("confirmDeleteAll")}\n\n${t("backupTooLarge")}`
            : t("confirmDeleteAll");
          if (!confirm(confirmMessage)) return;
          const current = locale();
          if (!Store.clear()) {
            announce(t("saveFailed"));
            return;
          }
          commit(Core.createState(current));
          draft = null;
          progressId = "";
          historyLimit = HISTORY_PAGE;
          render(true);
          announce(t("deleted"));
        }, { class: "danger" })),
      el("section", { class: "card" },
        el("h3", {}, t("privacyTitle")),
        el("p", {}, t("privacy"))));
  }

  /* ---------- kurtarma ---------- */

  function renderRecovery() {
    const corrupt = data.status === "corrupt";
    view.append(
      heading(t(corrupt ? "corruptTitle" : "unavailableTitle")),
      el("p", {}, t(corrupt ? "corrupt" : "unavailable")));
    if (!corrupt) {
      view.append(button(t("reload"), () => location.reload(), { class: "primary" }));
      return;
    }
    view.append(el("div", { class: "row" },
      button(t("exportRaw"), () => download(`toremate-raw-${today()}.txt`, data.raw, "text/plain"), { class: "primary" }),
      button(t("reset"), () => {
        if (!confirm(t("confirmReset"))) return;
        if (!Store.clear()) {
          announce(t("saveFailed"));
          return;
        }
        data = Store.load();
        navigate("#workout");
      }, { class: "danger" })));
  }

  /* ---------- yönlendirme ---------- */

  function stopTimers() {
    clearInterval(ticker);
    clearTimeout(midnight);
    ticker = null;
    midnight = null;
    tick = null;
    homeDate = null;
  }

  function render(moveFocus = false) {
    const [section = "", id] = location.hash.slice(1).split("/");
    const route = ["plans", "exercises", "progress", "settings", "partner"].includes(section) ? section : "workout";
    const ok = data.status === "ok";

    stopTimers();
    document.documentElement.lang = locale();
    tabs.hidden = !ok;
    settingsLink.hidden = !ok;
    tabs.setAttribute("aria-label", t("navigation"));
    settingsLink.textContent = t("settings");
    if (route === "settings") settingsLink.setAttribute("aria-current", "page");
    else settingsLink.removeAttribute("aria-current");
    for (const link of tabs.querySelectorAll("a")) {
      link.textContent = t(link.dataset.label);
      if (link.getAttribute("href") === `#${route}`) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
    showBanner();
    view.replaceChildren();

    if (!ok) renderRecovery();
    else if (route === "plans") {
      if (id) renderPlanEditor(id);
      else renderPlans();
    } else if (route === "exercises") renderExercises();
    else if (route === "progress") renderProgress();
    else if (route === "partner") renderPartner();
    else if (route === "settings") renderSettings();
    else if (id && data.state.active?.id === id) renderActive();
    else if (id && data.state.workouts.some((workout) => workout.id === id)) renderWorkout(id);
    else renderHome();

    if (moveFocus) document.getElementById("view-title")?.focus();
  }

  window.addEventListener("hashchange", () => {
    announce("");
    window.scrollTo(0, 0);
    render(true);
  });

  // Başka sekmedeki değişiklikleri al; eski kopyayla üzerine yazma.
  window.addEventListener("storage", (event) => {
    if (event.key !== null && event.key !== Store.KEY) return;
    data = Store.load();
    render();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") return;
    if (homeDate !== null && homeDate !== today()) render();
    else tick?.();
  });

  render();

  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    // Kayıt başarısız olursa uygulama çevrimiçi çalışmaya devam eder.
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
})();
