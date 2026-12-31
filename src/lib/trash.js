// Pure trash, soft-delete, retention & restore helpers for Daynoura.
// Safe to import in both browser and Node.js unit tests (no DOM dependencies).

export const TRASH_RETENTION_DAYS = 30;
export const DAY_MS = 24 * 60 * 60 * 1000;
export const TRASH_RETENTION_MS = TRASH_RETENTION_DAYS * DAY_MS;

export function isDeletedItem(item) {
  return Boolean(item && typeof item.deletedAt === 'string' && item.deletedAt.trim() !== '');
}

export function isActiveItem(item) {
  return !isDeletedItem(item);
}

export function parseTimestampMs(iso) {
  if (typeof iso !== 'string' || !iso.trim()) return 0;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : 0;
}

export function getTrashAgeMs(deletedAtIso, nowMs = Date.now()) {
  const deletedMs = parseTimestampMs(deletedAtIso);
  if (!deletedMs) return 0;
  return Math.max(0, nowMs - deletedMs);
}

export function getDaysRemaining(deletedAtIso, nowMs = Date.now()) {
  const deletedMs = parseTimestampMs(deletedAtIso);
  if (!deletedMs) return TRASH_RETENTION_DAYS;
  const remainingMs = TRASH_RETENTION_MS - Math.max(0, nowMs - deletedMs);
  if (remainingMs <= 0) return 0;
  return Math.min(TRASH_RETENTION_DAYS, Math.ceil(remainingMs / DAY_MS));
}

export function isTrashExpired(deletedAtIso, nowMs = Date.now()) {
  const deletedMs = parseTimestampMs(deletedAtIso);
  if (!deletedMs) return false;
  return nowMs - deletedMs >= TRASH_RETENTION_MS;
}

export function classifyTrashCategory(item) {
  const kind = String(item?.kind || '');
  if (kind === 'Notebook') return 'notebooks';
  if (kind === 'Library') return 'library';
  if (kind === 'Self care' || kind === 'Workouts') return 'wellness';
  return 'planner';
}

export function purgeExpiredTrash(items = [], nowMs = Date.now()) {
  const kept = [];
  const purged = [];
  for (const item of items) {
    if (isDeletedItem(item) && isTrashExpired(item.deletedAt, nowMs)) {
      purged.push(item);
    } else {
      kept.push(item);
    }
  }
  return { kept, purged };
}

export function collectNotebookBatchIds(allItems = [], coverItem, parsePageParentFn) {
  if (!coverItem || !coverItem.id) return [];
  const ids = new Set([coverItem.id]);
  const coverDeletedMs = parseTimestampMs(coverItem.deletedAt);
  const batchId = typeof coverItem.deletedBatchId === 'string' ? coverItem.deletedBatchId : '';

  for (const item of allItems) {
    if (!item || item.id === coverItem.id || !isDeletedItem(item)) continue;
    const parentId = typeof parsePageParentFn === 'function' ? parsePageParentFn(item) : '';
    if (parentId !== coverItem.id) continue;

    if (batchId && item.deletedBatchId === batchId) {
      ids.add(item.id);
      continue;
    }
    // Cross-device fallback: pages deleted in the same action share deleted_at within ~2.5s
    if (!batchId && coverDeletedMs > 0) {
      const itemDeletedMs = parseTimestampMs(item.deletedAt);
      if (itemDeletedMs > 0 && Math.abs(itemDeletedMs - coverDeletedMs) <= 2500) {
        ids.add(item.id);
      }
    }
  }
  return Array.from(ids);
}

export function softDeleteItemsList(allItems = [], ids = [], nowIso = new Date().toISOString(), batchId = '') {
  const targetSet = new Set(ids.filter(Boolean));
  let changed = 0;
  const next = allItems.map((item) => {
    if (!item || !targetSet.has(item.id)) return item;
    changed += 1;
    return {
      ...item,
      deletedAt: nowIso,
      updatedAt: nowIso,
      ...(batchId ? { deletedBatchId: batchId } : {}),
    };
  });
  return { items: next, changed };
}

export function restoreItemsList(allItems = [], ids = [], nowIso = new Date().toISOString()) {
  const targetSet = new Set(ids.filter(Boolean));
  let changed = 0;
  const next = allItems.map((item) => {
    if (!item || !targetSet.has(item.id)) return item;
    changed += 1;
    const copy = { ...item, updatedAt: nowIso };
    delete copy.deletedAt;
    delete copy.deletedBatchId;
    return copy;
  });
  return { items: next, changed };
}

// Merge remote and local item lists so a newer restore/delete wins cleanly across devices.
export function mergeItemsWithTrashPrecedence(localItems = [], remoteItems = []) {
  const localById = new Map();
  for (const item of localItems) {
    if (item?.id) localById.set(item.id, item);
  }
  const seen = new Set();
  const merged = [];

  for (const remote of remoteItems) {
    if (!remote?.id) continue;
    seen.add(remote.id);
    const local = localById.get(remote.id);
    if (!local) {
      merged.push(remote);
      continue;
    }
    const localTs = Math.max(parseTimestampMs(local.updatedAt), parseTimestampMs(local.deletedAt));
    const remoteTs = Math.max(parseTimestampMs(remote.updatedAt), parseTimestampMs(remote.deletedAt));

    if (localTs > remoteTs) {
      merged.push(local);
    } else if (remoteTs > localTs) {
      merged.push(remote);
    } else if (isDeletedItem(local) && !isDeletedItem(remote)) {
      // If timestamps tie and local has an explicit delete (e.g. cloud lacks deleted_at column), keep local delete.
      merged.push(local);
    } else {
      merged.push(remote);
    }
  }

  for (const local of localItems) {
    if (!local?.id || seen.has(local.id)) continue;
    // Keep unsynced local-only records (both active and soft-deleted so Trash stays intact).
    merged.push(local);
  }
  return merged;
}

export function buildTrashCountSummary(items = [], habits = []) {
  const deleted = items.filter(isDeletedItem);
  const archivedHabits = (habits || []).filter((h) => h && typeof h.end === 'string' && h.end.trim() !== '');
  const counts = {
    all: deleted.length,
    notebooks: 0,
    library: 0,
    wellness: 0,
    planner: 0,
    habits: archivedHabits.length,
  };
  for (const item of deleted) {
    counts[classifyTrashCategory(item)] += 1;
  }
  return counts;
}
