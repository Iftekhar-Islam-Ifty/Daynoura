// Security & validation utilities for Daynoura
// Pure functions (safe to import in both browser and Node.js tests).

export const ALLOWED_ITEM_KINDS = [
  'Tasks',
  'Events',
  'Goals',
  'Projects',
  'Dreams',
  'Important dates',
  'Meals',
  'Groceries',
  'Workouts',
  'Self care',
  'Library',
  'Notebook',
];

export const ALLOWED_HABIT_TYPES = ['', 'water', 'sleep', 'journal'];

const HTML_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => HTML_MAP[ch]);
}

export function safeId(value) {
  const s = String(value ?? '');
  return /^[a-zA-Z0-9_-]{1,64}$/.test(s) ? s : '';
}

export function safeDate(value) {
  const s = String(value ?? '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T12:00:00`);
  if (Number.isNaN(d.getTime())) return false;
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` === s;
}

export function safeTime(value) {
  if (!value) return true;
  return /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(String(value));
}

export function safeUrl(value) {
  if (!value) return '';
  try {
    const u = new URL(String(value), typeof window !== 'undefined' ? window.location.origin : 'https://localhost');
    if (u.protocol === 'https:' || u.protocol === 'http:') return u.toString();
    return '';
  } catch {
    return '';
  }
}

export function isValidEmail(email) {
  const s = String(email ?? '').trim();
  return s.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
}

export function validatePassword(password) {
  const p = String(password ?? '');
  if (p.length < 10) return 'Use at least 10 characters.';
  if (!/[a-z]/.test(p) || !/[A-Z]/.test(p) || !/\d/.test(p)) {
    return 'Include uppercase, lowercase, and a number.';
  }
  return '';
}

export function clampText(value, maxLen) {
  return String(value ?? '').slice(0, maxLen);
}

export function sanitizeItemKind(kind) {
  return ALLOWED_ITEM_KINDS.includes(kind) ? kind : '';
}

export function validatePlannerData(d) {
  if (!d || typeof d !== 'object') return false;
  if (d.version !== 2) return false;
  if (typeof d.name !== 'string' || d.name.length > 64) return false;
  if (![d.theme, d.scene, d.pet, d.light].every(Number.isInteger)) return false;
  if (d.theme < 0 || d.theme > 11) return false;
  if (d.scene < 0 || d.scene > 4) return false;
  if (d.pet < 0 || d.pet > 2) return false;
  if (d.light < 0 || d.light > 3) return false;
  if (!Number.isInteger(d.water) || d.water < 1 || d.water > 32) return false;
  if (typeof d.sleep !== 'number' || !Number.isFinite(d.sleep) || d.sleep < 1 || d.sleep > 12) return false;
  if (!['dark', 'motion', 'launch'].every((k) => typeof d[k] === 'boolean')) return false;
  if (!d.days || typeof d.days !== 'object' || Array.isArray(d.days)) return false;
  if (!d.reviews || typeof d.reviews !== 'object' || Array.isArray(d.reviews)) return false;
  if (!Array.isArray(d.habits) || d.habits.length === 0) return false;
  if (!Array.isArray(d.items)) return false;

  const optStr = (v) => v == null || typeof v === 'string';

  const habitsOk = d.habits.every(
    (h) =>
      h &&
      !!safeId(h.id) &&
      typeof h.name === 'string' &&
      h.name.length <= 80 &&
      optStr(h.type) &&
      ALLOWED_HABIT_TYPES.includes(h.type || '') &&
      (!h.start || safeDate(h.start)) &&
      (!h.end || safeDate(h.end))
  );
  if (!habitsOk) return false;

  const itemsOk = d.items.every(
    (x) =>
      x &&
      !!safeId(x.id) &&
      ALLOWED_ITEM_KINDS.includes(x.kind) &&
      typeof x.name === 'string' &&
      x.name.length <= 200 &&
      safeDate(x.date) &&
      typeof x.note === 'string' &&
      x.note.length <= 10000 &&
      typeof x.time === 'string' &&
      safeTime(x.time) &&
      optStr(x.tag) &&
      optStr(x.unit) &&
      Number.isFinite(x.target) &&
      x.target > 0 &&
      Number.isFinite(x.value) &&
      x.value >= 0 &&
      (x.rate == null || (Number.isFinite(x.rate) && x.rate >= 1)) &&
      (x.deletedAt == null || (typeof x.deletedAt === 'string' && x.deletedAt.length <= 40 && (x.deletedAt === '' || Number.isFinite(Date.parse(x.deletedAt))))) &&
      (x.deletedBatchId == null || (typeof x.deletedBatchId === 'string' && (x.deletedBatchId === '' || !!safeId(x.deletedBatchId)))) &&
      (x.updatedAt == null || (typeof x.updatedAt === 'string' && x.updatedAt.length <= 40 && (x.updatedAt === '' || Number.isFinite(Date.parse(x.updatedAt)))))
  );
  if (!itemsOk) return false;

  const daysOk = Object.entries(d.days).every(
    ([k, x]) =>
      safeDate(k) &&
      x &&
      typeof x === 'object' &&
      x.done &&
      typeof x.done === 'object' &&
      !Array.isArray(x.done) &&
      Number.isFinite(x.water) &&
      x.water >= 0 &&
      typeof x.note === 'string' &&
      (x.sleep === null || x.sleep === undefined || (Number.isFinite(x.sleep) && x.sleep >= 0 && x.sleep <= 24)) &&
      Array.isArray(x.care) &&
      x.care.every((a) => typeof a === 'string') &&
      [x.grateful, x.memory, x.affirm].every(optStr) &&
      (!x.breaths || (Number.isInteger(x.breaths) && x.breaths >= 0)) &&
      (x.energy == null || Number.isFinite(x.energy))
  );
  if (!daysOk) return false;

  return Object.entries(d.reviews).every(([k, r]) => safeDate(k) && r && typeof r === 'object' && !Array.isArray(r));
}

// Generic auth error mapper — avoids account enumeration and never leaks raw tokens/internals
export function toGenericAuthError(err, action = 'auth') {
  const status = err?.status || 0;
  const msg = String(err?.message || '').toLowerCase();

  if (status === 429 || msg.includes('rate limit') || msg.includes('too many')) {
    return 'Too many attempts. Please wait a minute and try again.';
  }
  if (action === 'login') {
    if (msg.includes('email not confirmed')) {
      return 'Please verify your email address before signing in.';
    }
    return 'Invalid email or password.';
  }
  if (action === 'signup') {
    if (msg.includes('already') || msg.includes('exists')) {
      return 'If this email can be registered, a verification message has been sent.';
    }
    if (msg.includes('password')) {
      return 'Password does not meet requirements. Use at least 10 characters with uppercase, lowercase, and a number.';
    }
    if (msg.includes('disabled')) {
      return 'Email signups are currently disabled in Supabase Authentication settings.';
    }
    if (status === 404 || msg.includes('invalid path') || msg.includes('pgrst125')) {
      return 'Supabase URL appears invalid. Remove any /rest/v1/ path from VITE_SUPABASE_URL.';
    }
    if (msg.includes('database error') || msg.includes('trigger')) {
      return 'Account setup hit a database error. Re-run the updated supabase/schema.sql in SQL Editor.';
    }
    return 'If this email can be registered, a verification message has been sent.';
  }
  if (action === 'reset') {
    return 'If an account matches that email, a password reset link has been sent.';
  }
  if (action === 'password') {
    return 'Could not update your password. Confirm your current password and try again.';
  }
  return 'Request could not be completed. Please try again.';
}

// Simple client-side rate-limit cooldown tracker (server-side limits remain authoritative)
const cooldowns = new Map();
export function checkCooldown(key, ms = 3000) {
  const now = Date.now();
  const nextAllowed = cooldowns.get(key) || 0;
  if (now < nextAllowed) {
    return Math.ceil((nextAllowed - now) / 1000);
  }
  cooldowns.set(key, now + ms);
  return 0;
}

export function clearSensitiveUrlState() {
  if (typeof window === 'undefined' || !window.history?.replaceState) return;
  const url = new URL(window.location.href);
  const hadHashToken = /access_token=|refresh_token=|type=recovery|type=signup|error_description=/.test(url.hash);
  const sensitiveParams = ['code', 'token', 'token_hash', 'access_token', 'refresh_token', 'error', 'error_description'];
  let changed = hadHashToken;
  for (const p of sensitiveParams) {
    if (url.searchParams.has(p)) {
      url.searchParams.delete(p);
      changed = true;
    }
  }
  if (changed) {
    window.history.replaceState({}, document.title, `${url.pathname}${url.search}`);
  }
}

export function buildRedirectUrl(path = '') {
  if (typeof window === 'undefined') return '';
  const origin = window.location.origin;
  const basePath = window.location.pathname;
  return `${origin}${basePath}${path}`;
}

export function isLegacyKeySafe(str) {
  return /^[a-zA-Z0-9._-]+$/.test(String(str ?? ''));
}
