// Non-secret offline session metadata & boot-mode resolution for Daynoura.
// NEVER stores passwords, access tokens, refresh tokens, or private planner content.

export const LAST_ACCOUNT_KEY = 'daynoura_last_account_v1';
export const GUEST_MODE_KEY = 'daynoura_guest_mode_v1';

const SAFE_UID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

function getStore(storage) {
  if (storage) return storage;
  return typeof localStorage !== 'undefined' ? localStorage : null;
}

export function validateOfflineAccount(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = String(raw.id || '').trim();
  if (!SAFE_UID_RE.test(id)) return null;
  const email = String(raw.email || '').trim().slice(0, 160);
  const displayName = String(raw.displayName || '').trim().slice(0, 64);
  const savedAt = typeof raw.savedAt === 'string' && !Number.isNaN(Date.parse(raw.savedAt)) ? raw.savedAt : '';
  return { id, email, displayName, savedAt };
}

export function saveLastAccountMeta(user, displayName = '', storage = null, nowIso = new Date().toISOString()) {
  const store = getStore(storage);
  if (!store || !user?.id) return null;
  const meta = validateOfflineAccount({
    id: user.id,
    email: user.email || '',
    displayName: displayName || user.user_metadata?.display_name || '',
    savedAt: nowIso,
  });
  if (!meta) return null;
  try {
    store.setItem(LAST_ACCOUNT_KEY, JSON.stringify(meta));
    store.removeItem(GUEST_MODE_KEY);
  } catch {
    // Ignore storage quota/availability errors
  }
  return meta;
}

export function readLastAccountMeta(storage = null) {
  const store = getStore(storage);
  if (!store) return null;
  try {
    const raw = store.getItem(LAST_ACCOUNT_KEY);
    if (!raw) return null;
    return validateOfflineAccount(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function clearLastAccountMeta(storage = null) {
  const store = getStore(storage);
  if (!store) return;
  try {
    store.removeItem(LAST_ACCOUNT_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function setGuestModePref(enabled, storage = null) {
  const store = getStore(storage);
  if (!store) return;
  try {
    if (enabled) store.setItem(GUEST_MODE_KEY, '1');
    else store.removeItem(GUEST_MODE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function getGuestModePref(storage = null) {
  const store = getStore(storage);
  if (!store) return false;
  try {
    return store.getItem(GUEST_MODE_KEY) === '1';
  } catch {
    return false;
  }
}

export function resolveOfflineBootMode({
  online = true,
  hasSession = false,
  sessionLookupFailed = false,
  lastAccount = null,
  guestPref = false,
  hasRecovery = false,
} = {}) {
  if (hasRecovery) return 'recovery';
  if (hasSession) return 'session';
  if ((!online || sessionLookupFailed) && validateOfflineAccount(lastAccount)) {
    return 'offline-account';
  }
  if (guestPref) return 'guest';
  return 'landing';
}
