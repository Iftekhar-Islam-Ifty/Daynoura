// Pure data mappers & idempotent migration/conflict helpers for GlowPlanner.v2 <-> Supabase
// Safe to run in both browser and Node.js test environments.

import { ALLOWED_ITEM_KINDS, clampText, safeDate, safeId, safeTime, validatePlannerData } from './security.js';
import { mergeItemsWithTrashPrecedence } from './trash.js';

export const LEGACY_STORAGE_KEY = 'GlowPlanner.v2';

export function emptyDay() {
  return { done: {}, water: 0, sleep: null, note: '', care: [] };
}

export const DEFAULT_THEME_INDEX = 9; // Cocoa
export const DEFAULT_DARK_MODE = false; // Light

export function createDefaultPlannerState() {
  return {
    version: 2,
    name: '',
    theme: DEFAULT_THEME_INDEX,
    dark: DEFAULT_DARK_MODE,
    scene: 0,
    light: 0,
    motion: true,
    launch: false,
    pet: 0,
    water: 8,
    sleep: 8,
    analyticsEnabled: false,
    days: {},
    reviews: {},
    habits: [
      'Drink water',
      'Move for 30 minutes',
      'Sleep',
      'Read 10 pages',
      'Meditate',
      'Skincare',
      'Journal',
      'Plan tomorrow',
    ].map((name, i) => ({
      id: `h${i}`,
      name,
      type: ['water', '', 'sleep', '', '', '', 'journal', ''][i],
    })),
    items: [],
  };
}

export function readLegacyLocalData() {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!validatePlannerData(parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function hasMeaningfulPlannerData(d) {
  if (!d) return false;
  if (d.name && d.name.trim()) return true;
  if (Array.isArray(d.items) && d.items.length > 0) return true;
  if (d.reviews && Object.values(d.reviews).some((r) => r && (r.Wins || r.Lessons || r['Next week']))) return true;
  if (d.days) {
    for (const day of Object.values(d.days)) {
      if (!day) continue;
      if (day.water > 0 || day.sleep != null) return true;
      if (day.note || day.memory || day.grateful) return true;
      if (day.mood != null || (day.breaths && day.breaths > 0)) return true;
      if (day.care && day.care.length > 0) return true;
      if (day.done && Object.values(day.done).some(Boolean)) return true;
    }
  }
  const defaultIds = new Set(['h0', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'h7']);
  if (Array.isArray(d.habits) && d.habits.some((h) => !defaultIds.has(h.id) || h.end)) return true;
  return false;
}

function deterministicDate(value, fallback = '2026-01-01') {
  return safeDate(value) ? value : fallback;
}

// Convert local GlowPlanner.v2 state into normalized Supabase upsert payloads.
// Every record uses a deterministic natural key or `client_id` so re-running
// migration produces ZERO duplicates.
export function buildSupabaseRecordsFromState(state, nowIso = new Date().toISOString()) {
  const habits = (state.habits || [])
    .filter((h) => h && safeId(h.id))
    .map((h) => ({
      client_id: safeId(h.id),
      name: clampText(h.name || 'Habit', 80),
      type: ['', 'water', 'sleep', 'journal'].includes(h.type || '') ? h.type || '' : '',
      start_date: h.start && safeDate(h.start) ? h.start : null,
      end_date: h.end && safeDate(h.end) ? h.end : null,
      archived: Boolean(h.end),
      updated_at: nowIso,
    }));

  const settings = {
    theme: Number.isInteger(state.theme) ? Math.min(11, Math.max(0, state.theme)) : DEFAULT_THEME_INDEX,
    scene: Number.isInteger(state.scene) ? Math.min(4, Math.max(0, state.scene)) : 0,
    dark_mode: Boolean(state.dark),
    light_mode: Number.isInteger(state.light) ? Math.min(3, Math.max(0, state.light)) : 0,
    pet: Number.isInteger(state.pet) ? Math.min(2, Math.max(0, state.pet)) : 0,
    water_goal: Number.isInteger(state.water) ? Math.min(32, Math.max(1, state.water)) : 8,
    sleep_goal: Number.isFinite(state.sleep) ? Math.min(12, Math.max(1, state.sleep)) : 8,
    motion_enabled: Boolean(state.motion),
    launch_wheel: Boolean(state.launch),
    analytics_enabled: Boolean(state.analyticsEnabled),
    updated_at: nowIso,
  };

  const habitLogs = [];
  const dailyEntries = [];
  const waterLogs = [];
  const sleepLogs = [];
  const journalEntries = [];
  const selfCareLogs = [];

  for (const [dateKey, day] of Object.entries(state.days || {})) {
    if (!safeDate(dateKey) || !day || typeof day !== 'object') continue;

    if (day.done && typeof day.done === 'object') {
      for (const [hId, completed] of Object.entries(day.done)) {
        const cid = safeId(hId);
        if (!cid) continue;
        habitLogs.push({
          habit_client_id: cid,
          log_date: dateKey,
          completed: Boolean(completed),
          updated_at: nowIso,
        });
      }
    }

    if (day.water > 0) {
      waterLogs.push({
        log_date: dateKey,
        glasses: Math.min(99, Math.max(0, Math.round(Number(day.water) || 0))),
        updated_at: nowIso,
      });
    }

    if (day.sleep !== null && day.sleep !== undefined && Number.isFinite(Number(day.sleep))) {
      sleepLogs.push({
        log_date: dateKey,
        hours: Math.min(24, Math.max(0, Number(day.sleep))),
        updated_at: nowIso,
      });
    }

    const note = clampText(day.note || '', 4000);
    const memory = clampText(day.memory || '', 20000);
    const gratitude = clampText(day.grateful || '', 4000);
    const affirmation = clampText(day.affirm || '', 500);
    const mood = day.mood != null && Number.isInteger(Number(day.mood)) ? Math.min(4, Math.max(0, Number(day.mood))) : null;
    const energy = day.energy != null && Number.isFinite(Number(day.energy)) ? Math.min(100, Math.max(0, Math.round(Number(day.energy)))) : null;
    const breaths = Number.isInteger(day.breaths) ? Math.min(500, Math.max(0, day.breaths)) : 0;

    if (note || memory || gratitude || affirmation || mood !== null || energy !== null || breaths > 0) {
      dailyEntries.push({
        entry_date: dateKey,
        note,
        memory,
        gratitude,
        affirmation,
        mood,
        energy,
        breaths,
        updated_at: nowIso,
      });
    }

    if (note || memory || mood !== null) {
      journalEntries.push({
        entry_date: dateKey,
        content: note,
        memory,
        mood,
        updated_at: nowIso,
      });
    }

    if (Array.isArray(day.care)) {
      for (const careId of day.care) {
        const cid = safeId(careId);
        if (!cid) continue;
        const matched = (state.items || []).find((x) => x.id === careId && x.kind === 'Self care');
        selfCareLogs.push({
          client_id: cid,
          routine_name: clampText(matched?.name || 'Self care', 200),
          log_date: dateKey,
          tag: clampText(matched?.tag || '', 120),
          completed: true,
          note: clampText(matched?.note || '', 5000),
          updated_at: nowIso,
        });
      }
    }
  }

  const tasks = [];
  const goals = [];
  const dreams = [];
  const libraryBooks = [];
  const plannerItems = [];

  for (const item of state.items || []) {
    if (!item || !safeId(item.id) || !ALLOWED_ITEM_KINDS.includes(item.kind)) continue;
    const cid = safeId(item.id);
    const d = deterministicDate(item.date);
    const time = safeTime(item.time) ? item.time || '' : '';
    const deletedAt = typeof item.deletedAt === 'string' && item.deletedAt.trim() ? item.deletedAt.trim() : null;
    const itemUpdatedAt =
      typeof item.updatedAt === 'string' && item.updatedAt.trim() && Number.isFinite(Date.parse(item.updatedAt))
        ? item.updatedAt.trim()
        : nowIso;

    if (item.kind === 'Tasks') {
      tasks.push({
        client_id: cid,
        name: clampText(item.name || 'Task', 200),
        task_date: d,
        time,
        tag: clampText(item.tag || '', 120),
        checked: Boolean(item.checked),
        note: clampText(item.note || '', 5000),
        deleted_at: deletedAt,
        updated_at: itemUpdatedAt,
      });
    } else if (item.kind === 'Goals') {
      goals.push({
        client_id: cid,
        name: clampText(item.name || 'Goal', 200),
        start_date: d,
        tag: clampText(item.tag || '', 120),
        target: Math.max(1, Number(item.target) || 100),
        value: Math.max(0, Number(item.value) || 0),
        unit: clampText(item.unit || '', 40),
        note: clampText(item.note || '', 5000),
        deleted_at: deletedAt,
        updated_at: itemUpdatedAt,
      });
    } else if (item.kind === 'Dreams') {
      dreams.push({
        client_id: cid,
        name: clampText(item.name || 'Dream', 200),
        dream_date: d,
        tag: clampText(item.tag || '', 120),
        checked: Boolean(item.checked),
        note: clampText(item.note || '', 5000),
        deleted_at: deletedAt,
        updated_at: itemUpdatedAt,
      });
    } else if (item.kind === 'Library') {
      libraryBooks.push({
        client_id: cid,
        title: clampText(item.name || 'Book', 200),
        author: clampText(item.tag || '', 160),
        start_date: d,
        total_pages: Math.max(1, Math.round(Number(item.target) || 250)),
        pages_read: Math.max(0, Math.round(Number(item.value) || 0)),
        pages_per_day: Math.max(1, Math.round(Number(item.rate) || 20)),
        notes: clampText(item.note || '', 10000),
        deleted_at: deletedAt,
        updated_at: itemUpdatedAt,
      });
    } else {
      plannerItems.push({
        client_id: cid,
        kind: item.kind,
        name: clampText(item.name || item.kind, 200),
        item_date: d,
        time,
        tag: clampText(item.tag || '', 120),
        unit: clampText(item.unit || '', 40),
        target: Math.max(1, Number(item.target) || 100),
        value: Math.max(0, Number(item.value) || 0),
        checked: Boolean(item.checked),
        note: clampText(item.note || '', 10000),
        deleted_at: deletedAt,
        updated_at: itemUpdatedAt,
      });
    }
  }

  const weeklyReviews = Object.entries(state.reviews || {})
    .filter(([k, v]) => safeDate(k) && v && typeof v === 'object')
    .map(([weekStart, r]) => ({
      week_start: weekStart,
      wins: clampText(r.Wins || '', 10000),
      lessons: clampText(r.Lessons || '', 10000),
      next_week: clampText(r['Next week'] || '', 10000),
      updated_at: nowIso,
    }));

  return {
    profile: { display_name: clampText(state.name || '', 64), updated_at: nowIso },
    settings,
    habits,
    habitLogs,
    dailyEntries,
    waterLogs,
    sleepLogs,
    tasks,
    goals,
    dreams,
    journalEntries,
    libraryBooks,
    selfCareLogs,
    plannerItems,
    weeklyReviews,
  };
}

// Reconstruct local GlowPlanner.v2 shape from Supabase rows
export function buildStateFromSupabaseRows(bundle, fallbackState = createDefaultPlannerState()) {
  const base = createDefaultPlannerState();
  const s = bundle.settings;
  if (s) {
    base.theme = s.theme ?? base.theme;
    base.scene = s.scene ?? base.scene;
    base.dark = typeof s.dark_mode === 'boolean' ? s.dark_mode : base.dark;
    base.light = s.light_mode ?? base.light;
    base.pet = s.pet ?? base.pet;
    base.water = s.water_goal ?? base.water;
    base.sleep = Number(s.sleep_goal ?? base.sleep);
    base.motion = typeof s.motion_enabled === 'boolean' ? s.motion_enabled : base.motion;
    base.launch = typeof s.launch_wheel === 'boolean' ? s.launch_wheel : base.launch;
    base.analyticsEnabled = Boolean(s.analytics_enabled);
  }
  if (bundle.profile?.display_name != null) {
    base.name = bundle.profile.display_name;
  } else if (fallbackState?.name) {
    base.name = fallbackState.name;
  }

  if (Array.isArray(bundle.habits) && bundle.habits.length > 0) {
    base.habits = bundle.habits.map((h) => ({
      id: h.client_id,
      name: h.name,
      type: h.type || '',
      ...(h.start_date ? { start: h.start_date } : {}),
      ...(h.end_date ? { end: h.end_date } : {}),
    }));
  } else if (fallbackState?.habits?.length) {
    base.habits = fallbackState.habits;
  }

  const ensureDay = (k) => {
    if (!base.days[k]) base.days[k] = emptyDay();
    return base.days[k];
  };

  for (const row of bundle.dailyEntries || []) {
    const d = ensureDay(row.entry_date);
    d.note = row.note || '';
    d.memory = row.memory || '';
    d.grateful = row.gratitude || '';
    if (row.affirmation) d.affirm = row.affirmation;
    if (row.mood !== null && row.mood !== undefined) d.mood = row.mood;
    if (row.energy !== null && row.energy !== undefined) d.energy = row.energy;
    if (row.breaths) d.breaths = row.breaths;
  }

  for (const row of bundle.journalEntries || []) {
    const d = ensureDay(row.entry_date);
    if (!d.note && row.content) d.note = row.content;
    if (!d.memory && row.memory) d.memory = row.memory;
    if (d.mood == null && row.mood != null) d.mood = row.mood;
  }

  for (const row of bundle.waterLogs || []) {
    ensureDay(row.log_date).water = row.glasses ?? 0;
  }

  for (const row of bundle.sleepLogs || []) {
    ensureDay(row.log_date).sleep = row.hours == null ? null : Number(row.hours);
  }

  for (const row of bundle.habitLogs || []) {
    ensureDay(row.log_date).done[row.habit_client_id] = Boolean(row.completed);
  }

  for (const row of bundle.selfCareLogs || []) {
    if (row.completed) {
      const d = ensureDay(row.log_date);
      if (!d.care.includes(row.client_id)) d.care.push(row.client_id);
    }
  }

  const stampMeta = (row) => ({
    ...(row.deleted_at ? { deletedAt: String(row.deleted_at) } : {}),
    ...(row.updated_at ? { updatedAt: String(row.updated_at) } : {}),
  });

  const items = [];
  for (const t of bundle.tasks || []) {
    items.push({
      id: t.client_id,
      kind: 'Tasks',
      name: t.name,
      date: t.task_date,
      time: t.time || '',
      tag: t.tag || '',
      checked: Boolean(t.checked),
      note: t.note || '',
      target: 100,
      value: 0,
      unit: '',
      rate: 20,
      ...stampMeta(t),
    });
  }
  for (const g of bundle.goals || []) {
    items.push({
      id: g.client_id,
      kind: 'Goals',
      name: g.name,
      date: g.start_date,
      time: '',
      tag: g.tag || '',
      checked: false,
      note: g.note || '',
      target: Number(g.target) || 100,
      value: Number(g.value) || 0,
      unit: g.unit || '',
      rate: 20,
      ...stampMeta(g),
    });
  }
  for (const dr of bundle.dreams || []) {
    items.push({
      id: dr.client_id,
      kind: 'Dreams',
      name: dr.name,
      date: dr.dream_date,
      time: '',
      tag: dr.tag || '',
      checked: Boolean(dr.checked),
      note: dr.note || '',
      target: 100,
      value: 0,
      unit: '',
      rate: 20,
      ...stampMeta(dr),
    });
  }
  for (const b of bundle.libraryBooks || []) {
    items.push({
      id: b.client_id,
      kind: 'Library',
      name: b.title,
      date: b.start_date,
      time: '',
      tag: b.author || '',
      checked: false,
      note: b.notes || '',
      target: b.total_pages || 250,
      value: b.pages_read || 0,
      unit: '',
      rate: b.pages_per_day || 20,
      ...stampMeta(b),
    });
  }
  for (const p of bundle.plannerItems || []) {
    items.push({
      id: p.client_id,
      kind: p.kind,
      name: p.name,
      date: p.item_date,
      time: p.time || '',
      tag: p.tag || '',
      checked: Boolean(p.checked),
      note: p.note || '',
      target: Number(p.target) || 100,
      value: Number(p.value) || 0,
      unit: p.unit || '',
      rate: 20,
      ...stampMeta(p),
    });
  }
  base.items = mergeItemsWithTrashPrecedence(fallbackState?.items || [], items);

  for (const r of bundle.weeklyReviews || []) {
    base.reviews[r.week_start] = {
      Wins: r.wins || '',
      Lessons: r.lessons || '',
      'Next week': r.next_week || '',
    };
  }

  return base;
}

// Last-write-wins merge with explicit conflict detection so edits are never silently lost.
export function resolveLastWriteWins(localRecord, remoteRecord, keyField = 'updated_at') {
  if (!localRecord) return { winner: 'remote', record: remoteRecord, conflict: null };
  if (!remoteRecord) return { winner: 'local', record: localRecord, conflict: null };
  const localTs = Date.parse(localRecord[keyField] || '') || 0;
  const remoteTs = Date.parse(remoteRecord[keyField] || '') || 0;
  if (localTs >= remoteTs) {
    const conflict = remoteTs > 0 && localTs !== remoteTs
      ? { winner: 'local', localRecord, remoteRecord }
      : null;
    return { winner: 'local', record: localRecord, conflict };
  }
  return {
    winner: 'remote',
    record: remoteRecord,
    conflict: localTs > 0 ? { winner: 'remote', localRecord, remoteRecord } : null,
  };
}

// Deduplicate an array of records by key selector (used in idempotent migration tests).
export function deduplicateRecords(records, keyFn) {
  const map = new Map();
  for (const r of records) {
    map.set(keyFn(r), r);
  }
  return Array.from(map.values());
}

// Upgrade untouched legacy Twilight Dark (11, true) defaults to Cocoa Light (9, false)
// until the user explicitly selects a theme or mode.
export function applyDefaultCocoaLightIfUnset(state, userHasChosenTheme = false, remoteSettings = null) {
  if (!state || typeof state !== 'object' || userHasChosenTheme) return false;
  if (
    remoteSettings &&
    ((Number.isInteger(remoteSettings.theme) && remoteSettings.theme !== 11) ||
      (typeof remoteSettings.dark_mode === 'boolean' && remoteSettings.dark_mode !== true))
  ) {
    return false;
  }
  if (state.theme === 11 && state.dark === true) {
    state.theme = DEFAULT_THEME_INDEX;
    state.dark = DEFAULT_DARK_MODE;
    return true;
  }
  return false;
}
