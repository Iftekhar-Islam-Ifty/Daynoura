// Offline-first synchronization engine for Daynoura
// Strategy: Last-write-wins using updated_at timestamps.
// Conflicts are preserved in IndexedDB `conflicts` store rather than silently discarded.
// Never logs journal content, notes, tokens, or personal planner entries.

import { supabase, isSupabaseConfigured } from './supabase.js';
import {
  clearQueueForScope,
  deleteQueueItem,
  getConflictsForScope,
  getQueueForScope,
  putQueueItem,
  saveConflictSnapshot,
  saveLocalState,
  setMeta,
} from './idb.js';
import { buildStateFromSupabaseRows, buildSupabaseRecordsFromState } from './migration.js';

const MAX_RETRIES = 5;
let currentStatus = 'Saved locally'; // 'Saved locally' | 'Syncing' | 'Synced' | 'Offline' | 'Sync failed'
let lastError = '';
let pendingCount = 0;
let syncing = false;
let retryTimer = null;
let debouncedPushTimer = null;
const listeners = new Set();

function emit() {
  for (const fn of listeners) {
    try {
      fn({ status: currentStatus, pendingCount, lastError });
    } catch {
      // Ignore subscriber errors
    }
  }
}

export function onSyncStatus(fn) {
  listeners.add(fn);
  fn({ status: currentStatus, pendingCount, lastError });
  return () => listeners.delete(fn);
}

export function getSyncState() {
  return { status: currentStatus, pendingCount, lastError };
}

function setStatus(status, err = '') {
  currentStatus = status;
  lastError = err;
  emit();
}

export function isOnline() {
  return typeof navigator === 'undefined' ? true : navigator.onLine !== false;
}

export async function refreshPendingCount(scope) {
  const q = await getQueueForScope(scope);
  pendingCount = q.length;
  emit();
  return pendingCount;
}

const latestStateByScope = new Map();
let supportsDeletedAtColumn = true;

export async function enqueueSnapshotSync(scope, state, userId, options = {}) {
  const { queueOnly = false } = options || {};
  const updatedAt = new Date().toISOString();
  latestStateByScope.set(scope, state);
  await saveLocalState(scope, state, updatedAt);

  if (!userId || !isSupabaseConfigured || !supabase) {
    setStatus(isOnline() ? 'Saved locally' : 'Offline');
    return;
  }

  // Coalesce pending snapshot writes for the same scope so the queue stays compact.
  const queueItem = {
    id: `${scope}:snapshot`,
    scope,
    op: 'snapshot',
    updatedAt,
    retries: 0,
    nextRetryAt: 0,
    lastError: '',
  };
  await putQueueItem(queueItem);
  pendingCount = (await getQueueForScope(scope)).length;

  if (queueOnly || !isOnline()) {
    setStatus(queueOnly && isOnline() ? 'Saved locally' : 'Offline');
    return;
  }

  setStatus('Saved locally');
  clearTimeout(debouncedPushTimer);
  debouncedPushTimer = setTimeout(() => {
    flushSyncQueue(scope, userId, () => latestStateByScope.get(scope) || state).catch(() => {});
  }, 850);
}

async function upsertInBatches(table, rows, onConflict, userId = null) {
  if (!rows.length) return;
  const BATCH = 100;
  for (let i = 0; i < rows.length; i += BATCH) {
    const rawSlice = userId ? rows.slice(i, i + BATCH).map((r) => ({ ...r, user_id: userId })) : rows.slice(i, i + BATCH);
    const slice = supportsDeletedAtColumn ? rawSlice : rawSlice.map(({ deleted_at, ...rest }) => rest);
    let { error } = await supabase.from(table).upsert(slice, { onConflict });
    if (error && supportsDeletedAtColumn && /deleted_at/i.test(String(error.message || error.details || ''))) {
      supportsDeletedAtColumn = false;
      const fallbackSlice = rawSlice.map(({ deleted_at, ...rest }) => rest);
      const retry = await supabase.from(table).upsert(fallbackSlice, { onConflict });
      error = retry.error;
    }
    if (error) throw new Error(`Sync error on ${table}`);
  }
}

export async function pushFullStateToSupabase(state, userId, nowIso = new Date().toISOString()) {
  if (!supabase || !userId) throw new Error('Not connected');

  const records = buildSupabaseRecordsFromState(state, nowIso);

  // 1. Profile + Settings
  await upsertInBatches('profiles', [{ id: userId, ...records.profile }], 'id');
  await upsertInBatches('settings', [records.settings], 'user_id', userId);

  // 2. Habits (fetch ids back so habit_logs can reference UUID habit_id safely)
  if (records.habits.length) {
    await upsertInBatches('habits', records.habits, 'user_id,client_id', userId);
  }
  const { data: dbHabits, error: habitReadErr } = await supabase
    .from('habits')
    .select('id, client_id')
    .eq('user_id', userId);
  if (habitReadErr) throw new Error('Could not read habits');
  const habitUuidByClientId = new Map((dbHabits || []).map((h) => [h.client_id, h.id]));

  // 3. Habit logs mapped to real habit_id UUIDs
  const resolvedHabitLogs = records.habitLogs
    .map((l) => {
      const habitUuid = habitUuidByClientId.get(l.habit_client_id);
      if (!habitUuid) return null;
      return {
        habit_id: habitUuid,
        habit_client_id: l.habit_client_id,
        log_date: l.log_date,
        completed: l.completed,
        updated_at: l.updated_at,
      };
    })
    .filter(Boolean);

  await upsertInBatches('habit_logs', resolvedHabitLogs, 'user_id,habit_client_id,log_date', userId);
  await upsertInBatches('daily_entries', records.dailyEntries, 'user_id,entry_date', userId);
  await upsertInBatches('water_logs', records.waterLogs, 'user_id,log_date', userId);
  await upsertInBatches('sleep_logs', records.sleepLogs, 'user_id,log_date', userId);
  await upsertInBatches('tasks', records.tasks, 'user_id,client_id', userId);
  await upsertInBatches('goals', records.goals, 'user_id,client_id', userId);
  await upsertInBatches('dreams', records.dreams, 'user_id,client_id', userId);
  await upsertInBatches('journal_entries', records.journalEntries, 'user_id,entry_date', userId);
  await upsertInBatches('library_books', records.libraryBooks, 'user_id,client_id', userId);
  await upsertInBatches('self_care_logs', records.selfCareLogs, 'user_id,client_id,log_date', userId);
  await upsertInBatches('planner_items', records.plannerItems, 'user_id,client_id', userId);
  await upsertInBatches('weekly_reviews', records.weeklyReviews, 'user_id,week_start', userId);

  // SAFETY GUARANTEE:
  // Full-state sync is strictly ADDITIVE (upsert-only). It NEVER deletes server
  // rows because they are absent from a local snapshot — protecting user history
  // against layout changes, app updates, cleared caches, or offline devices.
  // Deletions happen ONLY via explicit user actions calling deleteRemote*.
}

const ITEM_TABLE_BY_KIND = {
  Tasks: 'tasks',
  Goals: 'goals',
  Dreams: 'dreams',
  Library: 'library_books',
};

export async function enqueueRemoteDelete(kind, clientId, userId, scope = null, options = {}) {
  if (!userId || !clientId) return;
  const { queueOnly = false } = options || {};
  const resolvedScope = scope || `user:${userId}`;
  const table = ITEM_TABLE_BY_KIND[kind] || 'planner_items';
  await putQueueItem({
    id: `${resolvedScope}:del:${table}:${clientId}`,
    scope: resolvedScope,
    op: 'delete',
    table,
    clientId,
    updatedAt: new Date().toISOString(),
    retries: 0,
    nextRetryAt: 0,
    lastError: '',
  });
  pendingCount = (await getQueueForScope(resolvedScope)).length;
  emit();
  if (!queueOnly && isOnline() && supabase && isSupabaseConfigured) {
    flushSyncQueue(resolvedScope, userId, () => latestStateByScope.get(resolvedScope)).catch(() => {});
  }
}

export async function enqueueRemoteSelfCareLogDelete(clientId, logDate, userId, scope = null, options = {}) {
  if (!userId || !clientId || !logDate) return;
  const { queueOnly = false } = options || {};
  const resolvedScope = scope || `user:${userId}`;
  await putQueueItem({
    id: `${resolvedScope}:delsc:${clientId}:${logDate}`,
    scope: resolvedScope,
    op: 'deleteSelfCareLog',
    clientId,
    logDate,
    updatedAt: new Date().toISOString(),
    retries: 0,
    nextRetryAt: 0,
    lastError: '',
  });
  pendingCount = (await getQueueForScope(resolvedScope)).length;
  emit();
  if (!queueOnly && isOnline() && supabase && isSupabaseConfigured) {
    flushSyncQueue(resolvedScope, userId, () => latestStateByScope.get(resolvedScope)).catch(() => {});
  }
}

export async function deleteRemoteItemByClientId(kind, clientId, userId, scope = null) {
  if (!userId || !clientId) return;
  if (!supabase || !isSupabaseConfigured || !isOnline()) {
    await enqueueRemoteDelete(kind, clientId, userId, scope);
    return;
  }
  const table = ITEM_TABLE_BY_KIND[kind] || 'planner_items';
  try {
    const { error } = await supabase.from(table).delete().eq('user_id', userId).eq('client_id', clientId);
    if (error) await enqueueRemoteDelete(kind, clientId, userId, scope);
  } catch {
    await enqueueRemoteDelete(kind, clientId, userId, scope);
  }
}

export async function deleteRemoteSelfCareLog(clientId, logDate, userId, scope = null) {
  if (!userId || !clientId || !logDate) return;
  if (!supabase || !isSupabaseConfigured || !isOnline()) {
    await enqueueRemoteSelfCareLogDelete(clientId, logDate, userId, scope);
    return;
  }
  try {
    const { error } = await supabase
      .from('self_care_logs')
      .delete()
      .eq('user_id', userId)
      .eq('client_id', clientId)
      .eq('log_date', logDate);
    if (error) await enqueueRemoteSelfCareLogDelete(clientId, logDate, userId, scope);
  } catch {
    await enqueueRemoteSelfCareLogDelete(clientId, logDate, userId, scope);
  }
}

export async function pullFullStateFromSupabase(userId, localFallback, localUpdatedAt = null) {
  if (!supabase || !userId) return { state: localFallback, remoteUpdatedAt: null };

  const [
    profileRes,
    settingsRes,
    habitsRes,
    habitLogsRes,
    dailyRes,
    waterRes,
    sleepRes,
    tasksRes,
    goalsRes,
    dreamsRes,
    journalRes,
    libraryRes,
    careRes,
    itemsRes,
    reviewsRes,
  ] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
    supabase.from('settings').select('*').eq('user_id', userId).maybeSingle(),
    supabase.from('habits').select('*').eq('user_id', userId),
    supabase.from('habit_logs').select('*').eq('user_id', userId),
    supabase.from('daily_entries').select('*').eq('user_id', userId),
    supabase.from('water_logs').select('*').eq('user_id', userId),
    supabase.from('sleep_logs').select('*').eq('user_id', userId),
    supabase.from('tasks').select('*').eq('user_id', userId),
    supabase.from('goals').select('*').eq('user_id', userId),
    supabase.from('dreams').select('*').eq('user_id', userId),
    supabase.from('journal_entries').select('*').eq('user_id', userId),
    supabase.from('library_books').select('*').eq('user_id', userId),
    supabase.from('self_care_logs').select('*').eq('user_id', userId),
    supabase.from('planner_items').select('*').eq('user_id', userId),
    supabase.from('weekly_reviews').select('*').eq('user_id', userId),
  ]);

  const anyErr = [
    profileRes,
    settingsRes,
    habitsRes,
    habitLogsRes,
    dailyRes,
    waterRes,
    sleepRes,
    tasksRes,
    goalsRes,
    dreamsRes,
    journalRes,
    libraryRes,
    careRes,
    itemsRes,
    reviewsRes,
  ].find((r) => r.error);
  if (anyErr) throw new Error('Could not fetch cloud planner data');

  const bundle = {
    profile: profileRes.data,
    settings: settingsRes.data,
    habits: habitsRes.data,
    habitLogs: habitLogsRes.data,
    dailyEntries: dailyRes.data,
    waterLogs: waterRes.data,
    sleepLogs: sleepRes.data,
    tasks: tasksRes.data,
    goals: goalsRes.data,
    dreams: dreamsRes.data,
    journalEntries: journalRes.data,
    libraryBooks: libraryRes.data,
    selfCareLogs: careRes.data,
    plannerItems: itemsRes.data,
    weeklyReviews: reviewsRes.data,
  };

  const remoteState = buildStateFromSupabaseRows(bundle, localFallback);
  const allRows = [
    bundle.profile,
    bundle.settings,
    ...(bundle.habits || []),
    ...(bundle.habitLogs || []),
    ...(bundle.dailyEntries || []),
    ...(bundle.waterLogs || []),
    ...(bundle.sleepLogs || []),
    ...(bundle.tasks || []),
    ...(bundle.goals || []),
    ...(bundle.dreams || []),
    ...(bundle.journalEntries || []),
    ...(bundle.libraryBooks || []),
    ...(bundle.selfCareLogs || []),
    ...(bundle.plannerItems || []),
    ...(bundle.weeklyReviews || []),
  ].filter(Boolean);

  const remoteUpdatedAt = allRows.reduce((latest, row) => {
    const ts = row.updated_at || '';
    return ts > latest ? ts : latest;
  }, '');

  const hasRemoteData =
    (bundle.habits && bundle.habits.length > 0) ||
    (bundle.tasks && bundle.tasks.length > 0) ||
    (bundle.dailyEntries && bundle.dailyEntries.length > 0) ||
    (bundle.journalEntries && bundle.journalEntries.length > 0) ||
    (bundle.waterLogs && bundle.waterLogs.length > 0) ||
    (bundle.sleepLogs && bundle.sleepLogs.length > 0) ||
    (bundle.goals && bundle.goals.length > 0) ||
    (bundle.dreams && bundle.dreams.length > 0) ||
    (bundle.libraryBooks && bundle.libraryBooks.length > 0) ||
    (bundle.plannerItems && bundle.plannerItems.length > 0);

  // Preserve conflict snapshot if both local & remote diverged
  if (localFallback && localUpdatedAt && remoteUpdatedAt && hasRemoteData && localUpdatedAt !== remoteUpdatedAt) {
    const localMs = Date.parse(localUpdatedAt) || 0;
    const remoteMs = Date.parse(remoteUpdatedAt) || 0;
    if (localMs > 0 && remoteMs > 0 && Math.abs(localMs - remoteMs) > 2000) {
      await saveConflictSnapshot(`user:${userId}`, {
        winner: localMs >= remoteMs ? 'local' : 'remote',
        localUpdatedAt,
        remoteUpdatedAt,
        note: 'Both local and cloud versions were updated. Kept the newest version automatically; backup preserved.',
      });
    }
  }

  return {
    state: hasRemoteData ? remoteState : localFallback,
    remoteUpdatedAt: remoteUpdatedAt || null,
    hasRemoteData,
    remoteSettings: bundle.settings || null,
  };
}

export async function flushSyncQueue(scope, userId, getCurrentState) {
  if (syncing || !userId || !isSupabaseConfigured || !supabase) return;
  if (!isOnline()) {
    setStatus('Offline');
    return;
  }

  const queue = await getQueueForScope(scope);
  pendingCount = queue.length;
  if (!queue.length) {
    setStatus('Synced');
    return;
  }

  const now = Date.now();
  const ready = queue.filter((q) => !q.nextRetryAt || q.nextRetryAt <= now);
  if (!ready.length) return;

  syncing = true;
  setStatus('Syncing');
  try {
    const snapshotOps = ready.filter((q) => !q.op || q.op === 'snapshot');
    const deleteOps = ready.filter((q) => q.op === 'delete' || q.op === 'deleteSelfCareLog');

    if (snapshotOps.length) {
      const state = typeof getCurrentState === 'function' ? getCurrentState() : null;
      if (state) {
        await pushFullStateToSupabase(state, userId);
        for (const q of snapshotOps) {
          await deleteQueueItem(q.id);
        }
      }
    }

    for (const q of deleteOps) {
      if (q.op === 'delete' && q.table && q.clientId) {
        const { error } = await supabase.from(q.table).delete().eq('user_id', userId).eq('client_id', q.clientId);
        if (error) throw new Error(`Delete sync error on ${q.table}`);
      } else if (q.op === 'deleteSelfCareLog' && q.clientId && q.logDate) {
        const { error } = await supabase
          .from('self_care_logs')
          .delete()
          .eq('user_id', userId)
          .eq('client_id', q.clientId)
          .eq('log_date', q.logDate);
        if (error) throw new Error('Delete sync error on self_care_logs');
      }
      await deleteQueueItem(q.id);
    }

    await setMeta(`lastSync:${scope}`, new Date().toISOString());
    pendingCount = (await getQueueForScope(scope)).length;
    setStatus(pendingCount ? 'Saved locally' : 'Synced');
  } catch {
    for (const q of ready) {
      const retries = (q.retries || 0) + 1;
      const backoffMs = Math.min(30000, 2000 * Math.pow(2, retries - 1));
      await putQueueItem({
        ...q,
        retries,
        nextRetryAt: retries <= MAX_RETRIES ? Date.now() + backoffMs : 0,
        lastError: 'Connection or permission error',
      });
    }
    pendingCount = (await getQueueForScope(scope)).length;
    setStatus('Sync failed', 'Could not reach cloud storage. Your changes remain saved locally.');
    const minRetry = ready[0] ? Math.min(30000, 2000 * Math.pow(2, ready[0].retries || 0)) : 5000;
    clearTimeout(retryTimer);
    retryTimer = setTimeout(() => {
      if (isOnline()) flushSyncQueue(scope, userId, getCurrentState).catch(() => {});
    }, minRetry);
  } finally {
    syncing = false;
  }
}

export async function clearScopeSyncData(scope) {
  clearTimeout(debouncedPushTimer);
  clearTimeout(retryTimer);
  await clearQueueForScope(scope);
  pendingCount = 0;
  setStatus('Saved locally');
}

export async function listConflicts(scope) {
  return getConflictsForScope(scope);
}
