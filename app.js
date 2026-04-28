// Exercise Tracker — local-only app
// Data model:
// {
//   "YYYY-MM-DD": {
//     date, weight, steps, workoutType: "A"|"B"|"walk"|"light"|"",
//     exercises: [{ name, sets: [{ weight, reps }] }],
//     notes
//   }
// }

const STORAGE_KEY = "exerciseTracker.v1";

const WORKOUTS = {
  A: [
    { name: "Squats", sets: 3, repsHint: "8" },
    { name: "Push-ups", sets: 3, repsHint: "8-12" },
    { name: "Dumbbell Rows", sets: 3, repsHint: "10" },
    { name: "Plank", sets: 3, repsHint: "20-40s" },
    { name: "Dumbbell Curls (optional)", sets: 2, repsHint: "12" },
  ],
  B: [
    { name: "DB Romanian Deadlifts", sets: 3, repsHint: "8-10" },
    { name: "Overhead DB Press", sets: 3, repsHint: "8" },
    { name: "Lat Pulldown / Assisted Pull-ups", sets: 3, repsHint: "8-10" },
    { name: "Step-ups or Lunges", sets: 3, repsHint: "8/leg" },
    { name: "Side Plank", sets: 3, repsHint: "15-30s" },
  ],
};

const SCHEDULE = ["rest", "A", "walk", "B", "walk", "A", "light"]; // Sun..Sat

// ---- storage ----
function loadAll() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; }
  catch { return {}; }
}
function saveAll(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}
function getDay(date) {
  const all = loadAll();
  return all[date] || { date, weight: null, steps: null, workoutType: "", exercises: [], notes: "" };
}
function setDay(date, patch) {
  const all = loadAll();
  const existing = all[date] || { date, weight: null, steps: null, workoutType: "", exercises: [], notes: "" };
  all[date] = { ...existing, ...patch, date };
  saveAll(all);
  return all[date];
}

// ---- date helpers ----
function todayStr() {
  const d = new Date();
  const tz = d.getTimezoneOffset() * 60000;
  return new Date(d - tz).toISOString().slice(0, 10);
}
function fmtDate(d) {
  const dt = new Date(d + "T00:00:00");
  return dt.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
}
function dayOfWeek(dateStr) {
  return new Date(dateStr + "T00:00:00").getDay(); // 0=Sun
}

// ---- UI: tabs ----
document.querySelectorAll(".tab").forEach((t) => {
  t.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((x) => x.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach((x) => x.classList.remove("active"));
    t.classList.add("active");
    document.getElementById("tab-" + t.dataset.tab).classList.add("active");
    if (t.dataset.tab === "history") renderHistory();
    if (t.dataset.tab === "progress") renderProgress();
  });
});

// ---- date picker ----
const entryDate = document.getElementById("entryDate");
entryDate.value = todayStr();
entryDate.addEventListener("change", renderToday);

// ---- planned day ----
function plannedFor(dateStr) {
  const dow = dayOfWeek(dateStr);
  const t = SCHEDULE[dow];
  if (t === "A") return { type: "A", label: "Strength A", detail: "Squats · Push-ups · Rows · Plank" };
  if (t === "B") return { type: "B", label: "Strength B", detail: "RDLs · OHP · Pulldown · Lunges · Side plank" };
  if (t === "walk") return { type: "walk", label: "Walk day", detail: "20–40 min, slightly winded pace" };
  if (t === "light") return { type: "light", label: "Optional light activity", detail: "Easy movement, mobility, or walk" };
  return { type: "rest", label: "Rest", detail: "Recover. Sleep. Eat protein." };
}

function renderPlanned(dateStr) {
  const p = plannedFor(dateStr);
  const pill = document.getElementById("plannedDay");
  pill.textContent = p.label;
  pill.className = "pill " + p.type;
  document.getElementById("plannedDetail").textContent = p.detail;
}

// ---- workout exercise list ----
function buildExerciseInputs(type, existing) {
  const container = document.getElementById("exerciseList");
  container.innerHTML = "";
  if (!type || type === "walk" || type === "light") return;
  const template = WORKOUTS[type] || [];
  // Use saved exercises if shape matches; else build fresh
  const existingByName = {};
  (existing || []).forEach((e) => { existingByName[e.name] = e; });

  template.forEach((ex) => {
    const wrap = document.createElement("div");
    wrap.className = "exercise";
    wrap.dataset.name = ex.name;

    const h = document.createElement("h3");
    h.textContent = `${ex.name} — ${ex.sets} sets × ${ex.repsHint}`;
    wrap.appendChild(h);

    const grid = document.createElement("div");
    grid.className = "sets";
    grid.innerHTML = `<div class="head">Set</div><div class="head">Weight (lbs)</div><div class="head">Reps</div>`;
    wrap.appendChild(grid);

    const prior = existingByName[ex.name];
    for (let i = 0; i < ex.sets; i++) {
      const setNum = document.createElement("div");
      setNum.textContent = String(i + 1);
      const wIn = document.createElement("input");
      wIn.type = "number"; wIn.step = "0.5"; wIn.inputMode = "decimal"; wIn.placeholder = "—";
      wIn.dataset.role = "weight"; wIn.dataset.idx = String(i);
      const rIn = document.createElement("input");
      rIn.type = "number"; rIn.step = "1"; rIn.inputMode = "numeric"; rIn.placeholder = "—";
      rIn.dataset.role = "reps"; rIn.dataset.idx = String(i);
      if (prior && prior.sets && prior.sets[i]) {
        if (prior.sets[i].weight != null) wIn.value = prior.sets[i].weight;
        if (prior.sets[i].reps != null) rIn.value = prior.sets[i].reps;
      }
      grid.appendChild(setNum);
      grid.appendChild(wIn);
      grid.appendChild(rIn);
    }

    container.appendChild(wrap);
  });
}

function readExerciseInputs(type) {
  if (!type || type === "walk" || type === "light") return [];
  const out = [];
  document.querySelectorAll("#exerciseList .exercise").forEach((wrap) => {
    const name = wrap.dataset.name;
    const sets = [];
    const weights = wrap.querySelectorAll('input[data-role="weight"]');
    const reps = wrap.querySelectorAll('input[data-role="reps"]');
    for (let i = 0; i < weights.length; i++) {
      const w = weights[i].value === "" ? null : Number(weights[i].value);
      const r = reps[i].value === "" ? null : Number(reps[i].value);
      sets.push({ weight: w, reps: r });
    }
    out.push({ name, sets });
  });
  return out;
}

// ---- TODAY render ----
function renderToday() {
  const date = entryDate.value || todayStr();
  renderPlanned(date);
  const day = getDay(date);

  document.getElementById("bodyWeight").value = day.weight ?? "";
  document.getElementById("steps").value = day.steps ?? "";
  document.getElementById("notes").value = day.notes ?? "";

  const wt = document.getElementById("workoutType");
  // Default workout type to today's plan if nothing saved yet
  if (day.workoutType) {
    wt.value = day.workoutType;
  } else {
    const p = plannedFor(date);
    wt.value = p.type === "rest" ? "" : p.type;
  }
  buildExerciseInputs(wt.value, day.exercises);

  document.getElementById("weightStatus").textContent = day.weight != null ? `Saved: ${day.weight} lbs` : "";
  document.getElementById("workoutStatus").textContent = "";
}

document.getElementById("workoutType").addEventListener("change", (e) => {
  const date = entryDate.value || todayStr();
  const day = getDay(date);
  buildExerciseInputs(e.target.value, day.exercises);
});

// ---- save handlers ----
function flash(el, msg) {
  el.textContent = msg;
  setTimeout(() => { if (el.textContent === msg) el.textContent = ""; }, 2500);
}

document.getElementById("saveWeight").addEventListener("click", () => {
  const date = entryDate.value || todayStr();
  const v = document.getElementById("bodyWeight").value;
  const w = v === "" ? null : Number(v);
  setDay(date, { weight: w });
  flash(document.getElementById("weightStatus"), w != null ? `Saved: ${w} lbs` : "Cleared");
});

document.getElementById("saveSteps").addEventListener("click", () => {
  const date = entryDate.value || todayStr();
  const v = document.getElementById("steps").value;
  const s = v === "" ? null : Number(v);
  setDay(date, { steps: s });
});

document.getElementById("saveWorkout").addEventListener("click", () => {
  const date = entryDate.value || todayStr();
  const type = document.getElementById("workoutType").value;
  const exercises = readExerciseInputs(type);
  setDay(date, { workoutType: type, exercises });
  flash(document.getElementById("workoutStatus"), "Workout saved");
});

document.getElementById("saveNotes").addEventListener("click", () => {
  const date = entryDate.value || todayStr();
  const notes = document.getElementById("notes").value;
  setDay(date, { notes });
});

// ---- HISTORY ----
function renderHistory() {
  const all = loadAll();
  const dates = Object.keys(all).sort().reverse();
  const list = document.getElementById("historyList");
  list.innerHTML = "";
  if (dates.length === 0) {
    list.innerHTML = '<p class="muted small">No entries yet. Log something today.</p>';
    return;
  }
  dates.forEach((d) => {
    const day = all[d];
    const card = document.createElement("div");
    card.className = "h-day";

    const head = document.createElement("div");
    head.className = "h-head";
    const lbl = document.createElement("div");
    lbl.className = "h-date";
    lbl.textContent = fmtDate(d);
    const pill = document.createElement("span");
    const t = day.workoutType || "rest";
    pill.className = "pill " + (t === "" ? "rest" : t);
    pill.textContent = t === "" ? "Rest" : (t === "A" ? "Strength A" : t === "B" ? "Strength B" : t === "walk" ? "Walk" : "Light");
    head.appendChild(lbl);
    head.appendChild(pill);
    card.appendChild(head);

    const ul = document.createElement("ul");
    if (day.weight != null) {
      const li = document.createElement("li");
      li.textContent = `Weight: ${day.weight} lbs`;
      ul.appendChild(li);
    }
    if (day.steps != null) {
      const li = document.createElement("li");
      li.textContent = `Steps: ${day.steps.toLocaleString()}`;
      ul.appendChild(li);
    }
    (day.exercises || []).forEach((e) => {
      const sets = (e.sets || []).filter((s) => s.weight != null || s.reps != null);
      if (sets.length === 0) return;
      const li = document.createElement("li");
      li.textContent = `${e.name}: ` + sets.map((s) => `${s.weight ?? "—"}×${s.reps ?? "—"}`).join(", ");
      ul.appendChild(li);
    });
    if (day.notes) {
      const li = document.createElement("li");
      li.textContent = `Notes: ${day.notes}`;
      ul.appendChild(li);
    }
    card.appendChild(ul);
    list.appendChild(card);
  });
}

document.getElementById("exportData").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(loadAll(), null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `exercise-tracker-${todayStr()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
});

document.getElementById("importData").addEventListener("click", async () => {
  const f = document.getElementById("importFile").files[0];
  if (!f) return alert("Choose a JSON file first.");
  try {
    const text = await f.text();
    const data = JSON.parse(text);
    if (typeof data !== "object" || Array.isArray(data)) throw new Error("Bad format");
    const merged = { ...loadAll(), ...data };
    saveAll(merged);
    renderHistory();
    renderToday();
    alert("Import complete.");
  } catch (e) {
    alert("Import failed: " + e.message);
  }
});

document.getElementById("clearData").addEventListener("click", () => {
  if (confirm("Delete ALL tracked data? This cannot be undone.")) {
    localStorage.removeItem(STORAGE_KEY);
    renderHistory();
    renderToday();
  }
});

// ---- PROGRESS ----
function renderProgress() {
  drawWeightChart();
  renderStrength();
  renderWeekSummary();
}

function drawWeightChart() {
  const canvas = document.getElementById("weightChart");
  const ctx = canvas.getContext("2d");
  const dpr = window.devicePixelRatio || 1;
  const cssW = canvas.clientWidth || 600;
  const cssH = 240;
  canvas.width = cssW * dpr;
  canvas.height = cssH * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cssW, cssH);

  const all = loadAll();
  const points = Object.keys(all).sort()
    .map((d) => ({ d, w: all[d].weight }))
    .filter((p) => p.w != null);

  const summary = document.getElementById("weightSummary");
  if (points.length === 0) {
    summary.textContent = "Log a body weight to start the chart.";
    ctx.fillStyle = "#94a3b8";
    ctx.font = "13px system-ui";
    ctx.fillText("No data yet.", 12, 24);
    return;
  }

  const first = points[0].w;
  const last = points[points.length - 1].w;
  const delta = last - first;
  summary.textContent = `Start: ${first} lbs · Latest: ${last} lbs · Change: ${delta >= 0 ? "+" : ""}${delta.toFixed(1)} lbs · Goal: 200 lbs`;

  const padL = 36, padR = 12, padT = 14, padB = 26;
  const w = cssW - padL - padR;
  const h = cssH - padT - padB;

  const ws = points.map((p) => p.w);
  const minW = Math.min(...ws, 200) - 2;
  const maxW = Math.max(...ws, 280) + 2;
  const range = maxW - minW || 1;

  // axes / grid
  ctx.strokeStyle = "#334155";
  ctx.fillStyle = "#94a3b8";
  ctx.font = "11px system-ui";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = padT + (h * i) / 4;
    ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + w, y); ctx.stroke();
    const v = maxW - (range * i) / 4;
    ctx.fillText(v.toFixed(0), 4, y + 3);
  }

  // 200 lb goal line
  if (200 >= minW && 200 <= maxW) {
    const yGoal = padT + ((maxW - 200) / range) * h;
    ctx.strokeStyle = "#16a34a";
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(padL, yGoal); ctx.lineTo(padL + w, yGoal); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#16a34a";
    ctx.fillText("200", padL + w - 22, yGoal - 3);
  }

  // line
  ctx.strokeStyle = "#22c55e";
  ctx.lineWidth = 2;
  ctx.beginPath();
  points.forEach((p, i) => {
    const x = padL + (points.length === 1 ? w / 2 : (w * i) / (points.length - 1));
    const y = padT + ((maxW - p.w) / range) * h;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.stroke();

  // points
  ctx.fillStyle = "#22c55e";
  points.forEach((p, i) => {
    const x = padL + (points.length === 1 ? w / 2 : (w * i) / (points.length - 1));
    const y = padT + ((maxW - p.w) / range) * h;
    ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
  });

  // first & last date labels
  ctx.fillStyle = "#94a3b8";
  ctx.fillText(points[0].d.slice(5), padL, cssH - 8);
  const lastLabel = points[points.length - 1].d.slice(5);
  ctx.fillText(lastLabel, padL + w - ctx.measureText(lastLabel).width, cssH - 8);
}

function renderStrength() {
  const all = loadAll();
  const best = {}; // name -> { weight, reps, date }
  Object.keys(all).sort().forEach((d) => {
    (all[d].exercises || []).forEach((e) => {
      (e.sets || []).forEach((s) => {
        if (s.weight == null || s.reps == null) return;
        const cur = best[e.name];
        const score = (s.weight || 0) * (s.reps || 0);
        const curScore = cur ? (cur.weight || 0) * (cur.reps || 0) : -1;
        if (score > curScore) best[e.name] = { weight: s.weight, reps: s.reps, date: d };
      });
    });
  });

  const list = document.getElementById("strengthList");
  list.innerHTML = "";
  const names = Object.keys(best);
  if (names.length === 0) {
    list.innerHTML = '<p class="muted small">No lifting data yet.</p>';
    return;
  }
  names.forEach((n) => {
    const b = best[n];
    const row = document.createElement("div");
    row.className = "h-day";
    row.innerHTML = `<div class="h-head"><div class="h-date">${n}</div><span class="pill">${b.weight} × ${b.reps}</span></div><div class="muted small">on ${fmtDate(b.date)}</div>`;
    list.appendChild(row);
  });
}

function renderWeekSummary() {
  const all = loadAll();
  // Past 7 days including today
  const today = new Date();
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today); d.setDate(today.getDate() - i);
    const tz = d.getTimezoneOffset() * 60000;
    days.push(new Date(d - tz).toISOString().slice(0, 10));
  }
  let lifts = 0, walks = 0, totalSteps = 0, weightLogs = 0;
  days.forEach((d) => {
    const day = all[d];
    if (!day) return;
    if (day.workoutType === "A" || day.workoutType === "B") lifts++;
    if (day.workoutType === "walk" || day.workoutType === "light") walks++;
    if (day.steps != null) totalSteps += day.steps;
    if (day.weight != null) weightLogs++;
  });
  const stats = [
    { n: lifts, l: "Strength sessions" },
    { n: walks, l: "Active recovery days" },
    { n: totalSteps.toLocaleString(), l: "Steps (7-day total)" },
    { n: weightLogs, l: "Weigh-ins" },
  ];
  const wrap = document.getElementById("weekSummary");
  wrap.innerHTML = "";
  stats.forEach((s) => {
    const el = document.createElement("div");
    el.className = "stat";
    el.innerHTML = `<div class="n">${s.n}</div><div class="l">${s.l}</div>`;
    wrap.appendChild(el);
  });
}

// ---- init ----
renderToday();
window.addEventListener("resize", () => {
  if (document.getElementById("tab-progress").classList.contains("active")) drawWeightChart();
});
