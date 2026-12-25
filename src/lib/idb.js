// Offline-first IndexedDB storage for Glow Planner
// Stores structured planner state per scope (guest or user:<id>),
// pending sync queue entries, preserved conflict snapshots, and metadata.
// Falls back cleanly to in-memory / localStorage if IndexedDB is unavailable.

const DB_NAME = 'glow-planner-offline';
const DB_VERSION = 1;
const STORES = ['state', 'syncQueue', 'conflicts', 'meta'];

let dbPromise = null;
const memoryFallback = {
  state: new Map(),
  syncQueue: new Map(),
  conflicts: new Map(),
  meta: new Map(),
};

function openIDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        for (const name of STORES) {
          if (!db.objectStoreNames.contains(name)) {
            if (name === 'syncQueue') {
              db.createObjectStore(name, { keyPath: 'id' });
            } else {
              db.createObjectStore(name, { keyPath: 'key' });
            }
          }
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

async function idbGet(storeName, key) {
  const db = await openIDB();
  if (!db) return memoryFallback[storeName].get(key) ?? null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve(req.result ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbPut(storeName, value) {
  const db = await openIDB();
  const k = storeName === 'syncQueue' ? value.id : value.key;
  if (!db) {
    memoryFallback[storeName].set(k, value);
    return;
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(value);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function idbDelete(storeName, key) {
  const db = await openIDB();
  if (!db) {
    memoryFallback[storeName].delete(key);
    return;
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function idbGetAll(storeName) {
  const db = await openIDB();
  if (!db) return Array.from(memoryFallback[storeName].values());
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

export async function saveLocalState(scope, data, updatedAt = new Date().toISOString()) {
  await idbPut('state', { key: scope, data, updatedAt });
}

export async function loadLocalState(scope) {
  return idbGet('state', scope);
}

export async function deleteLocalState(scope) {
  await idbDelete('state', scope);
}

export async function putQueueItem(item) {
  await idbPut('syncQueue', item);
}

export async function deleteQueueItem(id) {
  await idbDelete('syncQueue', id);
}

export async function getQueueForScope(scope) {
  const all = await idbGetAll('syncQueue');
  return all
    .filter((item) => item.scope === scope)
    .sort((a, b) => (a.updatedAt || '').localeCompare(b.updatedAt || ''));
}

export async function clearQueueForScope(scope) {
  const items = await getQueueForScope(scope);
  for (const item of items) {
    await idbDelete('syncQueue', item.id);
  }
}

export async function saveConflictSnapshot(scope, entry) {
  const key = `${scope}:${Date.now()}:${Math.random().toString(36).slice(2, 7)}`;
  await idbPut('conflicts', { key, scope, ...entry, savedAt: new Date().toISOString() });
}

export async function getConflictsForScope(scope) {
  const all = await idbGetAll('conflicts');
  return all.filter((c) => c.scope === scope);
}

export async function deleteConflictSnapshot(key) {
  await idbDelete('conflicts', key);
}

export async function clearConflictsForScope(scope) {
  const all = await getConflictsForScope(scope);
  for (const c of all) {
    await idbDelete('conflicts', c.key);
  }
}

export async function setMeta(key, value) {
  await idbPut('meta', { key, value, updatedAt: new Date().toISOString() });
}

export async function getMeta(key) {
  const rec = await idbGet('meta', key);
  return rec ? rec.value : null;
}

export async function deleteMeta(key) {
  await idbDelete('meta', key);
}
