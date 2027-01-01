import './styles/glow.css';
import {
  navIcon,
  SCENE_META,
  scenePreviewSvg,
  moodFaceSvg,
  orchardTreeSvg,
  bookCoverPalette,
  bookCoverArtSvg,
  openBookMiniSvg,
  shelfPlantSvg,
  shelfFrameSvg,
  shelfCatSvg,
  MED_CATEGORIES,
  MED_PRESETS,
  WEEKDAY_ORDER,
  WEEKDAY_SHORT,
  getMedCategory,
  parseMedUnit,
  encodeMedUnit,
  formatMedDaysSummary,
  formatMedDurationSummary,
  addMedDaysIso,
  evaluateMedSchedule,
  nextMedScheduledDate,
  medicineMascotSvg,
  NOTE_TINTS,
  NOTE_TEMPLATES,
  parseNoteTint,
  encodeNoteTint,
  parseNoteLines,
  toggleNoteChecklistAt,
  noteChecklistStats,
  noteWordCount,
  NOTEBOOK_MIN_LINES,
  NOTEBOOK_MAX_LINES,
  NOTEBOOK_DEFAULT_LINES,
  NOTEBOOK_COVERS,
  PAPER_STYLES,
  clampNotebookLines,
  getNotebookCover,
  encodeNotebookUnit,
  parseNotebookUnit,
  encodeNotebookPageUnit,
  parseNotebookPageUnit,
  isNotebookCoverItem,
  isNotebookPageItem,
  isStickyNoteItem,
  calcSheetLineMetrics,
  NOTEBOOK_FONTS,
  normalizeNotebookFont,
  clampNotebookPageNumber,
  resolveNotebookResumePage,
  computePaperStackLayers,
  computeShelfLiftTransform,
  filterNotebooksAndSticky,
  computeShelfBookTilt,
  computeShelfReturnTransform,
  evalCubicBezier,
  evaluatePageTurnIntent,
  computePageTurnFrame,
  shouldCommitPageTurn,
} from './lib/visuals.js';
import {
  esc,
  safeDate,
  safeId,
  safeTime,
  sanitizeItemKind,
  validatePlannerData,
  validatePassword,
  clearSensitiveUrlState,
} from './lib/security.js';
import { isSupabaseConfigured, supabaseConfigError } from './lib/supabase.js';
import {
  getMeta,
  getQueueForScope,
  loadLocalState,
  saveLocalState,
  setMeta,
} from './lib/idb.js';
import {
  clearLastAccountMeta,
  getGuestModePref,
  readLastAccountMeta,
  resolveOfflineBootMode,
  saveLastAccountMeta,
  setGuestModePref,
} from './lib/offlineSession.js';
import {
  LEGACY_STORAGE_KEY,
  applyDefaultCocoaLightIfUnset,
  createDefaultPlannerState,
  emptyDay,
  hasMeaningfulPlannerData,
  readLegacyLocalData,
} from './lib/migration.js';
import {
  deleteRemoteItemByClientId,
  deleteRemoteSelfCareLog,
  enqueueRemoteDelete,
  enqueueRemoteSelfCareLogDelete,
  enqueueSnapshotSync,
  flushSyncQueue,
  getSyncState,
  isOnline,
  listConflicts,
  onSyncStatus,
  pullFullStateFromSupabase,
  pushFullStateToSupabase,
  refreshPendingCount,
} from './lib/sync.js';
import {
  TRASH_RETENTION_DAYS,
  buildTrashCountSummary,
  classifyTrashCategory,
  collectNotebookBatchIds,
  getDaysRemaining,
  isActiveItem,
  isDeletedItem,
  purgeExpiredTrash,
  restoreItemsList,
  softDeleteItemsList,
} from './lib/trash.js';
import {
  deleteAccountAndData,
  exportAccountData,
  fetchOwnProfile,
  getCurrentSession,
  reauthenticateWithPassword,
  requestPasswordReset,
  resendVerificationEmail,
  signInWithEmail,
  signOutAccount,
  signUpWithEmail,
  subscribeAuthChanges,
  updateOwnProfile,
  updatePassword,
} from './lib/auth.js';

// ============================================================================
// Core helpers & constants (preserved from original Glow Planner)
// ============================================================================
const $ = (id) => document.getElementById(id);
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => iso(new Date());
const dt = (k) => new Date(`${k}T12:00:00`);
const add = (k, n) => {
  const d = dt(k);
  d.setDate(d.getDate() + n);
  return iso(d);
};
const seq = (n) => Array.from({ length: n }, (_, i) => i);
const fmt = (k, opt = { weekday: 'long', day: 'numeric', month: 'long' }) =>
  dt(k).toLocaleDateString('en-GB', opt);
const week = (k) => seq(7).map((i) => add(k, i - ((dt(k).getDay() + 6) % 7)));
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

const scenes = ['Christmas village', 'Night sky', 'Meadow', 'Coral reef', 'Koi pond'];
const colors = ['#89cafa', '#ffb084', '#b9a3ff', '#ffb5c1', '#8ed5b4', '#f9d585', '#a4b7ff', '#d8acdd'];
const icons = ['◉', '✦', '✿', '◍', '❀'];
const themes = [
  'Midnight Bloom',
  'Sage Garden',
  'Lavender Dreams',
  'Vanilla Latte',
  'Peach Blossom',
  'Midnight Gold',
  'Matcha Morning',
  'Ocean Mist',
  'Rose Tea',
  'Cocoa',
  'Frost',
  'Twilight',
];
const acc = [
  '#edadd4',
  '#608466',
  '#8e6fc1',
  '#a37048',
  '#bc6257',
  '#edc57b',
  '#738344',
  '#4088ab',
  '#bd608a',
  '#b78162',
  '#6292be',
  '#beafff',
];
const hues = [304, 136, 261, 34, 10, 225, 80, 202, 334, 25, 213, 244];
const DARK_THEME_INDICES = new Set([0, 5, 11]); // Midnight Bloom, Midnight Gold, Twilight (Cocoa is Light by default)
const LIGHT_ACCENT_STRENGTH = [56, 78, 76, 76, 78, 54, 76, 80, 76, 72, 72, 56];
const THEME_CHOSEN_KEY = 'daynoura-theme-chosen';

function hslToHex(h, s, l) {
  const sNorm = s / 100;
  const lNorm = l / 100;
  const a = sNorm * Math.min(lNorm, 1 - lNorm);
  const f = (n) => {
    const k = (n + h / 30) % 12;
    const color = lNorm - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

function themeSwatchStyle(i) {
  const h = hues[i] ?? hues[9];
  const naturalDark = DARK_THEME_INDICES.has(i);
  const canvasHex = hslToHex(h, 28, naturalDark ? 15 : 94);
  return `background:linear-gradient(115deg,${canvasHex} 0 44%,${acc[i]} 44% 100%)`;
}

function hasBrowserThemeChosen() {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(THEME_CHOSEN_KEY) === '1';
  } catch {
    return false;
  }
}

function markThemeChosen(userId = null) {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(THEME_CHOSEN_KEY, '1');
  } catch {
    // Ignore storage errors
  }
  if (userId) {
    setMeta(`themeChosen:${userId}`, '1').catch(() => {});
  }
}

const groups = {
  Planner: ['Today', 'Week', 'Month', 'Year', 'Important dates'],
  Growth: ['Habits', 'Goals', 'Weekly review', 'Orchard'],
  Wellness: ['Medicine', 'Self care', 'Workouts', 'Sleep'],
  'Notes & Books': ['Journal', 'Notes', 'Library'],
  Settings: ['Customize', 'Trash', 'Account', 'Backup'],
};

const PUBLIC_VIEWS = new Set(['Landing', 'Login', 'Signup', 'VerifyEmail', 'ForgotPassword', 'ResetPassword', 'Setup']);

// Application state
let db = createDefaultPlannerState();
let date = today();
let view = 'Landing';
let day = null;
let failed = false;
let noticeTimer = null;
let undoActionFn = null;
let trashFilter = 'all';
let frame = null;
let artObserver = null;
let breathEnd = 0;
let breathMins = 1;
let waterPouring = false;
let waterPourTimer = null;
let bookId = '';
let previous = null;
let settingsTab = 'Appearance';
let habitFilter = 'all';
let xpPopHabitId = '';
let xpPopTimer = null;
let habitTimerId = '';
let habitTimerSecs = 600;
let habitTimerRunning = false;
let habitTimerInterval = null;
let medFocusId = '';
let medFilter = 'all';
let medBurstId = '';
let medBurstTimer = null;
let noteFilter = 'all';
let noteSearch = '';
let noteSort = 'newest';
let noteDraftPinned = false;
let noteDraftTint = 'default';
let stickyQuickTint = 'default';
let stickyCaptureOpen = false;
let activeNotebookId = '';
let notebookReturnView = 'Notes';
let activeNotebookPageIndex = 0;

function isNotebookReaderView(v = view) {
  return v === 'Notes' || v === 'Notebook' || v === 'Library';
}
let notebookViewMode = 'page'; // 'cover' | 'page'
let notebookFlipDir = '';
let nbTurningSnapshot = null;
let nbLeafCleanupTimer = null;
let notebookSettingsOpen = false;
let notebookIndexOpen = false;
let notebookMenuOpen = false;
let nbLiftOriginRect = null;
let nbClosingToShelf = null;
let nbKbOpen = false;
let nbVvCleanup = null;
let nbSaveTimer = null;
let nbSaveState = 'saved'; // 'saved' | 'saving'
let nbClosingCoverSnapshot = null;
let nbOverlayJustOpened = false;
let suppressNbSwipeClickUntil = 0;
let nbTurnLock = false;
let nbActiveTurnCleanup = null;
const NB_PREFS_KEY = 'daynoura_nb_prefs_v1';
let setupThemeTouched = false;
let seenMinute = `${new Date().getHours()}:${new Date().getMinutes()}`;
let railCollapsed = false;
let deferredInstallPrompt = null;
let pwaInstalled = false;
let handlingPopState = false;
let weekSlideDir = '';
let suppressDateSwipeClickUntil = 0;

function isStandalonePwa() {
  if (typeof window === 'undefined') return false;
  return (
    pwaInstalled ||
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
}

function isIosDevice() {
  if (typeof navigator === 'undefined') return false;
  return /iphone|ipad|ipod/.test(navigator.userAgent.toLowerCase());
}

function pushBackState(stateObj) {
  if (handlingPopState || typeof window === 'undefined' || !window.history?.pushState) return;
  try {
    window.history.pushState(stateObj, '');
  } catch {
    // Ignore history errors in restricted contexts
  }
}

let offlineBarTimer = null;
let offlineBarShownForDisconnect = false;

function scheduleOfflineBarAutoHide(delayMs = 3600) {
  clearTimeout(offlineBarTimer);
  offlineBarTimer = setTimeout(() => {
    const bar = $('offlineBar');
    if (bar) bar.hidden = true;
  }, delayMs);
}

function syncOfflineBar() {
  const bar = $('offlineBar');
  if (!bar) return;
  const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
  if (!offline) {
    clearTimeout(offlineBarTimer);
    offlineBarShownForDisconnect = false;
    bar.hidden = true;
    return;
  }
  if (offlineBarShownForDisconnect) return;
  offlineBarShownForDisconnect = true;
  bar.hidden = false;
  if (splashDismissed) {
    scheduleOfflineBarAutoHide(3600);
  }
}

async function installPwaApp() {
  if (!deferredInstallPrompt) {
    if (isIosDevice()) openIosInstallGuide();
    else toast('Use your browser menu to install Daynoura');
    return;
  }
  try {
    await deferredInstallPrompt.prompt();
    const { outcome } = await deferredInstallPrompt.userChoice;
    if (outcome === 'accepted') {
      pwaInstalled = true;
      deferredInstallPrompt = null;
      toast('Daynoura installed');
      render();
    }
  } catch {
    toast('Could not open install prompt');
  }
}

function openIosInstallGuide() {
  popup(
    'Install Daynoura on iPhone / iPad',
    `<p>Add Daynoura to your home screen for a calm full-screen experience:</p>
     <ol style="padding-left:20px;line-height:1.8">
       <li>Tap the <strong>Share</strong> button in Safari.</li>
       <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
       <li>Tap <strong>Add</strong> to finish.</li>
     </ol>`
  );
}
try {
  railCollapsed = localStorage.getItem('daynoura-rail') === '1';
} catch {
  railCollapsed = false;
}

// Auth & sync runtime state
let currentSession = null;
let currentUser = null;
let offlineAccount = null;
let guestMode = false;
let authBusy = false;
let authNotice = '';
let authError = '';
let authDraftName = '';
let authDraftEmail = '';
let pendingVerifyEmail = '';
let recoveryMode = false;
let lastSyncAt = null;
let migrationPromptOpen = false;
let syncState = getSyncState();
let userProfile = null;
let setupDraft = null;
let setupStep = 0;
let setupReturnView = 'Today';
let setupIsFirstRun = false;
let seenHour = new Date().getHours();
let lastStamp = Date.now() - 60000;

function activeSyncUserId() {
  return currentUser?.id || offlineAccount?.id || null;
}

function currentScope() {
  const uid = activeSyncUserId();
  return uid ? `user:${uid}` : 'guest';
}

function isProtectedAccessAllowed() {
  return Boolean(currentUser || offlineAccount || guestMode);
}

function queueItemDelete(kind, clientId, scope = currentScope()) {
  if (currentUser) {
    deleteRemoteItemByClientId(kind, clientId, currentUser.id, scope).catch(() => {});
  } else if (offlineAccount) {
    enqueueRemoteDelete(kind, clientId, offlineAccount.id, scope, { queueOnly: true }).catch(() => {});
  }
}

function queueSelfCareDelete(clientId, logDate, scope = currentScope()) {
  if (currentUser) {
    deleteRemoteSelfCareLog(clientId, logDate, currentUser.id, scope).catch(() => {});
  } else if (offlineAccount) {
    enqueueRemoteSelfCareLogDelete(clientId, logDate, offlineAccount.id, scope, { queueOnly: true }).catch(() => {});
  }
}

// ============================================================================
// Storage & Sync
// ============================================================================
function warn(msg) {
  const el = $('warn');
  if (!el) return;
  el.hidden = !msg;
  el.textContent = msg || '';
}

function toast(s) {
  const el = $('toast');
  if (!el) return;
  undoActionFn = null;
  el.classList.remove('has-undo');
  el.textContent = s;
  el.hidden = false;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => {
    el.hidden = true;
  }, 2600);
}

function showUndoToast(message, onUndo, durationMs = 6000) {
  const el = $('toast');
  if (!el) return;
  undoActionFn = typeof onUndo === 'function' ? onUndo : null;
  el.classList.toggle('has-undo', Boolean(undoActionFn));
  el.innerHTML = `<span class="toast-msg">${esc(message)}</span>${
    undoActionFn
      ? `<button type="button" class="toast-undo-btn" onclick="triggerToastUndo()">Undo</button>`
      : ''
  }`;
  el.hidden = false;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => {
    el.hidden = true;
    el.classList.remove('has-undo');
    undoActionFn = null;
  }, durationMs);
}

function triggerToastUndo() {
  const fn = undoActionFn;
  undoActionFn = null;
  clearTimeout(noticeTimer);
  const el = $('toast');
  if (el) {
    el.hidden = true;
    el.classList.remove('has-undo');
  }
  if (typeof fn === 'function') fn();
}

function save() {
  if (failed) return;
  // Keep legacy GlowPlanner.v2 key updated ONLY in guest/local mode so local data stays compatible
  // without leaking authenticated cloud data into the shared guest key.
  if (!currentUser && !offlineAccount) {
    try {
      localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(db));
      warn('');
    } catch {
      warn('Local storage full or unavailable. Download a backup before closing.');
    }
  }
  enqueueSnapshotSync(currentScope(), db, activeSyncUserId(), {
    queueOnly: Boolean(offlineAccount && !currentUser),
  }).catch(() => {});
}

function syncStatusClass(status) {
  return `sync-pill sync-${String(status || 'saved-locally').toLowerCase().replace(/\s+/g, '-')}`;
}

onSyncStatus((next) => {
  syncState = next;
  const pill = $('syncPill');
  if (pill) {
    const label = formatSyncLabel(next);
    pill.textContent = label;
    pill.className = syncStatusClass(label);
  }
  const accountSync = $('accountSyncText');
  if (accountSync) {
    accountSync.textContent = `${formatSyncLabel(next)}${next.pendingCount ? ` (${next.pendingCount} pending)` : ''}`;
  }
});

function formatSyncLabel(st) {
  if (!isOnline()) return 'Offline';
  if (offlineAccount && !currentUser) return 'Sign in to sync';
  if (!currentUser) return 'Saved locally';
  if (st.status === 'Syncing') return 'Syncing…';
  if (st.status === 'Synced') return 'Synced';
  if (st.status === 'Sync failed') return 'Sync failed';
  return 'Saved locally';
}

// ============================================================================
// UI helpers (XSS-safe by default)
// ============================================================================
const btn = (s, action, cl = '', title = '') =>
  `<button type="button" class="${esc(cl)}" onclick="${action}" title="${esc(title)}">${s}</button>`;
const link = (s, v) => btn(esc(s), `go('${esc(v)}')`, 'mini');
const title = (s, a = '') => `<div class="title"><h2>${s}</h2>${a}</div>`;
const bar = (n) => `<div class="bar"><div style="width:${Math.max(0, Math.min(Number(n) || 0, 100))}%"></div></div>`;
const opts = (arr, i) =>
  arr.map((s, j) => `<option value="${j}" ${j === i ? 'selected' : ''}>${esc(s)}</option>`).join('');
const field = (n, label, v = '', t = 'text', extra = '') =>
  `<label>${label}<input name="${esc(n)}" type="${esc(t)}" value="${esc(v)}" ${extra}></label>`;
const area = (n, l, v = '', rows = 3) =>
  `<label>${l}<textarea name="${esc(n)}" rows="${rows}">${esc(v)}</textarea></label>`;
const dawnSparkPath = 'M12 1 C12.9 7.8 16.2 11.1 23 12 C16.2 12.9 12.9 16.2 12 23 C11.1 16.2 7.8 12.9 1 12 C7.8 11.1 11.1 7.8 12 1 Z';
const dawnLoaderHtml = (label = '') => `
  <div class="dawn-loader-wrap" role="status" aria-live="polite">
    <div class="dawn-loader" aria-hidden="true">
      <svg class="dawn-loader-spark" viewBox="0 0 24 24" fill="currentColor"><path d="${dawnSparkPath}"/></svg>
    </div>
    ${label ? `<div class="dawn-loader-label">${esc(label)}</div>` : ''}
  </div>`;
const dawnBtnSpinner = `<svg class="dawn-btn-spinner" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${dawnSparkPath}"/></svg>`;

let splashDismissed = false;
function dismissSplash() {
  if (splashDismissed) return;
  const el = $('appSplash');
  if (!el) {
    splashDismissed = true;
    return;
  }
  splashDismissed = true;
  const reduced =
    typeof matchMedia === 'function' &&
    matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mode = window.__daynouraSplashMode === 'spark' ? 'spark' : 'full';
  const started = Number(window.__daynouraSplashStart || 0);
  const elapsed = started ? performance.now() - started : 9999;
  const minShow = reduced || db?.motion === false ? 0 : mode === 'spark' ? 1600 : 2500;
  const fadeMs = reduced ? 20 : mode === 'spark' ? 740 : 880;
  const wait = Math.max(0, minShow - elapsed);
  setTimeout(() => {
    el.classList.add('is-leaving');
    const offBar = $('offlineBar');
    if (offBar && !offBar.hidden) {
      scheduleOfflineBarAutoHide(3600);
    }
    setTimeout(() => {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, fadeMs);
  }, wait);
}

function popup(name, html, big = false) {
  const m = $('modal');
  const wasOpen = Boolean(m.open);
  m.className = big ? 'big' : '';
  m.removeAttribute('data-note-tint');
  m.innerHTML = title(name, btn('✕', 'closePop()', 'plain', 'Close')) + html;
  if (!wasOpen) {
    m.showModal();
    pushBackState({ daynouraOverlay: 'modal', view });
  }
}

function clearHabitTimer() {
  if (habitTimerInterval) {
    clearInterval(habitTimerInterval);
    habitTimerInterval = null;
  }
  habitTimerRunning = false;
}

function closePop() {
  clearHabitTimer();
  const m = $('modal');
  if (m) {
    m.classList.remove('book-dialog', 'note-dialog');
    m.removeAttribute('data-note-tint');
    m.style.removeProperty('--book-rim');
    if (m.open) m.close();
  }
}

function askConfirm(heading, message, confirmLabel = 'Confirm', danger = false) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (val) => {
      if (settled) return;
      settled = true;
      closePop();
      resolve(val);
    };
    popup(
      esc(heading),
      `<p>${esc(message)}</p><div class="row" style="margin-top:16px;justify-content:flex-end">
        <button type="button" id="cfCancel">Cancel</button>
        <button type="button" id="cfOk" class="${danger ? 'danger' : 'primary'}">${esc(confirmLabel)}</button>
      </div>`
    );
    $('cfCancel').onclick = () => finish(false);
    $('cfOk').onclick = () => finish(true);
    $('modal').oncancel = () => finish(false);
  });
}

function showNotice(heading, message) {
  popup(
    esc(heading),
    `<p>${esc(message)}</p><div class="row" style="margin-top:16px;justify-content:flex-end"><button type="button" class="primary" onclick="closePop()">OK</button></div>`
  );
}

function form(name, html, fn, extra = '') {
  popup(name, `<form id="editor">${html}<div class="row">${extra}<button class="primary">Save</button></div></form>`);
  $('editor').onsubmit = (e) => {
    e.preventDefault();
    const a = Object.fromEntries(new FormData(e.target));
    if (a.name !== undefined && !String(a.name).trim()) return;
    closePop();
    fn(a);
    commit();
  };
}

// ============================================================================
// Domain selectors
// ============================================================================
const read = (k) => db.days[k] || emptyDay();
const hab = (k) => db.habits.filter((h) => (!h.start || h.start <= k) && (!h.end || h.end > k));
const done = (h, d) =>
  h.type === 'water'
    ? d.water >= db.water
    : h.type === 'sleep'
      ? d.sleep >= db.sleep
      : h.type === 'journal'
        ? Boolean(d.note && d.note.trim())
        : Boolean(d.done[h.id]);
const num = (k) => hab(k).filter((h) => done(h, read(k))).length;
const items = (kind) => db.items.filter((x) => x.kind === kind && isActiveItem(x));
const onDate = (kind, k = date) => items(kind).filter((x) => x.date === k).sort((a, b) => a.time.localeCompare(b.time));
const anyById = (id) => db.items.find((x) => x.id === id);
const byId = (id) => db.items.find((x) => x.id === id && isActiveItem(x));
const tasks = (k) => onDate('Tasks', k);
const complete = (a) => a.filter((x) => x.checked).length;
const xp = (k) => 10 * (num(k) + complete(tasks(k)) + read(k).care.length) + 5 * (read(k).breaths || 0);
const total = () => Object.keys(db.days).reduce((a, k) => a + xp(k), 0);

function streak(h, k = date) {
  let n = 0;
  if (!done(h, read(k))) k = add(k, -1);
  while (db.days[k] && done(h, read(k)) && hab(k).includes(h)) {
    n++;
    k = add(k, -1);
  }
  return n;
}

function theme() {
  const active = view === 'Setup' && setupDraft ? setupDraft : db;
  const z = Boolean(active.dark);
  const idx = Number.isInteger(active.theme) && active.theme >= 0 && active.theme < hues.length ? active.theme : 9;
  const h = hues[idx];
  const a = acc[idx];
  const lightStrength = LIGHT_ACCENT_STRENGTH[idx] ?? 74;
  const s = document.body.style;
  for (const [k, v] of Object.entries({
    bg: `hsl(${h} 28% ${z ? 11 : 95}%)`,
    card: `hsl(${h} 23% ${z ? 17 : 99}%)`,
    ink: `hsl(${h} ${z ? '30% 96%' : '20% 19%'})`,
    accent: z ? `color-mix(in srgb,${a} 66%,white)` : `color-mix(in srgb,${a} ${lightStrength}%,black)`,
  })) {
    s.setProperty(`--${k}`, v);
  }
  s.colorScheme = z ? 'dark' : 'light';
  document.body.classList.toggle('dark-mode', z);
  document.body.classList.toggle('still', !active.motion);
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', hslToHex(h, 28, z ? 11 : 95));
  }
}

function go(v, k = date, preserveScroll = false) {
  flushActiveNotebookPage(true);
  closePop();
  closeDrawer();
  const prevView = view;
  if (v !== 'Notes' || prevView !== 'Notes' || activeNotebookId) {
    activeNotebookId = '';
    notebookSettingsOpen = false;
    notebookReturnView = 'Notes';
  }
  // Protect planner views when signed out and not in explicit local guest mode
  if (!PUBLIC_VIEWS.has(v) && !isProtectedAccessAllowed()) {
    view = 'Landing';
  } else {
    view = v;
  }
  if (safeDate(k)) date = k;
  if (view !== prevView && !PUBLIC_VIEWS.has(view)) {
    pushBackState({ daynouraView: view, date });
  }
  render();
  if (!preserveScroll) window.scrollTo(0, 0);
}

function commit() {
  save();
  render();
}

function shift(n) {
  const d = dt(date);
  if (view === 'Month') {
    d.setDate(1);
    d.setMonth(d.getMonth() + n);
  } else if (view === 'Year') {
    d.setDate(1);
    d.setFullYear(d.getFullYear() + n);
  } else {
    d.setDate(d.getDate() + n * (['Week', 'Weekly review', 'Habits'].includes(view) ? 7 : 1));
  }
  go(view, iso(d));
}

function shiftWeek(days) {
  const n = Number(days) || 0;
  if (!n) return;
  weekSlideDir = n > 0 ? 'next' : 'prev';
  goCurrentView(add(date, n), true);
}

function jumpToTodayDate() {
  const t = today();
  if (t !== date) weekSlideDir = t > date ? 'next' : 'prev';
  goCurrentView(t, true);
}

function goCurrentView(k, preserveScroll = false) {
  go(view, k, preserveScroll);
}

function navAuth(v) {
  authError = '';
  authNotice = '';
  go(v);
}

function setScene(v) {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 0 || n >= scenes.length) return;
  db.scene = n;
  commit();
}

function pickSceneFromModal(v) {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 0 || n >= scenes.length) return;
  db.scene = n;
  closePop();
  commit();
}

function setLight(v) {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 0 || n > 3) return;
  db.light = n;
  commit();
}

function setMotion(checked) {
  db.motion = Boolean(checked);
  commit();
}

function setSettingsTab(tab) {
  if (!['Appearance', 'Profile', 'Planner'].includes(tab)) return;
  settingsTab = tab;
  render();
}

function toggleRail() {
  railCollapsed = !railCollapsed;
  try {
    localStorage.setItem('daynoura-rail', railCollapsed ? '1' : '0');
  } catch {
    // ignore storage errors
  }
  document.body.classList.toggle('rail-collapsed', railCollapsed);
  const btnEl = $('railToggleBtn');
  if (btnEl) {
    btnEl.innerHTML = navIcon(railCollapsed ? 'Expand' : 'Collapse', 16);
    btnEl.title = railCollapsed ? 'Expand sidebar' : 'Collapse sidebar';
    btnEl.setAttribute('aria-label', btnEl.title);
  }
}

function toggleDrawer() {
  const open = $('side').classList.toggle('open');
  $('sideBackdrop')?.classList.toggle('open', open);
  if (open) pushBackState({ daynouraOverlay: 'drawer', view });
}

function closeDrawer() {
  $('side')?.classList.remove('open');
  $('sideBackdrop')?.classList.remove('open');
}

function openScenePicker() {
  const lightIcons = ['AutoLight', 'Sun', 'Sunset', 'Moon'];
  const lightNames = ['Auto', 'Day', 'Sunset', 'Night'];
  popup(
    'Appearance & scene',
    `<p class="dim" style="margin-top:-4px">Pick a living landscape and time of day.</p>
     <div class="scene-grid">${scenes
       .map((_, i) => {
         const meta = SCENE_META[i];
         const sel = db.scene === i;
         return `<button type="button" class="scene-card ${sel ? 'selected' : ''}" onclick="pickSceneFromModal(${i})">
           <div class="scene-thumb-wrap">${scenePreviewSvg(i)}${sel ? `<span class="scene-check">${navIcon('Check', 14)}</span>` : ''}</div>
           <div class="scene-card-meta"><strong>${esc(meta.name)}</strong><span>${esc(meta.desc)}</span></div>
         </button>`;
       })
       .join('')}</div>
     <div class="light-seg">${lightNames
       .map(
         (lbl, i) =>
           `<button type="button" class="${db.light === i ? 'selected' : ''}" onclick="setLight(${i});openScenePicker()">${navIcon(lightIcons[i], 18)}<span>${esc(lbl)}</span></button>`
       )
       .join('')}</div>
     <div class="row">
       ${btn(db.dark ? 'Switch to light mode' : 'Switch to dark mode', 'toggleDark();openScenePicker()', 'mini')}
       ${btn('More themes', 'openAppearanceSettings()', 'primary mini')}
     </div>`,
    true
  );
}

function openAppearanceSettings() {
  closePop();
  settingsTab = 'Appearance';
  go('Customize');
}

function setLaunch(checked) {
  db.launch = Boolean(checked);
  save();
}

function setDayField(fieldName, value) {
  if (!day) return;
  if (fieldName === 'energy') {
    day.energy = Math.max(0, Math.min(100, Number(value) || 0));
  } else if (['memory', 'grateful', 'affirm'].includes(fieldName)) {
    day[fieldName] = String(value ?? '');
  } else {
    return;
  }
  save();
}

function weekstrip() {
  const days = week(date);
  const t = today();
  const slideCls = weekSlideDir === 'next' ? ' week-slide-next' : weekSlideDir === 'prev' ? ' week-slide-prev' : '';
  weekSlideDir = '';
  const dateLabel = fmt(date, { month: 'short', day: 'numeric', year: 'numeric' });
  const isToday = date === t;

  return `<div class="week-bar" aria-label="Date navigation">
    <div class="week-bar-head">
      <div class="week-jump-group">
        <label class="week-jump-btn" title="Choose any date">
          ${navIcon('Month', 15)}
          <span>${esc(dateLabel)}</span>
          <span class="week-jump-caret" aria-hidden="true">${navIcon('ChevronRight', 13)}</span>
          <input type="date" class="week-date-native" value="${esc(date)}" min="1000-01-01" max="9999-12-31" aria-label="Choose any date" onclick="try{this.showPicker?.()}catch{}" onchange="if(value&&validity.valid)goCurrentView(value,true)">
        </label>
        ${!isToday ? `<button type="button" class="week-today-btn" onclick="jumpToTodayDate()" title="Back to today">Today</button>` : ''}
      </div>
      <div class="week-arrows" role="group" aria-label="Switch weeks">
        <button type="button" class="week-nav-btn" onclick="shiftWeek(-7)" title="Previous week" aria-label="Previous week">${navIcon('ChevronLeft', 15)}</button>
        <button type="button" class="week-nav-btn" onclick="shiftWeek(7)" title="Next week" aria-label="Next week">${navIcon('ChevronRight', 15)}</button>
      </div>
    </div>
    <div id="weekSwipeRow" class="week${slideCls}">
      ${days
        .map((k) => {
          const isSelected = k === date;
          const isCurrentDay = k === t;
          const cls = [isSelected ? 'primary' : 'plain', isCurrentDay ? 'is-today' : ''].filter(Boolean).join(' ');
          return `<button type="button" class="${cls}" aria-pressed="${isSelected}" onclick="goCurrentView('${k}',true)"><span>${esc(fmt(k, { weekday: 'short' }))}</span><strong>${+k.slice(-2)}</strong></button>`;
        })
        .join('')}
    </div>
  </div>`;
}

function attachHorizontalSwipe(el, { moveEl = el, minDistance = 44, maxDrag = 34, ratio = 1.3, ignoreSelector = '', onSwipe }) {
  if (!el || typeof onSwipe !== 'function') return;
  let tracking = false;
  let lockedHorizontal = false;
  let startX = 0;
  let startY = 0;
  let lastDx = 0;

  const resetVisual = () => {
    if (!moveEl) return;
    moveEl.style.transition = '';
    moveEl.style.transform = '';
    moveEl.style.opacity = '';
  };

  el.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length !== 1) return;
      if (ignoreSelector && e.target?.closest?.(ignoreSelector)) return;
      tracking = true;
      lockedHorizontal = false;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      lastDx = 0;
      if (moveEl) moveEl.style.transition = 'none';
    },
    { passive: true }
  );

  el.addEventListener(
    'touchmove',
    (e) => {
      if (!tracking || e.touches.length !== 1) return;
      const dx = e.touches[0].clientX - startX;
      const dy = e.touches[0].clientY - startY;
      lastDx = dx;

      if (!lockedHorizontal) {
        if (Math.abs(dy) > 14 && Math.abs(dy) >= Math.abs(dx)) {
          tracking = false;
          resetVisual();
          return;
        }
        if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          lockedHorizontal = true;
        }
      }

      if (lockedHorizontal && moveEl) {
        const clamped = Math.max(-maxDrag, Math.min(maxDrag, dx * 0.42));
        moveEl.style.transform = `translate3d(${clamped}px,0,0)`;
        moveEl.style.opacity = String(Math.max(0.76, 1 - Math.abs(clamped) / 160));
      }
    },
    { passive: true }
  );

  const finish = (e) => {
    if (!tracking) return;
    tracking = false;
    const touch = e.changedTouches?.[0];
    const dx = touch ? touch.clientX - startX : lastDx;
    const dy = touch ? touch.clientY - startY : 0;
    resetVisual();

    if (Math.abs(dx) >= minDistance && Math.abs(dx) > Math.abs(dy) * ratio) {
      suppressDateSwipeClickUntil = Date.now() + 360;
      onSwipe(dx < 0 ? 1 : -1);
    }
    lockedHorizontal = false;
  };

  el.addEventListener('touchend', finish, { passive: true });
  el.addEventListener(
    'touchcancel',
    () => {
      tracking = false;
      lockedHorizontal = false;
      resetVisual();
    },
    { passive: true }
  );
}

function bindDateSwipeHandlers() {
  const weekRow = $('weekSwipeRow');
  if (weekRow) {
    weekRow.addEventListener(
      'click',
      (ev) => {
        if (Date.now() < suppressDateSwipeClickUntil) {
          ev.preventDefault();
          ev.stopPropagation();
        }
      },
      true
    );
    attachHorizontalSwipe(weekRow, {
      moveEl: weekRow,
      minDistance: 44,
      maxDrag: 32,
      ratio: 1.25,
      onSwipe: (dir) => shiftWeek(dir * 7),
    });
  }

  if (view === 'Today') {
    const heroSection = document.querySelector('.hero-wrap > section');
    if (heroSection) {
      attachHorizontalSwipe(heroSection, {
        moveEl: $('sky'),
        minDistance: 52,
        maxDrag: 28,
        ratio: 1.35,
        ignoreSelector: 'button, input, select, a, .hero-dock',
        onSwipe: (dir) => shiftWeek(dir),
      });
    }
  }
}

// ============================================================================
// Render shell
// ============================================================================
function render() {
  cancelAnimationFrame(frame);
  if (artObserver) {
    artObserver.disconnect();
    artObserver = null;
  }
  theme();

  const isPublic = PUBLIC_VIEWS.has(view);
  document.body.classList.toggle('public-mode', isPublic);
  document.body.classList.toggle('rail-collapsed', !isPublic && railCollapsed);
  document.body.classList.toggle('view-today', !isPublic && view === 'Today');
  const activeNbItem = activeNotebookId ? byId(activeNotebookId) : null;
  document.body.classList.toggle(
    'reading-notebook',
    !isPublic && isNotebookReaderView(view) && Boolean(activeNbItem && isNotebookCoverItem(activeNbItem))
  );

  if (isPublic) {
    $('side').innerHTML = '';
    $('topbar').innerHTML = '';
    const bn = $('bottomNav');
    if (bn) bn.innerHTML = '';
    closeDrawer();
    $('page').innerHTML = renderPublicPage();
    if ($('art')) startArt();
    bindPublicHandlers();
    return;
  }

  day = db.days[date] ??= emptyDay();

  $('side').innerHTML =
    `<div class="rail-head">
      <div class="brand-lockup" onclick="go('Index')" title="Daynoura" aria-label="Daynoura home">
        <b class="logo"><span class="logo-text">Daynoura </span><span class="logo-spark">✧</span></b>
        <div class="brand-slogan">Light for your daily rhythm.</div>
      </div>
      <button type="button" id="railToggleBtn" class="rail-toggle" onclick="toggleRail()" title="${railCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}" aria-label="${railCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}">${navIcon(railCollapsed ? 'Expand' : 'Collapse', 16)}</button>
    </div>` +
    `<button type="button" class="rail-search" onclick="findAll()" title="Search"><span class="nav-ico">${navIcon('Search', 17)}</span><span class="nav-lbl">Search</span></button>` +
    Object.entries(groups)
      .map(
        ([g, a]) =>
          `<small>${esc(g)}</small>` +
          a
            .map((v) =>
              `<button type="button" class="${v === view ? 'active' : ''}" onclick="${v === 'Notes' ? 'activeNotebookId=\'\';notebookSettingsOpen=false;' : ''}go('${v}'${v === 'Today' ? ',today()' : ''})" title="${esc(v)}"><span class="nav-ico">${navIcon(v, 18)}</span><span class="nav-lbl">${esc(v)}</span></button>`
            )
            .join('')
      )
      .join('') +
    (currentUser
      ? `<small>Session</small><button type="button" onclick="doLogout()" title="Log out"><span class="nav-ico">${navIcon('Logout', 18)}</span><span class="nav-lbl">Log out</span></button>`
      : offlineAccount
        ? `<small>Offline account</small><button type="button" onclick="go('Login')" title="Sign in to sync"><span class="nav-ico">${navIcon('Login', 18)}</span><span class="nav-lbl">Sign in to sync</span></button>`
        : `<small>Cloud sync</small><button type="button" onclick="go('Login')" title="Sign in"><span class="nav-ico">${navIcon('Login', 18)}</span><span class="nav-lbl">Sign in</span></button>`);

  const syncText = formatSyncLabel(syncState);
  const syncClass = syncStatusClass(syncText);

  const isNotebookSection = view === 'Notes' || view === 'Notebook';
  const isTrashView = view === 'Trash';
  const topTitle = view === 'Today' && date !== today() ? 'Day view' : isNotebookSection ? 'Notebook' : isTrashView ? 'Recently Deleted' : view;

  $('topbar').innerHTML = `
    <div class="flex" style="flex-wrap:nowrap">
      <button type="button" id="menu" class="icon-btn" onclick="toggleDrawer()" aria-label="Open menu">${navIcon('Menu', 18)}</button>
      <h2>${esc(topTitle)}</h2>
    </div>
    ${
      isNotebookSection || isTrashView
        ? ''
        : `<div class="date-nav">
            <button type="button" onclick="shift(-1)" aria-label="Previous day">${navIcon('ChevronLeft', 16)}</button>
            <input aria-label="Date" type="date" value="${esc(date)}" min="1000-01-01" max="9999-12-31" onchange="if(value&&validity.valid)goCurrentView(value)">
            <button type="button" onclick="shift(1)" aria-label="Next day">${navIcon('ChevronRight', 16)}</button>
            <button type="button" class="today-chip" onclick="go('Today',today())">Today</button>
          </div>`
    }
    <div class="top-actions">
      <button type="button" id="syncPill" class="${esc(syncClass)}" onclick="go('Account')" title="View sync status & account">${esc(syncText)}</button>
      <button type="button" class="icon-btn" onclick="toggleDark()" title="${db.dark ? 'Switch to light mode' : 'Switch to dark mode'}" aria-label="Toggle light and dark mode">${navIcon(db.dark ? 'Sun' : 'Moon', 17)}</button>
      <button type="button" class="icon-btn" onclick="setSettingsTab('Appearance');go('Customize')" title="Appearance & settings" aria-label="Appearance and settings">${navIcon('Palette', 17)}</button>
      <button type="button" id="desktopNewBtn" class="primary" onclick="quick()">${navIcon('Plus', 16)} New</button>
    </div>`;

  const bn = $('bottomNav');
  if (bn) {
    const isCal = ['Week', 'Month', 'Year', 'Daily plan'].includes(view);
    const isLib = ['Library', 'Journal', 'Notes', 'Notebook'].includes(view);
    const isSleep = view === 'Sleep';
    bn.innerHTML = `
      <button type="button" class="${view === 'Today' ? 'bnav-active' : ''}" onclick="go('Today',today())">${navIcon('Today', 20)}<span>Today</span></button>
      <button type="button" class="${isCal ? 'bnav-active' : ''}" onclick="go('Week')">${navIcon('Week', 20)}<span>Calendar</span></button>
      <div class="bnav-center">
        <button type="button" class="bnav-fab" onclick="quick()" aria-label="Add new entry">${navIcon('Plus', 19)}</button>
        <button type="button" class="bnav-more-under" onclick="toggleDrawer()" aria-label="More pages"><span>More</span></button>
      </div>
      <button type="button" class="${isLib ? 'bnav-active' : ''}" onclick="go('Library')">${navIcon('Library', 20)}<span>Library</span></button>
      <button type="button" class="${isSleep ? 'bnav-active' : ''}" onclick="go('Sleep')">${navIcon('Sleep', 20)}<span>Sleep</span></button>`;
  }

  $('page').innerHTML = pages();
  if ($('art')) startArt();
  if ($('arc')) sleepControl();
  if (view === 'Account') bindAccountHandlers();
  if (isNotebookReaderView(view) && activeNotebookId && $('nbReaderWrap')) bindNotebookReaderInteractions();
  bindDateSwipeHandlers();
  tick();
}

function toggleDark() {
  db.dark = !db.dark;
  markThemeChosen(currentUser?.id || null);
  commit();
}

document.addEventListener(
  'click',
  (e) => {
    if (e.target?.id === 'sideBackdrop') {
      closeDrawer();
      return;
    }
    if (!e.target.closest('aside,#menu,#bottomNav')) closeDrawer();
  },
  true
);

// ============================================================================
// Public Landing & Auth Views
// ============================================================================
function renderPublicPage() {
  if (view === 'Landing') return landingPage();
  if (view === 'Login') return loginPage();
  if (view === 'Signup') return signupPage();
  if (view === 'VerifyEmail') return verifyEmailPage();
  if (view === 'ForgotPassword') return forgotPasswordPage();
  if (view === 'ResetPassword') return resetPasswordPage();
  if (view === 'Setup') return setupPage();
  return landingPage();
}

function configNoticeBanner() {
  if (supabaseConfigError) {
    return `<div class="notice err">${esc(supabaseConfigError)}</div>`;
  }
  return '';
}

function landingPage() {
  return `
    <div class="landing-wrap">
      <div class="landing-nav">
        <b class="logo" style="padding:0">Daynoura ✧</b>
        <div class="flex">
          ${btn(db.dark ? '☼ Light' : '☾ Dark', 'toggleDark()', 'mini')}
          ${btn('Log in', "go('Login')", 'mini')}
          ${btn('Create account', "go('Signup')", 'primary mini')}
        </div>
      </div>

      ${configNoticeBanner()}

      <section class="landing-hero">
        <canvas id="art"></canvas>
        <div id="sky">
          <h1>Daynoura</h1>
          <p class="hero-slogan">Light for your daily rhythm.</p>
          <p class="hero-desc">Track habits, water, sleep, medicine, journal notes, goals, and reading in one calm place.</p>
          <div class="flex landing-actions">
            ${btn('Create free account', "go('Signup')", 'primary')}
            ${btn('Log in', "go('Login')")}
            ${btn('Continue offline', 'enterGuestMode()')}
          </div>
        </div>
        <div hidden id="hint"></div>
      </section>

      <div class="three" style="margin-top:20px">
        <article>
          <span class="feature-icon">✦</span>
          <h3>Living scenes</h3>
          <p class="dim">Five animated landscapes — Christmas village, Night sky, Meadow, Coral reef, and Koi pond — lighting up as you complete your habits.</p>
        </article>
        <article>
          <span class="feature-icon">◌</span>
          <h3>Always ready</h3>
          <p class="dim">Your entries save on your device and sync when you are signed in.</p>
        </article>
        <article>
          <span class="feature-icon">♡</span>
          <h3>Private by design</h3>
          <p class="dim">Your planner stays private to your account. Export or delete your data anytime.</p>
        </article>
      </div>

      <div class="footer-links">
        <span>Daynoura · Light for your daily rhythm.</span>
        <div class="flex">
          ${btn('Privacy Policy', 'openPrivacy()', 'plain mini')}
          ${btn('Terms of Service', 'openTerms()', 'plain mini')}
        </div>
      </div>
    </div>`;
}

function authAlerts() {
  let out = configNoticeBanner();
  if (authError) out += `<div class="notice err" role="alert">${esc(authError)}</div>`;
  if (authNotice) out += `<div class="notice ok" role="status">${esc(authNotice)}</div>`;
  return out;
}

function loginPage() {
  return `
    <div class="auth-wrap">
      <div class="row" style="margin-bottom:14px">
        <div class="brand-lockup" onclick="go('Landing')"><b class="logo">Daynoura ✧</b><div class="brand-slogan">Light for your daily rhythm.</div></div>
        ${btn('← Back', "go('Landing')", 'mini')}
      </div>
      <article>
        <h2>Log in</h2>
        <p class="dim">Access your private planner across devices.</p>
        ${authAlerts()}
        <form id="loginForm">
          ${field('email', 'Email', authDraftEmail, 'email', 'required autocomplete="email" maxlength="254"')}
          ${field('password', 'Password', '', 'password', 'required autocomplete="current-password"')}
          <button type="submit" class="primary" style="width:100%" ${authBusy || !isSupabaseConfigured ? 'disabled' : ''}>${authBusy ? `${dawnBtnSpinner}Signing in…` : 'Log in'}</button>
        </form>
        <div class="row" style="margin-top:14px">
          ${btn('Forgot password?', "navAuth('ForgotPassword')", 'plain mini')}
          ${btn('Create account', "navAuth('Signup')", 'plain mini')}
        </div>
        <div class="center" style="margin-top:14px">${btn('Use without an account', 'enterGuestMode()', 'plain mini')}</div>
      </article>
      <div class="footer-links">
        ${btn('Privacy Policy', 'openPrivacy()', 'plain mini')}
        ${btn('Terms of Service', 'openTerms()', 'plain mini')}
      </div>
    </div>`;
}

function signupPage() {
  return `
    <div class="auth-wrap">
      <div class="row" style="margin-bottom:14px">
        <div class="brand-lockup" onclick="go('Landing')"><b class="logo">Daynoura ✧</b><div class="brand-slogan">Light for your daily rhythm.</div></div>
        ${btn('← Back', "go('Landing')", 'mini')}
      </div>
      <article>
        <h2>Create your account</h2>
        <p class="dim">Your planner data is private to your account only.</p>
        ${authAlerts()}
        <form id="signupForm">
          ${field('displayName', 'Display name (optional)', authDraftName, 'text', 'maxlength="64" autocomplete="name"')}
          ${field('email', 'Email', authDraftEmail, 'email', 'required autocomplete="email" maxlength="254"')}
          ${field('password', 'Password (min 10 chars, upper, lower, number)', '', 'password', 'required minlength="10" autocomplete="new-password"')}
          ${field('confirm', 'Confirm password', '', 'password', 'required minlength="10" autocomplete="new-password"')}
          <button type="submit" class="primary" style="width:100%" ${authBusy || !isSupabaseConfigured ? 'disabled' : ''}>${authBusy ? `${dawnBtnSpinner}Creating account…` : 'Create account'}</button>
        </form>
        <div class="row" style="margin-top:14px">
          <small>Already have an account?</small>
          ${btn('Log in', "navAuth('Login')", 'plain mini')}
        </div>
      </article>
      <div class="footer-links">
        ${btn('Privacy Policy', 'openPrivacy()', 'plain mini')}
        ${btn('Terms of Service', 'openTerms()', 'plain mini')}
      </div>
    </div>`;
}

function verifyEmailPage() {
  return `
    <div class="auth-wrap">
      <article>
        <h2>Verify your email</h2>
        <p>We sent a confirmation link to <strong>${esc(pendingVerifyEmail || 'your email address')}</strong>. Open the link to activate your account, then return to log in.</p>
        ${authAlerts()}
        <div class="flex" style="margin-top:16px">
          ${btn('Resend email', 'doResendVerification()', '')}
          ${btn('Back to log in', "navAuth('Login')", 'primary')}
        </div>
      </article>
    </div>`;
}

function forgotPasswordPage() {
  return `
    <div class="auth-wrap">
      <div class="row" style="margin-bottom:14px">
        <div class="brand-lockup" onclick="go('Landing')"><b class="logo">Daynoura ✧</b><div class="brand-slogan">Light for your daily rhythm.</div></div>
        ${btn('← Back', "go('Login')", 'mini')}
      </div>
      <article>
        <h2>Forgot password</h2>
        <p class="dim">Enter your email and we will send a password reset link if an account exists.</p>
        ${authAlerts()}
        <form id="forgotForm">
          ${field('email', 'Email', '', 'email', 'required autocomplete="email" maxlength="254"')}
          <button type="submit" class="primary" style="width:100%" ${authBusy || !isSupabaseConfigured ? 'disabled' : ''}>Send reset link</button>
        </form>
      </article>
    </div>`;
}

function resetPasswordPage() {
  return `
    <div class="auth-wrap">
      <article>
        <h2>Set a new password</h2>
        <p class="dim">Choose a strong new password for your Daynoura account.</p>
        ${authAlerts()}
        <form id="resetForm">
          ${field('password', 'New password (min 10 chars, upper, lower, number)', '', 'password', 'required minlength="10" autocomplete="new-password"')}
          ${field('confirm', 'Confirm new password', '', 'password', 'required minlength="10" autocomplete="new-password"')}
          <button type="submit" class="primary" style="width:100%" ${authBusy ? 'disabled' : ''}>Update password</button>
        </form>
      </article>
    </div>`;
}

function bindPublicHandlers() {
  const loginForm = $('loginForm');
  if (loginForm) {
    loginForm.onsubmit = async (e) => {
      e.preventDefault();
      authError = '';
      authNotice = '';
      const a = Object.fromEntries(new FormData(e.target));
      authDraftEmail = String(a.email || '').trim();
      authBusy = true;
      render();
      try {
        const res = await signInWithEmail(a.email, a.password);
        if (!res.ok) {
          authError = res.error;
          return;
        }
        await handleAuthenticatedSession(res.session);
      } catch {
        authError = 'Could not sign in right now. Please try again.';
      } finally {
        authBusy = false;
        if (PUBLIC_VIEWS.has(view)) render();
      }
    };
  }

  const signupForm = $('signupForm');
  if (signupForm) {
    signupForm.onsubmit = async (e) => {
      e.preventDefault();
      authError = '';
      authNotice = '';
      const a = Object.fromEntries(new FormData(e.target));
      authDraftName = String(a.displayName || '');
      authDraftEmail = String(a.email || '').trim();
      if (a.password !== a.confirm) {
        authError = 'Passwords do not match.';
        render();
        return;
      }
      const pwErr = validatePassword(a.password);
      if (pwErr) {
        authError = pwErr;
        render();
        return;
      }
      authBusy = true;
      render();
      try {
        const res = await signUpWithEmail(a.email, a.password, a.displayName);
        if (!res.ok) {
          authError = res.error;
          return;
        }
        pendingVerifyEmail = authDraftEmail.toLowerCase();
        if (res.needsVerification) {
          authNotice = 'If this email can be registered, a verification link has been sent.';
          view = 'VerifyEmail';
        } else {
          const s = await getCurrentSession();
          if (s) {
            await setMeta(`needsSetup:${s.user.id}`, '1');
            if (authDraftName.trim()) await setMeta(`pendingName:${s.user.id}`, authDraftName.trim().slice(0, 64));
            await handleAuthenticatedSession(s);
          }
        }
      } catch {
        authError = 'Could not create your account right now. Please try again.';
      } finally {
        authBusy = false;
        if (PUBLIC_VIEWS.has(view)) render();
      }
    };
  }

  const forgotForm = $('forgotForm');
  if (forgotForm) {
    forgotForm.onsubmit = async (e) => {
      e.preventDefault();
      authError = '';
      authNotice = '';
      const a = Object.fromEntries(new FormData(e.target));
      authBusy = true;
      render();
      const res = await requestPasswordReset(a.email);
      authBusy = false;
      if (res.ok) authNotice = res.message;
      else authError = res.error;
      render();
    };
  }

  const resetForm = $('resetForm');
  if (resetForm) {
    resetForm.onsubmit = async (e) => {
      e.preventDefault();
      authError = '';
      authNotice = '';
      const a = Object.fromEntries(new FormData(e.target));
      if (a.password !== a.confirm) {
        authError = 'Passwords do not match.';
        render();
        return;
      }
      authBusy = true;
      render();
      const res = await updatePassword(a.password);
      authBusy = false;
      if (!res.ok) {
        authError = res.error;
        render();
        return;
      }
      recoveryMode = false;
      authNotice = 'Your password has been updated.';
      toast('Password updated');
      const s = await getCurrentSession();
      if (s) await handleAuthenticatedSession(s);
      else go('Login');
    };
  }
}

async function doResendVerification() {
  if (!pendingVerifyEmail) {
    authError = 'Return to signup or login to enter your email.';
    render();
    return;
  }
  const res = await resendVerificationEmail(pendingVerifyEmail);
  if (res.ok) authNotice = 'Verification email sent.';
  else authError = res.error;
  render();
}

async function enterGuestMode() {
  guestMode = true;
  offlineAccount = null;
  currentUser = null;
  currentSession = null;
  setGuestModePref(true);
  const cached = await loadLocalState('guest');
  const legacy = readLegacyLocalData();
  if (legacy) db = legacy;
  else if (cached?.data && validatePlannerData(cached.data)) db = cached.data;
  else db = createDefaultPlannerState();
  applyDefaultCocoaLightIfUnset(db, hasBrowserThemeChosen());
  runTrashAutoPurge(false);
  view = db.launch ? 'Index' : 'Today';
  render();
}

async function enterOfflineAccountMode(accountMeta, requestedShortcut = '') {
  if (!accountMeta?.id) return;
  offlineAccount = accountMeta;
  currentUser = null;
  currentSession = null;
  userProfile = null;
  guestMode = false;
  const scope = `user:${accountMeta.id}`;
  const cached = await loadLocalState(scope);
  db = cached?.data && validatePlannerData(cached.data) ? cached.data : createDefaultPlannerState();
  if (!String(db.name || '').trim() && accountMeta.displayName) {
    db.name = String(accountMeta.displayName).slice(0, 64);
  }
  const userMetaChosen = (await getMeta(`themeChosen:${accountMeta.id}`)) === '1';
  applyDefaultCocoaLightIfUnset(db, hasBrowserThemeChosen() || userMetaChosen);
  lastSyncAt = await getMeta(`lastSync:${scope}`);
  await refreshPendingCount(scope);
  syncState = { ...syncState, status: isOnline() ? 'Saved locally' : 'Offline' };
  runTrashAutoPurge(true);
  view = requestedShortcut && !PUBLIC_VIEWS.has(requestedShortcut)
    ? requestedShortcut
    : (db.launch ? 'Index' : 'Today');
  render();
  warn('');
}

async function handleAuthenticatedSession(session) {
  currentSession = session;
  currentUser = session?.user || null;
  offlineAccount = null;
  guestMode = false;
  setGuestModePref(false);
  if (!currentUser) return;

  saveLastAccountMeta(currentUser, db.name || '');

  const scope = `user:${currentUser.id}`;
  const localRec = await loadLocalState(scope);
  let baseState = localRec?.data && validatePlannerData(localRec.data) ? localRec.data : createDefaultPlannerState();
  let hasRemoteData = false;
  let remoteSettings = null;
  let keptOfflineChanges = false;

  if (splashDismissed && $('page')) {
    $('page').innerHTML = dawnLoaderHtml();
  }

  try {
    userProfile = await fetchOwnProfile(currentUser.id);
    saveLastAccountMeta(currentUser, userProfile?.display_name || baseState.name || '');
    if (isOnline()) {
      // Flush pending offline writes BEFORE pulling remote state so offline edits are never overwritten.
      const pendingBeforePull = await getQueueForScope(scope);
      if (pendingBeforePull.length > 0 && localRec?.data && validatePlannerData(localRec.data)) {
        await flushSyncQueue(scope, currentUser.id, () => baseState);
      }
      const pendingAfterFlush = await getQueueForScope(scope);
      if (pendingAfterFlush.length === 0) {
        const pulled = await pullFullStateFromSupabase(currentUser.id, baseState, localRec?.updatedAt || null);
        hasRemoteData = Boolean(pulled.hasRemoteData);
        remoteSettings = pulled.remoteSettings || null;
        if (pulled.state && validatePlannerData(pulled.state)) {
          baseState = pulled.state;
          await saveLocalState(scope, baseState, pulled.remoteUpdatedAt || new Date().toISOString());
        }
      } else {
        keptOfflineChanges = true;
      }
      await refreshPendingCount(scope);
    }
  } catch {
    warn('');
  }

  db = baseState;
  const userMetaChosen = (await getMeta(`themeChosen:${currentUser.id}`)) === '1';
  const chosen = hasBrowserThemeChosen() || userMetaChosen;
  applyDefaultCocoaLightIfUnset(db, chosen, remoteSettings);
  if (db.theme !== 11 || db.dark !== true) {
    if (
      remoteSettings &&
      ((Number.isInteger(remoteSettings.theme) && remoteSettings.theme !== 11) ||
        (typeof remoteSettings.dark_mode === 'boolean' && remoteSettings.dark_mode !== true))
    ) {
      markThemeChosen(currentUser.id);
    }
  }

  const pendingName = await getMeta(`pendingName:${currentUser.id}`);
  if (!String(db.name || '').trim()) {
    const resolvedName = pendingName || greetingName();
    if (resolvedName) db.name = String(resolvedName).slice(0, 64);
  }
  saveLastAccountMeta(currentUser, userProfile?.display_name || db.name || '');
  lastSyncAt = await getMeta(`lastSync:${scope}`);

  if (keptOfflineChanges) {
    toast('Offline edits kept locally until sync succeeds');
  }

  if (recoveryMode) {
    view = 'ResetPassword';
    render();
    return;
  }

  const needsSetupFlag = (await getMeta(`needsSetup:${currentUser.id}`)) === '1';
  const setupDoneFlag = (await getMeta(`setupDone:${currentUser.id}`)) === '1';
  const isBrandNewAccount = !hasRemoteData && !localRec?.data && !setupDoneFlag;

  if (needsSetupFlag || isBrandNewAccount) {
    setupIsFirstRun = true;
    setup(0);
    return;
  }

  runTrashAutoPurge(true);
  view = db.launch ? 'Index' : 'Today';
  render();

  // Check if local GlowPlanner.v2 data exists and hasn't been offered for migration yet
  await maybePromptMigration(currentUser.id);
}

async function doLogout() {
  const confirmed = await askConfirm('Log out', 'Are you sure you want to log out of your Daynoura account?', 'Log out');
  if (!confirmed) return;
  if (currentUser && isOnline()) {
    try {
      await signOutAccount();
    } catch {
      // Proceed with local sign-out even if network call fails
    }
  }
  currentSession = null;
  currentUser = null;
  offlineAccount = null;
  userProfile = null;
  guestMode = false;
  clearLastAccountMeta();
  setGuestModePref(false);
  db = createDefaultPlannerState();
  day = null;
  lastSyncAt = null;
  authNotice = '';
  authError = '';
  warn('');
  view = 'Landing';
  render();
  toast('Logged out');
}

// ============================================================================
// Migration Flow (GlowPlanner.v2 -> Supabase account, idempotent)
// ============================================================================
async function maybePromptMigration(userId) {
  if (migrationPromptOpen) return;
  const legacy = readLegacyLocalData();
  if (!hasMeaningfulPlannerData(legacy)) return;
  const status = await getMeta(`migrated:${userId}`);
  if (status === 'imported' || status === 'skipped') return;

  migrationPromptOpen = true;
  popup(
    'Import local planner data?',
    `<p>We found existing planner entries saved on this device.</p>
     <div class="flex" style="margin-top:16px;justify-content:flex-end">
       <button type="button" id="migSkip">Skip</button>
       <button type="button" id="migExport">Export first</button>
       <button type="button" id="migImport" class="primary">Import into account</button>
     </div>`
  );

  $('migSkip').onclick = async () => {
    await setMeta(`migrated:${userId}`, 'skipped');
    migrationPromptOpen = false;
    closePop();
  };
  $('migExport').onclick = () => {
    downloadJson(legacy, `Daynoura-Local-Before-Import-${today()}.json`);
    toast('Local backup exported');
  };
  $('migImport').onclick = async () => {
    const btnEl = $('migImport');
    btnEl.disabled = true;
    btnEl.textContent = 'Importing…';
    try {
      const merged = mergeLocalIntoCurrent(db, legacy);
      db = merged;
      await saveLocalState(`user:${userId}`, db);
      await pushFullStateToSupabase(db, userId);
      await setMeta(`migrated:${userId}`, 'imported');
      await setMeta(`lastSync:user:${userId}`, new Date().toISOString());
      lastSyncAt = new Date().toISOString();
      migrationPromptOpen = false;
      closePop();
      render();
      toast('Local data imported safely');
    } catch {
      btnEl.disabled = false;
      btnEl.textContent = 'Import into account';
      toast('Import failed — please try again online');
    }
  };
  $('modal').onclose = () => {
    migrationPromptOpen = false;
  };
}

function mergeLocalIntoCurrent(current, legacy) {
  const out = structuredClone(current);
  if (!out.name && legacy.name) out.name = legacy.name;

  const habitMap = new Map(out.habits.map((h) => [h.id, h]));
  for (const h of legacy.habits || []) {
    if (!habitMap.has(h.id)) habitMap.set(h.id, h);
  }
  out.habits = Array.from(habitMap.values());

  const itemMap = new Map(out.items.map((x) => [x.id, x]));
  for (const x of legacy.items || []) {
    if (!itemMap.has(x.id)) itemMap.set(x.id, x);
  }
  out.items = Array.from(itemMap.values());

  for (const [k, ld] of Object.entries(legacy.days || {})) {
    const existing = out.days[k] || emptyDay();
    out.days[k] = {
      ...existing,
      ...ld,
      done: { ...(existing.done || {}), ...(ld.done || {}) },
      care: Array.from(new Set([...(existing.care || []), ...(ld.care || [])])),
      water: Math.max(existing.water || 0, ld.water || 0),
      sleep: existing.sleep ?? ld.sleep ?? null,
      note: existing.note || ld.note || '',
      memory: existing.memory || ld.memory || '',
      grateful: existing.grateful || ld.grateful || '',
    };
  }

  for (const [wk, r] of Object.entries(legacy.reviews || {})) {
    out.reviews[wk] = { ...(r || {}), ...(out.reviews[wk] || {}) };
  }
  return out;
}

// ============================================================================
// Account Settings, Export, Deletion, Legal Modals
// ============================================================================
function accountPage() {
  const email = currentUser?.email || '';
  const tz = userProfile?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const displayName = userProfile?.display_name || db.name || String(currentUser?.user_metadata?.display_name || '').trim().slice(0, 64);
  const syncText = `${formatSyncLabel(syncState)}${syncState.pendingCount ? ` (${syncState.pendingCount} pending)` : ''}`;

  if (!currentUser && offlineAccount) {
    const offlineEmail = offlineAccount.email || '';
    const offlineName = offlineAccount.displayName || db.name || '';
    return `
      <div class="two">
        <article>
          ${title('Offline account')}
          <p><small>Saved account on this device</small><br><strong>${esc(offlineEmail || offlineName || 'Signed-in account')}</strong></p>
          <p class="dim">${isOnline()
            ? 'Your session needs to reconnect before syncing changes to the cloud.'
            : 'You are currently offline. Your changes are saved safely on this device and will sync when you reconnect.'}</p>
          <div class="flex" style="margin-top:12px">
            ${btn('Sign in to sync', "go('Login')", 'primary')}
            ${btn('Export backup', 'backup()')}
            ${btn('Log out', 'doLogout()')}
          </div>
        </article>
        <article>
          ${title('Sync')}
          <p><strong id="accountSyncText">${esc(syncText)}</strong></p>
          ${lastSyncAt ? `<small>Last synced: ${esc(new Date(lastSyncAt).toLocaleString())}</small>` : ''}
          <div class="flex" style="margin-top:12px">
            ${btn('View conflicts', 'openConflicts()')}
            ${btn('Privacy Policy', 'openPrivacy()', 'mini')}
            ${btn('Terms of Service', 'openTerms()', 'mini')}
          </div>
        </article>
      </div>`;
  }

  if (!currentUser) {
    return `
      <div class="two">
        <article>
          ${title('Account')}
          <p class="dim">You are using Daynoura on this device.</p>
          <div class="flex" style="margin-top:12px">
            ${btn('Create account', "go('Signup')", 'primary')}
            ${btn('Log in', "go('Login')")}
            ${btn('Export backup', 'backup()')}
          </div>
        </article>
        <article>
          ${title('Legal')}
          <div class="flex">
            ${btn('Privacy Policy', 'openPrivacy()', 'mini')}
            ${btn('Terms of Service', 'openTerms()', 'mini')}
          </div>
        </article>
      </div>`;
  }

  return `
    <div class="two">
      <article>
        ${title('Profile')}
        <p><small>Signed in as</small><br><strong>${esc(email)}</strong></p>
        <form id="profileForm">
          ${field('displayName', 'Display name', displayName, 'text', 'maxlength="64"')}
          ${field('timezone', 'Timezone', tz, 'text', 'maxlength="64"')}
          <div class="row">
            <button type="submit" class="primary">Save profile</button>
            ${btn('Log out', 'doLogout()')}
          </div>
        </form>
      </article>

      <article>
        ${title('Sync')}
        <p><strong id="accountSyncText">${esc(syncText)}</strong></p>
        ${lastSyncAt ? `<small>Last synced: ${esc(new Date(lastSyncAt).toLocaleString())}</small>` : ''}
        ${syncState.lastError ? `<div class="notice err">${esc(syncState.lastError)}</div>` : ''}
        <div class="flex" style="margin-top:12px">
          ${btn('Sync now', 'manualSyncNow()', 'primary')}
          ${btn('View conflicts', 'openConflicts()')}
          ${btn('Import local data', 'manualMigration()')}
        </div>
      </article>

      <article>
        ${title('Change password')}
        <form id="changePwForm">
          ${field('currentPassword', 'Current password', '', 'password', 'required autocomplete="current-password"')}
          ${field('newPassword', 'New password (min 10 chars, upper, lower, number)', '', 'password', 'required minlength="10" autocomplete="new-password"')}
          <button type="submit" class="primary">Update password</button>
        </form>
      </article>

      <article>
        ${title('Data & privacy')}
        <div class="flex" style="margin-top:4px">
          ${btn('Export my data', 'doAccountExport()', 'primary')}
          ${btn('Privacy Policy', 'openPrivacy()', 'mini')}
          ${btn('Terms of Service', 'openTerms()', 'mini')}
        </div>
        <div style="margin-top:18px;padding-top:14px;border-top:var(--line)">
          <h3>Delete account</h3>
          <p class="dim">Permanently removes your planner records and clears your local data.</p>
          ${btn('Delete account…', 'openDeleteAccountModal()', 'danger')}
        </div>
      </article>
    </div>`;
}

function bindAccountHandlers() {
  const pf = $('profileForm');
  if (pf) {
    pf.onsubmit = async (e) => {
      e.preventDefault();
      const a = Object.fromEntries(new FormData(e.target));
      const res = await updateOwnProfile(currentUser.id, { displayName: a.displayName, timezone: a.timezone });
      if (!res.ok) {
        toast(res.error);
        return;
      }
      db.name = String(a.displayName || '').trim().slice(0, 64);
      userProfile = { ...(userProfile || {}), display_name: db.name, timezone: a.timezone };
      save();
      toast('Profile saved');
      render();
    };
  }

  const pwf = $('changePwForm');
  if (pwf) {
    pwf.onsubmit = async (e) => {
      e.preventDefault();
      const a = Object.fromEntries(new FormData(e.target));
      const check = await reauthenticateWithPassword(currentUser.email, a.currentPassword);
      if (!check.ok) {
        toast(check.error);
        return;
      }
      const res = await updatePassword(a.newPassword);
      if (!res.ok) {
        toast(res.error);
        return;
      }
      e.target.reset();
      toast('Password updated');
    };
  }

  const ao = $('analyticsOptIn');
  if (ao) {
    ao.onchange = () => {
      db.analyticsEnabled = ao.checked;
      save();
      toast(ao.checked ? 'Analytics preference saved (none active)' : 'Analytics disabled');
    };
  }
}

async function manualSyncNow() {
  if (!currentUser) return;
  await enqueueSnapshotSync(currentScope(), db, currentUser.id);
  await flushSyncQueue(currentScope(), currentUser.id, () => db);
  lastSyncAt = await getMeta(`lastSync:${currentScope()}`);
  toast(formatSyncLabel(getSyncState()));
  if (view === 'Account') render();
}

async function manualMigration() {
  if (!currentUser) return;
  await setMeta(`migrated:${currentUser.id}`, 'pending');
  const legacy = readLegacyLocalData();
  if (!hasMeaningfulPlannerData(legacy)) {
    toast('No local entries found');
    return;
  }
  await maybePromptMigration(currentUser.id);
}

async function openConflicts() {
  const list = await listConflicts(currentScope());
  if (!list.length) {
    popup('Sync conflicts', '<p class="dim">No conflict snapshots saved. Your local and cloud records are clean.</p>');
    return;
  }
  popup(
    'Saved conflict snapshots',
    list
      .map(
        (c) => `<div class="notice"><strong>Kept: ${esc(c.winner)}</strong><br><small>Local: ${esc(c.localUpdatedAt)} · Cloud: ${esc(c.remoteUpdatedAt)}</small><br><small>${esc(c.note || '')}</small></div>`
      )
      .join('')
  );
}

async function doAccountExport() {
  toast('Preparing export…');
  const data = await exportAccountData(currentUser?.id || null, db);
  downloadJson(data, `Daynoura-Account-Export-${today()}.json`);
  toast('Account export downloaded');
}

function openDeleteAccountModal() {
  popup(
    'Delete account & data',
    `<p>This permanently deletes your habits, journals, water and sleep logs, tasks, goals, dreams, library books, and settings.</p>
     <form id="deleteAccForm">
       ${field('password', 'Confirm your current password', '', 'password', 'required autocomplete="current-password"')}
       ${field('confirmText', 'Type DELETE to confirm', '', 'text', 'required autocomplete="off" placeholder="DELETE"')}
       <div class="row" style="justify-content:flex-end">
         <button type="button" onclick="closePop()">Cancel</button>
         <button type="submit" class="danger">Permanently delete</button>
       </div>
     </form>`
  );

  $('deleteAccForm').onsubmit = async (e) => {
    e.preventDefault();
    const a = Object.fromEntries(new FormData(e.target));
    if (String(a.confirmText || '').trim() !== 'DELETE') {
      toast('Type DELETE exactly to confirm');
      return;
    }
    const reauth = await reauthenticateWithPassword(currentUser.email, a.password);
    if (!reauth.ok) {
      toast(reauth.error);
      return;
    }
    const res = await deleteAccountAndData(currentUser);
    closePop();
    if (!res.ok) {
      showNotice('Deletion failed', res.error);
      return;
    }
    currentUser = null;
    currentSession = null;
    offlineAccount = null;
    userProfile = null;
    guestMode = false;
    clearLastAccountMeta();
    setGuestModePref(false);
    db = createDefaultPlannerState();
    view = 'Landing';
    render();
    showNotice('Account deleted', res.message);
  };
}

function openPrivacy() {
  popup(
    'Privacy Policy',
    `<p>Your entries stay private to you and can be exported or deleted anytime. Daynoura never sells your data or asks for camera, microphone, location, or contacts permissions.</p>
     <div class="flex" style="margin-top:12px">
       <a class="mini" href="/privacy" target="_blank" rel="noopener">Open full Privacy Policy</a>
       <a class="mini" href="/delete-account" target="_blank" rel="noopener">Account deletion guide</a>
     </div>`,
    true
  );
}

function openTerms() {
  popup(
    'Terms of Service',
    `<p>You retain full ownership of all habits, tasks, notes, books, and journal entries you write in Daynoura and may export or delete them anytime.</p>
     <p>Sleep, water, mood, and breathing tools are for everyday personal reflection only and are not medical advice.</p>
     <div class="flex" style="margin-top:12px">
       <a class="mini" href="/terms" target="_blank" rel="noopener">Open full Terms of Service</a>
     </div>`,
    true
  );
}

function downloadJson(obj, filename) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' }));
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// ============================================================================
// Planner CRUD & Widgets (original Glow Planner preserved, XSS-hardened)
// ============================================================================
function quick() {
  popup(
    'Add to planner',
    '<div class="two">' +
      [
        'Tasks',
        'Events',
        'Important dates',
        'Goals',
        'Workouts',
        'Self care',
        'Library',
      ]
        .map((v) => btn(`＋ ${esc(v)}`, `edit('${v}')`))
        .join('') +
      btn('＋ Note', 'openNoteEditor()') +
      btn('＋ Medicine', 'openMedicineEdit()') +
      btn('＋ Habit', 'habitEdit()') +
      '</div>'
  );
}

function edit(rawKind, rawId = '', k = date) {
  const kind = sanitizeItemKind(rawKind);
  if (!kind) return;
  const id = rawId ? safeId(rawId) : '';
  const safeK = safeDate(k) ? k : date;

  const x = (id && byId(id)) || {
    name: '',
    date: safeK,
    time: '',
    note: '',
    value: 0,
    target: kind === 'Library' ? 250 : 100,
    unit: '',
    tag: '',
    rate: 20,
  };
  const book = kind === 'Library';
  const metric = ['Goals', 'Projects', 'Library'].includes(kind);
  const timed = ['Tasks', 'Events', 'Workouts', 'Meals', 'Important dates'].includes(kind);

  form(
    esc(kind),
    field('name', book ? 'Book title' : 'Name', x.name, 'text', 'required maxlength="120"') +
      field('date', metric ? 'Start date' : 'Date', x.date, 'date', 'required min="1000-01-01" max="9999-12-31"') +
      (timed ? field('time', 'Time', x.time, 'time', kind === 'Events' ? 'required' : '') : '') +
      field(
        'tag',
        book
          ? 'Author'
          : kind === 'Meals'
            ? 'Meal · breakfast, lunch, dinner…'
            : kind === 'Groceries'
              ? 'Quantity'
              : kind === 'Workouts'
                ? 'Duration / sets'
                : 'Category or project',
        x.tag,
        'text',
        'maxlength="120"'
      ) +
      (metric
        ? field('target', book ? 'Total pages' : 'Target', x.target, 'number', 'min="1" required') +
          field('value', book ? 'Pages read' : 'Current progress', x.value, 'number', 'min="0" required') +
          (book ? field('rate', 'Pages per day', x.rate, 'number', 'min="1" required') : field('unit', 'Unit', x.unit, 'text', 'maxlength="40"'))
        : '') +
      area('note', book ? 'Reading notes' : 'Notes', x.note),
    (a) => {
      const target = Math.max(1, Number(a.target || 100));
      const o = {
        ...x,
        ...a,
        id: id || uid(),
        kind,
        target,
        value: Math.max(0, Math.min(Number(a.value || 0), target)),
        rate: Math.max(1, Number(a.rate || 20)),
      };
      if (id && byId(id)) Object.assign(x, o);
      else db.items.push(o);
      toast(`Saved · ${kind}`);
    },
    id ? btn('Delete', `removeItem('${id}')`, 'mini') : ''
  );
}

async function removeItem(rawId) {
  const id = safeId(rawId);
  if (!id) return;
  const target = byId(id);
  if (!target) return;
  const isCover = isNotebookCoverItem(target);
  const childPages = isCover ? getNotebookPages(id) : [];
  const msg = isCover
    ? `Move "${target.name || 'this notebook'}" and its ${childPages.length} ${childPages.length === 1 ? 'page' : 'pages'} to Recently Deleted? You can restore them for ${TRASH_RETENTION_DAYS} days.`
    : `Move this entry to Recently Deleted? You can restore it for ${TRASH_RETENTION_DAYS} days.`;
  const ok = await askConfirm(isCover ? 'Delete notebook' : 'Delete entry', msg, 'Move to Trash', true);
  if (!ok) return;
  const removedIds = [id, ...childPages.map((p) => p.id)];
  const nowIso = new Date().toISOString();
  const batchId = isCover ? uid() : '';
  const updated = softDeleteItemsList(db.items, removedIds, nowIso, batchId);
  db.items = updated.items;
  if (activeNotebookId === id) {
    resetNbTurnState();
    teardownNbKeyboardWatch();
    activeNotebookId = '';
    nbOverlayJustOpened = false;
    notebookSettingsOpen = false;
    notebookIndexOpen = false;
    notebookMenuOpen = false;
    notebookReturnView = 'Notes';
    if (typeof window !== 'undefined' && window.history?.state?.notebookId && window.history?.replaceState) {
      try {
        window.history.replaceState({ daynouraView: view, date }, '');
      } catch {
        // Ignore history errors in restricted contexts
      }
    }
  }
  closePop();
  commit();
  showUndoToast(
    isCover ? `Notebook moved to Recently Deleted` : 'Moved to Recently Deleted',
    () => {
      db.items = restoreItemsList(db.items, removedIds, new Date().toISOString()).items;
      commit();
      toast(isCover ? 'Notebook restored' : 'Entry restored');
    }
  );
}

function toggle(rawId) {
  const id = safeId(rawId);
  const x = id ? byId(id) : null;
  if (!x) return;
  if (x.kind === 'Self care') {
    const removing = day.care.includes(id);
    day.care = removing ? day.care.filter((i) => i !== id) : [...day.care, id];
    if (removing && activeSyncUserId()) {
      queueSelfCareDelete(id, date, currentScope());
    }
  } else {
    x.checked = !x.checked;
  }
  commit();
}

function step(rawId, n) {
  const id = safeId(rawId);
  const x = id ? byId(id) : null;
  if (!x) return;
  x.value = Math.max(0, Math.min(x.target, x.value + n));
  commit();
}

function entry(x, carry = false) {
  const id = safeId(x.id);
  const kind = sanitizeItemKind(x.kind);
  if (!id || !kind) return '';
  const metric = ['Goals', 'Projects'].includes(kind);
  const c = kind === 'Self care' ? day.care.includes(id) : Boolean(x.checked);
  return `<div class="item">
    ${metric ? '' : btn(c ? '✓' : '', `toggle('${id}')`, `check ${c ? 'checked' : ''}`, `Toggle ${x.name}`)}
    <div class="grow">
      <div class="${c ? 'done' : ''}">${esc(x.name)}</div>
      <small>${esc([carry || ['Important dates', 'Notebook', 'Groceries'].includes(kind) ? x.date : '', x.time, x.tag].filter(Boolean).join(' · '))}</small>
      ${x.note ? `<div style="white-space:pre-wrap" class="dim">${esc(x.note)}</div>` : ''}
      ${metric ? bar(pct(x.value, x.target)) + `<small>${esc(x.value)} / ${esc(x.target)} ${esc(x.unit)} · ${pct(x.value, x.target)}%</small>` : ''}
    </div>
    ${metric ? btn('−', `step('${id}',-1)`, 'mini') + btn('+1', `step('${id}',1)`, 'mini') : ''}
    ${carry ? btn('Move', `moveItemToToday('${id}')`, 'mini') : ''}
    ${btn('⋯', `edit('${kind}','${id}')`, 'plain', 'Edit or delete')}
  </div>`;
}

function moveItemToToday(rawId) {
  const x = byId(safeId(rawId));
  if (!x) return;
  x.date = date;
  commit();
}

function card(kind, a, heading = kind, k = date) {
  const sk = sanitizeItemKind(kind);
  const sd = safeDate(k) ? k : date;
  return `<article>${title(heading, sk ? btn('＋', `edit('${sk}','','${sd}')`, 'mini', `Add ${sk}`) : '')}${
    a.length ? a.map((x) => entry(x)).join('') : '<small>No entries yet</small>'
  }</article>`;
}

const HABIT_ACTIONS_KEY = 'daynoura-habit-actions';

function loadHabitActionPrefs() {
  try {
    const raw = localStorage.getItem(HABIT_ACTIONS_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveHabitActionPref(id, pref) {
  if (!id) return;
  try {
    const map = loadHabitActionPrefs();
    if (!pref) delete map[id];
    else map[id] = pref;
    localStorage.setItem(HABIT_ACTIONS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

function resolveHabitAction(h) {
  if (!h) return { mode: 'check', label: '' };
  const prefs = loadHabitActionPrefs();
  const saved = prefs[h.id];
  if (saved && typeof saved === 'object') {
    if (saved.mode === 'timer') {
      const mins = Math.max(1, Math.min(120, Math.round(Number(saved.mins) || 10)));
      return { mode: 'timer', mins, label: `Start ${mins}m timer` };
    }
    if (saved.mode === 'link' && ['water', 'sleep', 'journal', 'library', 'breathe', 'medicine'].includes(saved.target)) {
      const labels = {
        water: 'Open Water glass',
        sleep: 'Open Sleep tracker',
        journal: 'Open Journal',
        library: 'Open Library',
        breathe: 'Open Breathe',
        medicine: 'Open Medicine',
      };
      return { mode: 'link', target: saved.target, label: labels[saved.target] };
    }
    if (saved.mode === 'check') {
      return { mode: 'check', label: '' };
    }
  }

  // Automatic smart defaults preserving existing data & Supabase schema
  if (h.type === 'water') return { mode: 'link', target: 'water', label: 'Open Water glass' };
  if (h.type === 'sleep') return { mode: 'link', target: 'sleep', label: 'Open Sleep tracker' };
  if (h.type === 'journal') return { mode: 'link', target: 'journal', label: 'Open Journal' };

  const nm = String(h.name || '');
  if (/\bread(ing)?\b|\bbooks?\b|\bpages?\b/i.test(nm)) {
    return { mode: 'link', target: 'library', label: 'Open Library' };
  }
  if (/\bmeditat|\bbreath/i.test(nm)) {
    return { mode: 'link', target: 'breathe', label: 'Open Breathe' };
  }
  if (/\bmed(icine|s)?\b|\bpills?\b|\bcapsules?\b|\btablets?\b|\bvitamins?\b|\blotion\b|\bsyrup\b|\bdrops?\b|\binhaler\b/i.test(nm)) {
    return { mode: 'link', target: 'medicine', label: 'Open Medicine' };
  }
  const minMatch = nm.match(/\b(\d{1,3})\s*(min|mins|minute|minutes|m)\b/i);
  if (minMatch) {
    const mins = Math.max(1, Math.min(120, parseInt(minMatch[1], 10) || 10));
    return { mode: 'timer', mins, label: `Start ${mins}m timer` };
  }
  return { mode: 'check', label: '' };
}

function focusSectionEl(selector) {
  setTimeout(() => {
    const el = document.querySelector(selector);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el.classList.remove('section-pulse');
    void el.offsetWidth;
    el.classList.add('section-pulse');
    setTimeout(() => el.classList.remove('section-pulse'), 1400);
  }, 60);
}

function openHabitLink(target, rawId = '') {
  const safeK = date;
  if (target === 'journal') {
    go('Journal', safeK);
    setTimeout(() => $('note')?.focus(), 80);
    return;
  }
  if (target === 'breathe') {
    go('Breathe', safeK);
    return;
  }
  if (target === 'library') {
    const reading = items('Library').find((x) => (Number(x.value) || 0) < (Number(x.target) || 1));
    if (reading) book(reading.id);
    else go('Library', safeK);
    return;
  }
  if (target === 'water') {
    if (view !== 'Today') go('Today', safeK);
    focusSectionEl('#water');
    return;
  }
  if (target === 'sleep') {
    if (view !== 'Today') {
      go('Sleep', safeK);
      return;
    }
    focusSectionEl('.sleep');
    return;
  }
  if (target === 'medicine') {
    if (view !== 'Today') {
      go('Medicine', safeK);
      return;
    }
    focusSectionEl('#medicineCard');
    return;
  }
  if (rawId) flip(rawId);
}

function syncHabitEditFields() {
  const modeEl = $('habitActionMode');
  const timerWrap = $('habitTimerWrap');
  const linkWrap = $('habitLinkWrap');
  const m = modeEl ? modeEl.value : 'check';
  if (timerWrap) timerWrap.hidden = m !== 'timer';
  if (linkWrap) linkWrap.hidden = m !== 'link';
}

function habitEdit(rawId = '') {
  const id = rawId ? safeId(rawId) : '';
  const h = id ? db.habits.find((x) => x.id === id) : null;
  const act = h ? resolveHabitAction(h) : { mode: 'check', mins: 15, target: 'water' };
  const curMode = act.mode || 'check';
  const curMins = act.mins || 15;
  const curTarget = act.target || 'water';
  form(
    'Habit',
    field('name', 'Habit name', h?.name || '', 'text', 'required maxlength="45"') +
      `<label>Button behavior
        <select id="habitActionMode" name="actionMode" onchange="syncHabitEditFields()">
          <option value="check" ${curMode === 'check' ? 'selected' : ''}>Quick check-off (no timer icon)</option>
          <option value="timer" ${curMode === 'timer' ? 'selected' : ''}>Focus timer</option>
          <option value="link" ${curMode === 'link' ? 'selected' : ''}>Open linked section</option>
        </select>
      </label>
      <div id="habitTimerWrap" ${curMode !== 'timer' ? 'hidden' : ''}>
        ${field('actionMins', 'Default timer (minutes)', curMins, 'number', 'min="1" max="120"')}
      </div>
      <div id="habitLinkWrap" ${curMode !== 'link' ? 'hidden' : ''}>
        <label>Linked section
          <select name="actionTarget">
            ${[
              ['water', 'Drink water glass'],
              ['sleep', 'Sleep moon-arc tracker'],
              ['journal', 'Journal'],
              ['library', 'Library / Reading'],
              ['breathe', 'Breathe flower'],
              ['medicine', 'Medicine'],
            ]
              .map(([val, lbl]) => `<option value="${val}" ${curTarget === val ? 'selected' : ''}>${lbl}</option>`)
              .join('')}
          </select>
        </label>
      </div>
      <small>${h ? 'Renaming applies to your history. Archiving stops tracking from the selected date.' : `Starts on ${esc(date)}.`}</small>`,
    (a) => {
      const cleanName = String(a.name || '').trim().slice(0, 45);
      if (!cleanName) return;
      const mode = ['check', 'timer', 'link'].includes(a.actionMode) ? a.actionMode : 'check';
      const target = ['water', 'sleep', 'journal', 'library', 'breathe', 'medicine'].includes(a.actionTarget) ? a.actionTarget : 'water';
      const syncedType = mode === 'link' && ['water', 'sleep', 'journal'].includes(target) ? target : '';
      let habitObj = h;
      if (habitObj) {
        habitObj.name = cleanName;
        habitObj.type = syncedType;
      } else {
        habitObj = { id: uid(), name: cleanName, start: date, type: syncedType };
        db.habits.push(habitObj);
      }
      if (mode === 'timer') {
        const mins = Math.max(1, Math.min(120, Math.round(Number(a.actionMins) || 10)));
        saveHabitActionPref(habitObj.id, { mode: 'timer', mins });
      } else if (mode === 'link') {
        saveHabitActionPref(habitObj.id, { mode: 'link', target });
      } else {
        saveHabitActionPref(habitObj.id, { mode: 'check' });
      }
    },
    h ? btn('Archive', `archive('${id}')`) : ''
  );
  syncHabitEditFields();
}

function archive(rawId) {
  const id = safeId(rawId);
  if (hab(date).length < 2) {
    showNotice('Cannot archive', 'Keep at least one active habit.');
    return;
  }
  const h = db.habits.find((x) => x.id === id);
  if (!h) return;
  h.end = date;
  closePop();
  commit();
}

function setHabitFilter(f) {
  if (!['all', 'todo', 'done'].includes(f)) return;
  habitFilter = f;
  render();
}

function formatCountdown(secs) {
  const s = Math.max(0, Math.floor(secs));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function renderHabitTimerModal() {
  const h = db.habits.find((x) => x.id === habitTimerId);
  if (!h) return;
  const act = resolveHabitAction(h);
  const defMins = act.mode === 'timer' ? act.mins : 10;
  const presets = [...new Set([5, 10, 15, 25, 30, defMins].filter((m) => m >= 1 && m <= 120))].sort((a, b) => a - b);
  const isDone = done(h, day);
  popup(
    esc(h.name),
    `<p class="dim center" style="margin:0">Focus timer for this habit</p>
     <div class="timer-display" id="habitTimerClock">${formatCountdown(habitTimerSecs)}</div>
     <div class="timer-chips">${presets
       .map(
         (m) =>
           `<button type="button" class="${Math.round(habitTimerSecs / 60) === m && !habitTimerRunning ? 'tc-active' : ''}" onclick="setHabitTimerMins(${m})">${m}m</button>`
       )
       .join('')}</div>
     <div class="row" style="justify-content:center;gap:10px">
       <button type="button" id="habitTimerToggle" class="primary" onclick="toggleHabitTimer()">${navIcon(habitTimerRunning ? 'Pause' : 'Play', 15)} ${habitTimerRunning ? 'Pause' : 'Start'}</button>
       <button type="button" onclick="completeHabitFromTimer('${safeId(h.id)}')">${isDone ? 'Completed' : 'Mark done (+10 XP)'}</button>
     </div>`
  );
  $('modal').oncancel = () => clearHabitTimer();
}

function startHabitTimer(rawId) {
  const id = safeId(rawId);
  const h = db.habits.find((x) => x.id === id);
  if (!h) return;
  const act = resolveHabitAction(h);
  const mins = act.mode === 'timer' ? act.mins : 10;
  clearHabitTimer();
  habitTimerId = id;
  habitTimerSecs = mins * 60;
  habitTimerRunning = false;
  renderHabitTimerModal();
}

function setHabitTimerMins(mins) {
  const m = Math.max(1, Math.min(120, Number(mins) || 10));
  clearHabitTimer();
  habitTimerSecs = m * 60;
  renderHabitTimerModal();
}

function toggleHabitTimer() {
  if (habitTimerRunning) {
    clearHabitTimer();
    const btnEl = $('habitTimerToggle');
    if (btnEl) btnEl.innerHTML = `${navIcon('Play', 15)} Start`;
    return;
  }
  if (habitTimerSecs <= 0) habitTimerSecs = 600;
  habitTimerRunning = true;
  const btnEl = $('habitTimerToggle');
  if (btnEl) btnEl.innerHTML = `${navIcon('Pause', 15)} Pause`;
  habitTimerInterval = setInterval(() => {
    habitTimerSecs = Math.max(0, habitTimerSecs - 1);
    const clock = $('habitTimerClock');
    if (clock) clock.textContent = formatCountdown(habitTimerSecs);
    if (habitTimerSecs <= 0) {
      clearHabitTimer();
      const b = $('habitTimerToggle');
      if (b) b.innerHTML = `${navIcon('Play', 15)} Start`;
      toast('Timer finished — mark your habit done!');
    }
  }, 1000);
}

function completeHabitFromTimer(rawId) {
  const id = safeId(rawId);
  const h = db.habits.find((x) => x.id === id);
  clearHabitTimer();
  closePop();
  if (h && !done(h, day)) flip(id);
}

function flip(rawId, k = date) {
  const id = safeId(rawId);
  const safeK = safeDate(k) ? k : date;
  const d = (db.days[safeK] ??= emptyDay());
  const h = db.habits.find((x) => x.id === id);
  if (!h) return;
  if (h.type === 'journal') {
    go('Journal', safeK);
    $('note')?.focus();
    return;
  }
  const wasDone = done(h, d);
  if (h.type === 'water') d.water = wasDone ? Math.max(0, db.water - 1) : db.water;
  else if (h.type === 'sleep') d.sleep = wasDone ? null : db.sleep;
  else d.done[id] = !d.done[id];
  const nowDone = done(h, d);
  previous = nowDone ? id : null;
  if (!wasDone && nowDone) {
    xpPopHabitId = id;
    if (xpPopTimer) clearTimeout(xpPopTimer);
    xpPopTimer = setTimeout(() => {
      xpPopHabitId = '';
    }, 1150);
  } else {
    xpPopHabitId = '';
  }
  commit();
  if (!wasDone && nowDone) {
    const xpBadge = $('heroXp')?.parentElement;
    if (xpBadge) {
      xpBadge.classList.remove('xp-bump');
      void xpBadge.offsetWidth;
      xpBadge.classList.add('xp-bump');
    }
  }
  if (previous && num(safeK) === hab(safeK).length) toast('All habits complete for today!');
}

function habits() {
  const all = hab(date);
  const doneItems = all.filter((h) => done(h, day));
  const todoItems = all.filter((h) => !done(h, day));
  const list = habitFilter === 'todo' ? todoItems : habitFilter === 'done' ? doneItems : all;

  const statusText = (h, isDone, act) => {
    if (h.type === 'water') return `${day.water} / ${db.water} glasses`;
    if (h.type === 'sleep') return day.sleep != null ? `${day.sleep} h sleep` : 'Not logged';
    if (h.type === 'journal') return isDone ? 'Written' : 'Open journal';
    if (isDone) return 'Done';
    if (act.mode === 'link' && act.target === 'library') {
      const reading = items('Library').find((x) => (Number(x.value) || 0) < (Number(x.target) || 1));
      return reading ? `Page ${reading.value} of ${reading.target}` : 'Open library';
    }
    if (act.mode === 'link' && act.target === 'breathe') return 'Open breathe';
    if (act.mode === 'link' && act.target === 'medicine') {
      const meds = medicineItems().filter((x) => evaluateMedSchedule(x, date).scheduled);
      if (!meds.length) return 'Open medicine';
      const taken = meds.filter((x) => evaluateMedState(x, date) === 'happy').length;
      return `${taken} / ${meds.length} taken`;
    }
    if (act.mode === 'timer') return `${act.mins} min focus`;
    return 'Not yet';
  };

  const openArrowSvg = `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>`;

  const bodyHtml = list.length
    ? `<div class="habitgrid">${list
        .map((h) => {
          const i = all.indexOf(h);
          const isDone = done(h, day);
          const s = streak(h);
          const safeHid = safeId(h.id);
          const act = resolveHabitAction(h);
          const pop = xpPopHabitId === h.id && isDone ? '<span class="xp-pop">+10 XP</span>' : '';
          const actionBtn =
            act.mode === 'timer'
              ? `<button type="button" class="habit-mini-btn" onclick="event.stopPropagation();startHabitTimer('${safeHid}')" title="${esc(act.label)}" aria-label="${esc(act.label)} for ${esc(h.name)}">${navIcon('Play', 12)}</button>`
              : act.mode === 'link'
                ? `<button type="button" class="habit-mini-btn" onclick="event.stopPropagation();openHabitLink('${act.target}','${safeHid}')" title="${esc(act.label)}" aria-label="${esc(act.label)} for ${esc(h.name)}">${openArrowSvg}</button>`
                : '';
          return `<div class="habit-card ${isDone ? 'on' : ''}" style="--tone:${colors[i % colors.length]}" role="button" tabindex="0" aria-pressed="${isDone}" onclick="flip('${safeHid}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();flip('${safeHid}')}">
            ${pop}
            <div class="habit-card-top">
              <div class="habit-meta-left">
                <span class="habit-check" aria-hidden="true">${isDone ? navIcon('Check', 15) : ''}</span>
                <span class="habit-streak">${navIcon('Flame', 12)}<span>${s}d</span></span>
              </div>
              <div class="habit-card-actions">
                ${actionBtn}
                <button type="button" class="habit-mini-btn" onclick="event.stopPropagation();habitEdit('${safeHid}')" title="Edit habit" aria-label="Edit ${esc(h.name)}">${navIcon('More', 14)}</button>
              </div>
            </div>
            <div class="habit-card-body">
              <span class="habit-title">${esc(h.name)}</span>
              <span class="habit-status">${esc(statusText(h, isDone, act))}</span>
            </div>
            <span class="token" aria-hidden="true">${icons[db.scene]}</span>
          </div>`;
        })
        .join('')}</div>`
    : `<div class="habit-empty">
        <strong>${habitFilter === 'todo' ? 'All habits complete' : habitFilter === 'done' ? 'Nothing checked off yet' : 'No habits yet'}</strong>
        <p style="margin:0 0 12px">${habitFilter === 'todo' ? 'Nice rhythm today—every active habit is done.' : habitFilter === 'done' ? 'Tap any habit card to mark it done and earn +10 XP.' : 'Create your first daily habit to light up your scene.'}</p>
        ${habitFilter === 'all' ? btn('＋ Add habit', 'habitEdit()', 'primary mini') : btn('Show all habits', "setHabitFilter('all')", 'mini')}
      </div>`;

  return `<article class="wide">
    ${title(db.scene === 2 ? 'Habit garden' : 'Habits', `<div class="flex">${link('Weekly tracker', 'Habits')}</div>`)}
    <div class="habit-toolbar">
      <div class="habit-filters" role="tablist" aria-label="Filter habits">
        <button type="button" role="tab" aria-selected="${habitFilter === 'all'}" class="${habitFilter === 'all' ? 'hf-active' : ''}" onclick="setHabitFilter('all')">All <span class="hf-count">${all.length}</span></button>
        <button type="button" role="tab" aria-selected="${habitFilter === 'todo'}" class="${habitFilter === 'todo' ? 'hf-active' : ''}" onclick="setHabitFilter('todo')">To do <span class="hf-count">${todoItems.length}</span></button>
        <button type="button" role="tab" aria-selected="${habitFilter === 'done'}" class="${habitFilter === 'done' ? 'hf-active' : ''}" onclick="setHabitFilter('done')">Done <span class="hf-count">${doneItems.length}</span></button>
      </div>
      <button type="button" class="habit-add-btn" onclick="habitEdit()" title="New habit" aria-label="Add new habit">${navIcon('Plus', 18)}</button>
    </div>
    ${bodyHtml}
  </article>`;
}

function duck() {
  return `<svg width="48" height="46" viewBox="0 0 50 46"><ellipse cx="24" cy="33" rx="21" ry="11" fill="#ffca51"/><ellipse cx="19" cy="34" rx="11" ry="6" fill="#f4a53b"/><circle cx="31" cy="19" r="13" fill="#ffdb64"/><ellipse cx="43" cy="23" rx="6" ry="3" fill="#ef8543"/><circle cx="35" cy="18" r="2" fill="#373043"/><circle cx="29" cy="22" r="3" fill="#f3ac69"/><path d="M17 14 Q24 -4 41 11Z" fill="#58aed9"/><rect x="16" y="10" width="27" height="5" rx="3" fill="#82d6f3"/><circle cx="26" cy="4" r="3" fill="white"/></svg>`;
}

function water() {
  const pctFill = Math.min(100, Math.max(0, (day.water / Math.max(1, db.water)) * 100));
  const fillH = (pctFill / 100) * 112;
  const fillY = 148 - fillH;
  const iceY = Math.max(46, Math.min(126, fillY + 4));
  const showIce = day.water > 0;
  const dotCount = Math.min(db.water, 12);

  return `<article id="water">
    ${title('Drink water', `<small id="wc" class="num">${day.water} of ${db.water} glasses</small>`)}
    <div class="water-stage ${waterPouring ? 'pouring' : ''}" id="waterStage">
      <svg class="water-svg" viewBox="0 0 190 176" aria-hidden="true">
        <defs>
          <clipPath id="glassClip">
            <path d="M44 36 L146 36 L134 148 Q133 156 125 156 L65 156 Q57 156 56 148 Z"/>
          </clipPath>
          <linearGradient id="waterGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#86c9f9" stop-opacity=".86"/>
            <stop offset="100%" stop-color="#2f7fd1" stop-opacity=".92"/>
          </linearGradient>
          <linearGradient id="streamGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#a7d8fc" stop-opacity=".95"/>
            <stop offset="100%" stop-color="#4e9ce6" stop-opacity=".85"/>
          </linearGradient>
        </defs>
        <!-- Animated pouring stream -->
        <g class="pour-stream" style="transform-origin:112px 0">
          <path d="M108 0 Q106 ${Math.max(44, fillY)} 109 ${Math.max(46, fillY + 6)} L117 ${Math.max(46, fillY + 6)} Q115 ${Math.max(44, fillY)} 114 0 Z" fill="url(#streamGrad)"/>
        </g>
        <!-- Glass back interior -->
        <path d="M44 36 L146 36 L134 148 Q133 156 125 156 L65 156 Q57 156 56 148 Z" fill="rgba(164,210,248,.14)"/>
        <!-- Clipped water + ice + bubbles -->
        <g clip-path="url(#glassClip)">
          <rect class="water-level" x="40" y="${fillY}" width="110" height="${fillH + 16}" fill="url(#waterGrad)"/>
          <ellipse class="water-level" cx="95" cy="${fillY}" rx="48" ry="4" fill="rgba(220,242,255,.55)" style="opacity:${showIce ? 1 : 0}"/>
          ${
            showIce
              ? `<g class="ice-cube"><rect x="64" y="${iceY}" width="18" height="16" rx="4" transform="rotate(-10 73 ${iceY + 8})" fill="rgba(255,255,255,.58)" stroke="rgba(255,255,255,.8)" stroke-width="1"/></g>
                 <g class="ice-cube ic2"><rect x="88" y="${iceY + 4}" width="19" height="16" rx="4" transform="rotate(8 97 ${iceY + 12})" fill="rgba(255,255,255,.52)" stroke="rgba(255,255,255,.78)" stroke-width="1"/></g>
                 <g class="ice-cube ic3"><rect x="111" y="${iceY + 1}" width="15" height="14" rx="4" transform="rotate(14 118 ${iceY + 8})" fill="rgba(255,255,255,.48)" stroke="rgba(255,255,255,.72)" stroke-width="1"/></g>
                 <circle class="bubble-dot" cx="76" cy="${Math.min(144, fillY + 38)}" r="2.2" fill="rgba(255,255,255,.68)"/>
                 <circle class="bubble-dot b2" cx="104" cy="${Math.min(146, fillY + 50)}" r="1.8" fill="rgba(255,255,255,.62)"/>
                 <circle class="bubble-dot b3" cx="90" cy="${Math.min(142, fillY + 28)}" r="2.5" fill="rgba(255,255,255,.55)"/>`
              : ''
          }
        </g>
        <!-- Measurement ticks -->
        <g stroke="currentColor" opacity=".32" stroke-width="1.3" stroke-linecap="round">
          <line x1="126" y1="58" x2="135" y2="58"/>
          <line x1="124" y1="78" x2="133" y2="78"/>
          <line x1="122" y1="98" x2="131" y2="98"/>
          <line x1="120" y1="118" x2="129" y2="118"/>
          <line x1="118" y1="138" x2="127" y2="138"/>
        </g>
        <!-- Rim & specular highlight -->
        <path d="M44 36 L146 36 L134 148 Q133 156 125 156 L65 156 Q57 156 56 148 Z" fill="none" stroke="color-mix(in srgb,currentColor 34%,transparent)" stroke-width="2.4" stroke-linejoin="round"/>
        <ellipse cx="95" cy="36" rx="51" ry="6" fill="rgba(255,255,255,.12)" stroke="color-mix(in srgb,currentColor 30%,transparent)" stroke-width="1.8"/>
        <path d="M56 50 L64 140" stroke="rgba(255,255,255,.52)" stroke-width="3" stroke-linecap="round"/>
      </svg>
    </div>
    <div>
      <div class="water-actions">
        <button type="button" class="water-minus" onclick="drink(-1)" aria-label="Remove one glass">−</button>
        <button type="button" class="water-pour-btn" onclick="drink(1)">${navIcon('Plus', 16)} Pour a glass</button>
      </div>
      <div class="water-dots" aria-hidden="true">${seq(dotCount).map((i) => `<span class="water-dot ${i < day.water ? 'wd-on' : ''}"></span>`).join('')}</div>
    </div>
  </article>`;
}

function drink(n) {
  const old = day.water;
  day.water = Math.min(99, Math.max(0, old + n));
  if (n > 0) {
    waterPouring = true;
    if (waterPourTimer) clearTimeout(waterPourTimer);
    waterPourTimer = setTimeout(() => {
      waterPouring = false;
      $('waterStage')?.classList.remove('pouring');
    }, 900);
  }
  commit();
  if (day.water === db.water && n > 0) toast('Water goal reached!');
}

function isMedicineItem(x) {
  return Boolean(x && x.kind === 'Self care' && String(x.unit || '').startsWith('med:'));
}

function medCategoryKey(x) {
  return parseMedUnit(x?.unit).cat;
}

function parseTimeMinutes(hhmm) {
  if (!safeTime(hhmm) || !hhmm) return null;
  const [h, m] = String(hhmm).split(':').map(Number);
  return h * 60 + m;
}

function evaluateMedState(item, k = date, now = new Date()) {
  if (!item) return 'waiting';
  const taken = (read(k).care || []).includes(item.id);
  if (taken) return 'happy';
  const sched = evaluateMedSchedule(item, k);
  if (!sched.scheduled) return 'waiting';
  const todayKey = today();
  if (k < todayKey) return 'sad';
  if (k > todayKey) return 'waiting';
  const nowMins = now.getHours() * 60 + now.getMinutes();
  const schedMins = parseTimeMinutes(item.time);
  if (schedMins !== null) {
    if (nowMins < schedMins - 30) return 'waiting';
    if (nowMins <= schedMins + 45) return 'due';
    return 'sad';
  }
  return nowMins < 20 * 60 ? 'waiting' : 'sad';
}

function medStateCopy(item, state, k = date) {
  const sched = evaluateMedSchedule(item, k);
  const cat = getMedCategory(sched.cat);
  const daysLabel = formatMedDaysSummary(sched.days);
  const durLabel = sched.durationDays > 0 ? formatMedDurationSummary(sched.durationDays, sched.dayNum, sched.endDate) : '';
  const todayKey = today();

  if (state === 'happy') {
    return {
      short: 'Taken',
      headline: `${item.name} taken`,
      detail: [cat.shortLabel, daysLabel !== 'Every day' ? daysLabel : '', durLabel, item.time ? `Scheduled ${item.time}` : '']
        .filter(Boolean)
        .join(' · '),
      actionLabel: 'Taken ✓ · Undo',
    };
  }
  if (sched.status === 'before_start') {
    const startLabel = fmt(sched.startDate, { month: 'short', day: 'numeric' });
    return {
      short: `Starts ${startLabel}`,
      headline: item.name,
      detail: [cat.shortLabel, daysLabel, durLabel || 'Scheduled', `Starts ${startLabel}`].filter(Boolean).join(' · '),
      actionLabel: 'Mark as taken',
    };
  }
  if (sched.status === 'completed') {
    const endLabel = sched.endDate ? fmt(sched.endDate, { month: 'short', day: 'numeric' }) : '';
    return {
      short: 'Course ended',
      headline: `${item.name} · Course finished`,
      detail: [cat.shortLabel, `${sched.durationDays}-day course`, endLabel ? `Ended ${endLabel}` : ''].filter(Boolean).join(' · '),
      actionLabel: 'Log extra dose',
    };
  }
  if (sched.status === 'off_day') {
    const nextIso = nextMedScheduledDate(item, k);
    const nextLabel = nextIso ? fmt(nextIso, { weekday: 'short', month: 'short', day: 'numeric' }) : '';
    return {
      short: 'Rest day',
      headline: `${item.name} · Off today`,
      detail: [cat.shortLabel, daysLabel, nextLabel ? `Next dose ${nextLabel}` : ''].filter(Boolean).join(' · '),
      actionLabel: 'Log extra dose',
    };
  }
  if (state === 'due') {
    return {
      short: item.time ? `Due ${item.time}` : 'Due now',
      headline: item.time ? `Time for ${item.name}` : `${item.name} is due`,
      detail: [cat.shortLabel, daysLabel !== 'Every day' ? daysLabel : '', durLabel, item.time ? `Window around ${item.time}` : '', item.tag]
        .filter(Boolean)
        .join(' · '),
      actionLabel: 'Mark as taken',
    };
  }
  if (state === 'sad') {
    const isPast = k < todayKey;
    return {
      short: isPast ? 'Missed' : item.time ? `Late · ${item.time}` : 'Late',
      headline: isPast ? `${item.name} was missed` : `${item.name} is waiting`,
      detail: [
        cat.shortLabel,
        daysLabel !== 'Every day' ? daysLabel : '',
        durLabel,
        item.time ? `Scheduled ${item.time}` : 'Evening reminder',
        isPast ? 'Missed that day' : 'Still untaken today',
      ]
        .filter(Boolean)
        .join(' · '),
      actionLabel: 'Take now',
    };
  }
  return {
    short: item.time ? `At ${item.time}` : 'Waiting',
    headline: item.name,
    detail: [cat.shortLabel, daysLabel !== 'Every day' ? daysLabel : '', durLabel, item.time ? `Scheduled ${item.time}` : 'Ready when you are', item.tag]
      .filter(Boolean)
      .join(' · '),
    actionLabel: 'Mark as taken',
  };
}

function medicineItems() {
  return items('Self care')
    .filter(isMedicineItem)
    .sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99') || a.name.localeCompare(b.name));
}

function pickFocusMedicineItem(list, k = date) {
  if (!list.length) return null;
  if (medFocusId) {
    const found = list.find((x) => x.id === medFocusId);
    if (found) return found;
  }
  const rank = { due: 0, sad: 1, waiting: 2, happy: 3 };
  return [...list].sort((a, b) => {
    const sa = evaluateMedSchedule(a, k).scheduled ? 0 : 1;
    const sb = evaluateMedSchedule(b, k).scheduled ? 0 : 1;
    if (sa !== sb) return sa - sb;
    const ra = rank[evaluateMedState(a, k)] ?? 9;
    const rb = rank[evaluateMedState(b, k)] ?? 9;
    if (ra !== rb) return ra - rb;
    return (a.time || '99:99').localeCompare(b.time || '99:99');
  })[0];
}

function renderMedicineStage(focusItem, list, k = date, compact = false) {
  if (!focusItem) {
    return `<div class="med-stage med-stage-empty ${compact ? 'is-compact' : ''}" data-med-state="waiting">
      <div class="med-mascot-pair" aria-hidden="true">
        <div class="med-mascot" data-med-state="happy">${medicineMascotSvg('capsule', 'happy', compact ? 74 : 92)}</div>
        <div class="med-mascot" data-med-state="waiting">${medicineMascotSvg('lotion', 'waiting', compact ? 64 : 80)}</div>
      </div>
      <div class="med-stage-copy">
        <strong>Your animated medicine companions</strong>
        <p class="dim">Pick capsule, lotion, syrup, drops, inhaler, patch, or vitamin with specific weekdays and course duration.</p>
        <div class="med-stage-actions">
          <button type="button" class="primary" onclick="openMedicineEdit()">${navIcon('Plus', 15)} Set up medicine</button>
        </div>
      </div>
    </div>`;
  }

  const id = safeId(focusItem.id);
  const cat = getMedCategory(medCategoryKey(focusItem));
  const state = evaluateMedState(focusItem, k);
  const sched = evaluateMedSchedule(focusItem, k);
  const copy = medStateCopy(focusItem, state, k);
  const burstClass = medBurstId === id && state === 'happy' ? 'is-burst' : '';
  const svgSize = compact ? 102 : 132;

  return `<div class="med-stage ${compact ? 'is-compact' : ''} ${burstClass} ${!sched.scheduled && state !== 'happy' ? 'is-offday' : ''}" data-med-state="${state}" style="--med-tint:${cat.tint}">
    <div class="med-stage-top">
      <div class="med-mascot" data-med-state="${state}">${medicineMascotSvg(cat.key, state, svgSize)}</div>
      <div class="med-stage-copy">
        <div class="med-status-line">${esc(copy.short)}${focusItem.tag && state !== 'waiting' && state !== 'due' ? ` · ${esc(focusItem.tag)}` : ''}</div>
        <strong class="med-stage-title">${esc(copy.headline)}</strong>
        <p class="med-stage-sub dim">${esc(copy.detail)}</p>
        ${focusItem.note && !compact ? `<p class="med-stage-note">${esc(focusItem.note)}</p>` : ''}
        <div class="med-stage-actions">
          <button type="button" class="${state === 'happy' ? 'mini med-undo-btn' : sched.scheduled ? 'primary med-take-btn' : 'mini med-take-btn'}" onclick="toggleMedicine('${id}')">${esc(copy.actionLabel)}</button>
          <button type="button" class="mini" onclick="openMedicineEdit('${id}')" aria-label="Edit ${esc(focusItem.name)}">Edit</button>
        </div>
      </div>
    </div>
    ${
      list.length > 1
        ? `<div class="med-switcher" role="tablist" aria-label="Switch active medicine item">
            ${list
              .map((item) => {
                const iid = safeId(item.id);
                const st = evaluateMedState(item, k);
                const isSched = evaluateMedSchedule(item, k).scheduled;
                const active = iid === id;
                return `<button type="button" class="med-switch-btn ${active ? 'is-active' : ''} ${!isSched && st !== 'happy' ? 'is-offday' : ''}" data-med-state="${st}" onclick="selectMedicineFocus('${iid}')" aria-selected="${active}">
                  <span class="med-switch-dot" aria-hidden="true"></span>
                  <span>${esc(item.name)}</span>
                </button>`;
              })
              .join('')}
          </div>`
        : ''
    }
  </div>`;
}

function medicineRow(item, k = date, focusId = '') {
  const id = safeId(item.id);
  if (!id) return '';
  const sched = evaluateMedSchedule(item, k);
  const cat = getMedCategory(sched.cat);
  const state = evaluateMedState(item, k);
  const taken = state === 'happy';
  const copy = medStateCopy(item, state, k);
  const daysTxt = sched.days.length < 7 ? formatMedDaysSummary(sched.days) : '';
  const durTxt = sched.durationDays > 0 ? formatMedDurationSummary(sched.durationDays, sched.dayNum, sched.endDate) : '';
  const meta = [item.time, cat.shortLabel, daysTxt, durTxt, item.tag, copy.short].filter(Boolean).join(' · ');
  const isFocused = id === focusId;

  return `<div class="med-row ${isFocused ? 'is-focused' : ''} ${!sched.scheduled && !taken ? 'is-offday' : ''}" data-med-state="${state}">
    <button type="button" class="med-row-check ${taken ? 'is-done' : ''}" onclick="toggleMedicine('${id}')" aria-label="${taken ? 'Undo' : 'Mark taken'}: ${esc(item.name)}" aria-pressed="${taken}">
      ${taken ? navIcon('Check', 15) : ''}
    </button>
    <button type="button" class="med-row-main" onclick="selectMedicineFocus('${id}')">
      <span class="med-row-icon" aria-hidden="true">${medicineMascotSvg(cat.key, state, 40)}</span>
      <span class="med-row-copy">
        <strong class="${taken ? 'done' : ''}">${esc(item.name)}</strong>
        <small>${esc(meta)}</small>
      </span>
    </button>
    <button type="button" class="plain med-row-edit" onclick="openMedicineEdit('${id}')" title="Edit ${esc(item.name)}" aria-label="Edit ${esc(item.name)}">⋯</button>
  </div>`;
}

function medicineSummaryText(list, k = date) {
  if (!list.length) return 'No items set up yet';
  const scheduled = list.filter((x) => evaluateMedSchedule(x, k).scheduled);
  const offCount = list.length - scheduled.length;
  if (!scheduled.length) {
    return `No doses scheduled · ${offCount} ${offCount === 1 ? 'item' : 'items'} on other days or completed`;
  }
  const takenCount = scheduled.filter((x) => evaluateMedState(x, k) === 'happy').length;
  const dueCount = scheduled.filter((x) => evaluateMedState(x, k) === 'due').length;
  const lateCount = scheduled.filter((x) => evaluateMedState(x, k) === 'sad').length;
  const parts = [`${takenCount} of ${scheduled.length} taken`];
  if (dueCount) parts.push(`${dueCount} due`);
  if (lateCount) parts.push(`${lateCount} ${k < today() ? 'missed' : 'late'}`);
  if (offCount) parts.push(`${offCount} off today`);
  return parts.join(' · ');
}

function sortMedicineRowsForDate(list, k = date) {
  return [...list].sort((a, b) => {
    const sa = evaluateMedSchedule(a, k).scheduled ? 0 : 1;
    const sb = evaluateMedSchedule(b, k).scheduled ? 0 : 1;
    if (sa !== sb) return sa - sb;
    return (a.time || '99:99').localeCompare(b.time || '99:99') || a.name.localeCompare(b.name);
  });
}

function medicineCard() {
  const list = sortMedicineRowsForDate(medicineItems(), date);
  const focus = pickFocusMedicineItem(list, date);
  const summary = medicineSummaryText(list, date);
  return `<article class="med-card" id="medicineCard">
    ${title('Medicine', `<div class="med-card-actions">${btn('＋', 'openMedicineEdit()', 'mini', 'Add medicine')}${btn('↗', "go('Medicine')", 'mini', 'Open Medicine')}</div>`)}
    <p class="med-summary dim">${esc(summary)}</p>
    ${renderMedicineStage(focus, list, date, true)}
    ${list.length ? `<div class="med-list">${list.map((x) => medicineRow(x, date, focus?.id || '')).join('')}</div>` : ''}
  </article>`;
}

function medicinePage() {
  const list = sortMedicineRowsForDate(medicineItems(), date);
  const focus = pickFocusMedicineItem(list, date);
  const summary = medicineSummaryText(list, date);
  const scheduledToday = list.filter((x) => evaluateMedSchedule(x, date).scheduled);
  const filtered = list.filter((x) => {
    const st = evaluateMedState(x, date);
    if (medFilter === 'taken') return st === 'happy';
    if (medFilter === 'pending') return evaluateMedSchedule(x, date).scheduled && st !== 'happy';
    return true;
  });
  const takenOnDay = (k) => {
    const sched = list.filter((x) => evaluateMedSchedule(x, k).scheduled);
    if (!sched.length) return { count: 0, total: 0 };
    const care = read(k).care || [];
    return { count: sched.filter((x) => care.includes(x.id)).length, total: sched.length };
  };
  const todayStats = takenOnDay(date);

  return `${weekstrip()}<div class="med-page">
    <div class="med-page-grid">
      <article class="med-stage-card">
        ${title('Medicine', btn('＋ Add item', 'openMedicineEdit()', 'primary mini'))}
        <p class="med-summary dim">${esc(summary)}</p>
        ${renderMedicineStage(focus, list, date, false)}
      </article>

      <article class="med-list-card">
        ${title('Daily schedule', btn('＋ Add', 'openMedicineEdit()', 'mini'))}
        ${
          list.length
            ? `<div class="med-filter-row" role="tablist" aria-label="Filter medicines">
                ${[
                  ['all', `All (${list.length})`],
                  ['pending', `Due today (${scheduledToday.filter((x) => evaluateMedState(x, date) !== 'happy').length})`],
                  ['taken', `Taken (${list.filter((x) => evaluateMedState(x, date) === 'happy').length})`],
                ]
                  .map(
                    ([key, label]) =>
                      `<button type="button" class="med-filter-btn ${medFilter === key ? 'is-on' : ''}" onclick="setMedFilter('${key}')" aria-selected="${medFilter === key}">${esc(label)}</button>`
                  )
                  .join('')}
              </div>`
            : ''
        }
        ${
          filtered.length
            ? `<div class="med-list">${filtered.map((x) => medicineRow(x, date, focus?.id || '')).join('')}</div>`
            : list.length
              ? `<p class="dim" style="margin:14px 0 4px">Nothing under this filter. <button type="button" class="mini" onclick="setMedFilter('all')">Show all</button></p>`
              : `<p class="dim" style="margin:8px 0 4px">Add capsules, lotions, syrups, drops, or vitamins with specific weekdays and duration.</p>`
        }
      </article>

      <article class="med-history-card wide">
        ${title('Medicine this week', `<small class="num">${todayStats.total ? `${todayStats.count} / ${todayStats.total} today` : list.length ? 'Rest day today' : 'No items yet'}</small>`)}
        ${
          list.length
            ? `${chart((k) => {
                const st = takenOnDay(k);
                return [st.total ? pct(st.count, st.total) : 0, st.total ? st.count : '–'];
              })}
               <p class="dim med-history-note">Daily completions follow each item's selected weekdays and course duration (+10 XP per taken item).</p>`
            : '<p class="dim" style="margin:6px 0">Your 7-day completion bars will light up here once you add your first Medicine item.</p>'
        }
      </article>
    </div>
  </div>`;
}

function selectMedicineFocus(rawId) {
  const id = safeId(rawId);
  if (!id) return;
  medFocusId = id;
  render();
}

function setMedFilter(filterKey) {
  medFilter = ['all', 'pending', 'taken'].includes(filterKey) ? filterKey : 'all';
  render();
}

function toggleMedicine(rawId) {
  const id = safeId(rawId);
  const x = id ? byId(id) : null;
  if (!x || !isMedicineItem(x)) return;
  const removing = day.care.includes(id);
  day.care = removing ? day.care.filter((i) => i !== id) : [...day.care, id];
  medFocusId = id;
  if (medBurstTimer) {
    clearTimeout(medBurstTimer);
    medBurstTimer = null;
  }
  if (!removing) {
    medBurstId = id;
    medBurstTimer = setTimeout(() => {
      medBurstId = '';
      medBurstTimer = null;
      document.querySelectorAll('.med-stage.is-burst').forEach((el) => el.classList.remove('is-burst'));
    }, 1700);
    toast(`+10 XP · ${x.name} taken!`);
  } else if (activeSyncUserId()) {
    queueSelfCareDelete(id, date, currentScope());
  }
  commit();
}

function readMedModalDays(formEl) {
  const days = [];
  formEl.querySelectorAll('.med-day-btn.is-selected').forEach((b) => {
    const d = Number(b.dataset.medDay);
    if (Number.isInteger(d) && d >= 0 && d <= 6) days.push(d);
  });
  return days.length ? days : [0, 1, 2, 3, 4, 5, 6];
}

function syncMedModalSchedule() {
  const formEl = $('editor');
  if (!formEl) return;
  const unitInput = formEl.querySelector('input[name="unit"]');
  const cat = getMedCategory(parseMedUnit(unitInput?.value || 'med:capsule').cat).key;
  const days = readMedModalDays(formEl);
  const durEl = formEl.querySelector('input[name="durationDays"]');
  const rawDur = Math.round(Number(durEl?.value) || 0);
  const dur = rawDur >= 1 ? Math.min(365, rawDur) : 0;
  if (unitInput) unitInput.value = encodeMedUnit(cat, days, dur);

  const daysLabelEl = $('medDaysSummary');
  if (daysLabelEl) daysLabelEl.textContent = formatMedDaysSummary(days);

  formEl.querySelectorAll('.med-day-preset').forEach((btnEl) => {
    const p = btnEl.dataset.medDayPreset;
    const isAll = days.length === 7;
    const isWd = days.length === 5 && [1, 2, 3, 4, 5].every((d) => days.includes(d));
    const isWe = days.length === 2 && days.includes(0) && days.includes(6);
    btnEl.classList.toggle('is-on', (p === 'all' && isAll) || (p === 'weekdays' && isWd) || (p === 'weekends' && isWe));
  });

  formEl.querySelectorAll('.med-dur-chip').forEach((chipEl) => {
    chipEl.classList.toggle('is-on', Number(chipEl.dataset.medDur) === dur);
  });

  const dateVal = formEl.querySelector('input[name="date"]')?.value || date;
  const durPreview = $('medDurationPreview');
  if (durPreview) {
    if (!dur) {
      durPreview.textContent = `Ongoing · Starting ${safeDate(dateVal) ? fmt(dateVal, { month: 'short', day: 'numeric', year: 'numeric' }) : dateVal}`;
    } else if (safeDate(dateVal)) {
      const endIso = addMedDaysIso(dateVal, dur - 1);
      durPreview.textContent = `${dur} ${dur === 1 ? 'day' : 'days'} · ${fmt(dateVal, { month: 'short', day: 'numeric' })} – ${fmt(endIso, { month: 'short', day: 'numeric', year: 'numeric' })}`;
    } else {
      durPreview.textContent = `${dur} ${dur === 1 ? 'day' : 'days'}`;
    }
  }
}

function toggleMedModalDay(dayIndex) {
  const formEl = $('editor');
  if (!formEl) return;
  const target = formEl.querySelector(`.med-day-btn[data-med-day="${Number(dayIndex)}"]`);
  if (!target) return;
  const selected = formEl.querySelectorAll('.med-day-btn.is-selected');
  if (target.classList.contains('is-selected') && selected.length <= 1) {
    toast('Select at least one day');
    return;
  }
  const on = !target.classList.contains('is-selected');
  target.classList.toggle('is-selected', on);
  target.setAttribute('aria-pressed', String(on));
  syncMedModalSchedule();
}

function setMedModalDaysPreset(presetKey) {
  const formEl = $('editor');
  if (!formEl) return;
  const targetSet =
    presetKey === 'weekdays' ? new Set([1, 2, 3, 4, 5]) : presetKey === 'weekends' ? new Set([0, 6]) : new Set([0, 1, 2, 3, 4, 5, 6]);
  formEl.querySelectorAll('.med-day-btn').forEach((btnEl) => {
    const on = targetSet.has(Number(btnEl.dataset.medDay));
    btnEl.classList.toggle('is-selected', on);
    btnEl.setAttribute('aria-pressed', String(on));
  });
  syncMedModalSchedule();
}

function setMedModalDuration(days) {
  const formEl = $('editor');
  if (!formEl) return;
  const durEl = formEl.querySelector('input[name="durationDays"]');
  const dur = Math.max(0, Math.min(365, Math.round(Number(days) || 0)));
  if (durEl) durEl.value = dur > 0 ? String(dur) : '';
  syncMedModalSchedule();
}

function pickMedModalCat(catKey) {
  const cat = getMedCategory(catKey);
  const formEl = $('editor');
  if (!formEl) return;
  const unitInput = formEl.querySelector('input[name="unit"]');
  const prevParsed = parseMedUnit(unitInput?.value || 'med:capsule');
  const prevCat = getMedCategory(prevParsed.cat);
  if (unitInput) unitInput.value = encodeMedUnit(cat.key, readMedModalDays(formEl), prevParsed.durationDays);

  const tagInput = formEl.querySelector('input[name="tag"]');
  if (tagInput) {
    const curTag = String(tagInput.value || '').trim();
    if (!curTag || (prevCat && curTag === prevCat.defaultDosage)) {
      tagInput.value = cat.defaultDosage;
    }
  }

  formEl.querySelectorAll('.med-cat-btn').forEach((b) => {
    const on = b.dataset.medCat === cat.key;
    b.classList.toggle('is-selected', on);
    b.setAttribute('aria-pressed', String(on));
  });

  const preview = $('medModalPreview');
  if (preview) {
    preview.innerHTML = `<div class="med-mascot" data-med-state="happy">${medicineMascotSvg(cat.key, 'happy', 66)}</div>
      <div class="med-modal-preview-copy">
        <strong>${esc(cat.label)}</strong>
        <span>${esc(cat.desc)}</span>
      </div>`;
  }
}

function applyMedPreset(idx) {
  const preset = MED_PRESETS[Number(idx)];
  if (!preset) return;
  const formEl = $('editor');
  if (!formEl) return;
  const nameEl = formEl.querySelector('input[name="name"]');
  const timeEl = formEl.querySelector('input[name="time"]');
  const tagEl = formEl.querySelector('input[name="tag"]');
  if (nameEl) nameEl.value = preset.name;
  if (timeEl) timeEl.value = preset.time;
  if (tagEl) tagEl.value = preset.tag;
  const targetDays = new Set(Array.isArray(preset.days) ? preset.days : [0, 1, 2, 3, 4, 5, 6]);
  formEl.querySelectorAll('.med-day-btn').forEach((btnEl) => {
    const on = targetDays.has(Number(btnEl.dataset.medDay));
    btnEl.classList.toggle('is-selected', on);
    btnEl.setAttribute('aria-pressed', String(on));
  });
  setMedModalDuration(preset.durationDays || 0);
  pickMedModalCat(preset.cat);
}

function openMedicineEdit(rawId = '', defaultCat = '') {
  const id = rawId ? safeId(rawId) : '';
  const existing = id ? byId(id) : null;
  const x = existing && isMedicineItem(existing)
    ? existing
    : {
        name: '',
        date,
        time: '',
        note: '',
        value: 0,
        target: 100,
        unit: `med:${getMedCategory(defaultCat || 'capsule').key}`,
        tag: '',
        rate: 20,
      };
  const parsed = parseMedUnit(x.unit);
  const cat = getMedCategory(parsed.cat);
  const initialTag = x.tag || (existing ? '' : cat.defaultDosage);
  const startDate = safeDate(x.date) ? x.date : date;
  const dur = parsed.durationDays;

  const presetHtml = existing
    ? ''
    : `<div class="med-presets" aria-label="Quick medicine presets">
        <small>Quick presets</small>
        <div class="med-preset-chips">
          ${MED_PRESETS.map((p, idx) => `<button type="button" class="med-preset-btn" onclick="applyMedPreset(${idx})">${esc(p.name)}</button>`).join('')}
        </div>
      </div>`;

  const catGridHtml = `<div class="med-cat-section">
    <span class="med-field-label">Select medicine type</span>
    <div class="med-cat-grid" role="group" aria-label="Medicine category">
      ${MED_CATEGORIES.map((c) => {
        const selected = c.key === cat.key;
        return `<button type="button" class="med-cat-btn ${selected ? 'is-selected' : ''}" data-med-cat="${esc(c.key)}" aria-pressed="${selected}" onclick="pickMedModalCat('${esc(c.key)}')">
          <span class="med-cat-ico">${medicineMascotSvg(c.key, 'waiting', 44)}</span>
          <span class="med-cat-lbl">${esc(c.shortLabel)}</span>
        </button>`;
      }).join('')}
    </div>
  </div>`;

  const daysSectionHtml = `<div class="med-days-section">
    <div class="med-section-head">
      <span class="med-field-label">Days of the week</span>
      <span class="med-section-meta" id="medDaysSummary">${esc(formatMedDaysSummary(parsed.days))}</span>
    </div>
    <div class="med-day-presets">
      ${[
        ['all', 'Every day'],
        ['weekdays', 'Weekdays'],
        ['weekends', 'Weekends'],
      ]
        .map(([k, lbl]) => {
          const isAll = parsed.days.length === 7;
          const isWd = parsed.days.length === 5 && [1, 2, 3, 4, 5].every((d) => parsed.days.includes(d));
          const isWe = parsed.days.length === 2 && parsed.days.includes(0) && parsed.days.includes(6);
          const on = (k === 'all' && isAll) || (k === 'weekdays' && isWd) || (k === 'weekends' && isWe);
          return `<button type="button" class="med-day-preset ${on ? 'is-on' : ''}" data-med-day-preset="${k}" onclick="setMedModalDaysPreset('${k}')">${lbl}</button>`;
        })
        .join('')}
    </div>
    <div class="med-day-grid" role="group" aria-label="Select days of the week">
      ${WEEKDAY_ORDER.map((dow) => {
        const on = parsed.days.includes(dow);
        return `<button type="button" class="med-day-btn ${on ? 'is-selected' : ''}" data-med-day="${dow}" aria-pressed="${on}" onclick="toggleMedModalDay(${dow})">${esc(WEEKDAY_SHORT[dow])}</button>`;
      }).join('')}
    </div>
  </div>`;

  const durationSectionHtml = `<div class="med-duration-section">
    <div class="med-section-head">
      <span class="med-field-label">Duration &amp; start date</span>
      <span class="med-section-meta" id="medDurationPreview"></span>
    </div>
    <div class="med-dur-chips">
      ${[
        [0, 'Ongoing'],
        [3, '3d'],
        [5, '5d'],
        [7, '7d'],
        [10, '10d'],
        [14, '14d'],
        [30, '30d'],
      ]
        .map(
          ([dVal, lbl]) =>
            `<button type="button" class="med-dur-chip ${dur === dVal ? 'is-on' : ''}" data-med-dur="${dVal}" onclick="setMedModalDuration(${dVal})">${lbl}</button>`
        )
        .join('')}
    </div>
    <div class="med-form-row">
      <label>Start date<input name="date" type="date" value="${esc(startDate)}" required min="1000-01-01" max="9999-12-31" oninput="syncMedModalSchedule()"></label>
      <label>Duration (days)<input name="durationDays" type="number" min="0" max="365" step="1" value="${dur > 0 ? dur : ''}" placeholder="Ongoing (0 = no end)" oninput="syncMedModalSchedule()"></label>
    </div>
  </div>`;

  const previewBanner = `<div class="med-modal-preview" id="medModalPreview">
    <div class="med-mascot" data-med-state="happy">${medicineMascotSvg(cat.key, 'happy', 66)}</div>
    <div class="med-modal-preview-copy">
      <strong>${esc(cat.label)}</strong>
      <span>${esc(cat.desc)}</span>
    </div>
  </div>`;

  form(
    existing ? 'Edit medicine' : 'Add medicine',
    previewBanner +
      presetHtml +
      catGridHtml +
      `<input type="hidden" name="unit" value="${esc(encodeMedUnit(cat.key, parsed.days, dur))}">` +
      field('name', 'Name', x.name, 'text', 'required maxlength="120" placeholder="e.g. Morning Vitamin D3"') +
      daysSectionHtml +
      durationSectionHtml +
      `<div class="med-form-row">
        ${field('time', 'Scheduled time (optional)', x.time || '', 'time', '')}
        ${field('tag', 'Dosage / note', initialTag, 'text', 'maxlength="120" placeholder="e.g. 1 capsule · With food"')}
      </div>` +
      area('note', 'Instructions (optional)', x.note || '', 2),
    (a) => {
      const unitInfo = parseMedUnit(a.unit || '');
      const chosenCat = unitInfo.cat;
      const chosenDays = unitInfo.days;
      const chosenDur =
        a.durationDays === '' || a.durationDays == null
          ? 0
          : Math.max(0, Math.min(365, Math.round(Number(a.durationDays) || 0)));
      const cleanDate = safeDate(a.date) ? String(a.date) : startDate;
      const cleanTime = safeTime(a.time) ? String(a.time || '') : '';
      const encodedUnit = encodeMedUnit(chosenCat, chosenDays, chosenDur);
      const o = {
        ...x,
        id: existing?.id || uid(),
        kind: 'Self care',
        name: String(a.name || '').trim().slice(0, 120),
        date: cleanDate,
        time: cleanTime,
        tag: String(a.tag || '').trim().slice(0, 120),
        unit: encodedUnit,
        note: String(a.note || '').slice(0, 4000),
        checked: false,
        target: 100,
        value: 0,
        rate: 20,
      };
      if (existing) Object.assign(existing, o);
      else db.items.push(o);
      medFocusId = o.id;
      toast('Saved · Medicine');
    },
    existing ? btn('Delete', `removeItem('${safeId(existing.id)}')`, 'mini') : ''
  );
  syncMedModalSchedule();
}

function chart(fn, k = date) {
  return `<div class="chart">${week(k)
    .map((a) => {
      const [v, t] = fn(a);
      return `<div>${esc(t)}<i style="height:${Math.max(4, Math.min(100, v) * 0.56)}px"></i>${esc(fmt(a, { weekday: 'short' }).slice(0, 1))}</div>`;
    })
    .join('')}</div>`;
}

function sleep() {
  return `<article class="sleep">
    ${title('Sleep', '<span id="restLabel" class="sleep-badge"></span>')}
    <svg id="arc" viewBox="0 -8 240 140">
      <defs>
        <linearGradient id="sleepArcGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#c3b4ff"/>
          <stop offset="100%" stop-color="#f7d6ff"/>
        </linearGradient>
      </defs>
      <circle cx="38" cy="24" r="1.4" fill="#fff" opacity=".6"/><circle cx="198" cy="28" r="1.6" fill="#fff" opacity=".7"/>
      <circle cx="78" cy="18" r="1" fill="#fff" opacity=".5"/><circle cx="164" cy="20" r="1.2" fill="#fff" opacity=".55"/>
      <path d="M26 112 A94 94 0 0 1 214 112" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="8" stroke-linecap="round"/>
      <path id="trail" d="M26 112 A94 94 0 0 1 214 112" fill="none" stroke="url(#sleepArcGrad)" stroke-width="8" stroke-linecap="round" pathLength="100"/>
      <path class="sleep-arc-hit" d="M26 112 A94 94 0 0 1 214 112" fill="none" stroke="transparent" stroke-width="22" stroke-linecap="round"/>
      <g id="moon">
        <circle r="19" fill="rgba(227,214,255,.22)"/>
        <circle r="13" fill="#fff7d6"/>
        <circle r="10.5" cx="4" cy="-3" fill="#2c275e"/>
      </g>
      <text id="hours" x="120" y="88" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-size="34" fill="#fff"></text>
      <text x="120" y="109" text-anchor="middle" font-size="11.5" fill="rgba(255,255,255,.76)">Drag the moon</text>
    </svg>
    <input aria-label="Sleep duration" type="range" id="slider" min="0" max="12" step=".25" oninput="rest(+value)" onchange="commit()">
    <div id="restChart"></div>
  </article>`;
}

function rest(x) {
  day.sleep = x;
  save();
  const v = x ?? 6;
  const hrsEl = $('hours');
  if (hrsEl) hrsEl.textContent = x === null ? '–' : `${v}h`;
  const lblEl = $('restLabel');
  if (lblEl) {
    lblEl.textContent =
      x === null
        ? `Goal ${db.sleep}h`
        : x >= db.sleep
          ? 'Well rested'
          : `${(db.sleep - x).toFixed(x % 1 ? 1 : 0)}h to goal`;
  }
  const sl = $('slider');
  if (sl) sl.value = v;
  const tr = $('trail');
  if (tr) tr.setAttribute('stroke-dasharray', `${((x || 0) / 12) * 100} 100`);
  const mn = $('moon');
  if (mn) {
    mn.setAttribute(
      'transform',
      `translate(${120 - 94 * Math.cos((v * Math.PI) / 12)} ${112 - 94 * Math.sin((v * Math.PI) / 12)})`
    );
  }
  const rc = $('restChart');
  if (rc) rc.innerHTML = chart((k) => [pct(read(k).sleep, 12), read(k).sleep ?? '–']);
}

function sleepControl() {
  rest(day.sleep);
  const a = $('arc');
  if (!a) return;
  let dragging = false;

  const toSvgPt = (e) => {
    const ctm = a.getScreenCTM?.();
    if (ctm) {
      const pt = a.createSVGPoint();
      pt.x = e.clientX;
      pt.y = e.clientY;
      return pt.matrixTransform(ctm.inverse());
    }
    const b = a.getBoundingClientRect();
    return {
      x: ((e.clientX - b.left) / (b.width || 1)) * 240,
      y: ((e.clientY - b.top) / (b.height || 1)) * 140 - 8,
    };
  };

  const drag = (e) => {
    const pt = toSvgPt(e);
    const h = Math.round((48 * Math.atan2(Math.max(0, 112 - pt.y), 120 - pt.x)) / Math.PI) / 4;
    rest(Math.max(0, Math.min(12, h)));
  };

  a.onpointerdown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (!e.target?.closest?.('#moon, .sleep-arc-hit')) return;
    const pt = toSvgPt(e);
    if (pt.x < 0 || pt.x > 240 || pt.y < -8 || pt.y > 132) return;
    e.preventDefault();
    dragging = true;
    a.setPointerCapture(e.pointerId);
    drag(e);
  };
  a.onpointermove = (e) => {
    if (dragging && a.hasPointerCapture(e.pointerId)) drag(e);
  };
  a.onpointerup = (e) => {
    if (!dragging) return;
    if (a.hasPointerCapture(e.pointerId)) a.releasePointerCapture(e.pointerId);
  };
  a.onpointercancel = (e) => {
    if (!dragging) return;
    if (a.hasPointerCapture(e.pointerId)) a.releasePointerCapture(e.pointerId);
  };
  a.onlostpointercapture = () => {
    if (!dragging) return;
    dragging = false;
    commit();
  };
}

function journal() {
  return `<article class="wide">${title('Daily journal', btn('Print / Save PDF', 'printNote()', 'mini'))}
    <label>Short summary<textarea rows="2" maxlength="4000" aria-label="Short summary" placeholder="One honest line about today…" id="note" oninput="updateJournalNote(value)" onchange="refreshNote()">${esc(day.note)}</textarea></label>
    ${area('memory', 'Details', day.memory, 5).replace('<textarea', '<textarea maxlength="20000" placeholder="Write the details of your day…" oninput="setDayField(\'memory\',value)"')}
    <div class="row">${btn('Save journal', 'saveJournalClick()', 'primary')}${btn('History', 'historyList()')}</div></article>`;
}

function updateJournalNote(value) {
  day.note = value;
  save();
  const xpEl = $('heroXp');
  if (xpEl) xpEl.textContent = `${xp(date)} XP`;
  const stEl = $('heroStreak');
  if (stEl) stEl.textContent = `${streakDays()} d`;
}

function saveJournalClick() {
  commit();
  toast(failed ? 'Temporary only' : formatSyncLabel(syncState));
}

function refreshNote() {
  const a = document.querySelector('.habitgrid');
  if (a) {
    a.parentElement.outerHTML = habits();
    if ($('art')) {
      $('art').parentElement.outerHTML = hero();
      startArt();
    }
  }
}

function historyList() {
  const html =
    Object.keys(db.days)
      .sort()
      .reverse()
      .filter((k) => safeDate(k) && (read(k).note || read(k).memory))
      .map((k) => `<p>${btn(esc(k), `go('Journal','${k}')`)} ${esc((read(k).note || read(k).memory).slice(0, 80))}</p>`)
      .join('') || 'No entries yet';
  popup('Journal history', html);
}

function printNote() {
  const el = document.createElement('div');
  el.style.whiteSpace = 'pre-wrap';
  el.textContent = `${fmt(date)} · ${date.slice(0, 4)}\n\n${day.note}\n\n${day.memory || ''}\n\n${day.grateful || ''}`;
  document.body.append(el);
  document.querySelector('main').hidden = true;
  $('side').style.display = 'none';
  window.print();
  el.remove();
  document.querySelector('main').hidden = false;
  $('side').style.display = '';
}

function energyMeta(v) {
  if (v < 30) return { label: 'Low', tier: 'low', icon: 'Moon', color: '#8e95d8' };
  if (v < 65) return { label: 'Steady', tier: 'steady', icon: 'Sun', color: '#efb84b' };
  return { label: 'Energized', tier: 'high', icon: 'Flame', color: '#f27f44' };
}

function energyLabel(v) {
  return energyMeta(v).label;
}

function pulseClass(el, cls) {
  if (!el) return;
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}

function updateEnergy(v) {
  const n = Math.max(0, Math.min(100, Math.round(Number(v) || 0)));
  const meta = energyMeta(n);
  day.energy = n;
  save();

  const card = $('moodCard');
  const prevTier = card ? card.dataset.energyTier : '';
  if (card) {
    card.dataset.energyTier = meta.tier;
    card.style.setProperty('--energy', String(n));
    card.style.setProperty('--energy-pct', `${n}%`);
    card.style.setProperty('--energy-color', meta.color);
  }

  const lbl = $('energyLbl');
  if (lbl) lbl.textContent = `${meta.label} · ${n}%`;

  const spark = $('energySpark');
  if (spark && prevTier !== meta.tier) {
    spark.innerHTML = navIcon(meta.icon, 13);
    pulseClass(spark, 'energy-pop');
    const activeMood = card ? card.querySelector('.mood-btn.mood-active') : null;
    pulseClass(activeMood, 'mood-spark');
  }
}

function updateGoodThing(idx, val) {
  const lines = String(day.grateful || '').split('\n');
  while (lines.length < 3) lines.push('');
  lines[idx] = String(val ?? '').replace(/\r?\n/g, ' ');
  day.grateful = lines.slice(0, 3).join('\n').trimEnd();
  save();
}

function mood() {
  const moodNames = ['Rough', 'Low', 'Okay', 'Good', 'Great'];
  const moodSub = day.mood != null ? `Feeling ${moodNames[day.mood].toLowerCase()}` : 'Pick a mood & energy';
  const eVal = Math.max(0, Math.min(100, Math.round(Number(day.energy ?? 60))));
  const meta = energyMeta(eVal);
  const gLines = String(day.grateful || '').split('\n');
  const moodTones = ['#b8b3c7', '#b7a4e6', '#e6cf93', '#f4c66a', '#f79f3f'];
  return `<article id="moodCard" class="mood-card" data-energy-tier="${meta.tier}" style="--energy:${eVal};--energy-pct:${eVal}%;--energy-color:${meta.color}">
    ${title('How do you feel?', `<small>${esc(moodSub)}</small>`)}
    <div class="mood-row" role="radiogroup" aria-label="Mood">${moodNames
      .map(
        (s, i) =>
          `<button type="button" role="radio" data-mood="${i}" style="--mood-tone:${moodTones[i]}" aria-checked="${day.mood === i}" class="mood-btn ${day.mood === i ? 'mood-active' : ''}" onclick="setMood(${i})"><span class="mood-face-wrap">${moodFaceSvg(i)}</span><span>${esc(s)}</span></button>`
      )
      .join('')}</div>
    <div class="energy-box">
      <div class="energy-head">
        <span class="energy-title"><span id="energySpark" class="energy-spark" aria-hidden="true">${navIcon(meta.icon, 13)}</span><span class="dim">How's your energy?</span></span>
        <strong id="energyLbl">${meta.label} · ${eVal}%</strong>
      </div>
      <input class="energy-slider" aria-label="Energy level" type="range" min="0" max="100" value="${eVal}" oninput="updateEnergy(+value)">
      <div class="energy-scale" aria-hidden="true"><span>Low</span><span>Steady</span><span>Energized</span></div>
    </div>
    <small style="font-weight:600">Three good things</small>
    <div class="good-things">${[0, 1, 2]
      .map(
        (i) =>
          `<div class="good-row"><span class="good-num">${i + 1}</span><input type="text" placeholder="${['Morning light', 'A small win', 'Something kind'][i]}" value="${esc(gLines[i] || '')}" oninput="updateGoodThing(${i},value)" maxlength="120" aria-label="Good thing ${i + 1}"></div>`
      )
      .join('')}</div>
  </article>`;
}

function triggerMoodBurst(btnEl, moodIndex) {
  if (!btnEl) return;
  const wrap = btnEl.querySelector('.mood-face-wrap') || btnEl;
  wrap.querySelectorAll('.mood-burst').forEach((el) => el.remove());

  const count = moodIndex === 4 ? 10 : moodIndex === 3 ? 7 : moodIndex === 2 ? 4 : 0;
  const burst = document.createElement('span');
  burst.className = 'mood-burst';
  burst.setAttribute('aria-hidden', 'true');

  const ring = document.createElement('i');
  ring.className = 'mood-ring';
  burst.appendChild(ring);

  for (let k = 0; k < count; k++) {
    const dot = document.createElement('i');
    dot.className = `mood-particle ${k % 2 === 0 && moodIndex >= 3 ? 'is-star' : ''}`;
    const angle = (360 / count) * k - 90;
    const dist = moodIndex === 4 ? 26 + (k % 2) * 5 : moodIndex === 3 ? 22 + (k % 2) * 4 : 19;
    dot.style.setProperty('--ang', `${angle}deg`);
    dot.style.setProperty('--dist', `${dist}px`);
    dot.style.setProperty('--delay', `${(k % 3) * 75}ms`);
    burst.appendChild(dot);
  }

  wrap.appendChild(burst);
  pulseClass(btnEl, 'mood-spark');
  setTimeout(() => burst.remove(), 1650);
}

function setMood(i) {
  day.mood = i;
  commit();
  const activeMood = $('moodCard')?.querySelector(`.mood-btn[data-mood="${i}"]`);
  triggerMoodBurst(activeMood, i);
}

function balance() {
  const activeCareCount = items('Self care').filter((x) => !isMedicineItem(x) || evaluateMedSchedule(x, date).scheduled).length;
  const arr = [
    ['Tasks', pct(complete(tasks(date)), tasks(date).length)],
    ['Habits', pct(num(date), hab(date).length)],
    ['Self care', pct(Math.min(day.care.length, activeCareCount), activeCareCount)],
  ];
  const n = Math.round(arr.reduce((a, b) => a + b[1], 0) / 3);
  return `<article>${title('Life balance')}<div class="flex"><svg width="135" viewBox="0 0 140 140">${arr
    .map(
      ([, p], i) =>
        `<circle cx="70" cy="70" r="${62 - i * 11}" stroke-width="8" fill="none" stroke="${colors[i]}" opacity=".15"/><circle cx="70" cy="70" r="${62 - i * 11}" stroke-width="8" fill="none" stroke="${colors[i]}" pathLength="100" stroke-dasharray="${p} 100" transform="rotate(-90 70 70)"/>`
    )
    .join('')}<text x="70" y="77" text-anchor="middle" fill="currentColor" font-size="20">${n}%</text></svg><div class="grow">${arr
    .map(([l, p], i) => `<p><span style="color:${colors[i]}">●</span> ${l} · ${p}%</p>`)
    .join('')}</div></div></article>`;
}

// ============================================================================
// Sticky Notes Desk & Subject Notebooks (Real Pages, Custom Lines & Swipes)
// ============================================================================
function getNoteItems() {
  return items('Notebook').filter(isStickyNoteItem);
}

function getNotebookCovers() {
  return items('Notebook')
    .filter(isNotebookCoverItem)
    .sort((a, b) => Number(Boolean(b.checked)) - Number(Boolean(a.checked)) || String(b.date || '').localeCompare(String(a.date || '')) || String(a.name || '').localeCompare(String(b.name || '')));
}

function getNotebookPages(notebookId) {
  const cleanId = safeId(notebookId);
  if (!cleanId) return [];
  return items('Notebook')
    .filter((x) => isNotebookPageItem(x) && parseNotebookPageUnit(x.unit) === cleanId)
    .sort((a, b) => (Number(a.value) || 0) - (Number(b.value) || 0) || String(a.id).localeCompare(String(b.id)));
}

function getNotebookConfig(nb) {
  return parseNotebookUnit(nb?.unit) || { cover: 'cocoa', style: 'margin', lines: NOTEBOOK_DEFAULT_LINES, tint: 'default' };
}

function readNbPrefs() {
  try {
    const raw = localStorage.getItem(NB_PREFS_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return {
      font: normalizeNotebookFont(parsed?.font || 'serif'),
      lastEdited: parsed?.lastEdited && typeof parsed.lastEdited === 'object' ? parsed.lastEdited : {},
    };
  } catch {
    return { font: 'serif', lastEdited: {} };
  }
}

function writeNbPrefs(next) {
  try {
    localStorage.setItem(NB_PREFS_KEY, JSON.stringify(next));
  } catch {}
}

function getNbFontPref() {
  return readNbPrefs().font;
}

function setNotebookFont(fontKey) {
  const nextFont = normalizeNotebookFont(fontKey);
  const prefs = readNbPrefs();
  prefs.font = nextFont;
  writeNbPrefs(prefs);
  const wrap = $('nbReaderWrap');
  if (wrap) wrap.setAttribute('data-nb-font', nextFont);
  document.querySelectorAll('.nb-font-chip, .nb-menu-font-btn').forEach((b) => {
    const on = b.dataset.font === nextFont;
    b.classList.toggle('is-on', on);
    b.setAttribute('aria-pressed', String(on));
  });
  const subEl = $('nbReaderSub');
  const nb = byId(activeNotebookId);
  if (subEl && nb) {
    const cfg = getNotebookConfig(nb);
    const styleLabel = PAPER_STYLES.find((p) => p.key === cfg.style)?.label || 'Ruled';
    const fontLabel = NOTEBOOK_FONTS.find((f) => f.key === nextFont)?.label || 'Book Serif';
    subEl.textContent = [nb.tag || 'General', `${cfg.lines} lines`, styleLabel, fontLabel].join(' · ');
  }
}

function recordNbLastEdited(nbId, pageNum) {
  const cleanId = safeId(nbId);
  const numVal = Math.floor(Number(pageNum));
  if (!cleanId || !Number.isFinite(numVal) || numVal < 1) return;
  const prefs = readNbPrefs();
  prefs.lastEdited[cleanId] = numVal;
  writeNbPrefs(prefs);
}

function getNbLastEdited(nbId) {
  const cleanId = safeId(nbId);
  if (!cleanId) return 0;
  const val = Number(readNbPrefs().lastEdited[cleanId]);
  return Number.isFinite(val) && val >= 1 ? Math.floor(val) : 0;
}

function getNotebookRibbonIndex(pagesList) {
  if (!Array.isArray(pagesList)) return -1;
  return pagesList.findIndex((p) => Boolean(p?.checked));
}

function setNbSaveStatus(status = 'saved') {
  nbSaveState = status === 'saving' ? 'saving' : 'saved';
  const label = nbSaveState === 'saving' ? 'Saving…' : 'Saved';
  const el = $('nbSaveState');
  if (el) {
    el.textContent = label;
    el.classList.toggle('is-saving', nbSaveState === 'saving');
  }
  const kbEl = $('nbKbSaveState');
  if (kbEl) {
    kbEl.textContent = label;
    kbEl.classList.toggle('is-saving', nbSaveState === 'saving');
  }
}

function flushActiveNotebookPage(quietSave = false) {
  if (nbSaveTimer) {
    clearTimeout(nbSaveTimer);
    nbSaveTimer = null;
  }
  if (!activeNotebookId) return false;
  const titleEl = $('nbPageTitleInput');
  const bodyEl = $('nbPageTextarea');
  if (!bodyEl && !titleEl) return false;
  const pagesList = getNotebookPages(activeNotebookId);
  const page = pagesList[activeNotebookPageIndex];
  if (!page) return false;
  const nextTitle = titleEl ? String(titleEl.value || '').trim().slice(0, 160) : page.name;
  const nextBody = bodyEl ? String(bodyEl.value || '').slice(0, 10000) : page.note;
  if (nextTitle !== page.name || nextBody !== page.note) {
    page.name = nextTitle;
    page.note = nextBody;
    page.date = safeDate(date) ? date : page.date || today();
    recordNbLastEdited(activeNotebookId, activeNotebookPageIndex + 1);
    const nb = byId(activeNotebookId);
    if (nb) nb.value = activeNotebookPageIndex + 1;
    if (quietSave) save();
    setNbSaveStatus('saved');
    return true;
  }
  setNbSaveStatus('saved');
  return false;
}

function updateNbOverflowUi() {
  const bodyEl = $('nbPageTextarea');
  const promptEl = $('nbOverflowPrompt');
  const wordsEl = $('nbPageWords');
  if (wordsEl && bodyEl) {
    const wc = noteWordCount(bodyEl.value || '');
    wordsEl.textContent = `${wc} ${wc === 1 ? 'word' : 'words'}`;
  }
  if (!bodyEl || !promptEl) return;
  const overflow = bodyEl.scrollHeight > bodyEl.clientHeight + 4;
  promptEl.hidden = !overflow;
}

function scheduleActivePageSave() {
  updateNbOverflowUi();
  setNbSaveStatus('saving');
  if (nbSaveTimer) clearTimeout(nbSaveTimer);
  nbSaveTimer = setTimeout(() => {
    flushActiveNotebookPage(true);
  }, 420);
}

function createNotebookRecord({
  name = 'Everyday',
  tag = 'Personal',
  cover = 'cocoa',
  style = 'margin',
  lines = NOTEBOOK_DEFAULT_LINES,
  tint = 'default',
  firstTitle = '',
  firstBody = '',
} = {}) {
  const nbId = uid();
  const todayIso = safeDate(date) ? date : today();
  const nbCover = {
    id: nbId,
    kind: 'Notebook',
    name: String(name || 'Notebook').trim().slice(0, 160) || 'Notebook',
    date: todayIso,
    time: '',
    checked: false,
    note: '',
    tag: String(tag || '').trim().slice(0, 64),
    unit: encodeNotebookUnit({ cover, style, lines, tint }),
    target: 100,
    value: 1,
    rate: 20,
  };
  const page1 = {
    id: uid(),
    kind: 'Notebook',
    name: String(firstTitle || '').trim().slice(0, 160),
    date: todayIso,
    time: '',
    checked: false,
    note: String(firstBody || '').slice(0, 10000),
    tag: '',
    unit: encodeNotebookPageUnit(nbId),
    target: 100,
    value: 1,
    rate: 20,
  };
  db.items.push(nbCover, page1);
  return nbCover;
}

function startEverydayNotebook() {
  const nb = createNotebookRecord({
    name: 'Everyday Notebook',
    tag: 'Personal',
    cover: 'cocoa',
    style: 'margin',
    lines: 18,
    tint: 'ivory',
  });
  save();
  openNotebook(nb.id, 0);
}

function captureOriginRect(originEl) {
  try {
    if (!originEl || typeof originEl.getBoundingClientRect !== 'function') return null;
    const r = originEl.getBoundingClientRect();
    if (!r || r.width < 12 || r.height < 12) return null;
    return { left: r.left, top: r.top, width: r.width, height: r.height };
  } catch {
    return null;
  }
}

function teardownNbKeyboardWatch() {
  if (typeof nbVvCleanup === 'function') {
    nbVvCleanup();
    nbVvCleanup = null;
  }
  nbKbOpen = false;
  document.body.classList.remove('nb-kb-open');
}

function resetNbTurnState() {
  if (typeof nbActiveTurnCleanup === 'function') {
    nbActiveTurnCleanup();
    nbActiveTurnCleanup = null;
  }
  nbTurnLock = false;
}

function openNotebook(rawId, targetPageIndex = null, originEl = null) {
  resetNbTurnState();
  flushActiveNotebookPage(true);
  if ($('modal')?.open) closePop();
  const id = safeId(rawId);
  const nb = id ? byId(id) : null;
  if (!nb || !isNotebookCoverItem(nb)) return;

  let pagesList = getNotebookPages(id);
  if (!pagesList.length) {
    db.items.push({
      id: uid(),
      kind: 'Notebook',
      name: '',
      date: safeDate(date) ? date : today(),
      time: '',
      checked: false,
      note: '',
      tag: '',
      unit: encodeNotebookPageUnit(id),
      target: 100,
      value: 1,
      rate: 20,
    });
    save();
    pagesList = getNotebookPages(id);
  }

  const resumeNum = resolveNotebookResumePage({
    savedPageNum: Number(nb.value) || 1,
    lastEditedPageNum: getNbLastEdited(id),
    totalPages: pagesList.length,
  });

  activeNotebookId = id;
  nbOverlayJustOpened = true;
  notebookSettingsOpen = false;
  notebookIndexOpen = false;
  notebookMenuOpen = false;
  nbTurningSnapshot = null;
  nbClosingCoverSnapshot = null;
  nbSaveState = 'saved';
  nbLiftOriginRect = targetPageIndex == null ? captureOriginRect(originEl) : null;

  if (targetPageIndex != null && Number.isInteger(Number(targetPageIndex))) {
    activeNotebookPageIndex = Math.max(0, Math.min(pagesList.length - 1, Number(targetPageIndex)));
    nb.value = activeNotebookPageIndex + 1;
    notebookViewMode = 'page';
    notebookFlipDir = 'open';
  } else {
    activeNotebookPageIndex = Math.max(0, Math.min(pagesList.length - 1, resumeNum - 1));
    notebookViewMode = 'cover';
    notebookFlipDir = 'cover-lift';
  }

  if (view === 'Library') {
    notebookReturnView = 'Library';
  } else {
    notebookReturnView = 'Notes';
    if (view !== 'Notes') view = 'Notes';
  }
  pushBackState({ daynouraView: notebookReturnView, date, notebookId: id });
  render();
}

function openNotebookFromCover(targetPageIndex = null) {
  if (nbTurnLock) return;
  const nb = byId(activeNotebookId);
  if (!nb || !isNotebookCoverItem(nb)) return;
  const pagesList = getNotebookPages(nb.id);
  if (!pagesList.length) return;
  const nextIdx =
    targetPageIndex != null && Number.isFinite(Number(targetPageIndex))
      ? Math.max(0, Math.min(pagesList.length - 1, Math.floor(Number(targetPageIndex))))
      : 0;

  if (notebookViewMode === 'cover' && !isNbReducedMotion() && $('nbStage')?.querySelector('.nb-closed-cover')) {
    const session = mountLiveNbCoverOpenStage({ nb, pagesList, toIdx: nextIdx });
    if (session) {
      animateNbTurnSession(session, {
        fromProgress: 0,
        toProgress: 1,
        commitOnFinish: true,
        nbId: nb.id,
        durationMs: 680,
      });
      return;
    }
  }

  resetNbTurnState();
  activeNotebookPageIndex = nextIdx;
  nb.value = nextIdx + 1;
  notebookViewMode = 'page';
  notebookFlipDir = isNbReducedMotion() ? '' : 'open';
  notebookIndexOpen = false;
  notebookMenuOpen = false;
  notebookSettingsOpen = false;
  nbLiftOriginRect = null;
  nbTurningSnapshot = null;
  nbClosingCoverSnapshot = null;
  save();
  render();
}

function handleNotebookCoverClick() {
  if (nbTurnLock || Date.now() <= suppressNbSwipeClickUntil) return;
  openNotebookFromCover(0);
}

function showNotebookCover() {
  resetNbTurnState();
  const nb = byId(activeNotebookId);
  if (!nb) return;
  flushActiveNotebookPage(true);
  teardownNbKeyboardWatch();
  const pagesList = getNotebookPages(nb.id);
  nbClosingCoverSnapshot =
    notebookViewMode === 'page' && pagesList[activeNotebookPageIndex]
      ? captureNbPageSnapshot(nb, pagesList[activeNotebookPageIndex], activeNotebookPageIndex, pagesList.length, 'close')
      : null;
  notebookViewMode = 'cover';
  notebookFlipDir = nbClosingCoverSnapshot ? 'cover-close' : 'cover-lift';
  notebookIndexOpen = false;
  notebookSettingsOpen = false;
  notebookMenuOpen = false;
  nbLiftOriginRect = null;
  nbTurningSnapshot = null;
  render();
}

function openNotebookFromToday(rawId, originEl = null) {
  notebookReturnView = 'Notes';
  view = 'Notes';
  openNotebook(rawId, null, originEl);
}

function openNotebookFromLibrary(rawId, originEl = null) {
  notebookReturnView = 'Library';
  view = 'Library';
  openNotebook(rawId, null, originEl);
}

function playNotebookReturnToShelf(ghostData) {
  if (!ghostData || !ghostData.id || !ghostData.rect) return;
  const reduced =
    document.body.classList.contains('still') ||
    (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (reduced) return;

  const targetSlot = document.querySelector(`[data-nb-shelf-id="${ghostData.id}"]`);
  if (!targetSlot) return;
  const destRect = targetSlot.getBoundingClientRect();
  const delta = computeShelfReturnTransform(ghostData.rect, destRect);
  if (!delta) return;

  const ghost = document.createElement('div');
  ghost.className = 'nb-return-ghost';
  ghost.setAttribute('aria-hidden', 'true');
  ghost.style.left = `${ghostData.rect.left}px`;
  ghost.style.top = `${ghostData.rect.top}px`;
  ghost.style.width = `${ghostData.rect.width}px`;
  ghost.style.height = `${ghostData.rect.height}px`;
  ghost.style.setProperty('--nb-cover', ghostData.cover);
  ghost.style.setProperty('--nb-spine', ghostData.spine);
  ghost.style.setProperty('--nb-ink', ghostData.ink);
  ghost.innerHTML = `<span class="nb-return-ghost-spine"></span><strong class="nb-return-ghost-title">${esc(ghostData.title || '')}</strong>`;

  targetSlot.style.visibility = 'hidden';
  document.body.appendChild(ghost);
  void ghost.offsetWidth;

  requestAnimationFrame(() => {
    ghost.style.transition = 'transform 560ms cubic-bezier(.22,.72,.2,1), opacity 480ms ease, border-radius 520ms ease';
    ghost.style.transform = `translate3d(${delta.dx}px, ${delta.dy}px, 0) scale(${delta.sx}, ${delta.sy})`;
    ghost.style.opacity = '0.94';
  });

  setTimeout(() => {
    targetSlot.style.visibility = '';
    ghost.remove();
  }, 600);
}

function closeNotebook() {
  resetNbTurnState();
  flushActiveNotebookPage(true);
  teardownNbKeyboardWatch();
  if (nbLeafCleanupTimer) {
    clearTimeout(nbLeafCleanupTimer);
    nbLeafCleanupTimer = null;
  }

  const closingNb = activeNotebookId ? byId(activeNotebookId) : null;
  const closingEl = document.querySelector('.nb-closed-cover') || document.querySelector('#nbActiveSheet');
  let ghostData = null;
  if (closingNb && isNotebookCoverItem(closingNb) && closingEl) {
    const r = closingEl.getBoundingClientRect();
    if (r.width > 20 && r.height > 20) {
      const cfg = getNotebookConfig(closingNb);
      const cov = getNotebookCover(cfg.cover);
      ghostData = {
        id: safeId(closingNb.id),
        rect: { left: r.left, top: r.top, width: r.width, height: r.height },
        cover: cov.cover,
        spine: cov.spine,
        ink: cov.ink,
        title: closingNb.name || 'Notebook',
      };
    }
  }

  activeNotebookId = '';
  nbOverlayJustOpened = false;
  view = notebookReturnView === 'Library' ? 'Library' : 'Notes';
  notebookReturnView = 'Notes';
  notebookViewMode = 'page';
  notebookSettingsOpen = false;
  notebookIndexOpen = false;
  notebookMenuOpen = false;
  notebookFlipDir = '';
  nbLiftOriginRect = null;
  nbTurningSnapshot = null;
  nbClosingCoverSnapshot = null;
  nbClosingToShelf = ghostData;
  if (typeof window !== 'undefined' && window.history?.state?.notebookId && window.history?.replaceState) {
    try {
      window.history.replaceState({ daynouraView: view, date }, '');
    } catch {
      // Ignore history errors in restricted contexts
    }
  }
  render();
  if (nbClosingToShelf) {
    const pending = nbClosingToShelf;
    nbClosingToShelf = null;
    playNotebookReturnToShelf(pending);
  }
}

function captureNbPageSnapshot(nb, page, idx, total, dir) {
  if (!nb || !page) return null;
  const cfg = getNotebookConfig(nb);
  const metrics = calcSheetLineMetrics(cfg.lines);
  return {
    dir,
    title: String(page.name || ''),
    note: String(page.note || ''),
    pageNum: idx + 1,
    totalPages: total,
    dateStr: safeDate(page.date) ? fmt(page.date, { month: 'short', day: 'numeric' }) : '',
    bookmarked: Boolean(page.checked),
    style: cfg.style,
    tint: cfg.tint,
    lines: metrics.lines,
    lineHeight: metrics.lineHeight,
    fontSize: metrics.fontSize,
    sheetHeight: metrics.sheetHeight,
    wordCount: noteWordCount(page.note || ''),
  };
}

function isNbReducedMotion() {
  return (
    document.body.classList.contains('still') ||
    (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  );
}

function buildNbUnderSheetEl(leafData, stackLayers) {
  const wrap = document.createElement('div');
  wrap.className = 'nb-turn-under-sheet';
  wrap.setAttribute('aria-hidden', 'true');
  wrap.innerHTML = `<div class="nb-sheet is-staged-under" data-note-tint="${esc(leafData.tint)}" data-paper-style="${esc(leafData.style)}" data-stack-layers="${stackLayers}" style="--nb-lines:${leafData.lines};--nb-line-h:${leafData.lineHeight}px;--nb-font-size:${leafData.fontSize}px;--nb-sheet-h:${leafData.sheetHeight}px">
      <span class="nb-sheet-binding"></span>
      <span class="nb-sheet-paper-grain"></span>
      ${leafData.bookmarked ? '<span class="nb-sheet-bookmark-static"></span>' : ''}
      <div class="nb-sheet-top">
        <span class="nb-leaf-title ${leafData.title ? '' : 'is-empty'}">${esc(leafData.title || 'Page title…')}</span>
        <span class="nb-sheet-top-meta num">${leafData.dateStr ? esc(leafData.dateStr) : `p.${leafData.pageNum}`}</span>
      </div>
      <div class="nb-sheet-surface"><pre class="nb-leaf-body ${leafData.note ? '' : 'is-empty'}">${esc(leafData.note || 'Write on this page…')}</pre></div>
      <div class="nb-sheet-foot num">
        <div class="nb-foot-left">
          <span>${leafData.wordCount} ${leafData.wordCount === 1 ? 'word' : 'words'}</span>
          <span class="nb-meta-sep">·</span>
          <span>Saved</span>
        </div>
        <span class="nb-page-stamp">${leafData.pageNum} / ${leafData.totalPages}</span>
      </div>
    </div>
    <span class="nb-turn-under-shadow"></span>`;
  return wrap;
}

function buildNbTurnLeafEl(leafData, dir, stackLayers) {
  const leaf = document.createElement('div');
  leaf.className = `nb-turn-leaf is-live is-${dir}`;
  leaf.setAttribute('aria-hidden', 'true');
  leaf.innerHTML = `<div class="nb-leaf-face nb-leaf-front nb-sheet" data-note-tint="${esc(leafData.tint)}" data-paper-style="${esc(leafData.style)}" data-stack-layers="${stackLayers}" style="--nb-lines:${leafData.lines};--nb-line-h:${leafData.lineHeight}px;--nb-font-size:${leafData.fontSize}px;--nb-sheet-h:${leafData.sheetHeight}px">
      <span class="nb-sheet-binding"></span>
      <span class="nb-sheet-paper-grain"></span>
      ${leafData.bookmarked ? '<span class="nb-sheet-bookmark-static"></span>' : ''}
      <div class="nb-sheet-top">
        <span class="nb-leaf-title ${leafData.title ? '' : 'is-empty'}">${esc(leafData.title || 'Page title…')}</span>
        <span class="nb-sheet-top-meta num">${leafData.dateStr ? esc(leafData.dateStr) : `p.${leafData.pageNum}`}</span>
      </div>
      <div class="nb-sheet-surface"><pre class="nb-leaf-body ${leafData.note ? '' : 'is-empty'}">${esc(leafData.note || 'Write on this page…')}</pre></div>
      <div class="nb-sheet-foot num">
        <div class="nb-foot-left">
          <span>${leafData.wordCount} ${leafData.wordCount === 1 ? 'word' : 'words'}</span>
          <span class="nb-meta-sep">·</span>
          <span>Saved</span>
        </div>
        <span class="nb-page-stamp">${leafData.pageNum} / ${leafData.totalPages}</span>
      </div>
      <span class="nb-leaf-edge-highlight"></span>
      <span class="nb-leaf-shade"></span>
    </div>
    <div class="nb-leaf-face nb-leaf-back nb-sheet" data-note-tint="${esc(leafData.tint)}">
      <span class="nb-sheet-paper-grain"></span>
      <span class="nb-leaf-back-binding"></span>
      <span class="nb-leaf-back-grain"></span>
      <span class="nb-leaf-edge-highlight is-back"></span>
      <span class="nb-leaf-shade is-back"></span>
    </div>`;
  return leaf;
}

function buildBlankNbPageSnapshot(nb, pageNum, totalPages) {
  if (!nb) return null;
  const cfg = getNotebookConfig(nb);
  const metrics = calcSheetLineMetrics(cfg.lines);
  return {
    dir: 'next',
    title: '',
    note: '',
    pageNum,
    totalPages,
    dateStr: safeDate(date) ? fmt(date, { month: 'short', day: 'numeric' }) : '',
    bookmarked: false,
    style: cfg.style,
    tint: cfg.tint,
    lines: metrics.lines,
    lineHeight: metrics.lineHeight,
    fontSize: metrics.fontSize,
    sheetHeight: metrics.sheetHeight,
    wordCount: 0,
  };
}

function buildNbCoverLeafEl(nb, cov, dir = 'next') {
  const leaf = document.createElement('div');
  leaf.className = `nb-turn-leaf is-live is-cover-open is-${dir}`;
  leaf.style.setProperty('--nb-cover', cov.cover);
  leaf.style.setProperty('--nb-spine', cov.spine);
  leaf.style.setProperty('--nb-foil', cov.foil);
  leaf.style.setProperty('--nb-ink', cov.ink);
  leaf.setAttribute('aria-hidden', 'true');
  leaf.innerHTML = `<div class="nb-open-face nb-open-face-front">
      <span class="nb-open-spine"></span>
      <span class="nb-closed-stitch"></span>
      <span class="nb-open-sheen"></span>
      <span class="nb-open-subject">${esc(nb.tag || 'General')}</span>
      <div class="nb-open-plate">
        <strong>${esc(nb.name || 'Notebook')}</strong>
      </div>
      <span class="nb-cover-ribbon-subtle"></span>
    </div>
    <div class="nb-open-face nb-open-face-back">
      <span class="nb-open-endpaper-line"></span>
      <span class="nb-open-exlibris">${esc(nb.name || 'Notebook')}</span>
    </div>`;
  return leaf;
}

function mountLiveNbCoverOpenStage({ nb, pagesList, toIdx = 0 }) {
  const stage = $('nbStage');
  const frame = stage?.querySelector('.nb-book-frame');
  const closedCover = stage?.querySelector('.nb-closed-cover');
  if (!stage || !frame || !closedCover || !nb || !pagesList?.length) return null;

  if (nbLeafCleanupTimer) {
    clearTimeout(nbLeafCleanupTimer);
    nbLeafCleanupTimer = null;
  }
  closedCover.classList.remove('is-lifting', 'is-closing');
  stage.classList.remove('is-opening', 'is-closing-cover');
  stage.querySelectorAll('.nb-close-under-page').forEach((el) => el.remove());
  closedCover.style.transition = '';
  closedCover.style.transformOrigin = '';
  closedCover.style.transform = '';
  closedCover.style.opacity = '';

  const safeTo = Math.max(0, Math.min(pagesList.length - 1, Math.floor(Number(toIdx) || 0)));
  const targetSnap = captureNbPageSnapshot(nb, pagesList[safeTo], safeTo, pagesList.length, 'next');
  if (!targetSnap) return null;

  const cfg = getNotebookConfig(nb);
  const cov = getNotebookCover(cfg.cover);
  const underLayers = computePaperStackLayers(pagesList.length, safeTo);
  const underWrap = buildNbUnderSheetEl(targetSnap, underLayers);
  const underShadow = underWrap.querySelector('.nb-turn-under-shadow');
  const leafEl = buildNbCoverLeafEl(nb, cov, 'next');
  const frontFace = leafEl.querySelector('.nb-open-face-front');
  const backFace = leafEl.querySelector('.nb-open-face-back');

  closedCover.style.visibility = 'hidden';
  frame.appendChild(underWrap);
  frame.appendChild(leafEl);
  stage.classList.add('is-turning', 'is-live-turn', 'is-turn-next');

  const applyProgress = (progress) => {
    const f = computePageTurnFrame({ dir: 'next', progress });
    const zPx = Number((f.liftZPx + 2).toFixed(2));
    leafEl.style.transform = `translate3d(0, 0, ${zPx}px) rotateY(${f.angleDeg}deg) scaleX(${f.scaleX})`;
    leafEl.style.opacity = String(f.leafOpacity);
    if (frontFace) frontFace.style.visibility = f.frontVisible ? 'visible' : 'hidden';
    if (backFace) backFace.style.visibility = f.backVisible ? 'visible' : 'hidden';
    leafEl.style.setProperty('--nb-p-edge-light', String(f.edgeLight));
    if (underShadow) {
      underShadow.style.opacity = String(f.underShadowOpacity);
      underShadow.style.transform = `translate3d(${f.underShadowShiftPct}%, 0, 0)`;
    }
  };

  const unmount = () => {
    stage.classList.remove('is-turning', 'is-live-turn', 'is-turn-next', 'is-grabbing');
    underWrap.remove();
    leafEl.remove();
    if (closedCover.isConnected) {
      closedCover.style.visibility = '';
      closedCover.style.opacity = '';
    }
  };

  return { dir: 'next', fromIdx: -1, toIdx: safeTo, isNewPage: false, isCoverOpen: true, isCoverClose: false, applyProgress, unmount };
}

function mountLiveNbCoverCloseStage({ nb, pagesList }) {
  const stage = $('nbStage');
  const frame = stage?.querySelector('.nb-book-frame');
  const sheet = $('nbActiveSheet');
  if (!stage || !frame || !sheet || !nb || !pagesList?.length) return null;

  if (nbLeafCleanupTimer) {
    clearTimeout(nbLeafCleanupTimer);
    nbLeafCleanupTimer = null;
  }
  sheet.classList.remove('book-open', 'flip-next', 'flip-prev');
  stage.classList.remove('is-opening', 'is-closing-cover');
  stage.querySelectorAll('.nb-opening-cover, .nb-open-shadow').forEach((el) => el.remove());

  const page1Snap = captureNbPageSnapshot(nb, pagesList[0], 0, pagesList.length, 'prev');
  if (!page1Snap) return null;

  const cfg = getNotebookConfig(nb);
  const cov = getNotebookCover(cfg.cover);
  const underLayers = computePaperStackLayers(pagesList.length, 0);
  const underWrap = buildNbUnderSheetEl(page1Snap, underLayers);
  const underShadow = underWrap.querySelector('.nb-turn-under-shadow');
  const leafEl = buildNbCoverLeafEl(nb, cov, 'prev');
  const frontFace = leafEl.querySelector('.nb-open-face-front');
  const backFace = leafEl.querySelector('.nb-open-face-back');

  sheet.style.visibility = 'hidden';
  frame.appendChild(underWrap);
  frame.appendChild(leafEl);
  stage.classList.add('is-turning', 'is-live-turn', 'is-turn-prev');

  const applyProgress = (progress) => {
    const f = computePageTurnFrame({ dir: 'prev', progress });
    const zPx = Number((f.liftZPx + 2).toFixed(2));
    leafEl.style.transform = `translate3d(0, 0, ${zPx}px) rotateY(${f.angleDeg}deg) scaleX(${f.scaleX})`;
    leafEl.style.opacity = String(f.leafOpacity);
    if (frontFace) frontFace.style.visibility = f.frontVisible ? 'visible' : 'hidden';
    if (backFace) backFace.style.visibility = f.backVisible ? 'visible' : 'hidden';
    leafEl.style.setProperty('--nb-p-edge-light', String(f.edgeLight));
    if (underShadow) {
      underShadow.style.opacity = String(f.underShadowOpacity);
      underShadow.style.transform = `translate3d(${f.underShadowShiftPct}%, 0, 0)`;
    }
  };

  const unmount = () => {
    stage.classList.remove('is-turning', 'is-live-turn', 'is-turn-prev', 'is-grabbing');
    underWrap.remove();
    leafEl.remove();
    if (sheet.isConnected) {
      sheet.style.visibility = '';
      sheet.style.opacity = '';
    }
  };

  return { dir: 'prev', fromIdx: 0, toIdx: -1, isNewPage: false, isCoverOpen: false, isCoverClose: true, applyProgress, unmount };
}

function mountLiveNbTurnStage({ nb, pagesList, fromIdx, toIdx, dir, isNewPage = false }) {
  const stage = $('nbStage');
  const frame = stage?.querySelector('.nb-book-frame');
  const sheet = $('nbActiveSheet');
  if (!stage || !frame || !sheet) return null;

  if (nbLeafCleanupTimer) {
    clearTimeout(nbLeafCleanupTimer);
    nbLeafCleanupTimer = null;
  }
  sheet.classList.remove('book-open', 'flip-next', 'flip-prev');
  stage.classList.remove('is-opening', 'is-closing-cover');
  stage.querySelectorAll('.nb-opening-cover, .nb-open-shadow').forEach((el) => el.remove());

  const fromSnap = captureNbPageSnapshot(nb, pagesList[fromIdx], fromIdx, pagesList.length, dir);
  const toSnap = isNewPage
    ? buildBlankNbPageSnapshot(nb, pagesList.length + 1, pagesList.length + 1)
    : captureNbPageSnapshot(nb, pagesList[toIdx], toIdx, pagesList.length, dir);
  if (!fromSnap || !toSnap) return null;

  const underSnap = dir === 'next' ? toSnap : fromSnap;
  const leafSnap = dir === 'next' ? fromSnap : toSnap;
  const totalForLayers = isNewPage ? pagesList.length + 1 : pagesList.length;
  const underLayers = isNewPage && dir === 'next' ? 0 : computePaperStackLayers(totalForLayers, dir === 'next' ? toIdx : fromIdx);
  const leafLayers = computePaperStackLayers(totalForLayers, dir === 'next' ? fromIdx : toIdx);

  const underWrap = buildNbUnderSheetEl(underSnap, underLayers);
  const underShadow = underWrap.querySelector('.nb-turn-under-shadow');
  const leafEl = buildNbTurnLeafEl(leafSnap, dir, leafLayers);
  const frontFace = leafEl.querySelector('.nb-leaf-front');
  const backFace = leafEl.querySelector('.nb-leaf-back');

  sheet.style.visibility = 'hidden';
  frame.appendChild(underWrap);
  frame.appendChild(leafEl);
  stage.classList.add('is-turning', 'is-live-turn', dir === 'next' ? 'is-turn-next' : 'is-turn-prev');

  const applyProgress = (progress) => {
    const f = computePageTurnFrame({ dir, progress });
    const zPx = Number((f.liftZPx + 2).toFixed(2));
    leafEl.style.transform = `translate3d(0, 0, ${zPx}px) rotateY(${f.angleDeg}deg) scaleX(${f.scaleX})`;
    leafEl.style.opacity = String(f.leafOpacity);
    if (frontFace) frontFace.style.visibility = f.frontVisible ? 'visible' : 'hidden';
    if (backFace) backFace.style.visibility = f.backVisible ? 'visible' : 'hidden';
    leafEl.style.setProperty('--nb-p-front-shade', String(f.frontShade));
    leafEl.style.setProperty('--nb-p-back-shade', String(f.backShade));
    leafEl.style.setProperty('--nb-p-edge-light', String(f.edgeLight));
    if (underShadow) {
      underShadow.style.opacity = String(f.underShadowOpacity);
      underShadow.style.transform = `translate3d(${f.underShadowShiftPct}%, 0, 0)`;
    }
  };

  const unmount = () => {
    stage.classList.remove('is-turning', 'is-live-turn', 'is-turn-next', 'is-turn-prev', 'is-grabbing');
    underWrap.remove();
    leafEl.remove();
    if (sheet.isConnected) {
      sheet.style.visibility = '';
      sheet.style.opacity = '';
    }
  };

  return { dir, fromIdx, toIdx, isNewPage: Boolean(isNewPage), isCoverOpen: false, applyProgress, unmount };
}

function commitNbTurnToPage(nbId, toIdx, { isNewPage = false } = {}) {
  const nb = byId(nbId);
  if (!nb || activeNotebookId !== nbId) return;
  let pagesList = getNotebookPages(nb.id);
  if (!pagesList.length && !isNewPage) return;

  let safeTo = Math.max(0, Math.min(Math.max(0, pagesList.length - 1), toIdx));
  if (isNewPage) {
    const insertAt = pagesList.length;
    pagesList.forEach((p, idx) => {
      p.value = idx + 1;
    });
    db.items.push({
      id: uid(),
      kind: 'Notebook',
      name: '',
      date: safeDate(date) ? date : today(),
      time: '',
      checked: false,
      note: '',
      tag: '',
      unit: encodeNotebookPageUnit(nb.id),
      target: 100,
      value: insertAt + 1,
      rate: 20,
    });
    pagesList = getNotebookPages(nb.id);
    safeTo = insertAt;
    toast(`Page ${insertAt + 1} added`);
  }

  activeNotebookPageIndex = safeTo;
  nb.value = safeTo + 1;
  notebookViewMode = 'page';
  notebookFlipDir = '';
  nbTurningSnapshot = null;
  nbClosingCoverSnapshot = null;
  nbLiftOriginRect = null;
  notebookIndexOpen = false;
  notebookMenuOpen = false;
  notebookSettingsOpen = false;
  save();
  render();
}

function commitNbTurnToCover(nbId) {
  const nb = byId(nbId);
  if (!nb || activeNotebookId !== nbId) return;
  flushActiveNotebookPage(true);
  teardownNbKeyboardWatch();
  activeNotebookPageIndex = 0;
  nb.value = 1;
  notebookViewMode = 'cover';
  notebookFlipDir = '';
  nbTurningSnapshot = null;
  nbClosingCoverSnapshot = null;
  nbLiftOriginRect = null;
  notebookIndexOpen = false;
  notebookMenuOpen = false;
  notebookSettingsOpen = false;
  save();
  render();
}

function animateNbTurnSession(session, { fromProgress, toProgress, commitOnFinish, nbId, durationMs }) {
  let rafId = 0;
  let safetyTimer = 0;
  let cancelled = false;
  let finished = false;
  const start = Math.max(0, Math.min(1, Number(fromProgress) || 0));
  const end = Math.max(0, Math.min(1, Number(toProgress) || 0));
  const reduced = isNbReducedMotion();
  const baseMs = Number.isFinite(durationMs)
    ? durationMs
    : commitOnFinish
      ? Math.round(Math.max(420, Math.min(680, 640 * (1 - start * 0.45))))
      : Math.round(Math.max(240, Math.min(420, 360 * Math.max(0.35, start))));

  const clearTimers = () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (safetyTimer) {
      clearTimeout(safetyTimer);
      safetyTimer = 0;
    }
  };

  const finish = () => {
    if (cancelled || finished) return;
    finished = true;
    clearTimers();
    nbActiveTurnCleanup = null;
    nbTurnLock = false;
    if (!$('nbReaderWrap') || activeNotebookId !== nbId) {
      session?.unmount?.();
      return;
    }
    if (commitOnFinish) {
      if (session?.isCoverClose) {
        commitNbTurnToCover(nbId);
      } else {
        commitNbTurnToPage(nbId, session.toIdx, { isNewPage: Boolean(session.isNewPage) });
      }
    } else {
      session?.unmount?.();
    }
  };

  nbTurnLock = true;
  nbActiveTurnCleanup = () => {
    cancelled = true;
    clearTimers();
    session?.unmount?.();
    nbTurnLock = false;
  };

  if (reduced) {
    session?.unmount?.();
    const sheet = $('nbActiveSheet');
    if (commitOnFinish && sheet) {
      const t0 = performance.now();
      const fadeTick = (now) => {
        if (cancelled || finished) return;
        const t = Math.min(1, (now - t0) / 130);
        sheet.style.opacity = String(Number((1 - t * 0.45).toFixed(3)));
        if (t < 1 && sheet.isConnected) {
          rafId = requestAnimationFrame(fadeTick);
        } else {
          finish();
        }
      };
      safetyTimer = setTimeout(finish, 220);
      rafId = requestAnimationFrame(fadeTick);
    } else {
      finish();
    }
    return;
  }

  const t0 = performance.now();
  const tick = (now) => {
    if (cancelled || finished) return;
    if (!$('nbReaderWrap') || activeNotebookId !== nbId) {
      nbActiveTurnCleanup?.();
      nbActiveTurnCleanup = null;
      return;
    }
    const rawT = baseMs <= 0 ? 1 : Math.min(1, (now - t0) / baseMs);
    const eased = evalCubicBezier(0.22, 0.8, 0.2, 1, rawT);
    const curP = start + (end - start) * eased;
    session.applyProgress(curP);
    if (rawT < 1) {
      rafId = requestAnimationFrame(tick);
    } else {
      finish();
    }
  };
  session.applyProgress(start);
  safetyTimer = setTimeout(() => {
    if (cancelled || finished) return;
    try {
      session.applyProgress(end);
    } catch {
      // ignore
    }
    finish();
  }, Math.max(120, baseMs + 100));
  rafId = requestAnimationFrame(tick);
}

function flipNotebookPage(delta) {
  if (nbTurnLock) return;
  const nb = byId(activeNotebookId);
  if (!nb) return;
  if (notebookViewMode === 'cover') {
    if (delta > 0) openNotebookFromCover(0);
    return;
  }
  flushActiveNotebookPage(false);
  const pagesList = getNotebookPages(nb.id);
  if (!pagesList.length) return;
  const step = Number(delta || 0) >= 0 ? 1 : -1;
  if (step < 0 && activeNotebookPageIndex <= 0) {
    if (isNbReducedMotion()) {
      nbTurnLock = true;
      animateNbTurnSession(
        { dir: 'prev', fromIdx: 0, toIdx: -1, isCoverClose: true, unmount() {} },
        { fromProgress: 0, toProgress: 1, commitOnFinish: true, nbId: nb.id, durationMs: 130 }
      );
      return;
    }
    const closeSession = mountLiveNbCoverCloseStage({ nb, pagesList });
    if (!closeSession) return;
    animateNbTurnSession(closeSession, {
      fromProgress: 0,
      toProgress: 1,
      commitOnFinish: true,
      nbId: nb.id,
      durationMs: 680,
    });
    return;
  }

  const isNewPage = step > 0 && activeNotebookPageIndex >= pagesList.length - 1;
  const target = isNewPage ? pagesList.length : activeNotebookPageIndex + step;
  const dir = step > 0 ? 'next' : 'prev';

  if (isNbReducedMotion()) {
    nbTurnLock = true;
    animateNbTurnSession(
      { dir, fromIdx: activeNotebookPageIndex, toIdx: target, isNewPage, unmount() {} },
      { fromProgress: 0, toProgress: 1, commitOnFinish: true, nbId: nb.id, durationMs: 130 }
    );
    return;
  }

  const session = mountLiveNbTurnStage({
    nb,
    pagesList,
    fromIdx: activeNotebookPageIndex,
    toIdx: target,
    dir,
    isNewPage,
  });
  if (!session) return;
  animateNbTurnSession(session, {
    fromProgress: 0,
    toProgress: 1,
    commitOnFinish: true,
    nbId: nb.id,
    durationMs: 640,
  });
}

function goNotebookPage(idx) {
  resetNbTurnState();
  const nb = byId(activeNotebookId);
  if (!nb) return;
  const pagesList = getNotebookPages(nb.id);
  if (!pagesList.length) return;
  const next = Math.max(0, Math.min(pagesList.length - 1, Math.floor(Number(idx) || 0)));
  if (notebookViewMode === 'cover') {
    openNotebookFromCover(next);
    return;
  }
  flushActiveNotebookPage(true);
  if (next === activeNotebookPageIndex) {
    if (notebookIndexOpen) {
      notebookIndexOpen = false;
      render();
    }
    return;
  }
  const dir = next > activeNotebookPageIndex ? 'next' : 'prev';
  nbTurningSnapshot = captureNbPageSnapshot(nb, pagesList[activeNotebookPageIndex], activeNotebookPageIndex, pagesList.length, dir);
  notebookFlipDir = dir;
  notebookIndexOpen = false;
  activeNotebookPageIndex = next;
  nb.value = next + 1;
  save();
  render();
}

function jumpNotebookPageFromInput(formEl) {
  const nb = byId(activeNotebookId);
  if (!nb) return;
  const pagesList = getNotebookPages(nb.id);
  const input = formEl?.querySelector('input[name="pageNum"]') || $('nbJumpPageInput');
  const clamped = clampNotebookPageNumber(input?.value, pagesList.length);
  goNotebookPage(clamped - 1);
}

function addNotebookPage(afterCurrent = true) {
  resetNbTurnState();
  const nb = byId(activeNotebookId);
  if (!nb) return;
  flushActiveNotebookPage(false);
  const pagesList = getNotebookPages(nb.id);
  const fromCover = notebookViewMode === 'cover';
  nbTurningSnapshot =
    !fromCover && pagesList[activeNotebookPageIndex]
      ? captureNbPageSnapshot(nb, pagesList[activeNotebookPageIndex], activeNotebookPageIndex, pagesList.length, 'next')
      : null;
  const insertAt = fromCover ? pagesList.length : afterCurrent ? activeNotebookPageIndex + 1 : pagesList.length;

  pagesList.forEach((p, idx) => {
    p.value = idx >= insertAt ? idx + 2 : idx + 1;
  });

  db.items.push({
    id: uid(),
    kind: 'Notebook',
    name: '',
    date: safeDate(date) ? date : today(),
    time: '',
    checked: false,
    note: '',
    tag: '',
    unit: encodeNotebookPageUnit(nb.id),
    target: 100,
    value: insertAt + 1,
    rate: 20,
  });

  activeNotebookPageIndex = insertAt;
  nb.value = insertAt + 1;
  notebookViewMode = 'page';
  notebookIndexOpen = false;
  notebookFlipDir = fromCover ? 'open' : 'next';
  toast(`Page ${insertAt + 1} added`);
  commit();
}

async function deleteCurrentNotebookPage() {
  resetNbTurnState();
  const nb = byId(activeNotebookId);
  if (!nb) return;
  const pagesList = getNotebookPages(nb.id);
  const target = pagesList[activeNotebookPageIndex];
  if (!target) return;
  if (pagesList.length <= 1) {
    const hasContent = Boolean(String(target.name || '').trim() || String(target.note || '').trim());
    const ok = await askConfirm(
      'Clear page',
      hasContent
        ? `Clear Page 1? A copy will be kept in Recently Deleted for ${TRASH_RETENTION_DAYS} days.`
        : 'Clear everything on this page?',
      'Clear',
      true
    );
    if (!ok) return;
    const prevSnapshot = {
      name: target.name || '',
      note: target.note || '',
      checked: Boolean(target.checked),
      date: target.date,
    };
    const nowIso = new Date().toISOString();
    let snapshotId = '';
    if (hasContent) {
      snapshotId = uid();
      db.items.push({
        id: snapshotId,
        kind: 'Notebook',
        name: String(target.name || 'Cleared Page 1').slice(0, 160),
        date: safeDate(target.date) ? target.date : today(),
        time: '',
        checked: Boolean(target.checked),
        note: String(target.note || '').slice(0, 10000),
        tag: '',
        unit: encodeNotebookPageUnit(nb.id),
        target: 100,
        value: 1,
        rate: 20,
        deletedAt: nowIso,
        updatedAt: nowIso,
      });
    }
    target.name = '';
    target.note = '';
    target.checked = false;
    target.updatedAt = nowIso;
    commit();
    if (hasContent) {
      showUndoToast('Page 1 cleared · Copy saved', () => {
        const cur = byId(target.id);
        if (cur) {
          cur.name = prevSnapshot.name;
          cur.note = prevSnapshot.note;
          cur.checked = prevSnapshot.checked;
          cur.updatedAt = new Date().toISOString();
        }
        if (snapshotId) {
          db.items = db.items.filter((x) => x.id !== snapshotId);
          queueItemDelete('Notebook', snapshotId, currentScope());
        }
        commit();
        toast('Page 1 restored');
      });
    }
    return;
  }
  const pageNumDeleted = activeNotebookPageIndex + 1;
  const ok = await askConfirm(
    'Delete page',
    `Move Page ${pageNumDeleted} from "${nb.name}" to Recently Deleted? You can restore it for ${TRASH_RETENTION_DAYS} days.`,
    'Move to Trash',
    true
  );
  if (!ok) return;
  const nowIso = new Date().toISOString();
  db.items = softDeleteItemsList(db.items, [target.id], nowIso).items;
  const remaining = getNotebookPages(nb.id);
  remaining.forEach((p, idx) => {
    p.value = idx + 1;
  });
  activeNotebookPageIndex = Math.max(0, Math.min(remaining.length - 1, activeNotebookPageIndex));
  nb.value = activeNotebookPageIndex + 1;
  commit();
  showUndoToast(`Page ${pageNumDeleted} moved to Recently Deleted`, () => {
    db.items = restoreItemsList(db.items, [target.id], new Date().toISOString()).items;
    const restoredPages = getNotebookPages(nb.id);
    restoredPages.forEach((p, idx) => {
      p.value = idx + 1;
    });
    const restoredIdx = restoredPages.findIndex((p) => p.id === target.id);
    if (restoredIdx >= 0 && activeNotebookId === nb.id) {
      activeNotebookPageIndex = restoredIdx;
      nb.value = restoredIdx + 1;
    }
    commit();
    toast('Page restored');
  });
}

function toggleNotebookPageBookmark() {
  flushActiveNotebookPage(false);
  const pagesList = getNotebookPages(activeNotebookId);
  const page = pagesList[activeNotebookPageIndex];
  if (!page) return;
  const willMark = !page.checked;
  if (willMark) {
    pagesList.forEach((p) => {
      if (p.id !== page.id && p.checked) p.checked = false;
    });
  }
  page.checked = willMark;
  toast(willMark ? `Ribbon moved to Page ${activeNotebookPageIndex + 1}` : 'Ribbon bookmark removed');
  commit();
}

function toggleNotebookPin(rawId) {
  const id = safeId(rawId);
  const nb = id ? byId(id) : null;
  if (!nb || !isNotebookCoverItem(nb)) return;
  nb.checked = !nb.checked;
  toast(nb.checked ? 'Notebook pinned' : 'Notebook unpinned');
  commit();
}

function toggleNotebookMenu() {
  flushActiveNotebookPage(true);
  notebookMenuOpen = !notebookMenuOpen;
  if (notebookMenuOpen) {
    notebookSettingsOpen = false;
    notebookIndexOpen = false;
  }
  render();
}

function toggleNotebookSettingsPanel() {
  flushActiveNotebookPage(true);
  notebookSettingsOpen = !notebookSettingsOpen;
  if (notebookSettingsOpen) {
    notebookIndexOpen = false;
    notebookMenuOpen = false;
  }
  render();
}

function toggleNotebookIndexPanel() {
  flushActiveNotebookPage(true);
  notebookIndexOpen = !notebookIndexOpen;
  if (notebookIndexOpen) {
    notebookSettingsOpen = false;
    notebookMenuOpen = false;
  }
  render();
}

function closeNotebookPopovers() {
  if (!notebookMenuOpen && !notebookSettingsOpen && !notebookIndexOpen) return;
  notebookMenuOpen = false;
  notebookSettingsOpen = false;
  notebookIndexOpen = false;
  render();
}

function dismissNotebookKeyboard() {
  flushActiveNotebookPage(true);
  const active = document.activeElement;
  if (active && (active.tagName === 'TEXTAREA' || active.tagName === 'INPUT')) {
    active.blur();
  }
  nbKbOpen = false;
  document.body.classList.remove('nb-kb-open');
}

function updateActiveNotebookPaper(partial = {}) {
  const nb = byId(activeNotebookId);
  if (!nb || !isNotebookCoverItem(nb)) return;
  const cur = getNotebookConfig(nb);
  const next = {
    cover: partial.cover ?? cur.cover,
    style: partial.style ?? cur.style,
    lines: partial.lines != null ? clampNotebookLines(partial.lines) : cur.lines,
    tint: partial.tint ?? cur.tint,
  };
  nb.unit = encodeNotebookUnit(next);

  const sheet = $('nbActiveSheet');
  if (sheet) {
    const metrics = calcSheetLineMetrics(next.lines);
    sheet.setAttribute('data-paper-style', next.style);
    sheet.setAttribute('data-note-tint', next.tint);
    sheet.style.setProperty('--nb-lines', String(metrics.lines));
    sheet.style.setProperty('--nb-line-h', `${metrics.lineHeight}px`);
    sheet.style.setProperty('--nb-font-size', `${metrics.fontSize}px`);
    sheet.style.setProperty('--nb-sheet-h', `${metrics.sheetHeight}px`);
    const covObj = getNotebookCover(next.cover);
    const stageWrap = $('nbReaderWrap');
    if (stageWrap) {
      stageWrap.style.setProperty('--nb-cover', covObj.cover);
      stageWrap.style.setProperty('--nb-spine', covObj.spine);
    }
  }

  const countLbl = $('nbLinesValueLbl');
  if (countLbl) countLbl.textContent = `${next.lines} lines`;
  const rangeEl = $('nbLinesSlider');
  if (rangeEl && Number(rangeEl.value) !== next.lines) rangeEl.value = String(next.lines);
  const topMetaEl = $('nbReaderSub');
  if (topMetaEl) {
    const styleName = PAPER_STYLES.find((p) => p.key === next.style)?.label || 'Ruled';
    const fontName = NOTEBOOK_FONTS.find((f) => f.key === getNbFontPref())?.label || 'Book Serif';
    topMetaEl.textContent = [nb.tag || 'General', `${next.lines} lines`, styleName, fontName].filter(Boolean).join(' · ');
  }
  const btnLbl = $('nbPaperBtnLbl');
  if (btnLbl) btnLbl.textContent = `${next.lines} lines`;

  document.querySelectorAll('.nb-preset-chip').forEach((b) => {
    b.classList.toggle('is-on', Number(b.dataset.lines) === next.lines);
  });
  document.querySelectorAll('.nb-style-chip').forEach((b) => {
    b.classList.toggle('is-on', b.dataset.style === next.style);
  });
  document.querySelectorAll('.nb-tint-dot').forEach((b) => {
    const on = b.dataset.noteTint === next.tint;
    b.classList.toggle('is-on', on);
    b.setAttribute('aria-pressed', String(on));
  });
  document.querySelectorAll('.nb-cover-dot').forEach((b) => {
    const on = b.dataset.cover === next.cover;
    b.classList.toggle('is-on', on);
    b.setAttribute('aria-pressed', String(on));
  });

  save();
  updateNbOverflowUi();
}

function stepActiveNotebookLines(delta) {
  const nb = byId(activeNotebookId);
  if (!nb) return;
  const cur = getNotebookConfig(nb);
  updateActiveNotebookPaper({ lines: cur.lines + Number(delta || 0) });
}

function randomizeActiveNotebookLines() {
  const nb = byId(activeNotebookId);
  if (!nb) return;
  const cur = getNotebookConfig(nb).lines;
  let picked = cur;
  for (let i = 0; i < 6 && picked === cur; i++) {
    picked = 8 + Math.floor(Math.random() * 27); // 8..34 lines
  }
  updateActiveNotebookPaper({ lines: picked });
  toast(`Set to ${picked} lines per page`);
}

function openCreateNotebookModal(rawId = '') {
  const id = rawId ? safeId(rawId) : '';
  const existing = id ? byId(id) : null;
  const isEdit = Boolean(existing && isNotebookCoverItem(existing));
  const cfg = isEdit ? getNotebookConfig(existing) : { cover: 'cocoa', style: 'margin', lines: 18, tint: 'ivory' };

  let draftCover = cfg.cover;
  let draftStyle = cfg.style;
  let draftTint = cfg.tint;

  const m = $('modal');
  const wasOpen = Boolean(m.open);
  m.className = 'big';
  m.removeAttribute('data-note-tint');
  m.innerHTML = `
    <form id="nbModalForm" class="nb-create-form">
      <div class="row" style="justify-content:space-between;align-items:center;margin-bottom:6px">
        <h3 style="margin:0">${isEdit ? 'Notebook settings' : 'New subject notebook'}</h3>
        <button type="button" class="note-ico-btn" onclick="closePop()" aria-label="Close">✕</button>
      </div>
      <div class="nb-form-grid">
        <label>Notebook title
          <input name="name" type="text" maxlength="120" required placeholder="e.g. Biology, Work Log, Sketchbook" value="${esc(isEdit ? existing.name : '')}">
        </label>
        <label>Subject
          <input name="tag" type="text" maxlength="64" placeholder="e.g. Study, Work, Personal" value="${esc(isEdit ? existing.tag : '')}">
        </label>
      </div>

      <div class="nb-form-group">
        <span class="nb-form-lbl">Cover color</span>
        <div class="nb-swatches-row">
          ${NOTEBOOK_COVERS.map((c) => `<button type="button" class="nb-cover-dot ${c.key === draftCover ? 'is-on' : ''}" data-nb-cover="${esc(c.key)}" style="--cov:${c.cover}" title="${esc(c.label)}" aria-label="${esc(c.label)}"></button>`).join('')}
        </div>
      </div>

      <div class="nb-form-group">
        <div class="row" style="justify-content:space-between;align-items:center">
          <span class="nb-form-lbl">Lines per page</span>
          <strong id="nbModalLinesOut" class="num">${cfg.lines} lines</strong>
        </div>
        <div class="nb-lines-slider-row">
          <input id="nbModalLinesSlider" name="lines" type="range" min="${NOTEBOOK_MIN_LINES}" max="${NOTEBOOK_MAX_LINES}" value="${cfg.lines}">
          <button type="button" id="nbModalRandomBtn" class="mini">Random</button>
        </div>
      </div>

      <div class="nb-form-group">
        <span class="nb-form-lbl">Paper ruling</span>
        <div class="nb-style-row">
          ${PAPER_STYLES.map((p) => `<button type="button" class="note-tpl-btn ${p.key === draftStyle ? 'is-on' : ''}" data-nb-style="${esc(p.key)}">${esc(p.label)}</button>`).join('')}
        </div>
      </div>

      <div class="nb-form-group">
        <span class="nb-form-lbl">Paper tint</span>
        <div class="note-tint-row">
          ${NOTE_TINTS.map((t) => `<button type="button" class="note-tint-dot ${t.key === draftTint ? 'is-on' : ''}" data-nb-tint="${esc(t.key)}" style="--swatch:${t.swatch}" title="${esc(t.label)}" aria-label="${esc(t.label)}"></button>`).join('')}
        </div>
      </div>

      <div class="row" style="justify-content:flex-end;margin-top:8px">
        ${isEdit ? `<button type="button" class="mini" onclick="removeItem('${id}')">Delete notebook</button>` : ''}
        <button type="submit" class="primary">${isEdit ? 'Save changes' : 'Open notebook'}</button>
      </div>
    </form>`;

  if (!wasOpen) {
    m.showModal();
    pushBackState({ daynouraOverlay: 'modal', view });
  }

  const slider = $('nbModalLinesSlider');
  const out = $('nbModalLinesOut');
  if (slider && out) {
    slider.oninput = () => {
      out.textContent = `${clampNotebookLines(slider.value)} lines`;
    };
  }
  const rnd = $('nbModalRandomBtn');
  if (rnd && slider && out) {
    rnd.onclick = () => {
      const n = 8 + Math.floor(Math.random() * 27);
      slider.value = String(n);
      out.textContent = `${n} lines`;
    };
  }
  m.querySelectorAll('[data-nb-cover]').forEach((b) => {
    b.onclick = () => {
      draftCover = b.dataset.nbCover;
      m.querySelectorAll('[data-nb-cover]').forEach((x) => x.classList.toggle('is-on', x.dataset.nbCover === draftCover));
    };
  });
  m.querySelectorAll('[data-nb-style]').forEach((b) => {
    b.onclick = () => {
      draftStyle = b.dataset.nbStyle;
      m.querySelectorAll('[data-nb-style]').forEach((x) => x.classList.toggle('is-on', x.dataset.nbStyle === draftStyle));
    };
  });
  m.querySelectorAll('[data-nb-tint]').forEach((b) => {
    b.onclick = () => {
      draftTint = b.dataset.nbTint;
      m.querySelectorAll('[data-nb-tint]').forEach((x) => x.classList.toggle('is-on', x.dataset.nbTint === draftTint));
    };
  });

  $('nbModalForm').onsubmit = (e) => {
    e.preventDefault();
    const a = Object.fromEntries(new FormData(e.target));
    const titleVal = String(a.name || '').trim().slice(0, 120);
    if (!titleVal) return;
    const tagVal = String(a.tag || '').trim().slice(0, 64);
    const lineVal = clampNotebookLines(a.lines);
    closePop();

    if (isEdit && existing) {
      existing.name = titleVal;
      existing.tag = tagVal;
      existing.unit = encodeNotebookUnit({ cover: draftCover, style: draftStyle, lines: lineVal, tint: draftTint });
      commit();
      toast('Notebook updated');
    } else {
      const nb = createNotebookRecord({
        name: titleVal,
        tag: tagVal,
        cover: draftCover,
        style: draftStyle,
        lines: lineVal,
        tint: draftTint,
      });
      save();
      openNotebook(nb.id, 0);
    }
  };
}

function moveStickyToNotebook(rawStickyId) {
  const id = safeId(rawStickyId);
  const sticky = id ? byId(id) : null;
  if (!sticky || !isStickyNoteItem(sticky)) return;
  const covers = getNotebookCovers();

  const applyMove = (nbId, removeOriginal = false) => {
    const nb = byId(nbId);
    if (!nb) return;
    const pagesList = getNotebookPages(nb.id);
    const nextNum = pagesList.length + 1;
    db.items.push({
      id: uid(),
      kind: 'Notebook',
      name: String(sticky.name || '').slice(0, 160),
      date: safeDate(sticky.date) ? sticky.date : today(),
      time: '',
      checked: false,
      note: String(sticky.note || '').slice(0, 10000),
      tag: '',
      unit: encodeNotebookPageUnit(nb.id),
      target: 100,
      value: nextNum,
      rate: 20,
    });
    if (removeOriginal) {
      const nowIso = new Date().toISOString();
      db.items = softDeleteItemsList(db.items, [sticky.id], nowIso).items;
    }
    closePop();
    save();
    toast(`Added to ${nb.name}`);
    openNotebook(nb.id, nextNum - 1);
  };

  if (!covers.length) {
    const nb = createNotebookRecord({
      name: sticky.tag || 'Everyday Notebook',
      tag: sticky.tag || 'Personal',
      cover: 'cocoa',
      style: 'margin',
      lines: 18,
      tint: parseNoteTint(sticky.unit),
      firstTitle: sticky.name,
      firstBody: sticky.note,
    });
    save();
    toast(`Moved to "${nb.name}"`);
    openNotebook(nb.id, 0);
    return;
  }

  popup(
    'Add note to notebook',
    `<p class="dim" style="margin-top:-4px">Copy "${esc(sticky.name || 'Sticky note')}" onto a new page inside:</p>
     <div class="nb-move-list">
       ${covers
         .map((nb) => {
           const cov = getNotebookCover(getNotebookConfig(nb).cover);
           const count = getNotebookPages(nb.id).length;
           return `<button type="button" class="nb-move-item" data-move-nb="${esc(nb.id)}">
             <span class="nb-move-swatch" style="background:${cov.cover}"></span>
             <span class="nb-move-info"><strong>${esc(nb.name)}</strong><small>${esc(nb.tag || 'General')} · ${count} ${count === 1 ? 'page' : 'pages'}</small></span>
           </button>`;
         })
         .join('')}
     </div>`
  );
  document.querySelectorAll('[data-move-nb]').forEach((b) => {
    b.onclick = () => applyMove(b.dataset.moveNb, false);
  });
}

function getUniqueNoteTags() {
  const seen = new Map();
  for (const x of getNoteItems()) {
    const raw = String(x.tag || '').trim();
    if (!raw) continue;
    const key = raw.toLowerCase();
    if (!seen.has(key)) seen.set(key, raw);
  }
  return [...seen.values()];
}

function sortNotesList(list, sortKey = noteSort) {
  const copy = [...list];
  copy.sort((a, b) => {
    if (sortKey === 'alpha') {
      return String(a.name || '').localeCompare(String(b.name || ''));
    }
    if (sortKey === 'oldest') {
      return String(a.date || '').localeCompare(String(b.date || '')) || String(a.id).localeCompare(String(b.id));
    }
    return String(b.date || '').localeCompare(String(a.date || '')) || String(b.id).localeCompare(String(a.id));
  });
  return copy;
}

function getFilteredNotes() {
  const all = getNoteItems();
  const q = noteSearch.trim().toLowerCase();
  const filtered = all.filter((x) => {
    if (noteFilter === 'pinned' && !x.checked) return false;
    if (noteFilter.startsWith('tag:')) {
      const targetTag = noteFilter.slice(4).toLowerCase();
      if (String(x.tag || '').trim().toLowerCase() !== targetTag) return false;
    }
    if (q) {
      const hay = `${x.name || ''} ${x.note || ''} ${x.tag || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  return sortNotesList(filtered, noteSort);
}

function renderNoteBodyPreview(text, itemId, maxLines = 6) {
  const id = safeId(itemId);
  const parsed = parseNoteLines(text).filter((ln) => ln.isCheck || ln.text.trim().length > 0);
  if (!parsed.length) {
    return '<p class="note-ruled-line is-empty-line">Tap to write…</p>';
  }
  const visible = parsed.slice(0, maxLines);
  const remaining = parsed.length - visible.length;
  const rows = visible
    .map((ln) => {
      if (ln.isCheck) {
        return `<button type="button" class="note-check-row ${ln.checked ? 'is-checked' : ''}" onclick="event.stopPropagation();toggleNoteCheckbox('${id}',${ln.index})" aria-pressed="${ln.checked}" aria-label="Toggle checklist item ${esc(ln.text)}">
          <span class="note-check-box" aria-hidden="true">${ln.checked ? navIcon('Check', 11) : ''}</span>
          <span class="note-check-text">${esc(ln.text || 'Checklist item')}</span>
        </button>`;
      }
      return `<p class="note-ruled-line">${esc(ln.text)}</p>`;
    })
    .join('');
  return rows + (remaining > 0 ? `<p class="note-ruled-more num">+ ${remaining} more ${remaining === 1 ? 'line' : 'lines'}</p>` : '');
}

function renderRuledNoteCard(x, compact = false, idx = 0) {
  const id = safeId(x.id);
  const tint = parseNoteTint(x.unit);
  const pinned = Boolean(x.checked);
  const words = noteWordCount(x.note);
  const ck = noteChecklistStats(x.note);
  const dateLbl = safeDate(x.date) ? fmt(x.date, { month: 'short', day: 'numeric' }) : '';
  const metaParts = [
    String(x.tag || '').trim(),
    dateLbl,
    words ? `${words} ${words === 1 ? 'word' : 'words'}` : '',
    ck.total ? `${ck.done}/${ck.total} checked` : '',
  ].filter(Boolean);
  const tilt = !compact ? ['tilt-a', 'tilt-b', 'tilt-c'][idx % 3] : '';

  return `<article class="note-sheet is-sticky ${tilt} ${compact ? 'is-compact' : ''} ${pinned ? 'is-pinned' : ''}" data-note-tint="${esc(tint)}" onclick="openNoteEditor('${id}')">
    <div class="note-sheet-head">
      <div class="note-sheet-title-wrap">
        <h4>${esc(x.name || 'Sticky note')}</h4>
        ${metaParts.length ? `<div class="note-sheet-meta num">${metaParts.map((m) => `<span>${esc(m)}</span>`).join('<span class="note-meta-sep" aria-hidden="true">·</span>')}</div>` : ''}
      </div>
      <div class="note-sheet-actions">
        <button type="button" class="note-ico-btn ${pinned ? 'is-on' : ''}" onclick="event.stopPropagation();toggleNotePin('${id}')" title="${pinned ? 'Unpin note' : 'Pin note'}" aria-label="${pinned ? 'Unpin note' : 'Pin note'}" aria-pressed="${pinned}">${navIcon('Pin', 14)}</button>
      </div>
    </div>
    <div class="note-ruled-body">${renderNoteBodyPreview(x.note, id, compact ? 3 : 4)}</div>
    ${
      compact
        ? ''
        : `<div class="note-sheet-foot">
            <button type="button" class="note-foot-btn" onclick="event.stopPropagation();copyNoteItem('${id}')" aria-label="Copy sticky note">${navIcon('Copy', 13)}<span>Copy</span></button>
            <button type="button" class="note-foot-btn" onclick="event.stopPropagation();moveStickyToNotebook('${id}')" title="Move to a notebook" aria-label="Move to a notebook">${navIcon('Notes', 13)}<span>Move</span></button>
            <button type="button" class="note-foot-btn is-danger" onclick="event.stopPropagation();removeItem('${id}')" title="Delete sticky note" aria-label="Delete sticky note">${navIcon('Trash', 13)}</button>
          </div>`
    }
  </article>`;
}

function renderShelfBookButton(nb, idx = 0, mode = 'page') {
  const id = safeId(nb.id);
  const cfg = getNotebookConfig(nb);
  const cov = getNotebookCover(cfg.cover);
  const pagesList = getNotebookPages(id);
  const pageCount = Math.max(1, pagesList.length);
  const hasBookmark = getNotebookRibbonIndex(pagesList) >= 0;
  const pinned = Boolean(nb.checked);
  const { leanDeg, heightBoost } = computeShelfBookTilt(idx, nb.id || nb.name);
  const clickFn =
    mode === 'today'
      ? `openNotebookFromToday('${id}', this)`
      : mode === 'library'
        ? `openNotebookFromLibrary('${id}', this)`
        : `openNotebook('${id}', null, this)`;
  const subj = String(nb.tag || '').trim();
  const baseH = mode === 'today' ? 124 : 148;
  const bookH = baseH + Math.min(mode === 'today' ? 10 : 14, heightBoost);

  return `<button type="button" class="nb-shelf-book${pinned ? ' is-pinned' : ''}" data-nb-shelf-id="${id}" style="--nb-cover:${cov.cover};--nb-spine:${cov.spine};--nb-foil:${cov.foil};--nb-ink:${cov.ink};--nb-lean:${leanDeg}deg;height:${bookH}px" onclick="${clickFn}" title="${esc(nb.name || 'Notebook')}${subj ? ` — ${esc(subj)}` : ''}">
    <span class="nb-shelf-book-spine" aria-hidden="true"></span>
    <span class="nb-shelf-book-stitch" aria-hidden="true"></span>
    <span class="nb-shelf-book-pages" aria-hidden="true"></span>
    ${hasBookmark ? '<span class="nb-shelf-book-ribbon" aria-hidden="true"></span>' : ''}
    <span class="nb-shelf-book-body">
      ${subj ? `<span class="nb-shelf-book-subj">${esc(subj)}</span>` : '<span class="nb-shelf-book-subj is-empty" aria-hidden="true">&nbsp;</span>'}
      <strong class="nb-shelf-book-title">${esc(nb.name || 'Notebook')}</strong>
      <span class="nb-shelf-book-meta num">${pageCount}p</span>
    </span>
  </button>`;
}

function renderShelfStickySlip(x, idx = 0) {
  const id = safeId(x.id);
  const tint = parseNoteTint(x.unit);
  const pinned = Boolean(x.checked);
  const tiltCls = ['is-tilt-a', 'is-tilt-b', 'is-tilt-c'][idx % 3];
  const label = String(x.name || 'Sticky note').trim() || 'Sticky note';
  return `<button type="button" class="nb-shelf-slip ${tiltCls}${pinned ? ' is-pinned' : ''}" data-note-tint="${esc(tint)}" onclick="openNoteEditor('${id}')" title="${esc(label)}">
    <span class="nb-shelf-pin-dot" aria-hidden="true"></span>
    <span class="nb-shelf-slip-text">${esc(label)}</span>
  </button>`;
}

function renderNotebookBookshelf({ covers = [], stickyNotes = [], mode = 'page', query = '' } = {}) {
  const isToday = mode === 'today';
  const hasQuery = Boolean(String(query || '').trim());
  const pinnedFirst = [...stickyNotes].sort((a, b) => Number(Boolean(b.checked)) - Number(Boolean(a.checked)));
  const anchoredSlips = pinnedFirst.slice(0, isToday ? 2 : 3);

  const booksHtml = covers.length
    ? covers.map((nb, i) => renderShelfBookButton(nb, i, mode)).join('')
    : hasQuery
      ? `<span class="nb-shelf-empty-line">No notebooks match “${esc(query)}”</span>`
      : `<button type="button" class="nb-shelf-empty-slot" onclick="openCreateNotebookModal()">
          <span class="nb-shelf-empty-plus" aria-hidden="true">＋</span>
          <span>New notebook</span>
        </button>`;

  const wallPinsHtml =
    anchoredSlips.length
      ? `<div class="nb-shelf-wall-pins" aria-label="Pinned sticky notes on shelf">
          ${anchoredSlips.map((s, i) => renderShelfStickySlip(s, i)).join('')}
        </div>`
      : '';

  const ledgePinsHtml =
    anchoredSlips.length
      ? `<div class="nb-shelf-ledge-pins" aria-label="Sticky notes on shelf ledge">
          ${anchoredSlips.map((s, i) => renderShelfStickySlip(s, i)).join('')}
        </div>`
      : '';

  const scrollable = covers.length > (isToday ? 2 : 4);

  return `<div class="nb-shelf-cabinet${isToday ? ' is-today' : ''}${anchoredSlips.length ? ' has-slips' : ''}">
    <div class="nb-shelf-bay">
      <div class="nb-shelf-track-wrap${scrollable ? ' is-scrollable' : ''}">
        <div class="nb-shelf-track${isToday ? ' nb-today-shelf' : mode === 'library' ? ' nb-library-shelf' : ''}" role="region" aria-label="Notebook bookshelf">
          ${booksHtml}
        </div>
      </div>
      ${wallPinsHtml}
    </div>
    <div class="nb-shelf-plank" aria-hidden="true"></div>
    ${ledgePinsHtml}
  </div>`;
}

function renderNotebookCoverCard(nb, idx = 0) {
  return renderShelfBookButton(nb, idx, 'page');
}

function renderNotebookShelfRegionHtml() {
  const allCovers = getNotebookCovers();
  const allSticky = getNoteItems();
  const { notebooks: matchedCovers, stickyNotes: matchedSticky } = filterNotebooksAndSticky({
    notebooks: allCovers,
    stickyNotes: allSticky,
    query: noteSearch,
  });
  return renderNotebookBookshelf({
    covers: matchedCovers,
    stickyNotes: matchedSticky,
    mode: 'page',
    query: noteSearch,
  });
}

function renderNotesShelfHtml() {
  const allCovers = getNotebookCovers();
  const allSticky = getNoteItems();
  const { stickyNotes: list } = filterNotebooksAndSticky({
    notebooks: allCovers,
    stickyNotes: allSticky,
    query: noteSearch,
  });

  if (!allSticky.length) {
    return `<p class="nb-sticky-quiet-empty">No sticky notes yet — tap <strong>+ Sticky note</strong> to pin one to the shelf.</p>`;
  }
  if (!list.length) {
    return `<p class="nb-sticky-quiet-empty">No sticky notes match “${esc(noteSearch)}”.</p>`;
  }

  const ordered = [...list].sort(
    (a, b) => Number(Boolean(b.checked)) - Number(Boolean(a.checked)) || String(b.date || '').localeCompare(String(a.date || ''))
  );

  return `<div class="notes-grid">${ordered.map((x, i) => renderRuledNoteCard(x, false, i)).join('')}</div>`;
}

function notebookReaderPage(nb) {
  const cfg = getNotebookConfig(nb);
  const cov = getNotebookCover(cfg.cover);
  const nbFont = getNbFontPref();
  const pagesList = getNotebookPages(nb.id);
  const safeIdx = Math.max(0, Math.min(pagesList.length - 1, activeNotebookPageIndex));
  activeNotebookPageIndex = safeIdx;
  const page = pagesList[safeIdx];
  const metrics = calcSheetLineMetrics(cfg.lines);
  const styleLabel = PAPER_STYLES.find((p) => p.key === cfg.style)?.label || 'Ruled';
  const fontLabel = NOTEBOOK_FONTS.find((f) => f.key === nbFont)?.label || 'Book Serif';
  const isCover = notebookViewMode === 'cover';
  const flipDir = notebookFlipDir;
  const turnSnap = !isCover && (flipDir === 'next' || flipDir === 'prev') ? nbTurningSnapshot : null;
  const closeSnap = isCover && flipDir === 'cover-close' ? nbClosingCoverSnapshot : null;
  const flipCls =
    flipDir === 'next'
      ? ' flip-next'
      : flipDir === 'prev'
        ? ' flip-prev'
        : flipDir === 'open'
          ? ' book-open'
          : '';
  notebookFlipDir = '';
  nbTurningSnapshot = null;
  nbClosingCoverSnapshot = null;

  const ribbonIdx = getNotebookRibbonIndex(pagesList);
  const ribbonPageNum = ribbonIdx >= 0 ? ribbonIdx + 1 : 0;
  const resumePageNum = resolveNotebookResumePage({
    savedPageNum: Number(nb.value) || 1,
    lastEditedPageNum: getNbLastEdited(nb.id),
    totalPages: pagesList.length,
  });
  const showResumeBtn = isCover ? resumePageNum > 1 : resumePageNum !== safeIdx + 1 && pagesList.length > 1;
  const stackLayers = computePaperStackLayers(pagesList.length, isCover ? 0 : safeIdx);
  const wordCount = noteWordCount(page?.note || '');
  const hasOverflow = String(page?.note || '').split(/\r?\n/).length > cfg.lines;
  const dateStamp = safeDate(page?.date) ? fmt(page.date, { month: 'short', day: 'numeric' }) : '';

  const isEntering = nbOverlayJustOpened;
  nbOverlayJustOpened = false;
  const hasPopoverOpen = notebookMenuOpen || notebookSettingsOpen || notebookIndexOpen;
  const canPrevPage = !isCover;
  const canNextPage = !isCover;
  const canTurnAny = isCover ? pagesList.length > 0 : true;

  const menuPopover = notebookMenuOpen
    ? `<div id="nbMenuPopover" class="nb-menu-popover" role="menu" aria-label="Notebook options">
        <button type="button" class="nb-menu-item" role="menuitem" onclick="toggleNotebookIndexPanel()">
          <span>Pages &amp; contents</span>
          <small class="num">${pagesList.length}</small>
        </button>
        <button type="button" class="nb-menu-item" role="menuitem" onclick="toggleNotebookSettingsPanel()">
          <span>Paper &amp; lines</span>
          <small class="num">${cfg.lines} · ${esc(styleLabel)}</small>
        </button>
        <button type="button" class="nb-menu-item" role="menuitem" onclick="addNotebookPage(true)">
          <span>New page</span>
          <small>+</small>
        </button>
        ${!isCover ? `<button type="button" class="nb-menu-item" role="menuitem" onclick="showNotebookCover()"><span>Closed cover</span></button>` : ''}
        <button type="button" class="nb-menu-item" role="menuitem" onclick="closeNotebookPopovers();openCreateNotebookModal('${safeId(nb.id)}')">
          <span>Edit details</span>
        </button>
        <div class="nb-menu-sep" role="separator"></div>
        <div class="nb-menu-fonts" aria-label="Writing font">
          <span class="nb-menu-fonts-lbl">Font</span>
          <div class="nb-menu-font-row">
            ${NOTEBOOK_FONTS.map((f) => `<button type="button" class="nb-menu-font-btn ${nbFont === f.key ? 'is-on' : ''}" data-font="${esc(f.key)}" aria-pressed="${nbFont === f.key}" onclick="setNotebookFont('${esc(f.key)}')">${esc(f.key === 'hand' ? 'Hand' : f.label.replace('Book ', '').replace('Clean ', ''))}</button>`).join('')}
          </div>
        </div>
      </div>`
    : '';

  const settingsPanel = notebookSettingsOpen
    ? `<div id="nbPaperPanel" class="nb-popover-sheet nb-paper-panel" role="dialog" aria-label="Paper lines and styling">
        <div class="nb-popover-head">
          <strong>Paper &amp; lines</strong>
          <button type="button" class="nb-popover-close" onclick="closeNotebookPopovers()" aria-label="Close paper settings">✕</button>
        </div>
        <div class="nb-paper-grid">
          <div class="nb-paper-row">
            <div class="nb-paper-label">
              <span>Lines on page</span>
              <strong id="nbLinesValueLbl" class="num">${cfg.lines} lines</strong>
            </div>
            <div class="nb-lines-ctrl">
              <button type="button" class="nb-step-btn" onclick="stepActiveNotebookLines(-1)" aria-label="Fewer lines">−</button>
              <input id="nbLinesSlider" type="range" min="${NOTEBOOK_MIN_LINES}" max="${NOTEBOOK_MAX_LINES}" value="${cfg.lines}" aria-label="Lines per page" oninput="updateActiveNotebookPaper({lines:value})">
              <button type="button" class="nb-step-btn" onclick="stepActiveNotebookLines(1)" aria-label="More lines">+</button>
              <button type="button" class="mini" onclick="randomizeActiveNotebookLines()">Random</button>
            </div>
            <div class="nb-preset-row">
              ${[
                [12, '12'],
                [18, '18'],
                [24, '24'],
                [30, '30'],
              ]
                .map(([n, lbl]) => `<button type="button" class="note-tpl-btn nb-preset-chip ${cfg.lines === n ? 'is-on' : ''}" data-lines="${n}" onclick="updateActiveNotebookPaper({lines:${n}})">${lbl} lines</button>`)
                .join('')}
            </div>
            <div class="nb-paper-row" style="margin-top:4px">
              <span class="nb-paper-label">Writing font</span>
              <div class="nb-style-row">
                ${NOTEBOOK_FONTS.map((f) => `<button type="button" class="note-tpl-btn nb-font-chip ${nbFont === f.key ? 'is-on' : ''}" data-font="${esc(f.key)}" aria-pressed="${nbFont === f.key}" onclick="setNotebookFont('${esc(f.key)}')">${esc(f.label)}</button>`).join('')}
              </div>
            </div>
          </div>
          <div class="nb-paper-row">
            <span class="nb-paper-label">Paper ruling</span>
            <div class="nb-style-row">
              ${PAPER_STYLES.map((p) => `<button type="button" class="note-tpl-btn nb-style-chip ${cfg.style === p.key ? 'is-on' : ''}" data-style="${esc(p.key)}" onclick="updateActiveNotebookPaper({style:'${esc(p.key)}'})">${esc(p.label)}</button>`).join('')}
            </div>
            <div class="nb-paper-split" style="margin-top:2px">
              <div>
                <span class="nb-paper-label">Paper tint</span>
                <div class="note-tint-row" style="margin-top:5px">
                  ${NOTE_TINTS.map((t) => `<button type="button" class="note-tint-dot nb-tint-dot ${cfg.tint === t.key ? 'is-on' : ''}" data-note-tint="${esc(t.key)}" style="--swatch:${t.swatch}" onclick="updateActiveNotebookPaper({tint:'${esc(t.key)}'})" title="${esc(t.label)}" aria-label="${esc(t.label)}" aria-pressed="${cfg.tint === t.key}"></button>`).join('')}
                </div>
              </div>
              <div>
                <span class="nb-paper-label">Cover color</span>
                <div class="nb-swatches-row" style="margin-top:5px">
                  ${NOTEBOOK_COVERS.map((c) => `<button type="button" class="nb-cover-dot ${cfg.cover === c.key ? 'is-on' : ''}" data-cover="${esc(c.key)}" style="--cov:${c.cover}" onclick="updateActiveNotebookPaper({cover:'${esc(c.key)}'})" title="${esc(c.label)}" aria-label="${esc(c.label)}" aria-pressed="${cfg.cover === c.key}"></button>`).join('')}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>`
    : '';

  const indexPanel = notebookIndexOpen
    ? `<div id="nbIndexPanel" class="nb-popover-sheet nb-index-panel" role="dialog" aria-label="Jump to page and table of contents">
        <div class="nb-index-head">
          <div>
            <strong>Pages</strong>
            <span class="dim num">${pagesList.length} ${pagesList.length === 1 ? 'page' : 'pages'}${ribbonPageNum ? ` · Ribbon p.${ribbonPageNum}` : ''}</span>
          </div>
          <div class="nb-index-head-actions">
            <form class="nb-jump-form" onsubmit="event.preventDefault();jumpNotebookPageFromInput(this)">
              <label for="nbJumpPageInput" class="sr-only">Go to page number</label>
              <input id="nbJumpPageInput" name="pageNum" type="number" inputmode="numeric" min="1" max="${pagesList.length}" value="${isCover ? 1 : safeIdx + 1}" aria-label="Page number">
              <button type="submit" class="mini primary">Go</button>
            </form>
            <button type="button" class="nb-popover-close" onclick="closeNotebookPopovers()" aria-label="Close page index">✕</button>
          </div>
        </div>
        <div class="nb-index-shortcuts">
          <button type="button" class="mini" onclick="showNotebookCover()">Cover</button>
          <button type="button" class="mini" onclick="goNotebookPage(0)">Page 1</button>
          ${resumePageNum > 1 ? `<button type="button" class="mini" onclick="goNotebookPage(${resumePageNum - 1})">Last read · p.${resumePageNum}</button>` : ''}
          ${ribbonPageNum ? `<button type="button" class="mini nb-index-ribbon-btn" onclick="goNotebookPage(${ribbonPageNum - 1})">Ribbon · p.${ribbonPageNum}</button>` : ''}
          <button type="button" class="mini" onclick="addNotebookPage(false)">+ New page</button>
        </div>
        <div class="nb-index-grid">
          ${pagesList
            .map((p, idx) => {
              const rawTitle = String(p.name || '').trim();
              const snippet = String(p.note || '').trim().split(/\r?\n/)[0]?.slice(0, 36) || '';
              const label = rawTitle || snippet || 'Blank page';
              const isCur = !isCover && idx === safeIdx;
              const isRibbon = Boolean(p.checked);
              const isResume = idx + 1 === resumePageNum && pagesList.length > 1;
              return `<button type="button" class="nb-index-card ${isCur ? 'is-active' : ''} ${isRibbon ? 'is-ribbon' : ''}" onclick="goNotebookPage(${idx})" aria-label="Jump to page ${idx + 1}: ${esc(label)}">
                <div class="nb-index-card-top num">
                  <span>p.${idx + 1}</span>
                  ${isRibbon ? '<span class="nb-index-ribbon-mark" title="Ribbon bookmark" aria-hidden="true"></span>' : isResume ? '<span class="nb-index-last-tag">Last</span>' : ''}
                </div>
                <strong class="nb-index-card-title ${rawTitle ? '' : 'is-untitled'}">${esc(label)}</strong>
              </button>`;
            })
            .join('')}
        </div>
      </div>`
    : '';

  const coverMarkup = `<div class="nb-closed-cover${flipDir === 'cover-lift' ? ' is-lifting' : flipDir === 'cover-close' ? ' is-closing' : ''}" data-stack-layers="${stackLayers}" style="--nb-cover:${cov.cover};--nb-spine:${cov.spine};--nb-foil:${cov.foil};--nb-ink:${cov.ink}" role="button" tabindex="0" aria-label="Open ${esc(nb.name || 'Notebook')}" onclick="handleNotebookCoverClick()" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openNotebookFromCover(0)}">
      <div class="nb-closed-cover-face">
        <span class="nb-closed-spine" aria-hidden="true"></span>
        <span class="nb-closed-stitch" aria-hidden="true"></span>
        <span class="nb-closed-sheen" aria-hidden="true"></span>
        <div class="nb-closed-top">
          <span class="nb-open-subject">${esc(nb.tag || 'General')}</span>
        </div>
        <div class="nb-closed-plate">
          <strong>${esc(nb.name || 'Notebook')}</strong>
        </div>
        <div class="nb-closed-bottom" onclick="event.stopPropagation()">
          <button type="button" class="nb-cover-open-btn" onclick="openNotebookFromCover(0)">Open</button>
          ${showResumeBtn ? `<button type="button" class="nb-cover-resume-link" onclick="openNotebookFromCover(${resumePageNum - 1})">Resume p.${resumePageNum}</button>` : ''}
        </div>
      </div>
      ${
        ribbonPageNum
          ? `<button type="button" class="nb-cover-ribbon-tail" onclick="event.stopPropagation();openNotebookFromCover(${ribbonPageNum - 1})" title="Open bookmarked page ${ribbonPageNum}" aria-label="Open bookmarked page ${ribbonPageNum}"></button>`
          : `<span class="nb-cover-ribbon-subtle" aria-hidden="true"></span>`
      }
    </div>`;

  const leafReplica = (leafData, extraClass = '') => `<div class="nb-sheet ${extraClass}" data-note-tint="${esc(leafData.tint)}" data-paper-style="${esc(leafData.style)}" data-stack-layers="${stackLayers}" style="--nb-lines:${leafData.lines};--nb-line-h:${leafData.lineHeight}px;--nb-font-size:${leafData.fontSize}px;--nb-sheet-h:${leafData.sheetHeight}px" aria-hidden="true">
      <span class="nb-sheet-binding"></span>
      ${leafData.bookmarked ? '<span class="nb-sheet-bookmark-static"></span>' : ''}
      <div class="nb-sheet-top">
        <span class="nb-leaf-title">${esc(leafData.title || '')}</span>
        <span class="nb-sheet-top-meta num">${leafData.dateStr ? esc(leafData.dateStr) : ''}</span>
      </div>
      <div class="nb-sheet-surface"><pre class="nb-leaf-body">${esc(leafData.note || '')}</pre></div>
      <div class="nb-sheet-foot num"><span>${leafData.wordCount} ${leafData.wordCount === 1 ? 'word' : 'words'}</span><span class="nb-page-stamp">— ${leafData.pageNum} —</span></div>
    </div>`;

  return `<div id="nbReaderWrap" class="nb-reader-wrap nb-focus-overlay${isEntering ? ' is-entering' : ''}" data-nb-font="${esc(nbFont)}" data-nb-mode="${isCover ? 'cover' : 'page'}" style="--nb-cover:${cov.cover};--nb-spine:${cov.spine}">
    <header class="nb-focus-top">
      <button type="button" class="nb-focus-icon-btn nb-back-btn" onclick="closeNotebook()" title="Back to shelf" aria-label="Close notebook to shelf">${navIcon('ChevronLeft', 20)}</button>
      <div class="nb-focus-title-slot">
        ${!isCover ? `<span class="nb-focus-title">${esc(nb.name || 'Notebook')}</span>` : ''}
      </div>
      <div class="nb-focus-top-right">
        <button type="button" class="nb-focus-icon-btn nb-more-btn ${notebookMenuOpen ? 'is-on' : ''}" onclick="toggleNotebookMenu()" aria-haspopup="menu" aria-expanded="${notebookMenuOpen}" aria-label="Notebook options">⋯</button>
        ${menuPopover}
      </div>
    </header>

    ${hasPopoverOpen ? `<div class="nb-popover-backdrop" onclick="closeNotebookPopovers()" aria-hidden="true"></div>` : ''}
    ${settingsPanel}
    ${indexPanel}

    <div class="nb-stage-shell">
      <div id="nbStage" class="nb-stage${isCover ? ' is-cover-view' : ''}${flipDir === 'open' ? ' is-opening' : flipDir === 'cover-close' ? ' is-closing-cover' : turnSnap ? ` is-turning is-turn-${turnSnap.dir}` : ''}" data-can-turn="${canTurnAny ? '1' : '0'}" data-can-prev="${canPrevPage ? '1' : '0'}" data-can-next="${canNextPage ? '1' : '0'}">
        <div class="nb-book-frame${isCover ? ' is-cover-frame' : ''}">
          ${
            isCover
              ? `${closeSnap ? `<div class="nb-close-under-page" aria-hidden="true">${leafReplica(closeSnap, 'is-under-close')}</div>` : ''}
                 ${coverMarkup}`
              : `${
                  turnSnap && turnSnap.dir === 'prev'
                    ? `<div class="nb-turn-under-sheet" aria-hidden="true">${leafReplica(turnSnap, '')}<span class="nb-turn-under-shadow"></span></div>`
                    : ''
                }
                <div id="nbActiveSheet" class="nb-sheet${flipCls}" data-can-turn="${canTurnAny ? '1' : '0'}" data-note-tint="${esc(cfg.tint)}" data-paper-style="${esc(cfg.style)}" data-stack-layers="${stackLayers}" style="--nb-lines:${metrics.lines};--nb-line-h:${metrics.lineHeight}px;--nb-font-size:${metrics.fontSize}px;--nb-sheet-h:${metrics.sheetHeight}px">
                  <span class="nb-sheet-binding" aria-hidden="true"></span>
                  <span class="nb-sheet-paper-grain" aria-hidden="true"></span>
                  ${canPrevPage ? `<button type="button" class="nb-turn-zone is-prev" data-nb-zone="prev" aria-label="${safeIdx <= 0 ? 'Previous page (back to cover)' : 'Previous page'}" title="${safeIdx <= 0 ? 'Back to cover' : 'Previous page'}"></button>` : ''}
                  ${canNextPage ? `<button type="button" class="nb-turn-zone is-next" data-nb-zone="next" aria-label="${safeIdx >= pagesList.length - 1 ? 'Next page (add new page)' : 'Next page'}" title="${safeIdx >= pagesList.length - 1 ? 'Next page (adds new page)' : 'Next page'}"></button>` : ''}
                  <button type="button" id="nbRibbonBookmark" class="nb-ribbon-bookmark ${page?.checked ? 'is-pinned' : ''}" role="button" aria-pressed="${Boolean(page?.checked)}" title="${page?.checked ? 'Ribbon bookmark (tap to remove)' : 'Tap or pull to move ribbon bookmark here'}" aria-label="${page?.checked ? 'Remove ribbon bookmark from this page' : 'Move ribbon bookmark to this page'}">
                    <span class="nb-ribbon-fold" aria-hidden="true"></span>
                  </button>

                  <div class="nb-sheet-top">
                    <input id="nbPageTitleInput" class="nb-page-title-input" type="text" maxlength="160" placeholder="Page title…" value="${esc(page?.name || '')}" aria-label="Page title" oninput="scheduleActivePageSave()">
                    <div class="nb-sheet-top-meta num">
                      <span>${dateStamp ? esc(dateStamp) : `p.${safeIdx + 1}`}</span>
                      <button type="button" class="nb-page-del-btn" onclick="deleteCurrentNotebookPage()" title="${pagesList.length > 1 ? 'Delete this page' : 'Clear page'}" aria-label="${pagesList.length > 1 ? 'Delete this page' : 'Clear page'}">✕</button>
                    </div>
                  </div>

                  <div class="nb-sheet-surface">
                    <textarea id="nbPageTextarea" class="nb-page-textarea" maxlength="10000" placeholder="Write on this page…" aria-label="Notebook page ${safeIdx + 1} writing area" oninput="scheduleActivePageSave()">${esc(page?.note || '')}</textarea>
                  </div>

                  <div id="nbOverflowPrompt" class="nb-overflow-bar" ${hasOverflow ? '' : 'hidden'}>
                    <span>End of page</span>
                    ${
                      canNextPage
                        ? `<button type="button" class="mini" onclick="flipNotebookPage(1)">Next page</button>`
                        : `<button type="button" class="mini" onclick="addNotebookPage(true)">+ New page</button>`
                    }
                  </div>

                  <div class="nb-sheet-foot num">
                    <div class="nb-foot-left">
                      <span id="nbPageWords">${wordCount} ${wordCount === 1 ? 'word' : 'words'}</span>
                      <span class="nb-meta-sep" aria-hidden="true">·</span>
                      <span id="nbSaveState" class="nb-save-state ${nbSaveState === 'saving' ? 'is-saving' : ''}" aria-live="polite">${nbSaveState === 'saving' ? 'Saving…' : 'Saved'}</span>
                    </div>
                    <button type="button" class="nb-page-stamp" onclick="toggleNotebookIndexPanel()" title="Jump to any page" aria-label="Page ${safeIdx + 1} of ${pagesList.length}, open index">${safeIdx + 1} / ${pagesList.length}</button>
                  </div>
                  ${flipDir === 'open' ? '<span class="nb-open-shadow" aria-hidden="true"></span>' : ''}
                  ${turnSnap && turnSnap.dir === 'next' ? '<span class="nb-turn-under-shadow is-reveal" aria-hidden="true"></span>' : ''}
                </div>
                ${
                  flipDir === 'open'
                    ? `<div class="nb-opening-cover" style="--nb-cover:${cov.cover};--nb-spine:${cov.spine};--nb-foil:${cov.foil};--nb-ink:${cov.ink}" aria-hidden="true">
                        <div class="nb-open-face nb-open-face-front">
                          <span class="nb-open-spine"></span>
                          <span class="nb-open-sheen"></span>
                          <span class="nb-open-subject">${esc(nb.tag || 'General')}</span>
                          <div class="nb-open-plate">
                            <strong>${esc(nb.name || 'Notebook')}</strong>
                          </div>
                          <span class="nb-cover-ribbon-subtle"></span>
                        </div>
                        <div class="nb-open-face nb-open-face-back">
                          <span class="nb-open-endpaper-line"></span>
                          <span class="nb-open-exlibris">${esc(nb.name || 'Notebook')}</span>
                        </div>
                      </div>`
                    : ''
                }
                ${
                  turnSnap
                    ? (() => {
                        const leafData =
                          turnSnap.dir === 'next'
                            ? turnSnap
                            : {
                                title: String(page?.name || ''),
                                note: String(page?.note || ''),
                                pageNum: safeIdx + 1,
                                totalPages: pagesList.length,
                                dateStr: dateStamp,
                                bookmarked: Boolean(page?.checked),
                                style: cfg.style,
                                tint: cfg.tint,
                                lines: metrics.lines,
                                lineHeight: metrics.lineHeight,
                                fontSize: metrics.fontSize,
                                sheetHeight: metrics.sheetHeight,
                                wordCount,
                              };
                        return `<div class="nb-turn-leaf is-${turnSnap.dir}" aria-hidden="true">
                          <div class="nb-leaf-face nb-leaf-front nb-sheet" data-note-tint="${esc(leafData.tint)}" data-paper-style="${esc(leafData.style)}" style="--nb-lines:${leafData.lines};--nb-line-h:${leafData.lineHeight}px;--nb-font-size:${leafData.fontSize}px;--nb-sheet-h:${leafData.sheetHeight}px">
                            <span class="nb-sheet-binding"></span>
                            ${leafData.bookmarked ? '<span class="nb-sheet-bookmark-static"></span>' : ''}
                            <div class="nb-sheet-top">
                              <span class="nb-leaf-title">${esc(leafData.title || '')}</span>
                              <span class="nb-sheet-top-meta num">${esc(leafData.dateStr)}</span>
                            </div>
                            <div class="nb-sheet-surface"><pre class="nb-leaf-body">${esc(leafData.note || '')}</pre></div>
                            <div class="nb-sheet-foot num"><span>${leafData.wordCount} ${leafData.wordCount === 1 ? 'word' : 'words'}</span><span class="nb-page-stamp">${leafData.pageNum} / ${leafData.totalPages}</span></div>
                            <span class="nb-leaf-shade"></span>
                          </div>
                          <div class="nb-leaf-face nb-leaf-back nb-sheet" data-note-tint="${esc(leafData.tint)}">
                            <span class="nb-leaf-back-grain"></span>
                            <span class="nb-leaf-shade is-back"></span>
                          </div>
                        </div>`;
                      })()
                    : ''
                }`
          }
        </div>
      </div>
    </div>

    ${
      isCover
        ? ''
        : `<nav id="nbPagerBar" class="nb-pager" data-can-turn="${canTurnAny ? '1' : '0'}" aria-label="Notebook page navigation">
            <button type="button" class="nb-pager-center num" onclick="toggleNotebookIndexPanel()" aria-expanded="${notebookIndexOpen}" aria-label="Jump to page or open contents">
              <span class="nb-pager-label">${safeIdx + 1} / ${pagesList.length}</span>
              ${ribbonPageNum ? `<span class="nb-pager-ribbon-dot" title="Ribbon on page ${ribbonPageNum}"></span>` : ''}
            </button>
          </nav>
          <div id="nbKbBar" class="nb-kb-bar" aria-label="Writing bar">
            <span class="nb-kb-meta num">p.${safeIdx + 1}/${pagesList.length} · <span id="nbKbSaveState" class="nb-save-state ${nbSaveState === 'saving' ? 'is-saving' : ''}">${nbSaveState === 'saving' ? 'Saving…' : 'Saved'}</span></span>
            <button type="button" class="nb-kb-done-btn" onmousedown="event.preventDefault()" onclick="dismissNotebookKeyboard()">Done</button>
          </div>`
    }
  </div>`;
}

function bindNotebookReaderInteractions() {
  resetNbTurnState();
  updateNbOverflowUi();
  const stage = $('nbStage');
  const pager = $('nbPagerBar');
  const sheet = $('nbActiveSheet');
  const closedCover = stage?.querySelector('.nb-closed-cover');
  const dragTarget = sheet || closedCover;
  if (!stage || !dragTarget) return;

  if (nbLeafCleanupTimer) {
    clearTimeout(nbLeafCleanupTimer);
    nbLeafCleanupTimer = null;
  }

  const cleanupOverlays = () => {
    if (nbLeafCleanupTimer) {
      clearTimeout(nbLeafCleanupTimer);
      nbLeafCleanupTimer = null;
    }
    stage.classList.remove('is-opening', 'is-closing-cover', 'is-turning', 'is-turn-next', 'is-turn-prev');
    stage.querySelectorAll('.nb-opening-cover, .nb-turn-leaf, .nb-turn-under-sheet, .nb-open-shadow, .nb-turn-under-shadow, .nb-close-under-page').forEach((el) => el.remove());
    if (sheet) sheet.classList.remove('book-open', 'flip-next', 'flip-prev');
    if (closedCover) closedCover.classList.remove('is-lifting', 'is-closing');
    $('nbReaderWrap')?.classList.remove('is-entering');
  };

  const openCover = stage.querySelector('.nb-opening-cover');
  const turnLeaf = stage.querySelector('.nb-turn-leaf');
  const closingCover = closedCover?.classList.contains('is-closing') ? closedCover : null;
  const liftingCover = closedCover?.classList.contains('is-lifting') ? closedCover : null;

  // Shelf-to-Cover FLIP Lift Animation using exact shelf bounding rect
  const reducedMotion =
    document.body.classList.contains('still') ||
    (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  if (liftingCover && nbLiftOriginRect && !reducedMotion) {
    const originRect = nbLiftOriginRect;
    nbLiftOriginRect = null;
    liftingCover.classList.remove('is-lifting');
    const targetRect = liftingCover.getBoundingClientRect();
    const delta = computeShelfLiftTransform(originRect, targetRect);
    if (delta) {
      liftingCover.style.transformOrigin = 'center center';
      liftingCover.style.transition = 'none';
      liftingCover.style.opacity = '0.88';
      liftingCover.style.transform = `translate3d(${delta.dx}px, ${delta.dy}px, 0) scale(${delta.sx}, ${delta.sy}) rotate(${delta.rotateDeg}deg)`;
      void liftingCover.offsetWidth;
      requestAnimationFrame(() => {
        liftingCover.style.transition = 'transform 680ms cubic-bezier(.22,.72,.2,1), opacity 420ms ease';
        liftingCover.style.opacity = '1';
        liftingCover.style.transform = 'translate3d(0, 0, 0) scale(1, 1) rotate(0deg)';
      });
      nbLeafCleanupTimer = setTimeout(() => {
        liftingCover.style.transition = '';
        liftingCover.style.transformOrigin = '';
        liftingCover.style.transform = '';
        liftingCover.style.opacity = '';
        cleanupOverlays();
      }, 760);
    } else {
      cleanupOverlays();
    }
  } else if (liftingCover) {
    nbLiftOriginRect = null;
    liftingCover.addEventListener('animationend', cleanupOverlays, { once: true });
    nbLeafCleanupTimer = setTimeout(cleanupOverlays, 840);
  } else if (openCover) {
    openCover.addEventListener('animationend', cleanupOverlays, { once: true });
    nbLeafCleanupTimer = setTimeout(cleanupOverlays, 1180);
  } else if (turnLeaf) {
    turnLeaf.addEventListener('animationend', cleanupOverlays, { once: true });
    nbLeafCleanupTimer = setTimeout(cleanupOverlays, 980);
  } else if (closingCover) {
    closingCover.addEventListener('animationend', cleanupOverlays, { once: true });
    nbLeafCleanupTimer = setTimeout(cleanupOverlays, 980);
  }

  // Mobile keyboard-safe writing via visualViewport + focus tracking
  teardownNbKeyboardWatch();
  const wrapEl = $('nbReaderWrap');
  if (wrapEl && (sheet || closedCover)) {
    const syncVv = () => {
      if (!activeNotebookId || !$('nbReaderWrap')) return;
      const vv = window.visualViewport;
      const vh = vv ? vv.height : window.innerHeight;
      const offsetTop = vv ? vv.offsetTop : 0;
      const focused = document.activeElement;
      const editingInside =
        focused &&
        (focused.id === 'nbPageTextarea' || focused.id === 'nbPageTitleInput');
      const kbShrunk = vv ? vv.height < window.innerHeight * 0.8 : false;
      const kbActive = Boolean(editingInside && (kbShrunk || window.innerWidth <= 680));
      nbKbOpen = kbActive;
      document.body.classList.toggle('nb-kb-open', kbActive);
      wrapEl.style.setProperty('--nb-vv-h', `${Math.round(vh)}px`);
      wrapEl.style.setProperty('--nb-vv-top', `${Math.round(offsetTop)}px`);
      if (kbActive && focused && typeof focused.scrollIntoView === 'function') {
        requestAnimationFrame(() => focused.scrollIntoView({ block: 'nearest' }));
      }
    };
    const onFocusIn = (e) => {
      if (e.target?.id === 'nbPageTextarea' || e.target?.id === 'nbPageTitleInput') {
        setTimeout(syncVv, 60);
        setTimeout(syncVv, 240);
      }
    };
    const onFocusOut = () => {
      setTimeout(syncVv, 120);
    };
    window.visualViewport?.addEventListener('resize', syncVv);
    window.visualViewport?.addEventListener('scroll', syncVv);
    wrapEl.addEventListener('focusin', onFocusIn);
    wrapEl.addEventListener('focusout', onFocusOut);
    syncVv();
    nbVvCleanup = () => {
      window.visualViewport?.removeEventListener('resize', syncVv);
      window.visualViewport?.removeEventListener('scroll', syncVv);
      wrapEl.removeEventListener('focusin', onFocusIn);
      wrapEl.removeEventListener('focusout', onFocusOut);
      wrapEl.style.removeProperty('--nb-vv-h');
      wrapEl.style.removeProperty('--nb-vv-top');
    };
  }

  // Draggable silk ribbon bookmark (tap to pin/unpin or drag down to tuck onto this page)
  const ribbonEl = $('nbRibbonBookmark');
  if (ribbonEl) {
    let dragging = false;
    let moved = false;
    let startY = 0;
    let curPull = 0;

    ribbonEl.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      dragging = true;
      moved = false;
      startY = e.clientY;
      curPull = 0;
      ribbonEl.setPointerCapture?.(e.pointerId);
      ribbonEl.style.transition = 'none';
      e.stopPropagation();
    });
    ribbonEl.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dy = e.clientY - startY;
      if (Math.abs(dy) > 6) moved = true;
      curPull = Math.max(-10, Math.min(48, dy));
      ribbonEl.style.transform = `translate3d(0, ${curPull}px, 0)`;
    });
    const endDrag = (e) => {
      if (!dragging) return;
      dragging = false;
      ribbonEl.style.transition = 'transform .42s cubic-bezier(.22,.82,.26,1)';
      ribbonEl.style.transform = '';
      if (moved && curPull > 22) {
        if (!ribbonEl.classList.contains('is-pinned')) toggleNotebookPageBookmark();
        else toast('Ribbon tucked on this page');
      } else if (!moved) {
        toggleNotebookPageBookmark();
      }
      e.stopPropagation();
    };
    ribbonEl.addEventListener('pointerup', endDrag);
    ribbonEl.addEventListener('pointercancel', endDrag);
  }

  const hasActiveTextSelection = (originEl, allowStaleTextarea = false) => {
    try {
      const sel = window.getSelection?.();
      if (!sel || !String(sel.toString()).length) return false;
      if (allowStaleTextarea) {
        const anchor = sel.anchorNode;
        const el = anchor?.nodeType === 1 ? anchor : anchor?.parentElement;
        const inEditor = el?.closest?.('textarea, input');
        if (inEditor && inEditor !== originEl && document.activeElement !== inEditor) {
          return false;
        }
        const tEditor = originEl?.closest?.('textarea, input');
        if (!tEditor && inEditor) {
          return false;
        }
      }
      return true;
    } catch {
      return false;
    }
  };

  const wirePointerTurn = (targetEl) => {
    if (!targetEl || (!sheet && !closedCover)) return;
    const isCoverTarget = !sheet && Boolean(closedCover);
    let activePointerId = null;
    let gestureEnded = false;
    let pointerType = 'touch';
    let downTarget = null;
    let startedInEditor = false;
    let capturedOnTarget = false;
    let startX = 0;
    let startY = 0;
    let startTime = 0;
    let lastX = 0;
    let lastY = 0;
    let lastTime = 0;
    let velocityPxPerMs = 0;
    let deadzoneOffset = 0;
    let downZone = '';
    let intent = 'pending'; // 'pending' | 'vertical' | 'next' | 'prev'
    let turnSession = null;
    let curProgress = 0;
    let dragRafId = 0;
    let winBound = false;

    const onWinMove = (e) => handleMove(e);
    const onWinUp = (e) => endOrCancel(e, false);
    const onWinCancel = (e) => endOrCancel(e, true);

    const bindWinListeners = () => {
      if (winBound) return;
      winBound = true;
      window.addEventListener('pointermove', onWinMove);
      window.addEventListener('pointerup', onWinUp);
      window.addEventListener('pointercancel', onWinCancel);
    };

    const unbindWinListeners = () => {
      if (!winBound) return;
      winBound = false;
      window.removeEventListener('pointermove', onWinMove);
      window.removeEventListener('pointerup', onWinUp);
      window.removeEventListener('pointercancel', onWinCancel);
    };

    const resetTracker = () => {
      unbindWinListeners();
      if (dragRafId) {
        cancelAnimationFrame(dragRafId);
        dragRafId = 0;
      }
      if (capturedOnTarget && activePointerId != null && targetEl.hasPointerCapture?.(activePointerId)) {
        try {
          targetEl.releasePointerCapture(activePointerId);
        } catch {
          // ignore
        }
      }
      capturedOnTarget = false;
      stage.classList.remove('is-grabbing');
      activePointerId = null;
      downTarget = null;
      startedInEditor = false;
      intent = 'pending';
      downZone = '';
      curProgress = 0;
      velocityPxPerMs = 0;
      deadzoneOffset = 0;
      startTime = 0;
      turnSession = null;
    };

    const scheduleFramePaint = () => {
      if (dragRafId || !turnSession) return;
      dragRafId = requestAnimationFrame(() => {
        dragRafId = 0;
        if (turnSession) turnSession.applyProgress(curProgress);
      });
    };

    // Subtle click handler on outer edge zones (keyboard or mouse click)
    targetEl.querySelectorAll('.nb-turn-zone').forEach((zoneBtn) => {
      zoneBtn.addEventListener('click', (ev) => {
        if (Date.now() <= suppressNbSwipeClickUntil) {
          ev.preventDefault();
          return;
        }
        const z = zoneBtn.dataset.nbZone;
        if (z === 'next') flipNotebookPage(1);
        else if (z === 'prev') flipNotebookPage(-1);
      });
    });

    // Keep mobile browsers/WebViews from cancelling an active horizontal touch page turn
    targetEl.addEventListener(
      'touchmove',
      (ev) => {
        if (pointerType === 'touch' && !gestureEnded && (intent === 'next' || intent === 'prev') && ev.cancelable) {
          ev.preventDefault();
        }
      },
      { passive: false }
    );

    targetEl.addEventListener('pointerdown', (e) => {
      if (nbTurnLock || activePointerId != null) return;
      if (notebookMenuOpen || notebookIndexOpen || notebookSettingsOpen || $('modal')?.open) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;

      const zoneEl = e.target?.closest?.('.nb-turn-zone');
      downZone = zoneEl ? String(zoneEl.dataset.nbZone || '') : '';
      const editorEl = !downZone ? e.target?.closest?.('textarea, input') : null;

      if (!downZone) {
        if (
          e.target?.closest?.(
            'button, select, a, [contenteditable], .nb-ribbon-bookmark, .nb-page-del-btn, .nb-page-stamp, .nb-pager-center, .nb-overflow-bar, .nb-popover-sheet, .nb-menu-popover, .nb-focus-top'
          )
        ) {
          return;
        }
        if (editorEl) {
          if (e.pointerType !== 'touch') return;
          if (document.activeElement === editorEl || nbKbOpen) return;
        }
        if (hasActiveTextSelection(e.target, true)) return;
      }

      const nb = byId(activeNotebookId);
      if (!nb) return;
      const pagesList = getNotebookPages(nb.id);
      if (!pagesList.length) return;

      activePointerId = e.pointerId;
      gestureEnded = false;
      pointerType = e.pointerType || 'touch';
      downTarget = e.target || null;
      startedInEditor = Boolean(editorEl);
      capturedOnTarget = false;
      startX = e.clientX;
      startY = e.clientY;
      startTime = performance.now();
      lastX = e.clientX;
      lastY = e.clientY;
      lastTime = startTime;
      velocityPxPerMs = 0;
      intent = 'pending';
      curProgress = 0;
      turnSession = null;
      bindWinListeners();
    });

    const handleMove = (e) => {
      if (gestureEnded || e.pointerId !== activePointerId) return;
      if (!$('nbReaderWrap') || !stage.isConnected) {
        gestureEnded = true;
        resetTracker();
        return;
      }

      const now = performance.now();
      const dt = now - lastTime;
      if (dt > 4) {
        const instV = (e.clientX - lastX) / dt;
        velocityPxPerMs = velocityPxPerMs * 0.45 + instV * 0.55;
        lastTime = now;
      }
      lastX = e.clientX;
      lastY = e.clientY;

      const dx = e.clientX - startX;
      const dy = e.clientY - startY;

      // Only abort for active text selection BEFORE the turn leaf locks in,
      // and only when the gesture actually began inside that editor (or on selectable text).
      if (intent === 'pending' && startedInEditor && hasActiveTextSelection(downTarget, true)) {
        gestureEnded = true;
        resetTracker();
        return;
      }

      if (intent === 'pending') {
        const nextIntent = evaluatePageTurnIntent({ dx, dy, pointerType });
        if (nextIntent === 'vertical') {
          gestureEnded = true;
          resetTracker();
          return;
        }
        if (nextIntent === 'pending') return;

        const nb = byId(activeNotebookId);
        const pagesList = nb ? getNotebookPages(nb.id) : [];
        if (!nb || !pagesList.length) {
          gestureEnded = true;
          resetTracker();
          return;
        }
        if (isCoverTarget && nextIntent !== 'next') {
          gestureEnded = true;
          resetTracker();
          return;
        }

        const minThresh = pointerType === 'touch' ? 14 : 6;
        const threshOffset = nextIntent === 'next' ? -minThresh : minThresh;

        if (isNbReducedMotion()) {
          intent = nextIntent;
          deadzoneOffset = threshOffset;
          suppressNbSwipeClickUntil = Date.now() + 500;
          return;
        }

        try {
          window.getSelection?.()?.removeAllRanges?.();
        } catch {
          // ignore
        }

        let mounted = null;
        if (isCoverTarget) {
          mounted = mountLiveNbCoverOpenStage({
            nb,
            pagesList,
            toIdx: 0,
          });
        } else if (nextIntent === 'prev' && activeNotebookPageIndex <= 0) {
          flushActiveNotebookPage(false);
          mounted = mountLiveNbCoverCloseStage({
            nb,
            pagesList,
          });
        } else {
          flushActiveNotebookPage(false);
          const isNewPage = nextIntent === 'next' && activeNotebookPageIndex >= pagesList.length - 1;
          const targetIdx = nextIntent === 'next' ? activeNotebookPageIndex + 1 : activeNotebookPageIndex - 1;
          mounted = mountLiveNbTurnStage({
            nb,
            pagesList,
            fromIdx: activeNotebookPageIndex,
            toIdx: targetIdx,
            dir: nextIntent,
            isNewPage,
          });
        }
        if (!mounted) {
          gestureEnded = true;
          resetTracker();
          return;
        }

        intent = nextIntent;
        deadzoneOffset = threshOffset;
        turnSession = mounted;
        nbTurnLock = true;
        stage.classList.add('is-grabbing');
        suppressNbSwipeClickUntil = Date.now() + 450;
        // Avoid transferring implicit touch pointer capture from child <textarea>
        // (mobile Chromium emits spurious lostpointercapture when transferring capture).
        if (pointerType !== 'touch') {
          try {
            targetEl.setPointerCapture?.(e.pointerId);
            capturedOnTarget = true;
          } catch {
            capturedOnTarget = false;
          }
        }
      }

      if (intent === 'next' || intent === 'prev') {
        const frameW = stage.querySelector('.nb-book-frame')?.getBoundingClientRect().width || 320;
        const dragSpan = Math.max(190, Math.min(340, frameW * 0.72));
        const activeDx = intent === 'next' ? -(dx - deadzoneOffset) : dx - deadzoneOffset;
        curProgress = Math.max(0, Math.min(1, activeDx / dragSpan));
        if (turnSession) scheduleFramePaint();
      }
    };

    const endOrCancel = (e, cancelled) => {
      if (gestureEnded || e.pointerId !== activePointerId) return;
      gestureEnded = true;

      if (dragRafId) {
        cancelAnimationFrame(dragRafId);
        dragRafId = 0;
      }

      const nb = byId(activeNotebookId);
      const localIntent = intent;
      const localZone = downZone;
      const localSession = turnSession;
      const localProgress = curProgress;
      const nowEnd = performance.now();
      const idleMs = lastTime ? nowEnd - lastTime : 0;
      const overallDt = Math.max(16, nowEnd - (startTime || nowEnd));
      const fallbackV = (e.clientX - startX) / overallDt;
      const localVelocity =
        idleMs > 120 ? 0 : Math.abs(velocityPxPerMs) > 0.02 ? velocityPxPerMs : fallbackV;
      const totalMove = Math.hypot(e.clientX - startX, e.clientY - startY);

      resetTracker();

      if (localSession || localIntent === 'next' || localIntent === 'prev' || totalMove >= 10) {
        suppressNbSwipeClickUntil = Date.now() + 500;
      }

      if (!nb) {
        localSession?.unmount?.();
        nbTurnLock = false;
        return;
      }

      if (cancelled) {
        if (localSession) {
          animateNbTurnSession(localSession, {
            fromProgress: localProgress,
            toProgress: 0,
            commitOnFinish: false,
            nbId: nb.id,
          });
        } else {
          nbTurnLock = false;
        }
        return;
      }

      if (!localSession && (localIntent === 'next' || localIntent === 'prev') && isNbReducedMotion()) {
        // Reduced motion pointer swipe commit on release
        if (shouldCommitPageTurn({ progress: localProgress, velocityPxPerMs: localVelocity, dir: localIntent })) {
          suppressNbSwipeClickUntil = Date.now() + 400;
          flipNotebookPage(localIntent === 'next' ? 1 : -1);
        }
        return;
      }

      if (!localSession) {
        // Subtle outer edge click handled cleanly on mouse/pen/touch tap
        if (localZone && totalMove < 8) {
          suppressNbSwipeClickUntil = Date.now() + 350;
          flipNotebookPage(localZone === 'next' ? 1 : -1);
        }
        return;
      }

      const commit = shouldCommitPageTurn({
        progress: localProgress,
        velocityPxPerMs: localVelocity,
        dir: localIntent,
      });

      animateNbTurnSession(localSession, {
        fromProgress: localProgress,
        toProgress: commit ? 1 : 0,
        commitOnFinish: commit,
        nbId: nb.id,
      });
    };

    targetEl.addEventListener('lostpointercapture', (e) => {
      if (e.target !== targetEl || !capturedOnTarget) return;
      if (!gestureEnded && e.pointerId === activePointerId) {
        endOrCancel(e, true);
      }
    });
  };

  if (sheet) {
    wirePointerTurn(stage);
    wirePointerTurn(pager);
  } else if (closedCover) {
    wirePointerTurn(stage);
  }
}

// One-time keyboard navigation when reading a notebook (ignored while typing)
if (!window.__nbKeyBound) {
  window.__nbKeyBound = true;
  document.addEventListener('keydown', (e) => {
    if (!activeNotebookId || !isNotebookReaderView(view)) return;
    if ($('modal')?.open) return;
    if (e.key === 'Escape') {
      if (notebookMenuOpen || notebookIndexOpen || notebookSettingsOpen) {
        e.preventDefault();
        closeNotebookPopovers();
      }
      return;
    }
    if (notebookViewMode !== 'page') return;
    if (notebookMenuOpen || notebookIndexOpen || notebookSettingsOpen) return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || document.activeElement?.isContentEditable) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') {
      e.preventDefault();
      flipNotebookPage(1);
    } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
      e.preventDefault();
      flipNotebookPage(-1);
    }
  });
}

let nbShelfScrollRaf = 0;

function scrollTodayNotebookShelf(dir, selector = '.nb-today-shelf') {
  const track = document.querySelector(selector);
  if (!track) return;
  const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
  if (maxScroll <= 0) return;
  const firstBook = track.querySelector('.nb-shelf-book, .nb-today-book');
  const gap = parseFloat(getComputedStyle(track).columnGap || getComputedStyle(track).gap || '12') || 12;
  const stride = firstBook ? Math.round(firstBook.getBoundingClientRect().width + gap) : 118;
  const visibleSteps = Math.max(1, Math.floor((track.clientWidth + gap) / stride));
  const step = Math.max(stride, visibleSteps * stride);
  const start = track.scrollLeft;
  const target = Math.max(0, Math.min(maxScroll, Math.round(start + Number(dir || 1) * step)));
  if (Math.abs(target - start) < 1) return;

  if (nbShelfScrollRaf) {
    cancelAnimationFrame(nbShelfScrollRaf);
    nbShelfScrollRaf = 0;
  }

  const reduced =
    document.body.classList.contains('still') ||
    (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  if (reduced) {
    track.scrollLeft = target;
    return;
  }

  const prevSnap = track.style.scrollSnapType;
  track.style.scrollSnapType = 'none';
  const duration = 320;
  const t0 = performance.now();

  const tick = (now) => {
    const p = Math.min(1, (now - t0) / duration);
    const eased = 1 - Math.pow(1 - p, 3);
    track.scrollLeft = start + (target - start) * eased;
    if (p < 1 && track.isConnected) {
      nbShelfScrollRaf = requestAnimationFrame(tick);
    } else {
      track.scrollLeft = target;
      track.style.scrollSnapType = prevSnap;
      nbShelfScrollRaf = 0;
    }
  };
  nbShelfScrollRaf = requestAnimationFrame(tick);
}

function notesCard() {
  const covers = getNotebookCovers();
  const stickyAll = getNoteItems();
  const previewSticky = sortNotesList(stickyAll, 'newest')
    .sort((a, b) => Number(Boolean(b.checked)) - Number(Boolean(a.checked)))
    .slice(0, 2);

  return `<article class="notes-today-card">
    <div class="notes-today-head">
      <h3>Notebook</h3>
      <div class="med-card-actions">
        ${
          covers.length > 3
            ? `<button type="button" class="mini nb-shelf-arrow" onclick="scrollTodayNotebookShelf(-1)" title="Scroll shelf left" aria-label="Scroll shelf left">${navIcon('ChevronLeft', 14)}</button>
               <button type="button" class="mini nb-shelf-arrow" onclick="scrollTodayNotebookShelf(1)" title="Scroll shelf right" aria-label="Scroll shelf right">${navIcon('ChevronRight', 14)}</button>`
            : ''
        }
        ${btn('＋', 'openCreateNotebookModal()', 'mini', 'New notebook')}
        ${btn('↗', "activeNotebookId='';go('Notes')", 'mini', 'Open Notebook')}
      </div>
    </div>
    ${renderNotebookBookshelf({ covers, stickyNotes: previewSticky, mode: 'today' })}
    <div class="notes-today-foot">
      ${btn('＋ Sticky note', 'openNoteEditor()', 'mini')}
      ${link('Open shelf', 'Notes')}
    </div>
  </article>`;
}

function libraryNotebookSection() {
  const covers = getNotebookCovers();
  const stickyAll = getNoteItems();
  const previewSticky = sortNotesList(stickyAll, 'newest')
    .sort((a, b) => Number(Boolean(b.checked)) - Number(Boolean(a.checked)))
    .slice(0, 3);

  return `<article class="notes-today-card library-notebook-card">
    <div class="notes-today-head">
      <h3>Notebooks</h3>
      <div class="med-card-actions">
        ${
          covers.length > 3
            ? `<button type="button" class="mini nb-shelf-arrow" onclick="scrollTodayNotebookShelf(-1, '.nb-library-shelf')" title="Scroll notebooks left" aria-label="Scroll notebooks left">${navIcon('ChevronLeft', 14)}</button>
               <button type="button" class="mini nb-shelf-arrow" onclick="scrollTodayNotebookShelf(1, '.nb-library-shelf')" title="Scroll notebooks right" aria-label="Scroll notebooks right">${navIcon('ChevronRight', 14)}</button>`
            : ''
        }
        ${btn('＋', 'openCreateNotebookModal()', 'mini', 'New notebook')}
        ${btn('↗', "activeNotebookId='';go('Notes')", 'mini', 'Open Notebook page')}
      </div>
    </div>
    ${renderNotebookBookshelf({ covers, stickyNotes: previewSticky, mode: 'library' })}
    <div class="notes-today-foot">
      ${btn('＋ Sticky note', 'openNoteEditor()', 'mini')}
      ${link('Open Notebook page', 'Notes')}
    </div>
  </article>`;
}

function toggleStickyCapture(forceState) {
  stickyCaptureOpen = typeof forceState === 'boolean' ? forceState : !stickyCaptureOpen;
  render();
  if (stickyCaptureOpen) {
    requestAnimationFrame(() => {
      const inp = document.querySelector('#stickyCaptureForm input[name="name"]');
      if (inp) inp.focus();
    });
  }
}

function notesPage() {
  if (activeNotebookId) {
    const activeNb = byId(activeNotebookId);
    if (activeNb && isNotebookCoverItem(activeNb)) {
      return notebookReaderPage(activeNb);
    }
    activeNotebookId = '';
  }

  const tags = getUniqueNoteTags();
  if (noteFilter.startsWith('tag:') && !tags.some((t) => t.toLowerCase() === noteFilter.slice(4).toLowerCase())) {
    noteFilter = 'all';
  }

  return `<div class="notes-page">
    <div class="sr-only"><h2>Notebook</h2></div>
    <div class="nb-top-row">
      <div class="nb-unified-search">
        <span class="notes-search-ico" aria-hidden="true">${navIcon('Search', 15)}</span>
        <input id="noteSearchInput" type="search" value="${esc(noteSearch)}" placeholder="Search notebooks and sticky notes…" aria-label="Search notebooks and sticky notes" oninput="setNoteSearch(value)">
        ${noteSearch ? `<button type="button" class="nb-search-clear" onclick="setNoteSearch('', true)" aria-label="Clear search">✕</button>` : ''}
      </div>
      <div class="notes-head-actions">
        <button type="button" class="mini ${stickyCaptureOpen ? 'is-active-toggle' : ''}" onclick="toggleStickyCapture()">＋ Sticky note</button>
        ${btn('＋ New notebook', 'openCreateNotebookModal()', 'primary')}
      </div>
    </div>

    ${
      stickyCaptureOpen
        ? `<form id="stickyCaptureForm" class="notes-capture-bar" onsubmit="event.preventDefault();quickSaveNote(this)">
            <input name="name" type="text" maxlength="160" placeholder="Quick sticky note…" aria-label="Quick sticky note" required>
            <input name="tag" type="text" maxlength="48" list="noteTagList" placeholder="Tag" aria-label="Note tag" class="nb-capture-tag">
            <div class="sticky-quick-tints" role="group" aria-label="Sticky note color">
              ${NOTE_TINTS.map((t) => {
                const swatch = t.key === 'default' ? '#fef1aa' : t.key === 'ivory' ? '#ffe5b8' : t.key === 'sage' ? '#d4efca' : t.key === 'rose' ? '#ffd3e0' : '#dfd8ff';
                const lbl = t.key === 'default' ? 'Classic Yellow' : t.label;
                return `<button type="button" class="note-tint-dot sm ${stickyQuickTint === t.key ? 'is-on' : ''}" data-note-tint="${esc(t.key)}" style="--swatch:${swatch}" onclick="setStickyQuickTint('${esc(t.key)}')" title="${esc(lbl)}" aria-label="${esc(lbl)} sticky note"></button>`;
              }).join('')}
            </div>
            <div class="nb-capture-actions">
              <button type="submit" class="primary">Stick</button>
              <button type="button" class="icon-btn nb-capture-expand" onclick="toggleStickyCapture(false);openNoteEditor()" title="Full sticky note editor" aria-label="Open full sticky note editor">${navIcon('ListCheck', 15)}</button>
              <button type="button" class="icon-btn nb-capture-close" onclick="toggleStickyCapture(false)" aria-label="Close sticky note bar">✕</button>
            </div>
            <datalist id="noteTagList">${tags.map((t) => `<option value="${esc(t)}">`).join('')}</datalist>
          </form>`
        : ''
    }

    <section class="nb-shelf-section" aria-label="Notebooks">
      <div class="notes-group-head"><h3>Notebooks</h3></div>
      <div id="nbShelfRegion">${renderNotebookShelfRegionHtml()}</div>
    </section>

    <section class="sticky-desk-section" aria-label="Sticky notes">
      <div class="notes-group-head"><h3>Sticky notes</h3></div>
      <div id="notesShelfRegion">${renderNotesShelfHtml()}</div>
    </section>
  </div>`;
}

function setStickyQuickTint(tintKey) {
  stickyQuickTint = NOTE_TINTS.some((t) => t.key === tintKey) ? tintKey : 'ivory';
  document.querySelectorAll('.sticky-quick-tints .note-tint-dot').forEach((b) => {
    b.classList.toggle('is-on', b.dataset.noteTint === stickyQuickTint);
  });
}

function quickSaveNote(formEl) {
  const data = Object.fromEntries(new FormData(formEl));
  const titleText = String(data.name || '').trim().slice(0, 160);
  if (!titleText) return;
  const tagText = String(data.tag || '').trim().slice(0, 48);
  db.items.push({
    id: uid(),
    kind: 'Notebook',
    name: titleText,
    date: safeDate(date) ? date : today(),
    time: '',
    checked: false,
    note: '',
    tag: tagText,
    unit: encodeNoteTint(stickyQuickTint),
    target: 100,
    value: 0,
    rate: 20,
  });
  stickyCaptureOpen = false;
  toast('Sticky note pinned');
  commit();
}

function setNoteFilter(filterKey) {
  noteFilter = String(filterKey || 'all');
  render();
}

function setNoteSearch(q = '', syncInput = false) {
  noteSearch = String(q ?? '');
  if (syncInput && $('noteSearchInput')) {
    $('noteSearchInput').value = noteSearch;
  }
  const shelfRegion = $('nbShelfRegion');
  if (shelfRegion) {
    shelfRegion.innerHTML = renderNotebookShelfRegionHtml();
  }
  const region = $('notesShelfRegion');
  if (region) {
    region.innerHTML = renderNotesShelfHtml();
  } else if (!shelfRegion) {
    render();
  }
}

function setNoteSort(sortKey) {
  noteSort = ['newest', 'oldest', 'alpha'].includes(sortKey) ? sortKey : 'newest';
  const region = $('notesShelfRegion');
  if (region) {
    region.innerHTML = renderNotesShelfHtml();
  } else {
    render();
  }
}

function toggleNotePin(rawId) {
  const id = safeId(rawId);
  const x = id ? byId(id) : null;
  if (!x || x.kind !== 'Notebook') return;
  x.checked = !x.checked;
  toast(x.checked ? 'Note pinned' : 'Note unpinned');
  commit();
}

function toggleNoteCheckbox(rawId, lineIndex) {
  const id = safeId(rawId);
  const x = id ? byId(id) : null;
  if (!x || x.kind !== 'Notebook') return;
  x.note = toggleNoteChecklistAt(x.note || '', lineIndex);
  commit();
}

async function copyNoteString(text) {
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    toast('Copied to clipboard');
  } catch {
    toast('Could not copy automatically');
  }
}

function copyNoteItem(rawId) {
  const id = safeId(rawId);
  const x = id ? byId(id) : null;
  if (!x || x.kind !== 'Notebook') return;
  const full = [x.name, x.tag ? `Tag: ${x.tag}` : '', x.note].filter(Boolean).join('\n\n');
  copyNoteString(full);
}

function toggleNoteModalPin() {
  noteDraftPinned = !noteDraftPinned;
  const pinBtn = $('noteModalPinBtn');
  if (pinBtn) {
    pinBtn.classList.toggle('is-on', noteDraftPinned);
    pinBtn.setAttribute('aria-pressed', String(noteDraftPinned));
    pinBtn.title = noteDraftPinned ? 'Unpin note' : 'Pin note';
  }
}

function pickNoteTint(tintKey) {
  const next = NOTE_TINTS.some((t) => t.key === tintKey) ? tintKey : 'default';
  noteDraftTint = next;
  const m = $('modal');
  if (m) m.setAttribute('data-note-tint', next);
  document.querySelectorAll('.note-tint-dot').forEach((el) => {
    const on = el.dataset.noteTint === next;
    el.classList.toggle('is-on', on);
    el.setAttribute('aria-pressed', String(on));
  });
}

function applyNoteTemplate(tplKey) {
  const tpl = NOTE_TEMPLATES.find((t) => t.key === tplKey);
  const formEl = $('noteEditorForm');
  if (!tpl || !formEl) return;
  const nameEl = formEl.querySelector('input[name="name"]');
  const tagEl = formEl.querySelector('input[name="tag"]');
  const bodyEl = $('noteEditorBody');
  if (nameEl && tpl.title && !nameEl.value.trim()) nameEl.value = tpl.title;
  if (tagEl && tpl.tag && !tagEl.value.trim()) tagEl.value = tpl.tag;
  if (bodyEl) {
    bodyEl.value = tpl.body;
    bodyEl.focus();
  }
  document.querySelectorAll('.note-tpl-btn').forEach((b) => {
    b.classList.toggle('is-on', b.dataset.noteTpl === tplKey);
  });
  updateNoteWordCount();
}

function insertNoteChecklistLine() {
  const bodyEl = $('noteEditorBody');
  if (!bodyEl) return;
  const val = bodyEl.value;
  const start = bodyEl.selectionStart ?? val.length;
  const needsNewline = start > 0 && val[start - 1] !== '\n';
  const insertion = `${needsNewline ? '\n' : ''}[ ] `;
  bodyEl.value = val.slice(0, start) + insertion + val.slice(bodyEl.selectionEnd ?? start);
  const nextPos = start + insertion.length;
  bodyEl.setSelectionRange(nextPos, nextPos);
  bodyEl.focus();
  updateNoteWordCount();
}

function updateNoteWordCount() {
  const bodyEl = $('noteEditorBody');
  const statsEl = $('noteEditorStats');
  if (!bodyEl || !statsEl) return;
  const text = bodyEl.value || '';
  const words = noteWordCount(text);
  const ck = noteChecklistStats(text);
  const parts = [`${words} ${words === 1 ? 'word' : 'words'}`, `${text.length} chars`];
  if (ck.total) parts.push(`${ck.done}/${ck.total} checked`);
  statsEl.textContent = parts.join(' · ');
}

function copyNoteText() {
  const formEl = $('noteEditorForm');
  if (!formEl) return;
  const titleVal = formEl.querySelector('input[name="name"]')?.value?.trim() || '';
  const bodyVal = $('noteEditorBody')?.value || '';
  copyNoteString([titleVal, bodyVal].filter(Boolean).join('\n\n'));
}

function printNoteSheet() {
  const formEl = $('noteEditorForm');
  if (!formEl) return;
  const titleVal = formEl.querySelector('input[name="name"]')?.value?.trim() || 'Untitled note';
  const dateVal = formEl.querySelector('input[name="date"]')?.value || today();
  const tagVal = formEl.querySelector('input[name="tag"]')?.value?.trim() || '';
  const bodyVal = $('noteEditorBody')?.value || '';
  const m = $('modal');
  const wasOpen = Boolean(m?.open);
  if (wasOpen) m.close();

  const el = document.createElement('div');
  el.style.whiteSpace = 'pre-wrap';
  el.style.padding = '24px';
  el.textContent = `${titleVal}\n${[tagVal, dateVal].filter(Boolean).join(' · ')}\n\n${bodyVal}`;
  document.body.append(el);
  document.querySelector('main').hidden = true;
  $('side').style.display = 'none';
  window.print();
  el.remove();
  document.querySelector('main').hidden = false;
  $('side').style.display = '';
  if (wasOpen && m) m.showModal();
}

function openNoteEditor(rawId = '') {
  const id = rawId ? safeId(rawId) : '';
  const rawExisting = id ? byId(id) : null;
  const existing = rawExisting && isStickyNoteItem(rawExisting) ? rawExisting : null;
  const x =
    existing
      ? existing
      : {
          name: '',
          date: safeDate(date) ? date : today(),
          time: '',
          tag: '',
          unit: '',
          note: '',
          checked: false,
        };

  noteDraftPinned = Boolean(x.checked);
  noteDraftTint = parseNoteTint(x.unit);
  const tags = getUniqueNoteTags();
  const m = $('modal');
  const wasOpen = Boolean(m.open);
  m.className = 'big note-dialog';
  m.setAttribute('data-note-tint', noteDraftTint);

  const tplBar = existing
    ? ''
    : `<div class="note-tpl-row" role="group" aria-label="Note templates">
        <span class="note-tpl-lbl">Start with</span>
        ${NOTE_TEMPLATES.map((t) => `<button type="button" class="note-tpl-btn ${t.key === 'blank' ? 'is-on' : ''}" data-note-tpl="${esc(t.key)}" onclick="applyNoteTemplate('${esc(t.key)}')">${esc(t.label)}</button>`).join('')}
      </div>`;

  m.innerHTML = `
    <form id="noteEditorForm" class="note-sheet-editor">
      <div class="note-editor-topbar">
        <div class="note-tint-row" role="group" aria-label="Paper tint">
          ${NOTE_TINTS.map((t) => {
            const on = t.key === noteDraftTint;
            return `<button type="button" class="note-tint-dot ${on ? 'is-on' : ''}" data-note-tint="${esc(t.key)}" style="--swatch:${t.swatch}" onclick="pickNoteTint('${esc(t.key)}')" title="${esc(t.label)}" aria-label="${esc(t.label)} paper" aria-pressed="${on}"></button>`;
          }).join('')}
        </div>
        <div class="note-editor-top-actions">
          <button type="button" id="noteModalPinBtn" class="note-ico-btn ${noteDraftPinned ? 'is-on' : ''}" onclick="toggleNoteModalPin()" title="${noteDraftPinned ? 'Unpin note' : 'Pin note'}" aria-label="Pin note" aria-pressed="${noteDraftPinned}">${navIcon('Pin', 15)}</button>
          <button type="button" class="note-ico-btn" onclick="closePop()" title="Close" aria-label="Close">✕</button>
        </div>
      </div>

      ${tplBar}

      <div class="note-editor-ruled-surface">
        <input class="note-editor-title" name="name" type="text" maxlength="160" required placeholder="Note title…" value="${esc(x.name || '')}" aria-label="Note title">
        <div class="note-editor-meta-row">
          <input name="date" type="date" value="${esc(safeDate(x.date) ? x.date : today())}" required min="1000-01-01" max="9999-12-31" aria-label="Note date">
          <input name="tag" type="text" maxlength="64" list="noteTagModalList" value="${esc(x.tag || '')}" placeholder="Tag (e.g. Ideas, Work)" aria-label="Note tag">
          <datalist id="noteTagModalList">${tags.map((t) => `<option value="${esc(t)}">`).join('')}</datalist>
          <button type="button" class="note-checklist-insert-btn" onclick="insertNoteChecklistLine()" title="Add a checklist item">${navIcon('ListCheck', 14)}<span>+ Checklist</span></button>
        </div>
        <textarea id="noteEditorBody" class="note-editor-textarea" name="note" rows="10" maxlength="10000" placeholder="Start writing your note…" oninput="updateNoteWordCount()">${esc(x.note || '')}</textarea>
      </div>

      <div class="note-editor-foot">
        <span id="noteEditorStats" class="note-editor-stats num"></span>
        <div class="note-editor-foot-actions">
          <button type="button" class="mini" onclick="copyNoteText()" title="Copy note">${navIcon('Copy', 13)} Copy</button>
          <button type="button" class="mini" onclick="printNoteSheet()" title="Print or save PDF">${navIcon('Printer', 13)} Print</button>
          ${existing ? `<button type="button" class="mini" onclick="removeItem('${id}')">Delete</button>` : ''}
          <button type="submit" class="primary">Save note</button>
        </div>
      </div>
    </form>`;

  if (!wasOpen) {
    m.showModal();
    pushBackState({ daynouraOverlay: 'modal', view });
  }
  updateNoteWordCount();

  $('noteEditorForm').onsubmit = (e) => {
    e.preventDefault();
    const a = Object.fromEntries(new FormData(e.target));
    const name = String(a.name || '').trim().slice(0, 160);
    if (!name) return;
    const cleanDate = safeDate(a.date) ? String(a.date) : today();
    const cleanTag = String(a.tag || '').trim().slice(0, 64);
    const cleanBody = String(a.note || '').slice(0, 10000);
    const o = {
      ...x,
      id: existing?.id || uid(),
      kind: 'Notebook',
      name,
      date: cleanDate,
      time: existing?.time || '',
      tag: cleanTag,
      unit: encodeNoteTint(noteDraftTint),
      checked: Boolean(noteDraftPinned),
      note: cleanBody,
      target: 100,
      value: 0,
      rate: 20,
    };
    if (existing) Object.assign(existing, o);
    else db.items.push(o);
    closePop();
    toast('Saved · Notes');
    commit();
  };
}

function shelf() {
  const a = items('Library');
  const reading = a.filter((x) => (Number(x.value) || 0) < (Number(x.target) || 1));
  const finished = a.filter((x) => (Number(x.value) || 0) >= (Number(x.target) || 1));
  const thisYear = today().slice(0, 4);
  const finishedThisYear = finished.filter((x) => !x.date || String(x.date).startsWith(thisYear)).length;
  const subLabel = finished.length
    ? `${finishedThisYear || finished.length} finished this year`
    : `${reading.length} currently reading`;

  const expandBtn =
    view !== 'Library'
      ? `<button type="button" class="shelf-ico-btn" onclick="go('Library')" title="Open Library" aria-label="Open Library"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg></button>`
      : '';

  const readingHtml = reading.length
    ? reading
        .map((x) => {
          const pal = bookCoverPalette(x.id || x.name);
          const cur = Math.max(0, Math.min(Number(x.value) || 0, Number(x.target) || 1));
          const tot = Math.max(1, Number(x.target) || 1);
          const p = pct(cur, tot);
          return `<button type="button" class="book-cover" style="--bk-bg:${pal.bg};--bk-bg2:${pal.bg2};--bk-ink:${pal.ink};--bk-acc:${pal.wave1}" title="${esc(x.name)}${x.tag ? ` — ${esc(x.tag)}` : ''}" onclick="book('${safeId(x.id)}')">
            <div class="book-cover-art">${bookCoverArtSvg(pal)}</div>
            <div class="book-cover-copy">
              <strong class="book-cover-title">${esc(x.name)}</strong>
              ${x.tag ? `<span class="book-cover-author">${esc(x.tag)}</span>` : ''}
            </div>
            <div class="book-cover-foot">
              <span class="book-cover-page num">Page ${cur} of ${tot}</span>
              <div class="book-cover-bar"><i style="width:${p}%"></i></div>
            </div>
          </button>`;
        })
        .join('')
    : `<button type="button" class="book-empty-slot" onclick="edit('Library')">${navIcon('Plus', 16)}<span>Add a book you’re reading</span></button>`;

  const finishedHtml = finished
    .map((x, idx) => {
      const pal = bookCoverPalette(x.id || x.name || idx);
      const h = 104 + ((idx * 11 + x.name.length * 3) % 18);
      return `<button type="button" class="book-spine" style="--sp-bg:${pal.spine};--sp-band:${pal.band};height:${h}px" title="${esc(x.name)}${x.tag ? ` — ${esc(x.tag)}` : ''}" onclick="book('${safeId(x.id)}')">
        <span class="spine-band top" aria-hidden="true"></span>
        <span class="spine-title">${esc(x.name)}</span>
        <span class="spine-band bot" aria-hidden="true"></span>
      </button>`;
    })
    .join('');

  return `<article class="shelf wide">
    <div class="shelf-head">
      <div class="shelf-title-group">
        <h3>Library</h3>
        <span class="shelf-sub">${esc(subLabel)}</span>
      </div>
      <div class="shelf-actions">
        <button type="button" class="shelf-ico-btn" onclick="edit('Library')" title="Add book" aria-label="Add book">${navIcon('Plus', 16)}</button>
        ${expandBtn}
      </div>
    </div>

    <div class="shelf-tier">
      <div class="shelf-row shelf-row-reading">
        <div class="shelf-books-wrap">${readingHtml}</div>
        <div class="shelf-vignette-top" aria-hidden="true">${shelfPlantSvg()}</div>
      </div>
      <div class="shelf-plank" aria-hidden="true"></div>
    </div>

    <div class="shelf-tier shelf-tier-bottom">
      <div class="shelf-row shelf-row-finished">
        <div class="shelf-spines-wrap">${finishedHtml || '<span class="shelf-empty-hint">Finished books will rest here</span>'}</div>
        <div class="shelf-vignette" aria-hidden="true">${shelfFrameSvg()}${shelfCatSvg()}</div>
      </div>
      <div class="shelf-plank" aria-hidden="true"></div>
    </div>
  </article>`;
}

function book(rawId) {
  const id = safeId(rawId);
  const x = id ? byId(id) : null;
  if (!x) return;
  bookId = id;
  const pal = bookCoverPalette(x.id || x.name);
  const tot = Math.max(1, Number(x.target) || 1);
  const cur = Math.max(0, Math.min(Number(x.value) || 0, tot));
  const isDone = cur >= tot;

  const m = $('modal');
  m.className = 'big book-dialog';
  m.style.setProperty('--book-rim', pal.bg);
  m.style.setProperty('--book-acc', pal.accent || pal.bg);
  m.innerHTML = `
    <button type="button" class="book-close-btn" onclick="closePop()" aria-label="Close">✕</button>
    <div class="book-spread">
      <div class="book-page book-page-left">
        <div class="book-left-top">
          ${openBookMiniSvg(pal.bg)}
          <div class="book-meta-badge">
            <strong>From your library</strong>
            <span id="bookPct" class="num">${pct(cur, tot)}% read</span>
          </div>
        </div>
        <label class="book-notes-wrap" for="bookNotesInput">
          <span class="book-notes-prompt">What stayed with you?</span>
          <textarea id="bookNotesInput" placeholder="A line, a thought, a quote to send to it…" oninput="updateBookNote(value)">${esc(x.note || '')}</textarea>
        </label>
        <div class="book-left-foot">
          <button type="button" class="book-link-btn" onclick="edit('Library','${id}')">Edit book details</button>
        </div>
      </div>

      <div class="book-page book-page-right">
        <div class="book-right-head">
          <h2>${esc(x.name)}</h2>
          ${x.tag ? `<p class="book-author">${esc(x.tag)}</p>` : ''}
        </div>
        <div class="book-counter">
          <strong id="bpNum" class="num">${cur}</strong>
          <span class="num">of ${tot} pages</span>
        </div>
        <input id="br" class="book-slider" aria-label="Pages read" type="range" min="0" max="${tot}" value="${cur}" oninput="readPage(+value)">
        <div class="book-quick-btns">
          ${[5, 10, 20].map((n) => `<button type="button" onclick="readPage(+$('br').value+${n})">+${n}</button>`).join('')}
        </div>
        <p id="finish" class="book-pace"></p>
        <div class="book-right-actions">
          <button type="button" id="bookFinishBtn" class="book-primary-btn" onclick="${isDone ? `readPage(0)` : 'finishCurrentBook()'}">${isDone ? 'Read again' : 'Mark as finished'}</button>
        </div>
      </div>
    </div>`;
  if (!m.open) m.showModal();
  readPage(cur);
}

function updateBookNote(value) {
  const x = byId(bookId);
  if (!x) return;
  x.note = value;
  save();
}

function finishCurrentBook() {
  const br = $('br');
  if (br) readPage(+br.max);
  toast('Marked as finished');
  closePop();
}

function readPage(n) {
  const x = byId(bookId);
  if (!x) return;
  const tot = Math.max(1, Number(x.target) || 1);
  x.value = Math.max(0, Math.min(Math.round(Number(n) || 0), tot));
  const p = pct(x.value, tot);
  const br = $('br');
  if (br) {
    br.value = x.value;
    br.style.setProperty('--bk-pct', `${p}%`);
  }
  const numEl = $('bpNum');
  if (numEl) numEl.textContent = String(x.value);
  const pctEl = $('bookPct');
  if (pctEl) pctEl.textContent = `${p}% read`;
  const finEl = $('finish');
  if (finEl) {
    if (x.value >= tot) {
      finEl.textContent = 'Finished! Resting safely on your lower shelf.';
    } else {
      const rate = Math.max(1, Number(x.rate) || 20);
      const remaining = tot - x.value;
      const days = Math.max(0, Math.ceil(remaining / rate) - 1);
      const eta = fmt(add(today(), days), { month: 'long', day: 'numeric' });
      finEl.textContent = `${remaining} pages to go. At ${rate} a day, you finish ${eta}.`;
    }
  }
  const finishBtn = $('bookFinishBtn');
  if (finishBtn) {
    if (x.value >= tot) {
      finishBtn.textContent = 'Read again';
      finishBtn.setAttribute('onclick', 'readPage(0)');
    } else {
      finishBtn.textContent = 'Mark as finished';
      finishBtn.setAttribute('onclick', 'finishCurrentBook()');
    }
  }
  save();
  const s = document.querySelector('.shelf');
  if (s) s.outerHTML = shelf();
}

function orchard() {
  const n = total();
  const lvl = 1 + Math.floor(n / 240);
  const stageName = lvl <= 2 ? 'Seedling' : lvl <= 4 ? 'Young Bud' : lvl <= 7 ? 'Leafy Tree' : 'Blossom';
  const nextStage = lvl <= 2 ? 'Young Bud' : lvl <= 4 ? 'Leafy Tree' : lvl <= 7 ? 'Blossom' : 'Full Bloom';
  const inLevel = n % 240;
  const toNext = 240 - inLevel;
  const todayXp = xp(date);
  return `<article class="orchard-card">
    ${title(stageName, `<small class="num">Level ${lvl} · ${toNext} XP to ${nextStage}</small>`)}
    <div class="tree-stage">${orchardTreeSvg(lvl)}</div>
    ${bar(inLevel / 2.4)}
    <div class="tree-meta"><span>${inLevel} of 240 XP</span><span>+${todayXp} earned today</span></div>
    ${field('affirm', 'My affirmation', day.affirm || 'Small steps count, even on quiet days.').replace('<input', '<input oninput="setDayField(\'affirm\',value)"')}
  </article>`;
}

function setBreathMins(m) {
  const mins = [1, 3, 5, 10].includes(Number(m)) ? Number(m) : 1;
  breathMins = mins;
  breathEnd = 0;
  render();
}

function breathe() {
  const presets = [1, 3, 5, 10];
  return `<article class="breathe-card">
    <div class="title" style="width:100%;margin-bottom:0"><h2>Breathe</h2><small class="num">${breathMins}:00</small></div>
    <div class="petal-stage">
      <div class="petal-ring ${breathEnd ? 'blooming' : ''}" id="petalRing">
        <span class="petal"></span><span class="petal"></span><span class="petal"></span>
        <span class="petal"></span><span class="petal"></span><span class="petal"></span>
      </div>
      <div class="petal-core">
        <strong id="orbPhase">${breathEnd ? 'Breathe in' : 'Ready'}</strong>
        <span id="orbClock">${breathMins}:00</span>
      </div>
    </div>
    <div class="breathe-chips" role="tablist" aria-label="Breathing duration">${presets
      .map(
        (m) =>
          `<button type="button" class="${breathMins === m ? 'bc-active' : ''}" onclick="setBreathMins(${m})">${m} min</button>`
      )
      .join('')}</div>
    <button type="button" id="breather" class="primary" style="min-width:140px" onclick="startBreath()">${breathEnd ? 'Stop' : 'Start'}</button>
  </article>`;
}

function startBreath() {
  breathEnd = breathEnd ? 0 : Date.now() + breathMins * 60000;
  tick();
}

function tick() {
  const s = Math.ceil((breathEnd - Date.now()) / 1000);
  if (breathEnd && s <= 0) {
    breathEnd = 0;
    if (day) {
      day.breaths = (day.breaths || 0) + breathMins;
      save();
    }
    toast(`Breathing complete · +${breathMins * 5} XP`);
    render();
    return;
  }
  const ring = $('petalRing');
  const phaseEl = $('orbPhase');
  const clockEl = $('orbClock');
  const b = $('breather');
  if (ring && phaseEl && clockEl) {
    ring.classList.toggle('blooming', Boolean(breathEnd));
    if (breathEnd) {
      const elapsed = breathMins * 60 - s;
      const cycle = ((elapsed % 10) + 10) % 10;
      phaseEl.textContent = cycle < 4 ? 'Breathe in' : cycle < 6 ? 'Hold' : 'Breathe out';
      clockEl.textContent = formatCountdown(s);
    } else {
      phaseEl.textContent = 'Ready';
      clockEl.textContent = `${breathMins}:00`;
    }
    if (b) b.textContent = breathEnd ? 'Stop' : 'Start';
  }
}
setInterval(tick, 500);

function calendar(k) {
  const start = `${k.slice(0, 8)}01`;
  const d = dt(start);
  const n = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  return `<article>${title(fmt(k, { month: 'long', year: 'numeric' }), btn('＋ Event', "edit('Events')"))}
    <div class="calendar">${week(start).map((a) => `<b>${esc(fmt(a, { weekday: 'short' }))}</b>`).join('')}${'<span></span>'.repeat((d.getDay() + 6) % 7)}${seq(n)
    .map((i) => {
      const a = add(start, i);
      const r = schedule(a);
      return btn(
        `${i + 1}${a === today() ? ' •' : ''}${r.slice(0, 2).map((x) => `<small>${esc(x.name)}</small>`).join('')}${r.length > 2 ? `<small>+${r.length - 2}</small>` : ''}`,
        `go('Daily plan','${a}')`,
        a === date ? 'active' : '',
        r.map((x) => x.name).join(', ')
      );
    })
    .join('')}</div></article>`;
}

function schedule(k) {
  return db.items
    .filter((x) => isActiveItem(x) && ['Tasks', 'Events', 'Important dates', 'Workouts'].includes(x.kind) && x.date === k)
    .sort((a, b) => a.time.localeCompare(b.time));
}

function timeline() {
  return `<article class="wide">${title('Day timeline', btn('＋ Event', "edit('Events')"))}
    <div class="track">${schedule(date)
      .filter((x) => x.time)
      .map(
        (x, i) =>
          `<button type="button" onclick="edit('${sanitizeItemKind(x.kind)}','${safeId(x.id)}')" style="left:${Math.min(70, parseInt(x.time, 10) * 4.16)}%;top:${(i % 4) * 28 + 5}px">${esc(`${x.time} ${x.name}`)}</button>`
      )
      .join('')}${date === today() ? `<div style="position:absolute;left:${(new Date().getHours() / 24) * 100}%;height:100%;width:1px;background:white"></div>` : ''}
      <div class="row timeline-axis"><span>0h</span><span>6am</span><span>Noon</span><span>6pm</span><span>24h</span></div></div></article>`;
}

function carry() {
  const a = items('Tasks').filter((x) => x.date < date && !x.checked);
  return `<article>${title('From before')}${a.map((x) => entry(x, true)).join('') || '<small>All caught up</small>'}</article>`;
}

function tracker() {
  const w = week(date);
  const t = today();
  const activeHabits = db.habits.filter((h) => w.some((k) => hab(k).includes(h)));
  const totalScheduled = activeHabits.reduce((sum, h) => sum + w.filter((k) => hab(k).includes(h)).length, 0);
  const totalDone = activeHabits.reduce(
    (sum, h) => sum + w.filter((k) => hab(k).includes(h) && done(h, read(k))).length,
    0
  );
  const subtitle = activeHabits.length
    ? `<p class="tracker-sub dim">${esc(fmt(w[0], { month: 'short', day: 'numeric' }))} – ${esc(fmt(w[6], { month: 'short', day: 'numeric' }))} · <span class="num">${totalDone} of ${totalScheduled}</span> completed</p>`
    : '';
  const body = activeHabits.length
    ? `<div class="tracker-scroll"><table class="tracker-table">
        <thead>
          <tr>
            <th class="tracker-col-habit">Habit</th>
            ${w
              .map((k) => {
                const cls = [k === t ? 'tracker-today' : '', k === date ? 'tracker-selected' : ''].filter(Boolean).join(' ');
                const fullDow = esc(fmt(k, { weekday: 'short' }));
                const shortDow = esc(fmt(k, { weekday: 'narrow' }));
                const dayNum = +k.slice(-2);
                return `<th class="${cls}" scope="col" title="${esc(fmt(k, { weekday: 'long', month: 'short', day: 'numeric' }))}">
                  <span class="th-dow-full">${fullDow}</span><span class="th-dow-short">${shortDow}</span>
                  <span class="th-day num">${dayNum}</span>
                </th>`;
              })
              .join('')}
            <th class="tracker-col-score" scope="col">Done</th>
          </tr>
        </thead>
        <tbody>
          ${activeHabits
            .map((h) => {
              const scheduledDays = w.filter((k) => hab(k).includes(h));
              const doneCount = scheduledDays.filter((k) => done(h, read(k))).length;
              const completeRow = scheduledDays.length > 0 && doneCount === scheduledDays.length;
              return `<tr>
                <td class="tracker-col-habit">
                  <button type="button" class="tracker-name" onclick="habitEdit('${safeId(h.id)}')" title="Edit ${esc(h.name)}">
                    <span class="tracker-name-text">${esc(h.name)}</span>
                    <span class="tracker-name-score num">${doneCount}/${scheduledDays.length}</span>
                  </button>
                </td>
                ${w
                  .map((k) => {
                    const isScheduled = hab(k).includes(h);
                    const isDone = isScheduled && done(h, read(k));
                    const tdCls = [k === t ? 'tracker-today' : '', k === date ? 'tracker-selected' : ''].filter(Boolean).join(' ');
                    if (!isScheduled) {
                      return `<td class="${tdCls}"><span class="tracker-off" aria-hidden="true">·</span></td>`;
                    }
                    const label = `${isDone ? 'Mark undone' : 'Mark done'}: ${h.name} on ${fmt(k, { weekday: 'short', month: 'short', day: 'numeric' })}`;
                    return `<td class="${tdCls}"><button type="button" class="tracker-dot ${isDone ? 'is-done' : ''}" onclick="flip('${safeId(h.id)}','${k}')" aria-pressed="${isDone}" aria-label="${esc(label)}">${isDone ? navIcon('Check', 14) : ''}</button></td>`;
                  })
                  .join('')}
                <td class="tracker-col-score num ${completeRow ? 'is-complete' : ''}">${doneCount}/${scheduledDays.length}</td>
              </tr>`;
            })
            .join('')}
        </tbody>
      </table></div>`
    : `<div class="habit-empty"><strong>No habits scheduled this week</strong><span>Add a habit to track your daily rhythm across the week.</span></div>`;
  return `<article class="tracker-card">${title('Weekly habits', btn('＋ Add habit', 'habitEdit()', 'mini'))}${subtitle}${body}</article>`;
}

function review() {
  const w = week(date);
  const k = w[0];
  const r = db.reviews[k] || {};
  const a = w.flatMap(tasks);
  return `<article>${title('Weekly review')}${esc(k)} – ${esc(w[6])} · ${complete(a)} of ${a.length} tasks done ${chart((j) => [pct(num(j), hab(j).length), num(j)])}${[
    'Wins',
    'Lessons',
    'Next week',
  ]
    .map((n) => area(n, n, r[n]).replace('<textarea', `<textarea oninput="updateReview('${k}',name,value)"`))
    .join('')}</article>`;
}

function updateReview(k, fieldName, value) {
  if (!safeDate(k) || !['Wins', 'Lessons', 'Next week'].includes(fieldName)) return;
  (db.reviews[k] ??= {})[fieldName] = value;
  save();
}

function wheel() {
  const a = items('Goals');
  const books = items('Library');
  const p = (i, r) => [200 + r * Math.cos((i * Math.PI) / 3), 200 + r * Math.sin((i * Math.PI) / 3)];
  const labels = ['Habits', 'Goals', 'To-do', 'Journal', 'Library', 'Today'];
  const subs = [
    `${num(date)} of ${hab(date).length}`,
    `${Math.round(a.reduce((s, x) => s + pct(x.value, x.target), 0) / (a.length || 1))}%`,
    `${items('Tasks').filter((x) => !x.checked).length} open`,
    day.note ? 'Written' : 'Open',
    `${books.length} ${books.length === 1 ? 'book' : 'books'}`,
    `${tasks(date).length - complete(tasks(date))} left`,
  ];
  return `<div class="center"><h1>Your ${esc(date.slice(0, 4))}</h1><svg class="wheel" viewBox="0 0 400 400">${labels
    .map((l, i) => {
      const [x, y] = p(i + 0.5, 129);
      const v = ['Habits', 'Goals', 'Daily plan', 'Journal', 'Library', 'Today'][i];
      return `<g role="button" tabindex="0" onclick="go('${v}')" onkeydown="if(event.key==='Enter')this.onclick()"><path fill="${i % 2 ? '#f6cddc' : '#d6c3ef'}" d="M${p(i, 187)}A187 187 0 0 1 ${p(i + 1, 187)}L${p(i + 1, 75)}A75 75 0 0 0 ${p(i, 75)}Z"/><text x="${x}" y="${y}" font-family="Georgia" font-size="19" text-anchor="middle" fill="#412d49">${l}<tspan x="${x}" dy="17" font-size="12">${esc(subs[i])}</tspan></text></g>`;
    })
    .join('')}<circle cx="200" cy="200" r="69" fill="#35213e"/><text x="200" y="209" fill="#fff" font-family="Georgia" text-anchor="middle" font-size="25">Daynoura</text></svg>${btn('Open Today', "go('Today',today())", 'primary')} ${btn('Replay intro', 'render()')}<label><input type="checkbox" onchange="setLaunch(checked)" ${db.launch ? 'checked' : ''}> Play on launch</label></div>`;
}

function backup() {
  downloadJson(db, `Daynoura-${today()}.json`);
  toast('Backup downloaded');
}

async function restore(file) {
  if (!file) return;
  try {
    let d = JSON.parse(await file.text());
    if (d.labels && Array.isArray(d.labels) && d.days) {
      const old = d;
      d = createDefaultPlannerState();
      d.name = String(old.name || '').slice(0, 64);
      d.dark = !old.light;
      d.habits = old.labels.map((name, i) => ({ name: String(name || 'Habit').slice(0, 80), id: `old${i}`, type: '' }));
      for (const [k, x] of Object.entries(old.days)) {
        if (!safeDate(k) || !x) continue;
        d.days[k] = {
          ...emptyDay(),
          ...x,
          done: Object.fromEntries((x.done || []).map((v, i) => [`old${i}`, Boolean(v)])),
        };
      }
    }
    if (!validatePlannerData(d)) throw new Error('Invalid backup structure');
    const ok = await askConfirm('Restore backup', 'Replace all current planner data with this backup file?', 'Restore');
    if (!ok) return;
    db = d;
    if (db.theme !== 11 || db.dark !== true) markThemeChosen(currentUser?.id || null);
    failed = false;
    warn('');
    save();
    go('Today', today());
    toast('Backup restored');
  } catch {
    showNotice('Restore failed', 'Could not restore this file. Choose a valid Daynoura JSON backup.');
  }
}

function settings() {
  const lightIcons = ['AutoLight', 'Sun', 'Sunset', 'Moon'];
  const lightNames = ['Automatic', 'Day', 'Sunset', 'Night'];
  const tabs = ['Appearance', 'Profile', 'Planner'];

  const tabBar = `<div class="tab-bar" role="tablist">${tabs
    .map(
      (t) =>
        `<button type="button" role="tab" aria-selected="${settingsTab === t}" class="${settingsTab === t ? 'tab-active' : ''}" onclick="setSettingsTab('${t}')">${esc(t)}</button>`
    )
    .join('')}</div>`;

  if (settingsTab === 'Profile') {
    return `${tabBar}
    <div class="two">
      <article>${title('My planner', btn('Guided setup', 'setup()'))}
        <form id="custom" onsubmit="event.preventDefault();customize(this)">
          ${field('name', 'Name', db.name, 'text', 'maxlength="64"')}
          ${field('water', 'Water goal · glasses', db.water, 'number', 'min="1" max="32" required')}
          ${field('sleep', 'Sleep goal · hours', db.sleep, 'number', 'min="1" max="12" step=".25" required')}
          <label>Landscape<select name="scene">${opts(scenes, db.scene)}</select></label>
          <label>Time of day<select name="light">${opts(lightNames, db.light)}</select></label>
          <label>Meadow companion<select name="pet">${opts(['Bunny', 'Frog', 'Cat'], db.pet)}</select></label>
          <label><input type="checkbox" name="motion" ${db.motion ? 'checked' : ''}> Animate scenes</label>
          <label><input type="checkbox" name="launch" ${db.launch ? 'checked' : ''}> Open with the year wheel</label>
          <button class="primary">Save &amp; view</button>
        </form>
      </article>
      <article>${title('Quick actions')}
        <p class="dim">Manage your synced account, habits, and offline backups.</p>
        <div class="flex" style="margin-top:14px">
          ${link('Edit habits', 'Habits')}
          ${link('Account & sync', 'Account')}
          ${link('Backup & restore', 'Backup')}
        </div>
      </article>
    </div>`;
  }

  if (settingsTab === 'Planner') {
    return `${tabBar}
    <div class="two">
      <article>${title('Planner setup')}
        <p class="dim">Customize your daily rhythm, habits, and launch screen.</p>
        <div class="flex" style="margin-top:14px">
          ${btn('Guided setup', 'setup()', 'primary')}
          ${link('Edit habits', 'Habits')}
          ${link('Weekly review', 'Weekly review')}
        </div>
      </article>
      <article>${title('Data & account')}
        <p class="dim">Your entries stay protected across updates with additive cloud sync and local backups.</p>
        <div class="flex" style="margin-top:14px">
          ${link('Account & sync', 'Account')}
          ${link('Backup & restore', 'Backup')}
        </div>
      </article>
    </div>`;
  }

  // Default: Appearance tab with illustrated scene cards
  return `${tabBar}
  <article>
    ${title('Your view', btn(db.dark ? 'Switch to light mode' : 'Switch to dark mode', 'toggleDark()', 'mini'))}
    <p class="dim" style="margin-top:-6px">Choose the animated landscape shown on Today. Completing habits lights it up.</p>
    <div class="scene-grid">${scenes
      .map((_, i) => {
        const meta = SCENE_META[i];
        const sel = db.scene === i;
        return `<button type="button" class="scene-card ${sel ? 'selected' : ''}" onclick="setScene(${i})">
          <div class="scene-thumb-wrap">${scenePreviewSvg(i)}${sel ? `<span class="scene-check">${navIcon('Check', 14)}</span>` : ''}</div>
          <div class="scene-card-meta"><strong>${esc(meta.name)}</strong><span>${esc(meta.desc)}</span></div>
        </button>`;
      })
      .join('')}</div>

    <h3 style="margin-top:18px;font-size:17px">Daylight</h3>
    <div class="light-seg">${lightNames
      .map(
        (lbl, i) =>
          `<button type="button" class="${db.light === i ? 'selected' : ''}" onclick="setLight(${i})">${navIcon(lightIcons[i], 19)}<span>${esc(lbl)}</span></button>`
      )
      .join('')}</div>

    <label style="margin:6px 0 18px"><input type="checkbox" ${db.motion ? 'checked' : ''} onchange="setMotion(checked)"> Animate scenes smoothly</label>

    <h3 style="font-size:17px">Color theme</h3>
    <div class="theme-grid">${themes
      .map(
        (s, i) =>
          `<button type="button" class="theme-swatch ${db.theme === i ? 'selected' : ''}" onclick="setTheme(${i})"><span class="theme-swatch-bar" style="${themeSwatchStyle(i)}"></span><span class="theme-swatch-name">${db.theme === i ? '✓ ' : ''}${esc(s)}</span></button>`
      )
      .join('')}</div>
  </article>
  ${
    !isStandalonePwa() && (deferredInstallPrompt || isIosDevice())
      ? `<article class="install-card">
          ${title('Install Daynoura')}
          <p class="dim" style="margin-top:-4px">Add Daynoura to your home screen for a fast, full-screen app experience with offline support.</p>
          <div class="flex" style="margin-top:12px">
            ${btn(isIosDevice() && !deferredInstallPrompt ? 'How to install on iOS' : 'Install app', 'installPwaApp()', 'primary')}
          </div>
        </article>`
      : ''
  }`;
}

function setTheme(i) {
  const idx = Number(i);
  if (!Number.isInteger(idx) || idx < 0 || idx >= themes.length) return;
  db.theme = idx;
  db.dark = DARK_THEME_INDICES.has(idx);
  markThemeChosen(currentUser?.id || null);
  commit();
}

function customize(f) {
  const a = Object.fromEntries(new FormData(f));
  Object.assign(db, {
    name: String(a.name || '').trim().slice(0, 64),
    water: Math.min(32, Math.max(1, Math.round(Number(a.water) || 8))),
    sleep: Math.min(12, Math.max(1, Number(a.sleep) || 8)),
    scene: Number(a.scene) || 0,
    light: Number(a.light) || 0,
    pet: Number(a.pet) || 0,
    motion: Boolean(a.motion),
    launch: Boolean(a.launch),
  });
  save();
  go('Today');
}

function greetingPeriod(h = new Date().getHours()) {
  if (h < 5 || h >= 21) return 'night';
  if (h < 12) return 'morning';
  if (h < 18) return 'afternoon';
  return 'evening';
}

function greetingName() {
  const candidates = [
    db.name,
    userProfile?.display_name,
    currentUser?.user_metadata?.display_name,
    currentUser?.email ? currentUser.email.split('@')[0] : '',
  ];
  for (const raw of candidates) {
    const trimmed = String(raw || '').trim().slice(0, 64);
    if (trimmed) return trimmed;
  }
  return '';
}

function greeting() {
  const name = greetingName();
  return `Good ${greetingPeriod()}${name ? `, ${esc(name)}` : ''}`;
}

function hero() {
  const meta = SCENE_META[db.scene] || SCENE_META[0];
  const doneCount = num(date);
  const totalCount = hab(date).length;
  const lightIcons = ['AutoLight', 'Sun', 'Sunset', 'Moon'];
  const lightTitles = ['Automatic light', 'Day', 'Sunset', 'Night'];
  const streakCount = streakDays();
  const xpCount = xp(date);
  const hour = new Date().getHours();
  const effectiveLight = db.light || (hour < 6 || hour >= 19 ? 3 : hour >= 16 ? 2 : 1);
  const dockTone = effectiveLight === 3 || db.dark ? 'dock-night' : effectiveLight === 2 ? 'dock-sunset' : 'dock-day';

  return `<div class="hero-wrap ${dockTone}">
    <section>
      <canvas id="art"></canvas>
      <div id="sky">
        <div class="hero-top">
          <button type="button" class="hero-menu-btn" onclick="toggleDrawer()" aria-label="Open menu" title="Menu">${navIcon('SidebarMenu', 18)}</button>
          <div class="hero-copy">
            <h1>${greeting()}</h1>
            <p class="hero-sub">${esc(fmt(date))}<span class="hero-sub-count"> · ${doneCount} of ${totalCount} ${esc(meta.unit)}</span></p>
            <div class="hero-tasks mobilehide">${taskSummary()}</div>
          </div>
          <div class="hero-stats">
            <button type="button" class="hero-stat-btn" onclick="go('Weekly review')" title="Current day streak">${navIcon('Flame', 14)}<span id="heroStreak">${streakCount} d</span></button>
            <button type="button" class="hero-stat-btn" onclick="go('Orchard')" title="Today's XP">${navIcon('Sparkle', 14)}<span id="heroXp">${xpCount} XP</span></button>
          </div>
        </div>
      </div>
      <div hidden id="hint"></div>
    </section>
    <div class="hero-dock ${dockTone}">
      <div class="hero-dock-progress">
        <span class="hero-dock-badge">${navIcon(meta.icon, 16)}</span>
        <div class="hero-dock-text">
          <strong>${doneCount}/${totalCount}</strong>
          <span>${esc(meta.unit)}</span>
        </div>
      </div>
      <div class="hero-dock-controls">
        <div class="dock-seg" role="group" aria-label="Time of day">
          ${lightIcons
            .map(
              (ico, i) =>
                `<button type="button" class="${db.light === i ? 'dock-on' : ''}" onclick="setLight(${i})" title="${lightTitles[i]}" aria-label="${lightTitles[i]}">${navIcon(ico, 15)}</button>`
            )
            .join('')}
        </div>
        <span class="dock-divider" aria-hidden="true"></span>
        <button type="button" class="dock-scene-btn" onclick="openScenePicker()" title="Change landscape & appearance" aria-label="Change landscape and appearance">
          ${navIcon('Palette', 15)}
        </button>
      </div>
    </div>
  </div>`;
}

function cycleLight() {
  db.light = (db.light + 1) % 4;
  commit();
}

function runTrashAutoPurge(shouldSave = true) {
  const { kept, purged } = purgeExpiredTrash(db.items || [], Date.now());
  if (!purged.length) return 0;
  db.items = kept;
  if (activeSyncUserId()) {
    const scope = currentScope();
    for (const item of purged) {
      queueItemDelete(item.kind, item.id, scope);
    }
  }
  if (shouldSave) save();
  return purged.length;
}

function setTrashFilter(next) {
  const allowed = ['all', 'notebooks', 'library', 'wellness', 'planner', 'habits'];
  if (!allowed.includes(next)) return;
  trashFilter = next;
  render();
}

function describeTrashItem(item) {
  if (isNotebookCoverItem(item)) {
    const batchIds = collectNotebookBatchIds(db.items, item, (x) => (isNotebookPageItem(x) ? parseNotebookPageUnit(x.unit) : ''));
    const pageCount = Math.max(0, batchIds.length - 1);
    return {
      title: item.name || 'Untitled notebook',
      kindLabel: pageCount ? `Notebook · ${pageCount} ${pageCount === 1 ? 'page' : 'pages'}` : 'Notebook',
      snippet: item.tag || '',
    };
  }
  if (isNotebookPageItem(item)) {
    const parentId = parseNotebookPageUnit(item.unit);
    const parent = parentId ? anyById(parentId) : null;
    const parentName = parent?.name || 'Notebook';
    return {
      title: item.name || 'Untitled page',
      kindLabel: `Page in ${parentName}${parent && isDeletedItem(parent) ? ' (notebook in Trash)' : ''}`,
      snippet: String(item.note || '').trim().slice(0, 110),
    };
  }
  if (isStickyNoteItem(item)) {
    return {
      title: item.name || 'Sticky note',
      kindLabel: 'Sticky note',
      snippet: String(item.note || '').trim().slice(0, 110),
    };
  }
  if (isMedicineItem(item)) {
    return {
      title: item.name || 'Medicine',
      kindLabel: `Medicine · ${getMedCategory(medCategoryKey(item)).shortLabel}`,
      snippet: String(item.note || '').trim().slice(0, 110),
    };
  }
  if (item.kind === 'Library') {
    return {
      title: item.name || 'Untitled book',
      kindLabel: `Library book${item.tag ? ` · ${item.tag}` : ''}`,
      snippet: `${Number(item.value) || 0} / ${Number(item.target) || 0} pages`,
    };
  }
  return {
    title: item.name || item.kind || 'Entry',
    kindLabel: item.kind || 'Entry',
    snippet: String(item.note || item.tag || '').trim().slice(0, 110),
  };
}

async function restoreTrashItem(rawId) {
  const id = safeId(rawId);
  const item = id ? anyById(id) : null;
  if (!item || !isDeletedItem(item)) return;

  let idsToRestore = [id];
  let toastMsg = 'Restored';

  if (isNotebookCoverItem(item)) {
    idsToRestore = collectNotebookBatchIds(db.items, item, (x) => (isNotebookPageItem(x) ? parseNotebookPageUnit(x.unit) : ''));
    const pageCount = Math.max(0, idsToRestore.length - 1);
    toastMsg = pageCount
      ? `Restored "${item.name || 'Notebook'}" and ${pageCount} ${pageCount === 1 ? 'page' : 'pages'}`
      : `Restored "${item.name || 'Notebook'}"`;
  } else if (isNotebookPageItem(item)) {
    const parentId = parseNotebookPageUnit(item.unit);
    const parent = parentId ? anyById(parentId) : null;
    if (parent && isDeletedItem(parent)) {
      const withParent = await askConfirm(
        'Restore notebook too?',
        `This page belongs to "${parent.name || 'a deleted notebook'}". Restore the notebook and this page together?`,
        'Restore together'
      );
      if (!withParent) return;
      idsToRestore = [parent.id, item.id];
      toastMsg = `Restored "${parent.name || 'Notebook'}" and page`;
    } else {
      toastMsg = 'Page restored to notebook';
    }
  } else {
    toastMsg = `Restored "${item.name || item.kind || 'entry'}"`;
  }

  db.items = restoreItemsList(db.items, idsToRestore, new Date().toISOString()).items;

  // Renumber active pages on any restored notebook parent cleanly
  if (isNotebookPageItem(item)) {
    const parentId = parseNotebookPageUnit(item.unit);
    if (parentId) {
      getNotebookPages(parentId).forEach((p, idx) => {
        p.value = idx + 1;
      });
    }
  }

  commit();
  toast(toastMsg);
}

function restoreArchivedHabit(rawId) {
  const id = safeId(rawId);
  const h = (db.habits || []).find((x) => x.id === id);
  if (!h || !h.end) return;
  delete h.end;
  commit();
  toast(`Restored habit "${h.name}"`);
}

async function permanentlyDeleteTrashItem(rawId) {
  const id = safeId(rawId);
  const item = id ? anyById(id) : null;
  if (!item || !isDeletedItem(item)) return;

  const isCover = isNotebookCoverItem(item);
  const idsToDelete = isCover
    ? collectNotebookBatchIds(db.items, item, (x) => (isNotebookPageItem(x) ? parseNotebookPageUnit(x.unit) : ''))
    : [id];
  const label = item.name || item.kind || 'this item';
  const ok = await askConfirm(
    'Delete forever?',
    idsToDelete.length > 1
      ? `Permanently delete "${label}" and ${idsToDelete.length - 1} ${idsToDelete.length - 1 === 1 ? 'page' : 'pages'} inside it? This cannot be undone.`
      : `Permanently delete "${label}"? This cannot be undone.`,
    'Delete forever',
    true
  );
  if (!ok) return;

  const delSet = new Set(idsToDelete);
  const targets = db.items.filter((x) => delSet.has(x.id));
  db.items = db.items.filter((x) => !delSet.has(x.id));
  commit();
  if (activeSyncUserId()) {
    const scope = currentScope();
    for (const t of targets) {
      queueItemDelete(t.kind, t.id, scope);
    }
  }
  toast('Deleted permanently');
}

async function emptyTrash() {
  const deleted = (db.items || []).filter(isDeletedItem);
  if (!deleted.length) return;
  const ok = await askConfirm(
    'Empty Recently Deleted?',
    `Permanently delete all ${deleted.length} ${deleted.length === 1 ? 'item' : 'items'} in Recently Deleted? Archived habits are kept safe. This cannot be undone.`,
    'Empty trash',
    true
  );
  if (!ok) return;
  db.items = db.items.filter(isActiveItem);
  commit();
  if (activeSyncUserId()) {
    const scope = currentScope();
    for (const t of deleted) {
      queueItemDelete(t.kind, t.id, scope);
    }
  }
  toast('Recently Deleted emptied');
}

function formatTrashDate(iso) {
  const ms = Date.parse(iso || '');
  if (!Number.isFinite(ms)) return '';
  return new Date(ms).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function trashPage() {
  runTrashAutoPurge(true);
  const deletedAll = (db.items || [])
    .filter(isDeletedItem)
    .sort((a, b) => (Date.parse(b.deletedAt || '') || 0) - (Date.parse(a.deletedAt || '') || 0));
  const archivedHabits = (db.habits || []).filter((h) => h && typeof h.end === 'string' && h.end.trim() !== '');

  // Avoid showing child pages twice if their parent notebook cover is also in the same deleted batch
  const deletedCoverIds = new Set(deletedAll.filter(isNotebookCoverItem).map((c) => c.id));
  const groupedDeleted = deletedAll.filter((item) => {
    if (isNotebookPageItem(item)) {
      const parentId = parseNotebookPageUnit(item.unit);
      if (parentId && deletedCoverIds.has(parentId)) {
        const parent = anyById(parentId);
        const batchIds = parent ? collectNotebookBatchIds(db.items, parent, (x) => (isNotebookPageItem(x) ? parseNotebookPageUnit(x.unit) : '')) : [];
        if (batchIds.includes(item.id)) return false;
      }
    }
    return true;
  });

  const counts = buildTrashCountSummary(groupedDeleted, db.habits || []);
  const visibleDeleted = groupedDeleted.filter((item) => {
    if (trashFilter === 'all') return true;
    if (trashFilter === 'habits') return false;
    return classifyTrashCategory(item) === trashFilter;
  });

  const tabs = [
    ['all', 'All', counts.all],
    ['notebooks', 'Notebooks & Notes', counts.notebooks],
    ['library', 'Library', counts.library],
    ['wellness', 'Wellness', counts.wellness],
    ['planner', 'Planner', counts.planner],
    ['habits', 'Archived Habits', counts.habits],
  ];

  const rowsHtml =
    trashFilter === 'habits'
      ? archivedHabits.length
        ? archivedHabits
            .map((h) => {
              const hid = safeId(h.id);
              return `<div class="trash-row">
                <div class="trash-row-main">
                  <strong class="trash-row-title">${esc(h.name)}</strong>
                  <div class="trash-row-meta num">Archived habit · Ended ${esc(fmt(h.end, { month: 'short', day: 'numeric', year: 'numeric' }))} · Kept forever</div>
                </div>
                <div class="trash-row-actions">
                  <button type="button" class="primary mini trash-action-btn" onclick="restoreArchivedHabit('${hid}')" aria-label="Restore habit ${esc(h.name)}">Restore</button>
                </div>
              </div>`;
            })
            .join('')
        : `<div class="trash-empty"><p>No archived habits right now.</p><small class="dim">Archived habits keep all your past streak history and never expire.</small></div>`
      : visibleDeleted.length
        ? visibleDeleted
            .map((item) => {
              const iid = safeId(item.id);
              const info = describeTrashItem(item);
              const daysLeft = getDaysRemaining(item.deletedAt);
              const deletedStr = formatTrashDate(item.deletedAt);
              return `<div class="trash-row">
                <div class="trash-row-main">
                  <strong class="trash-row-title">${esc(info.title)}</strong>
                  <div class="trash-row-meta num">${esc(info.kindLabel)}${deletedStr ? ` · Deleted ${esc(deletedStr)}` : ''} · ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left</div>
                  ${info.snippet ? `<div class="trash-row-snippet">${esc(info.snippet)}</div>` : ''}
                </div>
                <div class="trash-row-actions">
                  <button type="button" class="primary mini trash-action-btn" onclick="restoreTrashItem('${iid}')" aria-label="Restore ${esc(info.title)}">Restore</button>
                  <button type="button" class="mini trash-action-btn is-danger" onclick="permanentlyDeleteTrashItem('${iid}')" aria-label="Delete ${esc(info.title)} forever">Delete forever</button>
                </div>
              </div>`;
            })
            .join('')
        : `<div class="trash-empty"><p>${trashFilter === 'all' ? 'Recently Deleted is empty.' : 'Nothing deleted in this section.'}</p><small class="dim">Items you delete stay here for ${TRASH_RETENTION_DAYS} days before automatic removal.</small></div>`;

  return `<section class="trash-page" aria-label="Recently Deleted">
    <div class="trash-head">
      <p class="dim">Items stay recoverable for ${TRASH_RETENTION_DAYS} days. Archived habits keep their history and never expire.</p>
      <div class="trash-head-actions">
        <button type="button" class="mini trash-empty-btn" onclick="emptyTrash()" ${counts.all === 0 ? 'disabled' : ''}>Empty trash</button>
      </div>
    </div>

    <div class="trash-tabs" role="tablist" aria-label="Filter Recently Deleted">
      ${tabs
        .map(
          ([key, label, count]) =>
            `<button type="button" role="tab" aria-selected="${trashFilter === key}" class="trash-tab ${trashFilter === key ? 'is-active' : ''}" onclick="setTrashFilter('${key}')">${esc(label)}${count ? ` <span class="num">${count}</span>` : ''}</button>`
        )
        .join('')}
    </div>

    <div class="trash-list">${rowsHtml}</div>
  </section>`;
}

function pages() {
  const grid = (s) => `<div class="grid">${s}</div>`;
  const eventCard = () => card('Events', [...onDate('Events'), ...onDate('Important dates')], 'Events & reminders');
  const taskCard = () => card('Tasks', tasks(date), 'My tasks');
  const summary = () => `<article>${title('Habits this week')}${chart((k) => [pct(num(k), hab(k).length), num(k)])}${link('Weekly review', 'Weekly review')}</article>`;

  switch (view) {
    case 'Today':
      return (
        hero() +
        weekstrip() +
        grid(
          habits() +
            water() +
            medicineCard() +
            taskCard() +
            card('Goals', items('Goals'), 'My goals') +
            mood() +
            carry() +
            eventCard() +
            summary() +
            timeline() +
            balance() +
            shelf() +
            notesCard() +
            sleep() +
            orchard() +
            breathe() +
            card('Self care', items('Self care').filter((x) => !isMedicineItem(x))) +
            journal()
        )
      );
    case 'Medicine':
      return medicinePage();
    case 'Index':
      return intro() + wheel();
    case 'Year':
      return (
        title(esc(date.slice(0, 4))) +
        grid(
          seq(12)
            .map((i) => {
              const k = `${date.slice(0, 4)}-${pad(i + 1)}-01`;
              const a = db.items.filter((x) => isActiveItem(x) && x.date.startsWith(k.slice(0, 7)) && ['Tasks', 'Events', 'Important dates'].includes(x.kind));
              return `<article>${title(esc(fmt(k, { month: 'long' })), btn('↗', `go('Month','${k}')`))}${a.length} planned · ${complete(a)} done ${bar(pct(complete(a), a.length))}${a.slice(0, 3).map((x) => esc(x.name)).join(' · ')}</article>`;
            })
            .join('')
        )
      );
    case 'Month':
      return calendar(date);
    case 'Week':
      return (
        weekstrip() +
        grid(week(date).map((k) => card('Tasks', schedule(k), btn(esc(fmt(k, { weekday: 'short', day: 'numeric' })), `go('Daily plan','${k}')`, 'plain'), k)).join(''))
      );
    case 'Daily plan':
      return weekstrip() + grid(timeline() + taskCard() + carry() + eventCard() + card('Workouts', onDate('Workouts')) + fullTasks());
    case 'Habits':
      return weekstrip() + tracker() + grid(habits() + summary());
    case 'Weekly review':
      return weekstrip() + review() + tracker();
    case 'Journal':
      return weekstrip() + grid(journal() + mood());
    case 'Notes':
    case 'Notebook':
      return notesPage();
    case 'Library': {
      if (activeNotebookId) {
        const activeNb = byId(activeNotebookId);
        if (activeNb && isNotebookCoverItem(activeNb)) {
          return notebookReaderPage(activeNb);
        }
        activeNotebookId = '';
      }
      return `<div class="library-page">${shelf()}${libraryNotebookSection()}${journal()}</div>`;
    }
    case 'Sleep':
      return `<div class="sleep-page">${sleep()}${breathe()}</div>`;
    case 'Orchard':
      return grid(orchard() + balance() + summary());
    case 'Breathe':
      return breathe();
    case 'Customize':
      return settings();
    case 'Account':
      return accountPage();
    case 'Trash':
      return trashPage();
    case 'Backup':
      return `<article>${title('Data & backup')}
        <p class="dim">Download a backup copy anytime. Deleted items stay in Recently Deleted for ${TRASH_RETENTION_DAYS} days before automatic removal.</p>
        <div class="flex">${btn('Download backup', 'backup()', 'primary')}${btn('Open Recently Deleted', "go('Trash')")}${currentUser ? btn('Export account data', 'doAccountExport()') : ''}</div>
        <label>Restore from backup<input type="file" accept=".json" onchange="restore(files[0])"></label>
      </article>`;
    case 'Workouts':
      return weekstrip() + card(view, onDate(view));
    case 'Self care':
      return card('Self care', items('Self care').filter((x) => !isMedicineItem(x)).sort((a, b) => a.date.localeCompare(b.date)));
    default: {
      const raw = sanitizeItemKind(view);
      const sk = raw && raw !== 'Dreams' && raw !== 'Projects' ? raw : raw === 'Dreams' || raw === 'Projects' ? 'Goals' : 'Tasks';
      return card(sk, items(sk).sort((a, b) => a.date.localeCompare(b.date)));
    }
  }
}

const SETUP_DEFAULT_HABITS = [
  { id: 'h0', name: 'Drink water', type: 'water' },
  { id: 'h1', name: 'Move for 30 minutes', type: '' },
  { id: 'h2', name: 'Sleep', type: 'sleep' },
  { id: 'h3', name: 'Read 10 pages', type: '' },
  { id: 'h4', name: 'Meditate', type: '' },
  { id: 'h5', name: 'Skincare', type: '' },
  { id: 'h6', name: 'Journal', type: 'journal' },
  { id: 'h7', name: 'Plan tomorrow', type: '' },
];

function detectedTimezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

function initSetupDraft() {
  const existingHabits = Array.isArray(db.habits) && db.habits.length ? db.habits.map((h) => ({ ...h })) : SETUP_DEFAULT_HABITS.map((h) => ({ ...h }));
  const catalog = [...SETUP_DEFAULT_HABITS];
  for (const h of existingHabits) {
    if (!catalog.some((c) => c.name.toLowerCase() === String(h.name || '').toLowerCase())) {
      catalog.push({ id: h.id || uid(), name: h.name, type: h.type || '' });
    }
  }
  const selectedIds = existingHabits.map((h) => {
    const match = catalog.find((c) => c.name.toLowerCase() === String(h.name || '').toLowerCase());
    return match ? match.id : h.id;
  });
  const tz = userProfile?.timezone || detectedTimezone();
  return {
    ...db,
    name: String(db.name || greetingName() || '').slice(0, 64),
    timezone: String(tz).slice(0, 64),
    water: Number(db.water) || 8,
    sleep: Number(db.sleep) || 8,
    pet: Number(db.pet) || 0,
    habitCatalog: catalog,
    selectedHabitIds: selectedIds,
    customHabit: '',
  };
}

function setup(i = 0) {
  closePop();
  closeDrawer();
  if (view !== 'Setup') {
    setupReturnView = PUBLIC_VIEWS.has(view) ? (db.launch ? 'Index' : 'Today') : view;
  }
  if (i === 0 || !setupDraft) {
    setupDraft = initSetupDraft();
    setupThemeTouched = false;
  }
  setupStep = Math.max(0, Math.min(4, Number(i) || 0));
  view = 'Setup';
  render();
  if (typeof window !== 'undefined' && window.scrollTo) window.scrollTo({ top: 0, behavior: 'auto' });
}

function setupDraftPick(key, val) {
  if (!setupDraft) return;
  if (key === 'theme') {
    const idx = Number(val);
    if (Number.isInteger(idx) && idx >= 0 && idx < themes.length) {
      setupDraft.theme = idx;
      setupDraft.dark = DARK_THEME_INDICES.has(idx);
      setupThemeTouched = true;
    }
  } else if (key === 'dark') {
    setupDraft.dark = Boolean(val);
    setupThemeTouched = true;
  } else if (key === 'motion' || key === 'launch') {
    setupDraft[key] = Boolean(val);
  } else if (key === 'scene' || key === 'light' || key === 'pet') {
    setupDraft[key] = Number(val);
  } else if (key === 'name' || key === 'timezone' || key === 'customHabit') {
    setupDraft[key] = String(val ?? '').slice(0, 64);
  } else if (key === 'water') {
    setupDraft.water = Math.max(1, Math.min(32, Math.round(Number(val) || 8)));
  } else if (key === 'sleep') {
    setupDraft.sleep = Math.max(1, Math.min(12, Math.round((Number(val) || 8) * 4) / 4));
  }
  if (['scene', 'theme', 'dark', 'light', 'pet', 'motion', 'launch', 'water', 'sleep'].includes(key)) {
    render();
  }
}

function setupToggleHabit(id) {
  if (!setupDraft) return;
  const set = new Set(setupDraft.selectedHabitIds || []);
  if (set.has(id)) {
    if (set.size <= 1) {
      toast('Keep at least one starter habit');
      return;
    }
    set.delete(id);
  } else {
    set.add(id);
  }
  setupDraft.selectedHabitIds = [...set];
  render();
}

function setupAddCustomHabit() {
  if (!setupDraft) return;
  const inp = $('setupCustomHabit');
  const name = String(inp ? inp.value : setupDraft.customHabit || '').trim().slice(0, 48);
  if (!name) return;
  if (setupDraft.habitCatalog.some((h) => h.name.toLowerCase() === name.toLowerCase())) {
    toast('That habit is already in the list');
    return;
  }
  const item = { id: `h_${uid()}`, name, type: '' };
  setupDraft.habitCatalog.push(item);
  setupDraft.selectedHabitIds.push(item.id);
  setupDraft.customHabit = '';
  render();
}

function setupAdjust(key, delta) {
  if (!setupDraft) return;
  if (key === 'water') setupDraftPick('water', (Number(setupDraft.water) || 8) + delta);
  if (key === 'sleep') setupDraftPick('sleep', (Number(setupDraft.sleep) || 8) + delta);
}

async function finishSetup(skip = false) {
  const d = setupDraft;
  if (d && !skip) {
    db.name = String(d.name || '').trim().slice(0, 64);
    db.scene = Number(d.scene) || 0;
    db.theme = Number(d.theme ?? db.theme);
    db.dark = Boolean(d.dark);
    if (setupThemeTouched) markThemeChosen(currentUser?.id || null);
    db.light = Number(d.light) || 0;
    db.pet = Number(d.pet) || 0;
    db.water = Math.max(1, Math.min(32, Math.round(Number(d.water) || 8)));
    db.sleep = Math.max(1, Math.min(12, Math.round((Number(d.sleep) || 8) * 4) / 4));
    db.motion = Boolean(d.motion);
    db.launch = Boolean(d.launch);
    const chosen = (d.habitCatalog || []).filter((h) => (d.selectedHabitIds || []).includes(h.id));
    if (chosen.length) {
      db.habits = chosen.map((h) => ({ id: h.id, name: h.name, type: h.type || '' }));
    }
    save();
    if (currentUser && isOnline()) {
      try {
        const res = await updateOwnProfile(currentUser.id, {
          displayName: db.name,
          timezone: String(d.timezone || detectedTimezone()).slice(0, 64),
        });
        if (res.ok && res.profile) userProfile = res.profile;
      } catch {
        // Non-blocking profile update
      }
    }
  } else if (skip) {
    save();
  }

  if (currentUser) {
    await setMeta(`setupDone:${currentUser.id}`, '1');
    await setMeta(`needsSetup:${currentUser.id}`, '0');
    await setMeta(`pendingName:${currentUser.id}`, '');
  }

  const wasFirstRun = setupIsFirstRun;
  setupIsFirstRun = false;
  setupDraft = null;
  const target = wasFirstRun ? (db.launch ? 'Index' : 'Today') : db.launch ? 'Index' : setupReturnView || 'Today';
  view = PUBLIC_VIEWS.has(target) ? 'Today' : target;
  render();
  toast(skip ? 'Setup skipped — customize anytime in Settings' : wasFirstRun ? `Welcome to Daynoura${db.name ? `, ${db.name}` : ''}` : 'Planner updated');

  if (wasFirstRun && currentUser) {
    await maybePromptMigration(currentUser.id);
  }
}

function setupPage() {
  if (!setupDraft) setupDraft = initSetupDraft();
  const d = setupDraft;
  const stepMeta = [
    { short: 'You', title: 'Welcome to Daynoura', sub: 'Start with a few details so your planner feels like home.' },
    { short: 'Scene', title: 'Choose your landscape', sub: 'Completing habits lights up the view on your Today screen.' },
    { short: 'Style', title: 'Polish your palette', sub: 'Pick light or dark mode, your accent color, and a companion.' },
    { short: 'Goals', title: 'Shape your daily rhythm', sub: 'Set comfortable water and sleep targets and pick starter habits.' },
    { short: 'Ready', title: 'Your planner is ready', sub: 'Review your choices and step into your calm daily space.' },
  ];
  const lightIcons = ['AutoLight', 'Sun', 'Sunset', 'Moon'];
  const lightNames = ['Automatic', 'Day', 'Sunset', 'Night'];
  const petNames = ['Bunny', 'Frog', 'Cat'];
  const meta = stepMeta[setupStep];
  const liveGreeting = `Good ${greetingPeriod()}${d.name.trim() ? `, ${d.name.trim()}` : ''}`;

  let content = '';
  if (setupStep === 0) {
    content = `
      <div class="setup-preview-banner">
        <div class="setup-preview-art">${scenePreviewSvg(d.scene)}</div>
        <div class="setup-preview-copy">
          <strong id="setupGreetPreview">${esc(liveGreeting)}</strong>
          <span>Light for your daily rhythm.</span>
        </div>
      </div>
      <label>How should Daynoura greet you?
        <input type="text" id="setupNameInput" maxlength="64" placeholder="Your first name" value="${esc(d.name)}" autofocus oninput="setupDraftPick('name',value);const g=document.getElementById('setupGreetPreview');if(g)g.textContent='Good ${greetingPeriod()}'+(value.trim()?', '+value.trim():'')">
      </label>
      <label>Your timezone
        <input type="text" maxlength="64" placeholder="e.g. America/New_York" value="${esc(d.timezone)}" oninput="setupDraftPick('timezone',value)">
      </label>
      <p class="dim" style="margin-top:4px">Everything you choose here can be changed anytime inside Settings.</p>`;
  } else if (setupStep === 1) {
    content = `
      <div class="scene-grid setup-scene-grid">${scenes
        .map((_, idx) => {
          const sm = SCENE_META[idx];
          const sel = d.scene === idx;
          return `<button type="button" class="scene-card ${sel ? 'selected' : ''}" onclick="setupDraftPick('scene',${idx})">
            <div class="scene-thumb-wrap">${scenePreviewSvg(idx)}${sel ? `<span class="scene-check">${navIcon('Check', 14)}</span>` : ''}</div>
            <div class="scene-card-meta"><strong>${esc(sm.name)}</strong><span>${esc(sm.desc)}</span></div>
          </button>`;
        })
        .join('')}</div>
      <h3 class="setup-subhead">Daylight</h3>
      <div class="light-seg">${lightNames
        .map(
          (lbl, idx) =>
            `<button type="button" class="${d.light === idx ? 'selected' : ''}" onclick="setupDraftPick('light',${idx})">${navIcon(lightIcons[idx], 19)}<span>${esc(lbl)}</span></button>`
        )
        .join('')}</div>
      <label class="setup-check-row"><input type="checkbox" ${d.motion ? 'checked' : ''} onchange="setupDraftPick('motion',checked)"> <span>Animate scenes smoothly</span></label>`;
  } else if (setupStep === 2) {
    content = `
      <h3 class="setup-subhead">Appearance mode</h3>
      <div class="setup-mode-grid">
        <button type="button" class="setup-mode-card ${!d.dark ? 'selected' : ''}" onclick="setupDraftPick('dark',false)">
          ${navIcon('Sun', 20)}<strong>Light</strong><span>Soft airy paper</span>
        </button>
        <button type="button" class="setup-mode-card ${d.dark ? 'selected' : ''}" onclick="setupDraftPick('dark',true)">
          ${navIcon('Moon', 20)}<strong>Dark</strong><span>Calm twilight glow</span>
        </button>
      </div>
      <h3 class="setup-subhead">Color theme</h3>
      <div class="theme-grid setup-theme-grid">${themes
        .map(
          (s, idx) =>
            `<button type="button" class="theme-swatch ${d.theme === idx ? 'selected' : ''}" onclick="setupDraftPick('theme',${idx})"><span class="theme-swatch-bar" style="${themeSwatchStyle(idx)}"></span><span class="theme-swatch-name">${d.theme === idx ? '✓ ' : ''}${esc(s)}</span></button>`
        )
        .join('')}</div>
      <h3 class="setup-subhead">Meadow companion</h3>
      <div class="setup-pet-grid">${petNames
        .map(
          (p, idx) =>
            `<button type="button" class="setup-chip-card ${d.pet === idx ? 'selected' : ''}" onclick="setupDraftPick('pet',${idx})"><strong>${esc(p)}</strong></button>`
        )
        .join('')}</div>`;
  } else if (setupStep === 3) {
    const selectedSet = new Set(d.selectedHabitIds || []);
    content = `
      <div class="setup-goals-grid">
        <div class="setup-goal-card">
          <div class="setup-goal-top"><span>Water goal</span><strong class="num">${esc(d.water)} glasses</strong></div>
          <div class="setup-stepper">
            <button type="button" onclick="setupAdjust('water',-1)" aria-label="Decrease water goal">−</button>
            <input type="number" min="1" max="32" value="${esc(d.water)}" aria-label="Water goal glasses" onchange="setupDraftPick('water',value)">
            <button type="button" onclick="setupAdjust('water',1)" aria-label="Increase water goal">+</button>
          </div>
        </div>
        <div class="setup-goal-card">
          <div class="setup-goal-top"><span>Sleep goal</span><strong class="num">${esc(d.sleep)} hrs</strong></div>
          <div class="setup-stepper">
            <button type="button" onclick="setupAdjust('sleep',-0.5)" aria-label="Decrease sleep goal">−</button>
            <input type="number" min="1" max="12" step="0.25" value="${esc(d.sleep)}" aria-label="Sleep goal hours" onchange="setupDraftPick('sleep',value)">
            <button type="button" onclick="setupAdjust('sleep',0.5)" aria-label="Increase sleep goal">+</button>
          </div>
        </div>
      </div>
      <div class="setup-habits-head">
        <h3 class="setup-subhead" style="margin:0">Starter habits</h3>
        <span class="dim num">${selectedSet.size} selected</span>
      </div>
      <div class="setup-habit-chips">${d.habitCatalog
        .map((h) => {
          const on = selectedSet.has(h.id);
          return `<button type="button" class="setup-habit-chip ${on ? 'selected' : ''}" onclick="setupToggleHabit('${safeId(h.id)}')" aria-pressed="${on}">${on ? navIcon('Check', 14) : ''}<span>${esc(h.name)}</span></button>`;
        })
        .join('')}</div>
      <div class="setup-add-habit">
        <input type="text" id="setupCustomHabit" maxlength="48" placeholder="Add your own habit…" value="${esc(d.customHabit || '')}" onkeydown="if(event.key==='Enter'){event.preventDefault();setupAddCustomHabit();}">
        <button type="button" onclick="setupAddCustomHabit()">Add</button>
      </div>`;
  } else {
    const selectedCount = (d.selectedHabitIds || []).length;
    content = `
      <div class="setup-preview-banner">
        <div class="setup-preview-art">${scenePreviewSvg(d.scene)}</div>
        <div class="setup-preview-copy">
          <strong>${esc(liveGreeting)}</strong>
          <span>${esc(SCENE_META[d.scene]?.name || 'Scene')} · ${esc(lightNames[d.light] || 'Automatic')} · ${d.dark ? 'Dark' : 'Light'}</span>
        </div>
      </div>
      <div class="setup-summary-grid">
        <div class="setup-summary-item"><span>Theme</span><strong>${esc(themes[d.theme] || 'Default')}</strong></div>
        <div class="setup-summary-item"><span>Companion</span><strong>${esc(petNames[d.pet] || 'Bunny')}</strong></div>
        <div class="setup-summary-item"><span>Water &amp; Sleep</span><strong class="num">${esc(d.water)} glasses · ${esc(d.sleep)} hrs</strong></div>
        <div class="setup-summary-item"><span>Starter habits</span><strong class="num">${selectedCount} active</strong></div>
      </div>
      <label class="setup-check-row"><input type="checkbox" ${d.launch ? 'checked' : ''} onchange="setupDraftPick('launch',checked)"> <span>Show the year wheel first when opening Daynoura</span></label>`;
  }

  return `<div class="setup-shell">
    <div class="setup-topbar">
      <div class="brand-lockup"><b class="logo">Daynoura ✧</b><div class="brand-slogan">Planner setup</div></div>
      <button type="button" class="plain setup-skip" onclick="finishSetup(true)">Skip for now</button>
    </div>
    <div class="setup-progress" role="progressbar" aria-valuemin="1" aria-valuemax="${stepMeta.length}" aria-valuenow="${setupStep + 1}">
      ${stepMeta
        .map(
          (st, idx) =>
            `<button type="button" class="setup-step-pill ${idx === setupStep ? 'is-current' : idx < setupStep ? 'is-done' : ''}" onclick="setup(${idx})"><span class="setup-step-dot num">${idx < setupStep ? navIcon('Check', 12) : idx + 1}</span><span class="setup-step-lbl">${esc(st.short)}</span></button>`
        )
        .join('')}
    </div>
    <article class="setup-card">
      <div class="setup-head">
        <small class="num">Step ${setupStep + 1} of ${stepMeta.length}</small>
        <h1>${esc(meta.title)}</h1>
        <p class="dim">${esc(meta.sub)}</p>
      </div>
      <div class="setup-body">${content}</div>
      <div class="setup-footer">
        ${setupStep > 0 ? `<button type="button" onclick="setup(${setupStep - 1})">Back</button>` : '<span></span>'}
        <div class="flex" style="gap:8px">
          ${setupStep < stepMeta.length - 1 ? `<button type="button" class="primary" onclick="setup(${setupStep + 1})">Continue</button>` : `<button type="button" class="primary" onclick="finishSetup(false)">Start my planner</button>`}
        </div>
      </div>
    </article>
  </div>`;
}

function reminders() {
  if (PUBLIC_VIEWS.has(view)) return;
  const now = new Date();
  const stamp = +now;
  if (now.getHours() !== seenHour) {
    seenHour = now.getHours();
    if ($('art')) {
      const h1 = $('sky')?.querySelector('h1');
      if (h1) {
        const name = greetingName();
        h1.textContent = `Good ${greetingPeriod(seenHour)}${name ? `, ${name}` : ''}`;
      }
      startArt();
    }
  }
  const minKey = `${now.getHours()}:${now.getMinutes()}`;
  if (minKey !== seenMinute) {
    seenMinute = minKey;
    const isTyping = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
    const modalOpen = Boolean($('modal')?.open);
    if (!isTyping && !modalOpen && (view === 'Today' || view === 'Medicine') && date === today() && medicineItems().length) {
      const cardEl = $('medicineCard');
      if (view === 'Today' && cardEl) {
        cardEl.outerHTML = medicineCard();
      } else if (view === 'Medicine') {
        render();
      }
    }
  }
  const due = db.items.filter((x) => {
    if (!isActiveItem(x) || isMedicineItem(x)) return false;
    const t = Date.parse(`${x.date}T${x.time}`);
    return !x.checked && x.time && t > lastStamp && t <= stamp && t >= stamp - 3600000;
  });
  const medDue = medicineItems().filter((x) => {
    if (!x.time || !evaluateMedSchedule(x, today()).scheduled || (read(today()).care || []).includes(x.id)) return false;
    const t = Date.parse(`${today()}T${x.time}`);
    return t > lastStamp && t <= stamp && t >= stamp - 3600000;
  });
  const allDue = [...due, ...medDue];
  lastStamp = stamp;
  if (allDue.length) {
    $('remind').hidden = false;
    $('remindText').textContent = allDue.map((x) => `${x.time} · ${x.name}`).join('   /   ');
  }
}
setInterval(reminders, 10000);

function searchAll(q = '') {
  const s = q.trim().toLowerCase();
  const a = db.items.filter((x) => isActiveItem(x) && `${x.name} ${x.note} ${x.tag}`.toLowerCase().includes(s));
  const j = Object.keys(db.days).filter((k) => {
    if (!safeDate(k)) return false;
    const x = read(k);
    return [x.memory, x.note, x.grateful].some((t) => t && t.toLowerCase().includes(s));
  });
  $('results').innerHTML =
    a
      .map((x) => {
        if (isMedicineItem(x)) {
          return `<p>${btn(esc(x.name), `openMedicineEdit('${safeId(x.id)}')`)} <small>Medicine · ${esc(getMedCategory(medCategoryKey(x)).shortLabel)}</small></p>`;
        }
        if (isNotebookCoverItem(x)) {
          const count = Math.max(1, getNotebookPages(x.id).length);
          return `<p>${btn(esc(x.name || 'Notebook'), `openNotebookFromToday('${safeId(x.id)}')`)} <small>${esc(['Notebook', x.tag || 'General', `${count} ${count === 1 ? 'page' : 'pages'}`].filter(Boolean).join(' · '))}</small></p>`;
        }
        if (isNotebookPageItem(x)) {
          const parentId = parseNotebookPageUnit(x.unit);
          const parentNb = parentId ? byId(parentId) : null;
          const pageNum = Math.max(1, Math.round(Number(x.value) || 1));
          const title = x.name || (parentNb ? `${parentNb.name} · Page ${pageNum}` : `Page ${pageNum}`);
          if (parentNb && isNotebookCoverItem(parentNb)) {
            return `<p>${btn(esc(title), `openNotebook('${safeId(parentNb.id)}', ${pageNum - 1})`)} <small>${esc([parentNb.name, `Page ${pageNum}`, x.date].filter(Boolean).join(' · '))}</small></p>`;
          }
          return `<p>${btn(esc(title), `openNoteEditor('${safeId(x.id)}')`)} <small>${esc(['Page', x.date].filter(Boolean).join(' · '))}</small></p>`;
        }
        if (x.kind === 'Notebook') {
          return `<p>${btn(esc(x.name || 'Sticky note'), `openNoteEditor('${safeId(x.id)}')`)} <small>${esc(['Sticky note', x.tag, x.date].filter(Boolean).join(' · '))}</small></p>`;
        }
        return `<p>${btn(esc(x.name), `edit('${sanitizeItemKind(x.kind)}','${safeId(x.id)}')`)} <small>${esc(x.kind)} · ${esc(x.date)}</small></p>`;
      })
      .join('') +
      j.map((k) => `<p>${btn(`Journal · ${esc(k)}`, `go('Journal','${k}')`)}</p>`).join('') || '<p>No entries found</p>';
}

function findAll() {
  popup('Search planner', '<input type="search" placeholder="Search entries and journals" style="width:100%" autofocus oninput="searchAll(value)"><div id="results"></div>');
  searchAll();
}

function streakDays() {
  let n = 0;
  let k = num(date) ? date : add(date, -1);
  while (db.days[k] && num(k)) {
    n++;
    k = add(k, -1);
  }
  return n;
}

function stats() {
  return `${streakDays()} d · ✧ ${xp(date)} XP`;
}

function taskSummary() {
  const a = tasks(date);
  return a.length ? `<div style="max-width:185px;font-size:12px">${complete(a)} / ${a.length} tasks ${bar(pct(complete(a), a.length))}</div>` : '';
}

function intro() {
  return `<div class="introGlow">${items('Goals')
    .concat(items('Tasks'))
    .slice(0, 7)
    .map((x, i) => `<span style="left:${8 + i * 12}%;top:${10 + ((i * 37) % 74)}%">${esc(x.name)}</span>`)
    .join('')}</div>`;
}

function fullTasks() {
  return card('Tasks', items('Tasks').filter((x) => !x.checked).sort((a, b) => a.date.localeCompare(b.date)), 'Open tasks');
}

// ============================================================================
// Animated Canvas Scenes (exact Glow Planner artwork preserved)
// ============================================================================
function startArt() {
  cancelAnimationFrame(frame);
  if (artObserver) {
    artObserver.disconnect();
    artObserver = null;
  }
  const el = $('art');
  if (!el) return;
  const hint = $('hint');
  const w = el.clientWidth;
  const H = el.clientHeight;
  if (!w || !H) return;

  if (typeof ResizeObserver !== 'undefined') {
    let observedW = w;
    let observedH = H;
    artObserver = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect) return;
      const nw = Math.round(rect.width);
      const nh = Math.round(rect.height);
      if (nw > 0 && nh > 0 && (Math.abs(nw - observedW) > 2 || Math.abs(nh - observedH) > 2)) {
        observedW = nw;
        observedH = nh;
        requestAnimationFrame(() => {
          if ($('art') === el) startArt();
        });
      }
    });
    artObserver.observe(el);
  }

  const isPublicHero = PUBLIC_VIEWS.has(view);
  const scale = H / 310;
  const W = w / scale;
  const isCompact = w < 640;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const bw = Math.round(w * dpr);
  const bh = Math.round(H * dpr);
  if (!bw || !bh) return;
  const m = db.scene;
  const hour = new Date().getHours();
  const light = db.light || (hour < 6 || hour >= 19 ? 3 : hour >= 16 ? 2 : 1);
  const night = light === 3;
  const sunset = light === 2;
  const hs = hab(date);
  const curDay = day || emptyDay();
  let dots = [];
  const start = performance.now();
  let last = -100;
  const selected = previous;
  previous = null;

  const bg = document.createElement('canvas');
  let c = bg.getContext('2d');
  const pi = Math.PI;
  const T = pi * 2;
  const { sin, cos } = Math;
  let seed = 302;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  bg.width = bw;
  bg.height = bh;
  el.width = bw;
  el.height = bh;
  bg.getContext('2d').setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
  el.getContext('2d').setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);

  function circle(x, y, a, col, b = a, rot = 0) {
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(x, y, Math.max(0.01, a), Math.max(0.01, b), rot, 0, T);
    c.fill();
  }
  function shine(x, y, a, col = '#fff1ad') {
    const g = c.createRadialGradient(x, y, 0, x, y, a);
    g.addColorStop(0, col);
    g.addColorStop(0.24, `${col}77`);
    g.addColorStop(1, `${col}00`);
    circle(x, y, a, g);
  }
  function rect(x, y, a, b, col) {
    c.fillStyle = col;
    c.fillRect(x, y, a, b);
  }
  function path(col, ...p) {
    c.fillStyle = col;
    c.beginPath();
    for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
    c.fill();
  }
  function line(x, y, a, b, col, t = 1) {
    c.strokeStyle = col;
    c.lineWidth = t;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(a, b);
    c.stroke();
  }
  function star(x, y, a, col) {
    path(col, x, y - a, x + a * 0.23, y - a * 0.22, x + a * 0.85, y, x + a * 0.22, y + a * 0.2, x, y + a, x - a * 0.22, y + a * 0.22, x - a * 0.85, y, x - a * 0.2, y - a * 0.22);
  }
  function at(x, y, size, f, rot = 0) {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.scale(size, size);
    f();
    c.restore();
  }
  function grad(...a) {
    const g = c.createLinearGradient(0, 0, 0, 310);
    a.forEach((v, i) => g.addColorStop(i / (a.length - 1), v));
    rect(0, 0, W, 310, g);
  }
  function pine(x, y, z, snow = false) {
    at(x, y, z, () => {
      rect(-2, -20, 4, 20, '#483d47');
      for (let j = 0; j < 7; j++) {
        const a = 5 + j * 2.5;
        const b = -74 + j * 8;
        path('#15354a', 0, b, -a, b + 22, -a * 0.6, b + 21, -a * 0.8, b + 24, 0, b + 20, a * 0.7, b + 24, a * 0.6, b + 21, a, b + 22);
        if (snow) path(night ? '#7699b5' : '#e2f4ff', 0, b, -a * 0.76, b + 16, 0, b + 11, a * 0.74, b + 16);
      }
    });
  }
  function house(x, y, z, i) {
    at(x, y, z, () => {
      circle(1, 1, 49, '#1c385339', 6);
      rect(-29, -32, 62, 32, '#37415a');
      path(['#874345', '#394d66', '#aa7152'][i % 3], -29, 0, -29, -32, -9, -58, 10, -32, 10, 0);
      rect(16, -57, 6, 20, '#645052');
      path('#a6c6dd', -10, -62, 20, -62, 43, -29, 9, -29);
      path('#eefaff', -35, -30, -10, -64, 22, -64, 43, -29, 40, -30, 20, -58, -9, -57, -28, -30);
      rect(-14, -19, 10, 19, '#292e42');
      for (const [a, b] of [
        [-9, -33],
        [-22, -15],
        [2, -15],
        [22, -15],
      ]) {
        shine(a, b, 18, '#ffb956');
        rect(a - 4, b - 5, 8, 10, '#ffe7a0');
        line(a, b - 5, a, b + 5, '#715240');
        line(a - 4, b, a + 4, b, '#715240');
      }
    });
  }
  function flower(x, y, z, col, lotus = false) {
    at(x, y, z, () => {
      for (let j = 0; j < 8; j++) {
        const a = (j * pi) / 4;
        circle(sin(a) * 8, cos(a) * 8, lotus ? 4 : 5, col, lotus ? 10 : 6, -a);
      }
      circle(0, 0, 5, '#ffd469');
      circle(-1, -2, 2, '#ffefa9');
    });
  }
  function pet(x, y, t) {
    at(x, y, W < 540 ? 0.68 : 1, () => {
      const f = db.pet;
      const col = ['#faf1eb', '#81ca85', '#efb073'][f];
      circle(0, 3, 53, '#38553a66', 9);
      circle(0, -20, 23, col, 26);
      for (const a of [-1, 1]) {
        if (!f) {
          circle(a * 12, -74, 8, col, 25, a * 0.2);
          circle(a * 12, -74, 4, '#ffbcc9', 18, a * 0.2);
        } else if (f === 1) circle(a * 17, -64, 12, col);
        else path(col, a * 26, -51, a * 27, -80, a * 4, -59);
      }
      circle(0, -47, 32, col, 26);
      for (const a of [-1, 1]) {
        circle(a * 13, -49, 3, '#382d42', t % 4 < 0.15 ? 0.4 : 4);
        circle(a * 20, -43, 5, '#f79c99', 3);
        circle(a * 19, -4, 10, col, 6);
      }
      circle(0, -44, 2, '#683e48');
      line(-4, -39, 0, -37, '#663649', 1.5);
      line(0, -37, 4, -39, '#663649', 1.5);
      path('#fff4d2', -25, -25, 0, -19, 25, -25, 20, -5, 0, 0, -20, -5);
      line(0, -19, 0, 0, '#b89172');
    });
  }

  if (m < 3) {
    grad(
      ...(night
        ? ['#081535', m === 1 ? '#34366c' : '#195073', '#a2adcc']
        : sunset
          ? ['#613e7e', '#eb8a95', '#ffdb88']
          : ['#3c82c5', '#a4dafa', '#fef0ce'])
    );
    const sx = W * 0.71;
    shine(sx, 99, night ? 72 : 122, '#fff2b2');
    circle(sx, 99, night ? 11 : 19, '#fff7db');
    if (night) {
      for (let i = 0; i < W * 0.6; i++) circle(r() * W, r() * 205, r() * 1.05, '#ffffffae');
      if (m === 1) for (let i = 0; i < 1300; i++) {
        const x = r() * W;
        circle(x, 171 - (x / W) * 104 + (r() + r() - 1) * 56, r(), '#dfd4ff60');
      }
    } else {
      for (let i = 0; i < 10; i++) {
        const x = r() * W;
        const y = 60 + r() * 95;
        for (let j = 0; j < 6; j++) circle(x + j * 12, y, 12 + r() * 10, '#fff5ec35', r() * 10 + 4);
      }
    }
    for (let j = 0; j < 3; j++) {
      const p = [0, 310];
      for (let x = 0; x < W + 22; x += 20) {
        const y = 171 + j * 22 + sin(x * 0.019 + j) * 16 + cos(x * 0.008 + j) * 13 - r() * 10;
        p.push(x, y);
      }
      path(
        (night
          ? ['#435581', '#2b4168', '#152d4a']
          : sunset
            ? ['#bf7785', '#936984', '#504a69']
            : ['#8fb4d0', '#628db2', '#2a6188'])[j],
        ...p,
        W,
        310
      );
    }
    for (let x = 0; x < W; x += 6) pine(x, 235, r() * 0.52 + 0.18, m === 0);
    if (m === 0) {
      rect(0, 223, W, 100, night ? '#7295b8' : '#c4e1f7');
      for (let x = 0; x < W; x += 20) circle(x, 232 + sin(x / 67) * 6, 65, night ? '#81a4c6' : '#cee5f6', 12);
      for (let x = 36, i = 0; x < W; x += 80 + r() * 37, i++) house(x, 231 + r() * 13, 0.64 + r() * 0.39, i);
      for (let j = 0; j < 2; j++) circle(W * j, 335, W * 0.79, night ? ['#8aaccd', '#98b8d2'][j] : ['#dceffc', '#e8f6ff'][j], 83);
      for (const x of [10, 40, W - 9, W - 38]) pine(x, 290, 1 + r(), true);
      for (let x = 86; x < W - 30; x += 170) {
        rect(x, 227, 2, 37, '#20304a');
        shine(x, 230, 27);
        rect(x - 3, 225, 7, 10, '#fff6ca');
        path('#354357', x - 6, 225, x, 219, x + 6, 225);
        circle(x, 265, 22, '#fff1be55', 4);
      }
      const x = W * 0.773;
      pine(x, 282, 1.72, true);
      for (let j = 0; j < 7; j++) {
        const a = 7 + j * 4;
        for (let i = -a; i <= a; i += 6) {
          const y = 169 + j * 14 + 4 * cos((i / a) * 2);
          shine(x + i, y, 7);
          circle(x + i, y, 1.6, '#fff9be');
        }
      }
      for (let j = 0; j < 9; j++) {
        const a = x - 43 + j * 10;
        const b = 282 + r() * 6;
        rect(a, b - 10, 11, 10, ['#c4596c', '#4f91ab', '#e5a54f'][j % 3]);
        rect(a + 4, b - 10, 2, 10, '#ffeeae');
      }
      for (let i = 0; i < 220; i++) circle(W * r(), 233 + r() * 77, r() * 1.6, '#ffffff77');
    } else if (m === 1) {
      rect(0, 223, W, 90, night ? '#142548' : '#4183b2');
      for (let i = 0; i < 460; i++) {
        const x = r() * W;
        rect(x, 225 + r() * 85, 3 + r() * 35, 1, Math.abs(x - W * 0.7) < r() * 61 ? '#fff9ce88' : '#aaaaff38');
      }
      circle(0, 306, W * 0.36, '#0c1836', 54);
      for (let x = 0; x < W * 0.13; x += 12) pine(x, 265, r() + 0.5);
      const a = W * 0.22;
      shine(a, 254, 56, '#ffaf59');
      path('#f5ad63', a - 25, 265, a, 231, a + 26, 265);
      path('#813e41', a - 8, 265, a, 238, a + 8, 265);
    } else {
      for (let i = 0; i < 4; i++) circle(W * (i % 2), 330, W * 0.89, ['#89aa73', '#76a378', '#4c8964', '#34705b'][i], 135 - i * 15);
      house(W * 0.55, 224, 0.55, 2);
      for (let i = 0; i < 350; i++) {
        const x = r() * W;
        const y = 241 + r() * 74;
        line(x, y, x + 2, y - 6, '#a8cc7955');
        if (i % 3 === 0) circle(x, y, 1.4, '#ffdfb2');
      }
    }
  } else {
    grad(...(m === 3 ? ['#071733', '#125376', '#143553'] : night ? ['#101934', '#144a58', '#0b303d'] : ['#154459', '#387f87', '#14445c']));
    for (let i = 0; i < 19; i++) {
      const x = r() * W;
      path('#abfaff07', x, 0, x + r() * 92, 0, x - 110, 310, x - 270, 310);
    }
    for (let i = 0; i < W / 9; i++) {
      const x = r() * W;
      const y = r() * 310;
      if (m === 4 && (y > 210 || y < 45)) {
        const a = r() * 19 + 7;
        circle(x, y, a, '#123b41', a * 0.8);
        circle(x, y - 3, a, '#367568', a * 0.8);
        path('#164650', x, y, x + a, y - 5, x + a, y + 6);
      } else if (m === 3) {
        circle(x, 290 + r() * 30, r() * 45 + 8, '#152744', 22);
        for (let j = 0; j < 4; j++) {
          const b = x + j * 5;
          const a = 277 - r() * 48;
          line(x, 293, b, a, '#a6507555', 4);
          circle(b, a, 3, '#f4a0ae88');
        }
      }
    }
  }

  if (m === 0) {
    for (const X of [W * 0.21, W * 0.49]) {
      at(X, 275, 0.78, () => {
        circle(0, -13, 13, '#885a42', 6);
        circle(11, -21, 4, '#865239', 10, -0.5);
        circle(16, -28, 6, '#94634b', 4);
        for (const j of [-9, -5, 6, 10]) line(j, -11, j - 2, 0, '#674535', 2);
        line(14, -29, 10, -39, '#69402a', 2);
        line(12, -33, 7, -35, '#69402a');
        circle(18, -29, 1, '#231d25');
      });
    }
  }

  c = el.getContext('2d');
  const snow = seq(135).map(() => [r() * W, r() * 310, r() * 1.8 + 0.3]);
  const moving = db.motion && !matchMedia('(prefers-reduced-motion: reduce)').matches;

  function animate(now) {
    if (moving) frame = requestAnimationFrame(animate);
    if (now - last < 33) return;
    last = now;
    const t = moving ? now / 1000 + 1 : 3;
    c.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    c.drawImage(bg, 0, 0, W, 310);

    if (m === 0) {
      for (const [x, y, z] of snow) circle((x + W + sin(y + t * 0.7) * 8) % W, (y + t * z * 10) % 310, z, '#ffffffac');
      const a = W * 0.773;
      shine(a, 151, 18 + num(date) * 3 + sin(t * 3) * 4);
      star(a, 151, num(date) === hs.length ? 17 + sin(t * 4) * 3 : 9, '#fff9bc');
    }
    if (m === 1) {
      const x = (t % 9) * W * 0.65;
      line(x - 72, 28 + x * 0.14 - 21, x, 28 + x * 0.14, '#ffffff88', 1.5);
      star(x, 28 + x * 0.14, 4, 'white');
    }
    if (m === 2) {
      const x = W * 0.58 + sin(t * 0.4) * 18;
      const y = (isCompact ? 132 : 152) - pct(complete(tasks(date)), tasks(date).length) * (isCompact ? 0.5 : 0.82) + sin(t) * 5;
      circle(x, y, 16, '#f5996a', 19);
      circle(x, y, 8, '#ffe3a7', 19);
      line(x - 10, y + 15, x - 4, y + 27, 'white');
      line(x + 10, y + 15, x + 4, y + 27, 'white');
      rect(x - 5, y + 26, 10, 7, '#906042');
    }
    if (m >= 3) {
      if (night) rect(0, 0, W, 310, '#03042d36');
      if (sunset) rect(0, 0, W, 310, '#ec88622b');
      for (let i = 0; i < 9; i++) {
        const a = i % 2 ? 1 : -1;
        let x = ((i * 153 + t * 26) % (W + 100)) - 50;
        const y = 115 + i * 21 + sin(t + i) * 25;
        if (a < 0) x = W - x;
        at(
          x,
          y,
          0.6 + i * 0.049,
          () => {
            c.scale(a, 1);
            const col = i % 2 ? '#ffd693' : '#f3f2da';
            path(col, -12, 0, -27, -8 + sin(t * 6) * 4, -23, 0, -28, 8 + sin(t * 6) * 4);
            circle(0, 0, 18, col, 7);
            circle(5, 0, 6, '#ea7745');
            circle(12, -2, 1.5, '#263247');
            circle(-8, -1, 3, '#e18c50');
          },
          cos(t + i) * 0.25 * a
        );
      }
      for (let i = 0; i < 30; i++) {
        c.strokeStyle = '#aeffff4a';
        c.lineWidth = 1;
        c.beginPath();
        c.arc((i * 93 + sin(i + t) * 5) % W, 310 - ((i * 27 + t * 13) % 310), (i % 5) + 1, 0, T);
        c.stroke();
      }
    }

    if (m === 2) {
      pet(W * 0.88, isPublicHero ? 266 : isCompact ? 236 : 244, t);
    }

    if (isPublicHero) return;

    // Always render interactive habit lights/stars/flowers/pearls/lotuses in ONE single row
    // matching the desktop layout from left to right.
    dots = [];
    const cols = Math.max(1, hs.length);
    hs.forEach((h, i) => {
      const u = (i + 0.5) / cols;
      const x = W * (0.04 + u * (m === 2 ? 0.74 : 0.92));
      const y = m === 2
        ? (isCompact ? 222 : 240)
        : m === 0
          ? 146 + (isCompact ? 18 : 22) * sin(u * pi)
          : 164 + sin(i * 3.8 + t * 0.65) * (isCompact ? 9 : 12);
      const on = done(h, curDay);
      const col = colors[i % 8];
      const spacing = (W * (m === 2 ? 0.74 : 0.92)) / cols;
      const z = Math.min(1, Math.max(0.46, spacing / 38)) * (on && h.id === selected ? (moving ? Math.min(1, (now - start) / 520 + 0.1) : 1) : 1);
      dots.push([x, y, h]);
      if ((m === 0 || m === 1) && i % cols) {
        const [a, b] = dots[i - 1];
        line(a, b - (m ? 0 : 21), x, y - (m ? 0 : 21), '#fff7dd88');
        if (!m) {
          for (let j = 1; j < 8; j++) {
            const X = a + ((x - a) * j) / 8;
            const Y = b + ((y - b) * j) / 8 - 21;
            shine(X, Y, 6);
            circle(X, Y, 1.4, '#fffedf');
          }
        }
      }
      if (on) shine(x, y, 34 + sin(i + t * 2) * 4, col);
      at(x, y, z, () => {
        if (m === 0) {
          line(0, -21, 0, -10, '#ffe6ad');
          rect(-4, -14, 8, 6, '#e2be78');
          const g = c.createRadialGradient(-4, -5, 0, 0, 0, 12);
          g.addColorStop(0, '#fff');
          g.addColorStop(0.45, on ? col : '#8ea4bf');
          g.addColorStop(1, on ? '#ffe3a0' : '#3e5775');
          circle(0, 0, 11, g);
          line(-10, 2, 10, 2, '#ffefc8', 2);
          star(0, 0, 5, '#fff8db');
        }
        if (m === 1) {
          if (on) shine(0, 0, 25);
          star(0, 0, on ? 15 : 8, on ? '#fffbd4' : '#b1bddb');
        }
        if (m === 2) {
          line(0, 25, 0, 0, '#76c685', 3);
          circle(7, 15, 9, '#82ce75', 4, -0.6);
          circle(-7, 19, 9, '#69b369', 4, 0.6);
          if (on) flower(0, 0, 1, col);
          else circle(0, 0, 5, '#bada8a', 8);
        }
        if (m === 3) {
          circle(0, 7, 21, '#cb9ab6', 10);
          for (let j = -2; j <= 2; j++) circle(j * 6, 5, 5, '#f1c5ce', 9, -j * 0.3);
          circle(0, -4, 12, on ? '#fff8e6' : '#6486a1');
          circle(-4, -8, 4, '#ffffff99');
        }
        if (m === 4) {
          circle(0, 0, 23, '#39816e', 18);
          if (on) flower(0, 0, 1, col, true);
          else circle(0, -3, 6, '#a7c697', 11);
          c.strokeStyle = '#bcffff55';
          c.beginPath();
          c.ellipse(0, 0, 23 + ((t * 9) % 22), 18 + ((t * 9) % 22), 0, 0, T);
          c.stroke();
        }
      });
    });
  }

  animate(start);
  el.onpointermove = (e) => {
    if (PUBLIC_VIEWS.has(view)) return;
    const x = e.offsetX / scale;
    const y = e.offsetY / scale;
    const a = dots.find(([u, v]) => Math.hypot(x - u, y - v) < 21);
    el.style.cursor = a ? 'pointer' : 'default';
    if (hint) {
      hint.hidden = !a;
      if (a) {
        hint.textContent = `${a[2].name} · ${done(a[2], curDay) ? 'Done' : 'Open'}`;
        hint.style.left = `${Math.min(w - 74, Math.max(74, x * scale))}px`;
        hint.style.top = `${y * scale}px`;
      }
    }
  };
  el.onpointerleave = () => {
    if (hint) hint.hidden = true;
  };
  el.onclick = (e) => {
    if (PUBLIC_VIEWS.has(view)) return;
    const a = dots.find(([u, v]) => Math.hypot(e.offsetX / scale - u, e.offsetY / scale - v) < 21);
    if (a) flip(a[2].id);
  };
}

// Expose only required UI callbacks to inline handlers in preserved templates
Object.assign(window, {
  $,
  go,
  goCurrentView,
  navAuth,
  setScene,
  pickSceneFromModal,
  setLight,
  setMotion,
  setSettingsTab,
  toggleRail,
  toggleDrawer,
  closeDrawer,
  openScenePicker,
  openAppearanceSettings,
  setLaunch,
  setDayField,
  shift,
  shiftWeek,
  jumpToTodayDate,
  quick,
  edit,
  removeItem,
  toggle,
  step,
  moveItemToToday,
  habitEdit,
  archive,
  flip,
  setHabitFilter,
  startHabitTimer,
  openHabitLink,
  syncHabitEditFields,
  setHabitTimerMins,
  toggleHabitTimer,
  completeHabitFromTimer,
  drink,
  openMedicineEdit,
  toggleMedicine,
  selectMedicineFocus,
  setMedFilter,
  pickMedModalCat,
  applyMedPreset,
  toggleMedModalDay,
  setMedModalDaysPreset,
  setMedModalDuration,
  syncMedModalSchedule,
  rest,
  updateJournalNote,
  saveJournalClick,
  refreshNote,
  historyList,
  printNote,
  setMood,
  updateEnergy,
  updateGoodThing,
  book,
  updateBookNote,
  finishCurrentBook,
  readPage,
  setBreathMins,
  startBreath,
  updateReview,
  backup,
  restore,
  customize,
  setTheme,
  cycleLight,
  toggleDark,
  setup,
  setupDraftPick,
  setupToggleHabit,
  setupAddCustomHabit,
  setupAdjust,
  finishSetup,
  searchAll,
  findAll,
  quickSaveNote,
  setStickyQuickTint,
  setNoteFilter,
  setNoteSearch,
  setNoteSort,
  toggleNotePin,
  toggleNoteCheckbox,
  copyNoteItem,
  openNoteEditor,
  toggleNoteModalPin,
  pickNoteTint,
  applyNoteTemplate,
  insertNoteChecklistLine,
  updateNoteWordCount,
  copyNoteText,
  printNoteSheet,
  startEverydayNotebook,
  openNotebook,
  openNotebookFromCover,
  handleNotebookCoverClick,
  showNotebookCover,
  openNotebookFromToday,
  openNotebookFromLibrary,
  scrollTodayNotebookShelf,
  toggleStickyCapture,
  closeNotebook,
  flipNotebookPage,
  goNotebookPage,
  jumpNotebookPageFromInput,
  addNotebookPage,
  deleteCurrentNotebookPage,
  toggleNotebookPageBookmark,
  toggleNotebookPin,
  toggleNotebookMenu,
  toggleNotebookSettingsPanel,
  toggleNotebookIndexPanel,
  closeNotebookPopovers,
  dismissNotebookKeyboard,
  setNotebookFont,
  updateActiveNotebookPaper,
  stepActiveNotebookLines,
  randomizeActiveNotebookLines,
  openCreateNotebookModal,
  moveStickyToNotebook,
  scheduleActivePageSave,
  closePop,
  enterGuestMode,
  doLogout,
  doResendVerification,
  manualSyncNow,
  manualMigration,
  openConflicts,
  doAccountExport,
  openDeleteAccountModal,
  openPrivacy,
  openTerms,
  installPwaApp,
  openIosInstallGuide,
  triggerToastUndo,
  setTrashFilter,
  restoreTrashItem,
  restoreArchivedHabit,
  permanentlyDeleteTrashItem,
  emptyTrash,
  save,
  commit,
  render,
  today,
});

// Real live getters (Object.assign copies values instead of getter descriptors!)
Object.defineProperties(window, {
  day: { get: () => day, configurable: true },
  db: { get: () => db, configurable: true },
  view: { get: () => view, configurable: true },
});

window.addEventListener('resize', () => {
  if ($('art')) startArt();
});

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  if (view === 'Customize') render();
});

window.addEventListener('appinstalled', () => {
  pwaInstalled = true;
  deferredInstallPrompt = null;
  if (view === 'Customize') render();
});

window.addEventListener('popstate', (e) => {
  handlingPopState = true;
  try {
    const m = $('modal');
    if (m?.open) {
      closePop();
      return;
    }
    if ($('side')?.classList.contains('open')) {
      closeDrawer();
      return;
    }
    const target = e.state?.daynouraView;
    if (activeNotebookId && !safeId(e.state?.notebookId)) {
      flushActiveNotebookPage(true);
      resetNbTurnState();
      activeNotebookId = '';
      nbOverlayJustOpened = false;
      teardownNbKeyboardWatch();
      notebookMenuOpen = false;
      notebookSettingsOpen = false;
      notebookIndexOpen = false;
      view = notebookReturnView === 'Library' ? 'Library' : 'Notes';
      notebookReturnView = 'Notes';
      render();
      return;
    }
    if (target && !PUBLIC_VIEWS.has(target) && isProtectedAccessAllowed()) {
      view = target;
      const histNbId = safeId(e.state?.notebookId);
      activeNotebookId = isNotebookReaderView(target) && histNbId ? histNbId : '';
      if (target === 'Library' && histNbId) notebookReturnView = 'Library';
      if (safeDate(e.state?.date)) date = e.state.date;
      render();
      return;
    }
    if (!PUBLIC_VIEWS.has(view) && view !== 'Today' && isProtectedAccessAllowed()) {
      view = 'Today';
      render();
    }
  } finally {
    handlingPopState = false;
  }
});

window.addEventListener('online', async () => {
  syncOfflineBar();
  if (currentUser) {
    flushSyncQueue(currentScope(), currentUser.id, () => db).catch(() => {});
    return;
  }
  if (offlineAccount) {
    try {
      const session = isSupabaseConfigured ? await getCurrentSession() : null;
      if (session?.user?.id === offlineAccount.id) {
        warn('');
        await handleAuthenticatedSession(session);
        toast('Back online — syncing your changes');
        return;
      }
    } catch {
      // Keep offline account active until session can be restored
    }
    syncState = { ...syncState, status: 'Saved locally' };
    const pill = $('syncPill');
    if (pill) {
      const label = formatSyncLabel(syncState);
      pill.textContent = label;
      pill.className = syncStatusClass(label);
    }
    if (view === 'Account') render();
    return;
  }
  syncState = { ...syncState, status: 'Saved locally' };
  const pill = $('syncPill');
  if (pill) {
    const label = formatSyncLabel(syncState);
    pill.textContent = label;
    pill.className = syncStatusClass(label);
  }
});

window.addEventListener('offline', () => {
  syncOfflineBar();
  syncState = { ...syncState, status: 'Offline' };
  const pill = $('syncPill');
  if (pill) {
    pill.textContent = 'Offline';
    pill.className = syncStatusClass('Offline');
  }
});

// ============================================================================
// Bootstrap
// ============================================================================
async function getCurrentSessionSafe(timeoutMs) {
  let timer;
  try {
    const result = await Promise.race([
      getCurrentSession().then((session) => ({ session, failed: false })),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('Session lookup timeout')), timeoutMs);
      }),
    ]);
    return result;
  } catch {
    return { session: null, failed: true };
  } finally {
    clearTimeout(timer);
  }
}

async function bootstrap() {
  const splashFailsafe = setTimeout(dismissSplash, 5500);
  try {
    syncOfflineBar();
    const dismissBtn = $('remindDismiss');
    if (dismissBtn) dismissBtn.onclick = () => ($('remind').hidden = true);

    // Honor Android/PWA shortcut deep link (?view=Today|Library|Sleep)
    let requestedShortcut = '';
    try {
      const qp = new URLSearchParams(window.location.search).get('view') || '';
      if (['Today', 'Library', 'Sleep'].includes(qp)) requestedShortcut = qp;
    } catch {
      requestedShortcut = '';
    }

    const lastAccount = readLastAccountMeta();
    const guestPref = getGuestModePref();

    // Load guest theme preference immediately so the landing page feels warm & personalized
    const legacy = readLegacyLocalData();
    if (legacy) {
      db = legacy;
    } else {
      const cachedGuest = await loadLocalState('guest');
      if (cachedGuest?.data && validatePlannerData(cachedGuest.data)) {
        db = cachedGuest.data;
      }
    }
    applyDefaultCocoaLightIfUnset(db, hasBrowserThemeChosen());

    // Detect Supabase password recovery links cleanly before stripping URL hash tokens
    if (typeof window !== 'undefined' && /type=recovery/.test(window.location.hash)) {
      recoveryMode = true;
    }

    let session = null;
    let sessionLookupFailed = false;
    if (isSupabaseConfigured) {
      subscribeAuthChanges(async (event, nextSession) => {
        if (event === 'PASSWORD_RECOVERY') {
          recoveryMode = true;
          currentSession = nextSession;
          currentUser = nextSession?.user || null;
          view = 'ResetPassword';
          render();
          return;
        }
        if (event === 'SIGNED_OUT') {
          currentSession = null;
          currentUser = null;
          userProfile = null;
          if (!guestMode && !offlineAccount) {
            db = createDefaultPlannerState();
            view = 'Landing';
            render();
          }
        }
      });

      if (isOnline()) {
        const res = await getCurrentSessionSafe(4500);
        session = res.session;
        sessionLookupFailed = res.failed;
      } else {
        sessionLookupFailed = true;
      }
      clearSensitiveUrlState();
    }

    const bootMode = resolveOfflineBootMode({
      online: isOnline(),
      hasSession: Boolean(session),
      sessionLookupFailed,
      lastAccount,
      guestPref,
      hasRecovery: recoveryMode,
    });

    if (bootMode === 'session' && session) {
      await handleAuthenticatedSession(session);
      if (requestedShortcut && !PUBLIC_VIEWS.has(view)) {
        view = requestedShortcut;
        render();
      }
    } else if (bootMode === 'offline-account' && lastAccount) {
      await enterOfflineAccountMode(lastAccount, requestedShortcut);
    } else if (bootMode === 'guest') {
      await enterGuestMode();
      if (requestedShortcut && !PUBLIC_VIEWS.has(view)) {
        view = requestedShortcut;
        render();
      }
    } else if (bootMode === 'recovery') {
      view = 'ResetPassword';
      render();
    } else {
      view = 'Landing';
      render();
    }
  } finally {
    clearTimeout(splashFailsafe);
    dismissSplash();
  }
}

bootstrap();

// In Vite dev mode (no BUILD_ASSETS manifest), once the SW claims the first visit,
// warm same-origin module URLs through the SW so going offline immediately still boots cleanly.
if (import.meta.env?.DEV && typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  let warmed = false;
  const warmDevModulesForOffline = () => {
    if (warmed || !navigator.serviceWorker.controller || navigator.onLine === false) return;
    warmed = true;
    try {
      const origin = window.location.origin;
      const urls = new Set();
      for (const entry of performance.getEntriesByType('resource')) {
        if (typeof entry.name === 'string' && entry.name.startsWith(origin)) {
          const u = new URL(entry.name);
          if (u.pathname !== '/sw.js' && !u.pathname.startsWith('/.well-known/')) {
            urls.add(u.pathname + u.search);
          }
        }
      }
      for (const u of urls) {
        fetch(u, { cache: 'force-cache' }).catch(() => {});
      }
    } catch {
      // Ignore warm-up errors
    }
  };
  navigator.serviceWorker.addEventListener('controllerchange', warmDevModulesForOffline, { once: true });
  navigator.serviceWorker.ready.then(() => {
    setTimeout(warmDevModulesForOffline, 250);
  }).catch(() => {});
}
