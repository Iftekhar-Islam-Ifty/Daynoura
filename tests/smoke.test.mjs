import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  esc,
  isValidEmail,
  safeDate,
  safeId,
  safeTime,
  safeUrl,
  toGenericAuthError,
  validatePassword,
  validatePlannerData,
} from '../src/lib/security.js';
import {
  GUEST_MODE_KEY,
  LAST_ACCOUNT_KEY,
  clearLastAccountMeta,
  getGuestModePref,
  readLastAccountMeta,
  resolveOfflineBootMode,
  saveLastAccountMeta,
  setGuestModePref,
  validateOfflineAccount,
} from '../src/lib/offlineSession.js';
import {
  DAY_MS,
  TRASH_RETENTION_DAYS,
  buildTrashCountSummary,
  classifyTrashCategory,
  collectNotebookBatchIds,
  getDaysRemaining,
  isActiveItem,
  isDeletedItem,
  isTrashExpired,
  mergeItemsWithTrashPrecedence,
  purgeExpiredTrash,
  restoreItemsList,
  softDeleteItemsList,
} from '../src/lib/trash.js';
import {
  DEFAULT_DARK_MODE,
  DEFAULT_THEME_INDEX,
  applyDefaultCocoaLightIfUnset,
  buildStateFromSupabaseRows,
  buildSupabaseRecordsFromState,
  createDefaultPlannerState,
  deduplicateRecords,
  hasMeaningfulPlannerData,
  resolveLastWriteWins,
} from '../src/lib/migration.js';
import {
  MED_CATEGORIES,
  MED_PRESETS,
  encodeMedUnit,
  evaluateMedSchedule,
  formatMedDaysSummary,
  nextMedScheduledDate,
  parseMedUnit,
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
  clampNotebookLines,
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
} from '../src/lib/visuals.js';

test('XSS escaping neutralizes HTML, attributes, and script payloads', () => {
  const payload = `</textarea><script>alert("xss")</script>'&`;
  const escaped = esc(payload);
  assert.ok(!escaped.includes('<script>'));
  assert.ok(!escaped.includes('</textarea>'));
  assert.ok(!escaped.includes('"'));
  assert.ok(!escaped.includes("'"));
  assert.equal(escaped, '&lt;/textarea&gt;&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;&#39;&amp;');
});

test('Input validators enforce safe IDs, dates, times, URLs, emails, and passwords', () => {
  assert.equal(safeId('abc_123-xyz'), 'abc_123-xyz');
  assert.equal(safeId("abc';alert(1)//"), '');
  assert.equal(safeDate('2026-02-28'), true);
  assert.equal(safeDate('2026-02-31'), false);
  assert.equal(safeTime('09:30'), true);
  assert.equal(safeTime('25:99'), false);
  assert.equal(safeUrl('javascript:alert(1)'), '');
  assert.equal(safeUrl('https://example.com'), 'https://example.com/');
  assert.equal(isValidEmail('user@example.com'), true);
  assert.equal(isValidEmail('not-an-email'), false);
  assert.notEqual(validatePassword('short'), '');
  assert.equal(validatePassword('StrongPass123'), '');
});

test('Generic auth errors prevent account enumeration', () => {
  assert.equal(
    toGenericAuthError({ message: 'User not found' }, 'login'),
    'Invalid email or password.'
  );
  assert.equal(
    toGenericAuthError({ message: 'User already registered' }, 'signup'),
    'If this email can be registered, a verification message has been sent.'
  );
  assert.equal(
    toGenericAuthError({ status: 429, message: 'Too many requests' }, 'login'),
    'Too many attempts. Please wait a minute and try again.'
  );
});

test('Planner data validation rejects malformed or unsafe backups', () => {
  const valid = createDefaultPlannerState();
  assert.equal(validatePlannerData(valid), true);

  const badId = createDefaultPlannerState();
  badId.items.push({
    id: 'bad"onclick=alert(1)',
    kind: 'Tasks',
    name: 'Test',
    date: '2026-01-01',
    time: '',
    note: '',
    tag: '',
    unit: '',
    target: 100,
    value: 0,
    rate: 20,
  });
  assert.equal(validatePlannerData(badId), false);
});

test('Migration mapping is deterministic and idempotent when run twice', () => {
  const sample = createDefaultPlannerState();
  sample.name = 'Asha';
  sample.days['2026-01-10'] = {
    done: { h1: true },
    water: 6,
    sleep: 7.5,
    note: 'A calm morning <img src=x onerror=alert(1)>',
    memory: 'Tea on the balcony',
    grateful: 'Sunshine',
    mood: 4,
    care: ['sc1'],
  };
  sample.items.push(
    { id: 't1', kind: 'Tasks', name: 'Read docs', date: '2026-01-10', time: '09:00', checked: true, note: '', tag: 'Work', unit: '', target: 100, value: 0, rate: 20 },
    { id: 'g1', kind: 'Goals', name: 'Run 5k', date: '2026-01-01', time: '', checked: false, note: '', tag: '', unit: 'km', target: 5, value: 2, rate: 20 },
    { id: 'd1', kind: 'Dreams', name: 'Visit Kyoto', date: '2026-01-01', time: '', checked: false, note: '', tag: '', unit: '', target: 100, value: 0, rate: 20 },
    { id: 'b1', kind: 'Library', name: 'Clean Code', date: '2026-01-02', time: '', checked: false, note: 'Notes', tag: 'Author', unit: '', target: 400, value: 120, rate: 20 },
    { id: 'sc1', kind: 'Self care', name: 'Stretch', date: '2026-01-10', time: '', checked: false, note: '', tag: '', unit: '', target: 100, value: 0, rate: 20 }
  );
  sample.reviews['2026-01-05'] = { Wins: 'Stayed consistent', Lessons: 'Sleep early', 'Next week': 'Walk daily' };

  assert.equal(hasMeaningfulPlannerData(sample), true);

  const run1 = buildSupabaseRecordsFromState(sample, '2026-01-10T10:00:00.000Z');
  const run2 = buildSupabaseRecordsFromState(sample, '2026-01-10T10:00:00.000Z');

  // Re-running migration and upserting by natural keys produces ZERO duplicates
  const combinedTasks = deduplicateRecords([...run1.tasks, ...run2.tasks], (x) => x.client_id);
  const combinedHabits = deduplicateRecords([...run1.habits, ...run2.habits], (x) => x.client_id);
  const combinedLogs = deduplicateRecords([...run1.habitLogs, ...run2.habitLogs], (x) => `${x.habit_client_id}:${x.log_date}`);
  const combinedWater = deduplicateRecords([...run1.waterLogs, ...run2.waterLogs], (x) => x.log_date);

  assert.equal(combinedTasks.length, 1);
  assert.equal(combinedHabits.length, sample.habits.length);
  assert.equal(combinedLogs.length, 1);
  assert.equal(combinedWater.length, 1);

  // Round-trip reconstruction preserves data faithfully
  const restored = buildStateFromSupabaseRows({
    profile: { display_name: run1.profile.display_name },
    settings: run1.settings,
    habits: run1.habits,
    habitLogs: run1.habitLogs,
    dailyEntries: run1.dailyEntries,
    waterLogs: run1.waterLogs,
    sleepLogs: run1.sleepLogs,
    tasks: run1.tasks,
    goals: run1.goals,
    dreams: run1.dreams,
    journalEntries: run1.journalEntries,
    libraryBooks: run1.libraryBooks,
    selfCareLogs: run1.selfCareLogs,
    plannerItems: run1.plannerItems,
    weeklyReviews: run1.weeklyReviews,
  });

  assert.equal(restored.name, 'Asha');
  assert.equal(restored.days['2026-01-10'].water, 6);
  assert.equal(restored.days['2026-01-10'].sleep, 7.5);
  assert.equal(restored.items.length, 5);
  assert.equal(restored.reviews['2026-01-05'].Wins, 'Stayed consistent');
});

test('Last-write-wins conflict strategy chooses newest timestamp and flags conflicts', () => {
  const local = { name: 'Local edit', updated_at: '2026-01-10T12:00:00Z' };
  const remoteOlder = { name: 'Remote older', updated_at: '2026-01-10T11:00:00Z' };
  const res1 = resolveLastWriteWins(local, remoteOlder);
  assert.equal(res1.winner, 'local');
  assert.ok(res1.conflict !== null);

  const remoteNewer = { name: 'Remote newer', updated_at: '2026-01-10T13:00:00Z' };
  const res2 = resolveLastWriteWins(local, remoteNewer);
  assert.equal(res2.winner, 'remote');
  assert.ok(res2.conflict !== null);
});

test('No service_role or sb_secret_ keys exist in frontend source files', () => {
  const root = process.cwd();
  const scanTargets = ['src', 'public', 'index.html', 'vite.config.js', 'server.js', '.env.example'];
  const findings = [];

  function scanPath(target) {
    const full = path.join(root, target);
    if (!fs.existsSync(full)) return;
    const stat = fs.statSync(full);
    if (stat.isDirectory()) {
      for (const entry of fs.readdirSync(full)) {
        scanPath(path.join(target, entry));
      }
      return;
    }
    const content = fs.readFileSync(full, 'utf8');
    // Match actual key assignments/values, ignoring comments warning against them
    if (/eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\.[A-Za-z0-9_-]{20,}/.test(content)) {
      findings.push(`${target}: JWT-like literal found`);
    }
    if (/sb_secret_[A-Za-z0-9_-]{10,}/.test(content)) {
      findings.push(`${target}: sb_secret_ literal found`);
    }
    if (/SUPABASE_SERVICE_ROLE_KEY\s*=\s*['"]?[^\s'"]+/.test(content)) {
      findings.push(`${target}: hardcoded SUPABASE_SERVICE_ROLE_KEY value found`);
    }
  }

  for (const t of scanTargets) scanPath(t);
  assert.deepEqual(findings, []);
});

test('PWA manifest exists, is valid JSON, and configures Daynoura with local any+maskable icons', () => {
  const manifestPath = path.join(process.cwd(), 'public', 'manifest.webmanifest');
  assert.equal(fs.existsSync(manifestPath), true);
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

  assert.equal(manifest.name, 'Daynoura');
  assert.equal(manifest.short_name, 'Daynoura');
  assert.ok(manifest.short_name.length <= 12);
  assert.equal(manifest.description, 'Light for your daily rhythm');
  assert.equal(manifest.start_url, '/');
  assert.equal(manifest.scope, '/');
  assert.equal(manifest.id, '/');
  assert.equal(manifest.display, 'standalone');
  assert.deepEqual(manifest.display_override, ['window-controls-overlay', 'standalone']);
  assert.equal(manifest.orientation, 'portrait-primary');
  assert.equal(manifest.lang, 'en');
  assert.equal(manifest.theme_color, '#f5efe8');
  assert.equal(manifest.background_color, '#f5efe8');

  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 4);
  const hasEntry = (sizes, purpose) =>
    manifest.icons.some((i) => i.sizes === sizes && i.purpose === purpose && i.type === 'image/png');
  assert.equal(hasEntry('192x192', 'any'), true);
  assert.equal(hasEntry('192x192', 'maskable'), true);
  assert.equal(hasEntry('512x512', 'any'), true);
  assert.equal(hasEntry('512x512', 'maskable'), true);

  for (const icon of manifest.icons) {
    assert.ok(icon.src.startsWith('/'), `Icon must be local same-origin path: ${icon.src}`);
    assert.ok(!/^https?:\/\//i.test(icon.src), `External icon URL not allowed: ${icon.src}`);
    assert.notEqual(icon.purpose, 'any maskable');
    const filePath = path.join(process.cwd(), 'public', icon.src.replace(/^\//, ''));
    assert.equal(fs.existsSync(filePath), true, `Missing icon file: ${filePath}`);
  }
});

test('Daynoura brand icons exist locally with exact PNG dimensions, ICO header, and wordmark-free SVG', () => {
  const expectedPngs = [
    ['public/icons/daynoura-192.png', 192, 192],
    ['public/icons/daynoura-512.png', 512, 512],
    ['public/apple-touch-icon.png', 180, 180],
    ['public/play-store-feature-1024x500.png', 1024, 500],
  ];
  for (const [rel, w, h] of expectedPngs) {
    const full = path.join(process.cwd(), rel);
    assert.equal(fs.existsSync(full), true, `Missing ${rel}`);
    const buf = fs.readFileSync(full);
    assert.deepEqual([...buf.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10], `Invalid PNG signature: ${rel}`);
    assert.equal(buf.readUInt32BE(16), w, `Expected width ${w} for ${rel}`);
    assert.equal(buf.readUInt32BE(20), h, `Expected height ${h} for ${rel}`);
  }

  const icoPath = path.join(process.cwd(), 'public', 'favicon.ico');
  assert.equal(fs.existsSync(icoPath), true, 'Missing public/favicon.ico');
  const ico = fs.readFileSync(icoPath);
  assert.deepEqual([...ico.subarray(0, 4)], [0, 0, 1, 0], 'Invalid ICO header');

  const svgPath = path.join(process.cwd(), 'public', 'icon.svg');
  assert.equal(fs.existsSync(svgPath), true, 'Missing public/icon.svg');
  const svg = fs.readFileSync(svgPath, 'utf8');
  assert.ok(!/<text\b/i.test(svg), 'Brand icon SVG must not contain tiny text wordmarks');
  const svgWithoutXmlns = svg.replace(/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g, '');
  assert.ok(!/https?:\/\//i.test(svgWithoutXmlns), 'Brand icon SVG must not reference external URLs');
});

test('index.html references manifest, theme-color, favicon, SVG, 192/512 PNG icons, and apple-touch-icon', () => {
  const html = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8');
  assert.match(html, /<link\s+rel="manifest"\s+href="\/manifest\.webmanifest"/i);
  assert.match(html, /<meta\s+name="theme-color"\s+content="#f5efe8"/i);
  assert.match(html, /<link\s+rel="icon"\s+href="\/favicon\.ico"/i);
  assert.match(html, /<link\s+rel="icon"\s+type="image\/svg\+xml"\s+href="\/icon\.svg"/i);
  assert.match(html, /<link\s+rel="icon"\s+type="image\/png"\s+sizes="192x192"\s+href="\/icons\/daynoura-192\.png"/i);
  assert.match(html, /<link\s+rel="icon"\s+type="image\/png"\s+sizes="512x512"\s+href="\/icons\/daynoura-512\.png"/i);
  assert.match(html, /<link\s+rel="apple-touch-icon"[^>]+href="\/apple-touch-icon\.png"/i);
  assert.match(html, /<link\s+rel="canonical"\s+href="https:\/\/daynoura\.vercel\.app\/"/i);
});

test('Service worker precaches icons, revalidates icons/manifest safely, and never caches Supabase or auth paths', () => {
  const swPath = path.join(process.cwd(), 'public', 'sw.js');
  assert.equal(fs.existsSync(swPath), true);
  const sw = fs.readFileSync(swPath, 'utf8');
  assert.match(sw, /\/manifest\.webmanifest/);
  assert.match(sw, /\/favicon\.ico/);
  assert.match(sw, /\/icon\.svg/);
  assert.match(sw, /\/icons\/daynoura-192\.png/);
  assert.match(sw, /\/icons\/daynoura-512\.png/);
  assert.match(sw, /\/apple-touch-icon\.png/);
  assert.match(sw, /cache:\s*'no-cache'/);
  assert.match(sw, /url\.origin !== self\.location\.origin/);
  assert.match(sw, /\/\.well-known\//);

  const html = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8');
  assert.match(html, /window\.addEventListener\("load"/);
  assert.match(html, /navigator\.serviceWorker\.register\("\/sw\.js",\s*\{\s*scope:\s*"\/"\s*\}\)/);
  assert.match(html, /location\.protocol === "https:" \|\| location\.hostname === "localhost"/);

  const mainJs = fs.readFileSync(path.join(process.cwd(), 'src', 'main.js'), 'utf8');
  const htmlRegs = html.match(/navigator\.serviceWorker\.register\(/g) || [];
  const mainRegs = mainJs.match(/navigator\.serviceWorker\.register\(/g) || [];
  assert.equal(htmlRegs.length + mainRegs.length, 1, 'Expected exactly one service worker registration');
});

test('vercel.json and server.js do not SPA-rewrite icons or manifest and serve correct headers', () => {
  const vercel = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'vercel.json'), 'utf8'));
  const rewriteSrc = vercel.rewrites?.[0]?.source || '';
  for (const token of ['manifest\\.webmanifest', 'favicon\\.ico', 'icon\\.svg', 'icons/', 'apple-touch-icon\\.png', 'sw\\.js', '\\.well-known/']) {
    assert.ok(rewriteSrc.includes(token), `vercel.json rewrite must exclude ${token}`);
  }
  const manifestHdr = vercel.headers?.find((h) => h.source === '/manifest.webmanifest');
  assert.ok(
    manifestHdr?.headers?.some((x) => x.key === 'Content-Type' && x.value === 'application/manifest+json'),
    'vercel.json must serve manifest.webmanifest as application/manifest+json'
  );

  const serverJs = fs.readFileSync(path.join(process.cwd(), 'server.js'), 'utf8');
  assert.match(serverJs, /res\.type\('application\/manifest\+json'\)/);
  assert.match(serverJs, /req\.path\.startsWith\('\/icons\/'\)/);
  assert.match(serverJs, /res\.status\(404\)\.end\(\)/);
});

test('Digital Asset Links template and production assetlinks.json (when present) are valid for app.daynoura.planner', () => {
  const templatePath = path.join(process.cwd(), 'public', '.well-known', 'assetlinks.template.json');
  assert.equal(fs.existsSync(templatePath), true);
  const template = JSON.parse(fs.readFileSync(templatePath, 'utf8'));
  assert.equal(template[0]?.target?.package_name, 'app.daynoura.planner');

  const prodAssetLinksPath = path.join(process.cwd(), 'public', '.well-known', 'assetlinks.json');
  if (fs.existsSync(prodAssetLinksPath)) {
    const prod = JSON.parse(fs.readFileSync(prodAssetLinksPath, 'utf8'));
    assert.ok(Array.isArray(prod) && prod.length >= 1);
    assert.equal(prod[0]?.target?.namespace, 'android_app');
    assert.equal(prod[0]?.target?.package_name, 'app.daynoura.planner');
    assert.ok(prod[0]?.relation?.includes('delegate_permission/common.handle_all_urls'));
    const fps = prod[0]?.target?.sha256_cert_fingerprints;
    assert.ok(Array.isArray(fps) && fps.length >= 1);
    for (const fp of fps) {
      assert.match(fp, /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/, `Invalid SHA-256 fingerprint format: ${fp}`);
    }
  }
});

test('Medicine & Care items validate cleanly and round-trip via existing Supabase planner tables', () => {
  const sample = createDefaultPlannerState();
  sample.days['2026-03-15'] = {
    done: {},
    water: 2,
    sleep: 8,
    note: '',
    memory: '',
    grateful: '',
    mood: 3,
    care: ['med1'],
  };
  sample.items.push(
    {
      id: 'med1',
      kind: 'Self care',
      name: 'Morning Vitamin Capsule',
      date: '2026-03-15',
      time: '08:30',
      checked: false,
      note: 'Take with breakfast',
      tag: '1 capsule',
      unit: 'med:capsule',
      target: 100,
      value: 0,
      rate: 20,
    },
    {
      id: 'med2',
      kind: 'Self care',
      name: 'Night Face Lotion',
      date: '2026-03-15',
      time: '21:30',
      checked: false,
      note: '',
      tag: 'Apply thin layer',
      unit: 'med:lotion',
      target: 100,
      value: 0,
      rate: 20,
    }
  );

  assert.equal(validatePlannerData(sample), true);

  const bundle = buildSupabaseRecordsFromState(sample, '2026-03-15T10:00:00.000Z');
  assert.equal(bundle.plannerItems.length, 2);
  assert.equal(bundle.plannerItems[0].unit, 'med:capsule');
  assert.equal(bundle.plannerItems[1].unit, 'med:lotion');
  assert.equal(bundle.selfCareLogs.length, 1);

  const restored = buildStateFromSupabaseRows({
    plannerItems: bundle.plannerItems,
    selfCareLogs: bundle.selfCareLogs,
  });

  const restoredMed1 = restored.items.find((x) => x.id === 'med1');
  const restoredMed2 = restored.items.find((x) => x.id === 'med2');
  assert.equal(restoredMed1?.unit, 'med:capsule');
  assert.equal(restoredMed1?.time, '08:30');
  assert.equal(restoredMed2?.unit, 'med:lotion');
  assert.deepEqual(restored.days['2026-03-15'].care, ['med1']);
});

test('All 8 Medicine & Care categories render animated happy/waiting/due/sad SVG mascots', () => {
  assert.equal(MED_CATEGORIES.length, 8);
  assert.ok(MED_PRESETS.length >= 4);

  for (const cat of MED_CATEGORIES) {
    for (const state of ['happy', 'waiting', 'due', 'sad']) {
      const markup = medicineMascotSvg(cat.key, state, 120);
      assert.ok(markup.includes('<svg'), `Expected SVG for ${cat.key}:${state}`);
      assert.ok(markup.includes('med-body'), `Expected .med-body for ${cat.key}:${state}`);
      if (state === 'happy') {
        assert.ok(markup.includes('med-sparks'), `Expected happy sparks for ${cat.key}`);
      } else {
        assert.ok(!markup.includes('class="med-sparks"'), `Did not expect sparks when ${state} for ${cat.key}`);
      }
      if (state === 'sad') {
        assert.ok(markup.includes('med-tear'), `Expected sad tear for ${cat.key}`);
      }
    }
  }
});

test('Medicine & Care weekday and duration scheduling encodes under 40 chars and evaluates course boundaries', () => {
  assert.equal(encodeMedUnit('capsule', [0, 1, 2, 3, 4, 5, 6], 0), 'med:capsule');

  const mwf7 = encodeMedUnit('inhaler', [1, 3, 5], 7);
  assert.equal(mwf7, 'med:inhaler:135:7d');
  assert.ok(mwf7.length <= 40);

  const longest = encodeMedUnit('inhaler', [0, 1, 2, 3, 4, 5, 6], 365);
  assert.ok(longest.length <= 40);

  const parsed = parseMedUnit(mwf7);
  assert.equal(parsed.cat, 'inhaler');
  assert.deepEqual(parsed.days, [1, 3, 5]);
  assert.equal(parsed.durationDays, 7);

  assert.equal(formatMedDaysSummary([0, 1, 2, 3, 4, 5, 6]), 'Every day');
  assert.equal(formatMedDaysSummary([1, 2, 3, 4, 5]), 'Weekdays');
  assert.equal(formatMedDaysSummary([0, 6]), 'Weekends');
  assert.equal(formatMedDaysSummary([1, 3, 5]), 'Mon, Wed, Fri');

  // Start Monday Dec 28, 2026 for 7 days (ends Sunday Jan 3, 2027), Mon/Wed/Fri only
  const med = { id: 'm1', kind: 'Self care', name: 'Inhaler', date: '2026-12-28', unit: mwf7 };
  assert.equal(evaluateMedSchedule(med, '2026-12-27').status, 'before_start');
  const mon = evaluateMedSchedule(med, '2026-12-28');
  assert.equal(mon.status, 'active');
  assert.equal(mon.scheduled, true);
  assert.equal(mon.dayNum, 1);

  const tue = evaluateMedSchedule(med, '2026-12-29');
  assert.equal(tue.status, 'off_day');
  assert.equal(tue.scheduled, false);
  assert.equal(nextMedScheduledDate(med, '2026-12-29'), '2026-12-30'); // Wednesday

  const jan4 = evaluateMedSchedule(med, '2027-01-04');
  assert.equal(jan4.status, 'completed');
  assert.equal(jan4.scheduled, false);
  assert.equal(nextMedScheduledDate(med, '2027-01-04'), '');

  // Verify Supabase round-trip preserves weekday + duration encoding cleanly
  const st = createDefaultPlannerState();
  st.items.push({
    id: 'm1',
    kind: 'Self care',
    name: 'Inhaler',
    date: '2026-12-28',
    time: '08:00',
    checked: false,
    note: '',
    tag: '2 puffs',
    unit: mwf7,
    target: 100,
    value: 0,
    rate: 20,
  });
  const bundle = buildSupabaseRecordsFromState(st, '2026-12-28T08:00:00.000Z');
  const restored = buildStateFromSupabaseRows({ plannerItems: bundle.plannerItems });
  assert.equal(restored.items.find((x) => x.id === 'm1')?.unit, mwf7);
});

test('Default theme is Cocoa Light (9, false) and untouched legacy defaults upgrade cleanly without overriding explicit choices', () => {
  assert.equal(DEFAULT_THEME_INDEX, 9);
  assert.equal(DEFAULT_DARK_MODE, false);

  const fresh = createDefaultPlannerState();
  assert.equal(fresh.theme, 9);
  assert.equal(fresh.dark, false);

  // Untouched legacy Twilight Dark state resets to Cocoa Light
  const legacyUntouched = { ...createDefaultPlannerState(), theme: 11, dark: true };
  applyDefaultCocoaLightIfUnset(legacyUntouched, false, null);
  assert.equal(legacyUntouched.theme, 9);
  assert.equal(legacyUntouched.dark, false);

  // Explicit user choice of Twilight Dark (11, true) is respected
  const explicitTwilight = { ...createDefaultPlannerState(), theme: 11, dark: true };
  applyDefaultCocoaLightIfUnset(explicitTwilight, true, null);
  assert.equal(explicitTwilight.theme, 11);
  assert.equal(explicitTwilight.dark, true);

  // Remote settings with explicit theme/mode prevents overriding
  const withRemoteNonLegacy = { ...createDefaultPlannerState(), theme: 11, dark: true };
  applyDefaultCocoaLightIfUnset(withRemoteNonLegacy, false, { theme: 11, dark_mode: false });
  assert.equal(withRemoteNonLegacy.theme, 11);
  assert.equal(withRemoteNonLegacy.dark, true);

  // Non-legacy user theme stays untouched even if userHasChosenTheme is false
  const sageLight = { ...createDefaultPlannerState(), theme: 1, dark: false };
  applyDefaultCocoaLightIfUnset(sageLight, false, null);
  assert.equal(sageLight.theme, 1);
  assert.equal(sageLight.dark, false);
});

test('All 12 themes (0..11) in both Light and Dark mode validate and round-trip cleanly', () => {
  for (let themeIdx = 0; themeIdx < 12; themeIdx++) {
    for (const dark of [false, true]) {
      const st = createDefaultPlannerState();
      st.theme = themeIdx;
      st.dark = dark;
      assert.equal(validatePlannerData(st), true, `Theme ${themeIdx} (dark=${dark}) should validate`);
      const bundle = buildSupabaseRecordsFromState(st, '2026-12-28T08:00:00.000Z');
      const restored = buildStateFromSupabaseRows({ settings: bundle.settings });
      assert.equal(restored.theme, themeIdx, `Theme ${themeIdx} should round-trip`);
      assert.equal(restored.dark, dark, `Dark mode ${dark} should round-trip for theme ${themeIdx}`);
    }
  }
});

test('Sidebar categories are cleanly grouped without Dreams or redundant clutter', () => {
  const mainJs = fs.readFileSync(path.join(process.cwd(), 'src', 'main.js'), 'utf8');
  const groupsMatch = mainJs.match(/const groups = (\{[\s\S]*?\n\});/);
  assert.ok(groupsMatch, 'Expected groups object in src/main.js');
  const groupsBlock = groupsMatch[1];

  for (const groupName of ['Planner', 'Growth', 'Wellness', "'Notes & Books'", 'Settings']) {
    assert.ok(groupsBlock.includes(groupName), `Expected sidebar group ${groupName}`);
  }
  assert.ok(groupsBlock.includes("'Notes'"), 'Expected Notes section in sidebar');
  for (const removed of ["'Dreams'", "'Projects'", "'Index'", "'Daily plan'", "'Notebook'", "'Breathe'"]) {
    assert.ok(!groupsBlock.includes(removed), `Did not expect redundant sidebar item ${removed}`);
  }

  const quickMatch = mainJs.match(/function quick\(\) \{[\s\S]*?\n\}/);
  assert.ok(quickMatch, 'Expected quick() modal builder in src/main.js');
  assert.ok(!quickMatch[0].includes("'Dreams'"), 'quick() must not expose Dreams');
  assert.ok(!quickMatch[0].includes("'Projects'"), 'quick() must not expose Projects');
  assert.ok(quickMatch[0].includes('openNoteEditor()'), 'quick() must expose Note shortcut');
});

test('Notes paper tints, starter templates, checklist toggling, and Supabase round-trip work cleanly', () => {
  assert.equal(NOTE_TINTS.length, 5);
  assert.ok(NOTE_TEMPLATES.length >= 4);

  assert.equal(encodeNoteTint('default'), '');
  assert.equal(parseNoteTint(''), 'default');
  assert.equal(parseNoteTint('legacy-unit'), 'default');
  for (const t of NOTE_TINTS) {
    const encoded = encodeNoteTint(t.key);
    assert.ok(encoded.length <= 40);
    assert.equal(parseNoteTint(encoded), t.key);
  }

  const sampleBody = 'Trip ideas\n[ ] Book train\n[x] Pack notebook\nBring pens';
  const parsed = parseNoteLines(sampleBody);
  assert.equal(parsed.length, 4);
  assert.equal(parsed[0].isCheck, false);
  assert.equal(parsed[1].isCheck, true);
  assert.equal(parsed[1].checked, false);
  assert.equal(parsed[2].checked, true);

  assert.deepEqual(noteChecklistStats(sampleBody), { total: 2, done: 1 });
  assert.equal(noteWordCount(sampleBody), 8);

  const toggled = toggleNoteChecklistAt(sampleBody, 1);
  assert.deepEqual(noteChecklistStats(toggled), { total: 2, done: 2 });
  const unchanged = toggleNoteChecklistAt(sampleBody, 0);
  assert.equal(unchanged, sampleBody);

  const st = createDefaultPlannerState();
  st.items.push({
    id: 'n1',
    kind: 'Notebook',
    name: 'Morning sketch',
    date: '2026-12-28',
    time: '',
    checked: true,
    note: toggled,
    tag: 'Ideas',
    unit: encodeNoteTint('sage'),
    target: 100,
    value: 0,
    rate: 20,
  });
  assert.equal(validatePlannerData(st), true);

  const bundle = buildSupabaseRecordsFromState(st, '2026-12-28T11:00:00.000Z');
  const restored = buildStateFromSupabaseRows({ plannerItems: bundle.plannerItems });
  const note = restored.items.find((x) => x.id === 'n1');
  assert.equal(note?.name, 'Morning sketch');
  assert.equal(note?.checked, true);
  assert.equal(note?.tag, 'Ideas');
  assert.equal(parseNoteTint(note?.unit), 'sage');
  assert.equal(note?.note, toggled);
});

test('Today weekstrip includes arbitrary date picker, week shift controls, and horizontal swipe bindings', () => {
  const mainJs = fs.readFileSync(path.join(process.cwd(), 'src', 'main.js'), 'utf8');
  const css = fs.readFileSync(path.join(process.cwd(), 'src', 'styles', 'glow.css'), 'utf8');

  assert.match(mainJs, /function weekstrip\(\)/);
  assert.match(mainJs, /class="week-date-native"/);
  assert.match(mainJs, /type="date"/);
  assert.match(mainJs, /shiftWeek\(-7\)/);
  assert.match(mainJs, /shiftWeek\(7\)/);
  assert.match(mainJs, /jumpToTodayDate\(\)/);
  assert.match(mainJs, /function bindDateSwipeHandlers\(\)/);
  assert.match(mainJs, /id="weekSwipeRow"/);
  assert.match(css, /\.week-bar-head/);
  assert.match(css, /\.week-date-native/);
  assert.match(css, /touch-action:\s*pan-y/);
});

test('Subject notebooks encode cover/style/lines under 40 chars, compute fixed-line sheet metrics, and round-trip via Supabase', () => {
  assert.equal(clampNotebookLines(2), NOTEBOOK_MIN_LINES);
  assert.equal(clampNotebookLines(99), NOTEBOOK_MAX_LINES);
  assert.equal(clampNotebookLines('invalid'), NOTEBOOK_DEFAULT_LINES);

  const encodedCover = encodeNotebookUnit({ cover: 'ocean', style: 'dots', lines: 24, tint: 'lavender' });
  assert.equal(encodedCover, 'nb:ocean:dots:24:lavender');
  assert.ok(encodedCover.length <= 40);

  const parsedCover = parseNotebookUnit(encodedCover);
  assert.deepEqual(parsedCover, { cover: 'ocean', style: 'dots', lines: 24, tint: 'lavender' });
  assert.equal(parseNotebookUnit('tint:sage'), null);

  const pageUnit = encodeNotebookPageUnit('nb_abc-123');
  assert.equal(pageUnit, 'pg:nb_abc-123');
  assert.ok(pageUnit.length <= 40);
  assert.equal(parseNotebookPageUnit(pageUnit), 'nb_abc-123');

  const m12 = calcSheetLineMetrics(12);
  const m30 = calcSheetLineMetrics(30);
  assert.equal(m12.lines, 12);
  assert.equal(m30.lines, 30);
  assert.ok(m12.lineHeight > m30.lineHeight);
  assert.equal(Math.round(m12.lines * m12.lineHeight), m12.sheetHeight);
  assert.equal(Math.round(m30.lines * m30.lineHeight), m30.sheetHeight);

  const coverItem = {
    id: 'nb1',
    kind: 'Notebook',
    name: 'Biology Notes',
    date: '2026-12-29',
    time: '',
    checked: true,
    note: '',
    tag: 'Study',
    unit: encodedCover,
    target: 100,
    value: 2,
    rate: 20,
  };
  const page1Item = {
    id: 'pg1',
    kind: 'Notebook',
    name: 'Cell structure',
    date: '2026-12-29',
    time: '',
    checked: true,
    note: 'Mitochondria & ribosomes',
    tag: '',
    unit: encodeNotebookPageUnit('nb1'),
    target: 100,
    value: 1,
    rate: 20,
  };
  const stickyItem = {
    id: 'st1',
    kind: 'Notebook',
    name: 'Quick formula check',
    date: '2026-12-29',
    time: '',
    checked: false,
    note: 'Review lab sheet before noon',
    tag: 'Recent work',
    unit: encodeNoteTint('ivory'),
    target: 100,
    value: 0,
    rate: 20,
  };

  assert.equal(isNotebookCoverItem(coverItem), true);
  assert.equal(isNotebookPageItem(coverItem), false);
  assert.equal(isStickyNoteItem(coverItem), false);

  assert.equal(isNotebookPageItem(page1Item), true);
  assert.equal(isNotebookCoverItem(page1Item), false);
  assert.equal(isStickyNoteItem(page1Item), false);

  assert.equal(isStickyNoteItem(stickyItem), true);
  assert.equal(isNotebookCoverItem(stickyItem), false);
  assert.equal(isNotebookPageItem(stickyItem), false);

  const st = createDefaultPlannerState();
  st.items.push(coverItem, page1Item, stickyItem);
  assert.equal(validatePlannerData(st), true);

  const bundle = buildSupabaseRecordsFromState(st, '2026-12-29T11:00:00.000Z');
  const restored = buildStateFromSupabaseRows({ plannerItems: bundle.plannerItems });

  const rCover = restored.items.find((x) => x.id === 'nb1');
  const rPage = restored.items.find((x) => x.id === 'pg1');
  const rSticky = restored.items.find((x) => x.id === 'st1');
  assert.deepEqual(parseNotebookUnit(rCover?.unit), parsedCover);
  assert.equal(rCover?.value, 2);
  assert.equal(parseNotebookPageUnit(rPage?.unit), 'nb1');
  assert.equal(rPage?.checked, true);
  assert.equal(isStickyNoteItem(rSticky), true);
  assert.equal(parseNoteTint(rSticky?.unit), 'ivory');

  const mainJs = fs.readFileSync(path.join(process.cwd(), 'src', 'main.js'), 'utf8');
  const css = fs.readFileSync(path.join(process.cwd(), 'src', 'styles', 'glow.css'), 'utf8');
  assert.match(mainJs, /nb-today-shelf/);
  assert.match(mainJs, /nb-shelf-book/);
  assert.match(mainJs, /nb-opening-cover/);
  assert.match(mainJs, /nb-turn-leaf/);
  assert.match(mainJs, /scrollTodayNotebookShelf/);
  assert.doesNotMatch(mainJs, /covers\s*\.slice\(0,\s*3\)/);
  assert.match(css, /\.nb-shelf-plank/);
  assert.match(css, /\.note-sheet\.is-sticky::before/);
  assert.match(css, /@keyframes nbRealCoverOpen/);
  assert.match(css, /@keyframes nbRealLeafNext/);
  assert.match(css, /@keyframes nbRealLeafPrev/);
});

test('Tactile notebook helpers clamp pages, resolve resume target, cap paper stack, and enforce no auto-focus UI contracts', () => {
  assert.deepEqual(
    NOTEBOOK_FONTS.map((f) => f.key),
    ['serif', 'sans', 'hand']
  );
  assert.equal(normalizeNotebookFont('hand'), 'hand');
  assert.equal(normalizeNotebookFont('SERIF'), 'serif');
  assert.equal(normalizeNotebookFont('unknown'), 'serif');

  assert.equal(clampNotebookPageNumber(0, 5), 1);
  assert.equal(clampNotebookPageNumber(-3, 5), 1);
  assert.equal(clampNotebookPageNumber('abc', 5), 1);
  assert.equal(clampNotebookPageNumber(3.9, 5), 3);
  assert.equal(clampNotebookPageNumber(99, 5), 5);
  assert.equal(clampNotebookPageNumber(2, 0), 1);

  assert.equal(resolveNotebookResumePage({ savedPageNum: 2, lastEditedPageNum: 4, totalPages: 6 }), 4);
  assert.equal(resolveNotebookResumePage({ savedPageNum: 3, lastEditedPageNum: 0, totalPages: 6 }), 3);
  assert.equal(resolveNotebookResumePage({ savedPageNum: 8, lastEditedPageNum: 9, totalPages: 5 }), 5);

  assert.equal(computePaperStackLayers(1, 0), 0);
  assert.equal(computePaperStackLayers(3, 0), 2);
  assert.equal(computePaperStackLayers(3, 2), 0);
  assert.equal(computePaperStackLayers(20, 0), 4);
  assert.equal(computePaperStackLayers(5, 99), 0);

  const mainJs = fs.readFileSync(path.join(process.cwd(), 'src', 'main.js'), 'utf8');
  const css = fs.readFileSync(path.join(process.cwd(), 'src', 'styles', 'glow.css'), 'utf8');

  for (const token of [
    'nb-closed-cover',
    'nb-index-panel',
    'nb-ribbon-bookmark',
    'setNotebookFont',
    'openNotebookFromCover',
    'showNotebookCover',
    'nbSaveState',
    'jumpNotebookPageFromInput',
    'toggleNotebookIndexPanel',
  ]) {
    assert.ok(mainJs.includes(token), `Expected ${token} in src/main.js`);
  }

  for (const token of ['@keyframes nbCoverLift', '@keyframes nbRealCoverClose', '.nb-closed-cover', '.nb-popover-sheet', '.nb-ribbon-bookmark', '100dvh']) {
    assert.ok(css.includes(token), `Expected ${token} in src/styles/glow.css`);
  }

  const addPageMatch = mainJs.match(/function addNotebookPage\([\s\S]*?\n\}/);
  assert.ok(addPageMatch, 'Expected addNotebookPage function in src/main.js');
  assert.ok(!/\.focus\(/.test(addPageMatch[0]), 'addNotebookPage must never auto-focus the text editor');
  assert.ok(mainJs.includes('handleNotebookCoverClick'), 'Expected handleNotebookCoverClick in src/main.js');
  assert.doesNotMatch(mainJs, /onclick="[^"]*suppressNbSwipeClickUntil/);
});

test('Full-screen notebook focus mode computes clamped FLIP shelf-to-cover lift and enforces A5 & keyboard-safe contracts', () => {
  assert.equal(computeShelfLiftTransform(null, { left: 0, top: 0, width: 300, height: 420 }), null);
  assert.equal(computeShelfLiftTransform({ left: 0, top: 0, width: 4, height: 4 }, { left: 0, top: 0, width: 300, height: 420 }), null);
  assert.equal(computeShelfLiftTransform({ left: 20, top: 40, width: 120, height: 168 }, { left: 0, top: 0, width: 0, height: 0 }), null);

  const lift = computeShelfLiftTransform(
    { left: 20, top: 600, width: 90, height: 126 },
    { left: 45, top: 120, width: 300, height: 420 }
  );
  assert.ok(lift);
  assert.equal(Math.round(lift.dx), (20 + 45) - (45 + 150));
  assert.equal(Math.round(lift.dy), (600 + 63) - (120 + 210));
  assert.ok(Math.abs(lift.sx - 0.3) < 0.001);
  assert.ok(Math.abs(lift.sy - 0.3) < 0.001);
  assert.ok(lift.rotateDeg >= -4 && lift.rotateDeg <= 4);

  const tiny = computeShelfLiftTransform(
    { left: -500, top: 0, width: 20, height: 20 },
    { left: 0, top: 0, width: 500, height: 500 }
  );
  assert.ok(tiny);
  assert.equal(tiny.sx, 0.18);
  assert.equal(tiny.sy, 0.18);
  assert.ok(tiny.rotateDeg >= -4 && tiny.rotateDeg <= 4);

  const mainJs = fs.readFileSync(path.join(process.cwd(), 'src', 'main.js'), 'utf8');
  const css = fs.readFileSync(path.join(process.cwd(), 'src', 'styles', 'glow.css'), 'utf8');

  for (const token of [
    'nb-focus-overlay',
    'nb-book-frame',
    'nb-menu-popover',
    'nb-kb-bar',
    'toggleNotebookMenu',
    'closeNotebookPopovers',
    'dismissNotebookKeyboard',
    'computeShelfLiftTransform',
    'nb-menu-font-btn',
  ]) {
    assert.ok(mainJs.includes(token), `Expected ${token} in src/main.js`);
  }

  for (const token of [
    'body.reading-notebook',
    'header#topbar',
    '#bottomNav',
    'body.nb-kb-open',
    '.nb-focus-overlay',
    '.nb-book-frame',
    '.nb-menu-popover',
    '.nb-kb-bar',
    'aspect-ratio:5 / 7',
  ]) {
    assert.ok(css.includes(token), `Expected ${token} in src/styles/glow.css`);
  }

  // setNotebookFont must keep overflow menu font pills in sync
  const setFontMatch = mainJs.match(/function setNotebookFont\([\s\S]*?\n\}/);
  assert.ok(setFontMatch && setFontMatch[0].includes('.nb-menu-font-btn'));
});

test('Decluttered Notebook bookshelf filters notebooks and sticky notes together, computes natural tilt, and returns cleanly to shelf slot', () => {
  const nbs = [
    { id: 'n1', name: 'Biology Notes', tag: 'Science' },
    { id: 'n2', name: 'Daily Journal', tag: 'Personal' },
  ];
  const stickies = [
    { id: 's1', name: 'Lab deadline', note: 'Submit cell diagram', tag: 'Science' },
    { id: 's2', name: 'Groceries', note: 'Oats and tea', tag: 'Home' },
  ];

  const all = filterNotebooksAndSticky({ notebooks: nbs, stickyNotes: stickies, query: '' });
  assert.equal(all.notebooks.length, 2);
  assert.equal(all.stickyNotes.length, 2);

  const sci = filterNotebooksAndSticky({ notebooks: nbs, stickyNotes: stickies, query: 'science' });
  assert.deepEqual(sci.notebooks.map((x) => x.id), ['n1']);
  assert.deepEqual(sci.stickyNotes.map((x) => x.id), ['s1']);

  const tea = filterNotebooksAndSticky({ notebooks: nbs, stickyNotes: stickies, query: 'oats' });
  assert.equal(tea.notebooks.length, 0);
  assert.deepEqual(tea.stickyNotes.map((x) => x.id), ['s2']);

  const t1 = computeShelfBookTilt(0, 'biology');
  const t2 = computeShelfBookTilt(1, 'journal');
  assert.ok(t1.leanDeg >= -2 && t1.leanDeg <= 2);
  assert.ok(t1.heightBoost >= 0 && t1.heightBoost <= 15);
  assert.deepEqual(t1, computeShelfBookTilt(0, 'biology'));
  assert.ok(typeof t2.leanDeg === 'number');

  assert.equal(computeShelfReturnTransform(null, { left: 0, top: 0, width: 100, height: 140 }), null);
  const ret = computeShelfReturnTransform(
    { left: 45, top: 120, width: 300, height: 420 },
    { left: 24, top: 280, width: 108, height: 152 }
  );
  assert.ok(ret);
  assert.equal(Math.round(ret.dx), (24 + 54) - (45 + 150));
  assert.equal(Math.round(ret.dy), (280 + 76) - (120 + 210));
  assert.ok(Math.abs(ret.sx - 0.36) < 0.005);
  assert.ok(Math.abs(ret.sy - 0.362) < 0.005);

  const mainJs = fs.readFileSync(path.join(process.cwd(), 'src', 'main.js'), 'utf8');
  const css = fs.readFileSync(path.join(process.cwd(), 'src', 'styles', 'glow.css'), 'utf8');

  assert.ok(mainJs.includes('<h2>Notebook</h2>'), 'Expected renamed Notebook heading');
  assert.ok(!mainJs.includes('<h2>Notes & Notebooks</h2>'), 'Old Notes & Notebooks heading must be removed');
  assert.ok(mainJs.includes('nb-shelf-cabinet'));
  assert.ok(mainJs.includes('nb-shelf-book'));
  assert.ok(mainJs.includes('nb-shelf-slip'));
  assert.ok(mainJs.includes('toggleStickyCapture'));
  assert.ok(mainJs.includes('playNotebookReturnToShelf'));
  assert.ok(mainJs.includes('data-nb-shelf-id='));
  assert.ok(css.includes('.nb-shelf-cabinet'));
  assert.ok(css.includes('.nb-shelf-plank'));
  assert.ok(css.includes('.nb-shelf-wall-pins'));
  assert.ok(css.includes('.nb-shelf-ledge-pins'));
  assert.ok(css.includes('.nb-return-ghost'));
});

test('Pointer-driven 3D notebook page turn computes smooth sheet rotation, intent locks, thresholds, and removes arrow buttons', () => {
  // Cubic-bezier endpoints and monotonic ease
  assert.equal(evalCubicBezier(0.22, 0.8, 0.2, 1, 0), 0);
  assert.equal(evalCubicBezier(0.22, 0.8, 0.2, 1, 1), 1);
  const midEase = evalCubicBezier(0.22, 0.8, 0.2, 1, 0.3);
  assert.ok(midEase > 0.3 && midEase < 1);

  // Intent detection prioritizes vertical scroll on touch and requires clean horizontal motion
  assert.equal(evaluatePageTurnIntent({ dx: 2, dy: 14, pointerType: 'touch' }), 'vertical');
  assert.equal(evaluatePageTurnIntent({ dx: -6, dy: 2, pointerType: 'touch' }), 'pending');
  assert.equal(evaluatePageTurnIntent({ dx: -24, dy: 4, pointerType: 'touch' }), 'next');
  assert.equal(evaluatePageTurnIntent({ dx: 24, dy: 4, pointerType: 'touch' }), 'prev');
  assert.equal(evaluatePageTurnIntent({ dx: -10, dy: 1, pointerType: 'mouse' }), 'next');
  assert.equal(evaluatePageTurnIntent({ dx: 10, dy: 1, pointerType: 'mouse' }), 'prev');

  // Next vs Prev 3D sheet frames mirror symmetrically
  const nextStart = computePageTurnFrame({ dir: 'next', progress: 0 });
  const nextMid = computePageTurnFrame({ dir: 'next', progress: 0.5 });
  const nextEnd = computePageTurnFrame({ dir: 'next', progress: 1 });
  assert.equal(nextStart.angleDeg, 0);
  assert.equal(nextStart.frontVisible, true);
  assert.equal(nextStart.backVisible, false);
  assert.ok(nextMid.angleDeg < -60 && nextMid.liftZPx > 10 && nextMid.frontShade > 0.2);
  assert.equal(nextEnd.angleDeg, -168);
  assert.equal(nextEnd.backVisible, true);
  assert.equal(nextEnd.underShadowOpacity, 0);

  const prevStart = computePageTurnFrame({ dir: 'prev', progress: 0 });
  const prevEnd = computePageTurnFrame({ dir: 'prev', progress: 1 });
  assert.equal(prevStart.angleDeg, -168);
  assert.equal(prevStart.underShadowOpacity, 0);
  assert.equal(prevEnd.angleDeg, 0);
  assert.equal(prevEnd.frontVisible, true);

  // Distance + velocity commit rules
  assert.equal(shouldCommitPageTurn({ progress: 0.2, velocityPxPerMs: 0, dir: 'next' }), false);
  assert.equal(shouldCommitPageTurn({ progress: 0.4, velocityPxPerMs: 0, dir: 'next' }), true);
  assert.equal(shouldCommitPageTurn({ progress: 0.15, velocityPxPerMs: -0.6, dir: 'next' }), true);
  assert.equal(shouldCommitPageTurn({ progress: 0.15, velocityPxPerMs: 0.6, dir: 'prev' }), true);
  assert.equal(shouldCommitPageTurn({ progress: 0.15, velocityPxPerMs: -0.6, dir: 'prev' }), false);

  const mainJs = fs.readFileSync(path.join(process.cwd(), 'src', 'main.js'), 'utf8');
  const css = fs.readFileSync(path.join(process.cwd(), 'src', 'styles', 'glow.css'), 'utf8');

  assert.doesNotMatch(mainJs, /nb-edge-nav|nb-flip-btn/);
  assert.ok(mainJs.includes('pointerdown') && mainJs.includes('pointercancel') && mainJs.includes('lostpointercapture'));
  assert.ok(mainJs.includes('touchmove') && mainJs.includes('hasActiveTextSelection'));
  assert.ok(mainJs.includes('PageDown') && mainJs.includes('PageUp'));
  assert.ok(mainJs.includes('mountLiveNbTurnStage') && mainJs.includes('commitNbTurnToPage'));
  assert.ok(css.includes('button.nb-turn-zone') && css.includes('cursor:grab') && css.includes('cursor:grabbing'));
  assert.ok(css.includes('.nb-stage.is-grabbing textarea') && css.includes('textarea.nb-page-textarea:focus{outline:none;touch-action:auto}'));
  assert.ok(css.includes('touch-action:pan-y') && css.includes('transform-origin:center center'));
  assert.match(css, /\.nb-turn-leaf\.is-live\s+\.nb-leaf-face,\s*\.nb-turn-leaf\.is-live\s+\.nb-open-face\{backface-visibility:visible/);
  const at84 = computePageTurnFrame({ dir: 'next', progress: 0.5 });
  const at110 = computePageTurnFrame({ dir: 'next', progress: 0.65 });
  const at91 = computePageTurnFrame({ dir: 'next', progress: 0.91 });
  const at97 = computePageTurnFrame({ dir: 'next', progress: 0.97 });
  assert.equal(at84.frontVisible, true);
  assert.equal(at110.backVisible, true);
  assert.equal(at91.leafOpacity, 1);
  assert.ok(at97.leafOpacity > 0 && at97.leafOpacity < 1);

  // Flash-free overlay entry, swipeable closed cover, and commit-only new page on swipe past end
  assert.match(css, /\.nb-focus-overlay\.is-entering\{\s*animation:nbOverlayFade/);
  const baseOverlayBlock = css.match(/\.nb-focus-overlay\{[^}]*\}/);
  assert.ok(baseOverlayBlock && !baseOverlayBlock[0].includes('nbOverlayFade'), 'Base .nb-focus-overlay must not replay fade on every render');
  assert.ok(css.includes('.nb-turn-leaf.is-live.is-cover-open .nb-open-face'));
  const closedCoverBlock = css.match(/\.nb-closed-cover\{[^}]*\}/);
  assert.ok(closedCoverBlock && closedCoverBlock[0].includes('touch-action:pan-y'), 'Closed cover must set touch-action:pan-y');
  assert.ok(mainJs.includes('nbOverlayJustOpened'));
  assert.ok(mainJs.includes('mountLiveNbCoverOpenStage'));
  assert.ok(mainJs.includes('buildBlankNbPageSnapshot'));
  assert.ok(mainJs.includes('isNewPage'));
  assert.ok(mainJs.includes('} else if (closedCover) {'));

  // Blank page creation must live inside commitNbTurnToPage, never inside mountLiveNbTurnStage
  const mountMatch = mainJs.match(/function mountLiveNbTurnStage\([\s\S]*?\n\}/);
  assert.ok(mountMatch && !mountMatch[0].includes('db.items.push'), 'mountLiveNbTurnStage must never mutate db.items');
  const commitMatch = mainJs.match(/function commitNbTurnToPage\([\s\S]*?\n\}/);
  assert.ok(commitMatch && commitMatch[0].includes('if (isNewPage)') && commitMatch[0].includes('db.items.push'));
  const animMatch = mainJs.match(/function animateNbTurnSession\([\s\S]*?\n\}/);
  assert.ok(animMatch && animMatch[0].includes('safetyTimer') && animMatch[0].includes('clearTimers'));
  assert.ok(animMatch && animMatch[0].includes('isCoverClose') && animMatch[0].includes('commitNbTurnToCover'));
  assert.ok(mainJs.includes('mountLiveNbCoverCloseStage'));
  assert.ok(mainJs.includes('const canPrevPage = !isCover;'));
});

test('trash helpers: soft delete, restore, 30-day expiry, batching, and precedence', () => {
  const nowMs = Date.parse('2026-12-31T12:00:00.000Z');
  const nowIso = new Date(nowMs).toISOString();
  const fiveDaysAgo = new Date(nowMs - 5 * DAY_MS).toISOString();
  const thirtyOneDaysAgo = new Date(nowMs - 31 * DAY_MS).toISOString();

  // Retention boundary math
  assert.equal(getDaysRemaining(nowIso, nowMs), TRASH_RETENTION_DAYS);
  assert.equal(getDaysRemaining(fiveDaysAgo, nowMs), 25);
  assert.equal(getDaysRemaining(thirtyOneDaysAgo, nowMs), 0);
  assert.equal(isTrashExpired(fiveDaysAgo, nowMs), false);
  assert.equal(isTrashExpired(thirtyOneDaysAgo, nowMs), true);

  // Soft delete & restore clear deletedAt and deletedBatchId cleanly
  const sample = [
    { id: 'nb1', kind: 'Notebook', name: 'Fieldbook', date: '2026-12-01', time: '', note: '', tag: '', unit: 'nb:cocoa:margin:18:ivory', target: 100, value: 1 },
    { id: 'p1', kind: 'Notebook', name: 'Page 1', date: '2026-12-01', time: '', note: 'Hello', tag: '', unit: 'nbp:nb1', target: 100, value: 1 },
    { id: 'bk1', kind: 'Library', name: 'Dune', date: '2026-12-01', time: '', note: '', tag: 'Herbert', unit: '', target: 400, value: 50, rate: 20 },
    { id: 'med1', kind: 'Self care', name: 'Vitamin D', date: '2026-12-01', time: '08:00', note: '', tag: '', unit: 'med:capsule', target: 100, value: 0 },
    { id: 't1', kind: 'Tasks', name: 'Old task', date: '2026-11-01', time: '', note: '', tag: '', unit: '', target: 100, value: 0, deletedAt: thirtyOneDaysAgo },
  ];

  const delRes = softDeleteItemsList(sample, ['nb1', 'p1'], fiveDaysAgo, 'batch_1');
  assert.equal(delRes.changed, 2);
  assert.equal(isDeletedItem(delRes.items[0]), true);
  assert.equal(isActiveItem(delRes.items[0]), false);
  assert.equal(delRes.items[0].deletedBatchId, 'batch_1');

  // Batch matching by deletedBatchId
  const batchIds = collectNotebookBatchIds(delRes.items, delRes.items[0], (x) => (String(x.unit || '').startsWith('nbp:') ? x.unit.slice(4) : ''));
  assert.deepEqual(batchIds.sort(), ['nb1', 'p1']);

  // Restore clears deletedAt + deletedBatchId
  const restRes = restoreItemsList(delRes.items, batchIds, nowIso);
  assert.equal(isActiveItem(restRes.items[0]), true);
  assert.equal(restRes.items[0].deletedAt, undefined);
  assert.equal(restRes.items[0].deletedBatchId, undefined);

  // Auto-purge removes only >= 30d deleted items
  const purged = purgeExpiredTrash(delRes.items, nowMs);
  assert.deepEqual(purged.purged.map((x) => x.id), ['t1']);
  assert.equal(purged.kept.length, 4);

  // Category classification & archived habit summary
  assert.equal(classifyTrashCategory(sample[0]), 'notebooks');
  assert.equal(classifyTrashCategory(sample[2]), 'library');
  assert.equal(classifyTrashCategory(sample[3]), 'wellness');
  assert.equal(classifyTrashCategory(sample[4]), 'planner');
  const summary = buildTrashCountSummary(delRes.items, [{ id: 'h1', name: 'Walk', end: '2026-12-15' }, { id: 'h2', name: 'Read' }]);
  assert.equal(summary.all, 3);
  assert.equal(summary.notebooks, 2);
  assert.equal(summary.planner, 1);
  assert.equal(summary.habits, 1);

  // Cross-device precedence: newer restore beats older delete; newer delete beats older restore
  const localNewerRestore = [{ id: 'x1', kind: 'Tasks', name: 'Call Sam', updatedAt: '2026-12-31T10:00:00.000Z' }];
  const remoteOlderDelete = [{ id: 'x1', kind: 'Tasks', name: 'Call Sam', updatedAt: '2026-12-30T10:00:00.000Z', deletedAt: '2026-12-30T10:00:00.000Z' }];
  const merged1 = mergeItemsWithTrashPrecedence(localNewerRestore, remoteOlderDelete);
  assert.equal(isActiveItem(merged1[0]), true);

  const localOlderRestore = [{ id: 'x1', kind: 'Tasks', name: 'Call Sam', updatedAt: '2026-12-29T10:00:00.000Z' }];
  const remoteNewerDelete = [{ id: 'x1', kind: 'Tasks', name: 'Call Sam', updatedAt: '2026-12-31T10:00:00.000Z', deletedAt: '2026-12-31T10:00:00.000Z' }];
  const merged2 = mergeItemsWithTrashPrecedence(localOlderRestore, remoteNewerDelete);
  assert.equal(isDeletedItem(merged2[0]), true);

  // Tie preserves local soft-delete (e.g. remote table lacks deleted_at column)
  const localTieDel = [{ id: 'x1', kind: 'Tasks', name: 'Call Sam', updatedAt: '2026-12-31T10:00:00.000Z', deletedAt: '2026-12-31T10:00:00.000Z' }];
  const remoteTieActive = [{ id: 'x1', kind: 'Tasks', name: 'Call Sam', updatedAt: '2026-12-31T10:00:00.000Z' }];
  const merged3 = mergeItemsWithTrashPrecedence(localTieDel, remoteTieActive);
  assert.equal(isDeletedItem(merged3[0]), true);

  // Validation backward compatibility & invalid timestamp rejection
  const validState = createDefaultPlannerState();
  validState.items.push(
    { id: 'old1', kind: 'Tasks', name: 'Legacy task', date: '2026-12-20', time: '', checked: false, note: '', tag: '', unit: '', target: 100, value: 0 },
    { id: 'del1', kind: 'Library', name: 'Soft deleted book', date: '2026-12-20', time: '', checked: false, note: '', tag: 'Author', unit: '', target: 300, value: 10, rate: 20, deletedAt: nowIso, deletedBatchId: 'batch_9', updatedAt: nowIso }
  );
  assert.equal(validatePlannerData(validState), true);
  const badState = JSON.parse(JSON.stringify(validState));
  badState.items[1].deletedAt = 'not-a-timestamp';
  assert.equal(validatePlannerData(badState), false);

  // Migration round-trip carries deleted_at <-> deletedAt
  const supaRecords = buildSupabaseRecordsFromState(validState, nowIso);
  assert.equal(supaRecords.tasks[0].deleted_at, null);
  assert.equal(supaRecords.libraryBooks[0].deleted_at, nowIso);
  const rebuilt = buildStateFromSupabaseRows({ tasks: supaRecords.tasks, libraryBooks: supaRecords.libraryBooks }, validState);
  const rebuiltBook = rebuilt.items.find((x) => x.id === 'del1');
  assert.equal(rebuiltBook?.deletedAt, nowIso);
});

test('trash wiring: Undo toast, Trash route, durable offline delete queue, and last-page snapshot', () => {
  const mainJs = fs.readFileSync(path.join(process.cwd(), 'src/main.js'), 'utf8');
  const syncJs = fs.readFileSync(path.join(process.cwd(), 'src/lib/sync.js'), 'utf8');
  assert.ok(mainJs.includes('function showUndoToast('));
  assert.ok(mainJs.includes('function trashPage()'));
  assert.ok(mainJs.includes("case 'Trash':"));
  assert.ok(mainJs.includes('restoreArchivedHabit'));
  assert.ok(mainJs.includes('runTrashAutoPurge'));
  assert.ok(mainJs.includes('Cleared Page 1'));
  assert.ok(syncJs.includes('enqueueRemoteDelete'));
  assert.ok(syncJs.includes('supportsDeletedAtColumn'));
  assert.ok(syncJs.includes("q.op === 'delete'"));
});

test('Library page includes the Notebooks bookshelf while keeping the standalone Notebook page intact', () => {
  const mainJs = fs.readFileSync(path.join(process.cwd(), 'src/main.js'), 'utf8');
  assert.ok(mainJs.includes('let notebookReturnView ='));
  assert.ok(mainJs.includes('function libraryNotebookSection()'));
  assert.ok(mainJs.includes('function openNotebookFromLibrary('));
  assert.ok(mainJs.includes('library-notebook-card'));
  assert.ok(mainJs.includes('nb-library-shelf'));
  assert.match(mainJs, /openNotebookFromLibrary\s*[,:]/);

  const libraryCaseMatch = mainJs.match(/case 'Library':[\s\S]*?return[\s\S]*?;/);
  assert.ok(libraryCaseMatch, 'Expected case Library in router');
  assert.match(mainJs, /case 'Library':[\s\S]{0,400}libraryNotebookSection\(\)/);
  assert.match(mainJs, /case 'Notes':\s*\n\s*case 'Notebook':[\s\S]{0,300}notesPage\(\)/);
  assert.match(mainJs, /view === 'Library'[\s\S]{0,200}notebookReturnView\s*=\s*'Library'/);
  const closeNbMatch = mainJs.match(/function closeNotebook\(\) \{[\s\S]*?\n\}/);
  assert.ok(closeNbMatch && closeNbMatch[0].includes("notebookReturnView === 'Library' ? 'Library' : 'Notes'"));
  assert.ok(mainJs.includes('function isNotebookReaderView('));
  assert.ok(mainJs.includes("if (isNotebookReaderView(view) && activeNotebookId && $('nbReaderWrap')) bindNotebookReaderInteractions();"));
  assert.ok(mainJs.includes('if (!activeNotebookId || !isNotebookReaderView(view)) return;'));
  assert.ok(mainJs.includes('isNotebookReaderView(target) && histNbId'));
  assert.ok(mainJs.includes('rawExisting && isStickyNoteItem(rawExisting)'));
});

test('Journal swaps character limits (4000 short summary, 20000 details) while keeping habit/history on first box', () => {
  const sample = createDefaultPlannerState();
  sample.days['2026-12-31'] = {
    done: {},
    water: 0,
    sleep: null,
    note: 'a'.repeat(5500),
    memory: 'b'.repeat(21500),
    grateful: '',
    mood: null,
    care: [],
  };
  const bundle = buildSupabaseRecordsFromState(sample, '2026-12-31T12:00:00.000Z');
  assert.equal(bundle.dailyEntries[0].note.length, 4000);
  assert.equal(bundle.dailyEntries[0].memory.length, 20000);
  assert.equal(bundle.journalEntries[0].content.length, 4000);
  assert.equal(bundle.journalEntries[0].memory.length, 20000);

  const mainJs = fs.readFileSync(path.join(process.cwd(), 'src/main.js'), 'utf8');
  const journalMatch = mainJs.match(/function journal\(\) \{[\s\S]*?\n\}/);
  assert.ok(journalMatch, 'Expected journal() in src/main.js');
  assert.ok(journalMatch[0].includes('rows="2" maxlength="4000"'));
  assert.ok(journalMatch[0].includes('Short summary'));
  assert.ok(journalMatch[0].includes("area('memory', 'Details', day.memory, 5)"));
  assert.ok(journalMatch[0].includes('maxlength="20000"'));
  assert.ok(mainJs.includes("Boolean(d.note && d.note.trim())"));
  assert.ok(mainJs.includes('read(k).note || read(k).memory'));

  const schemaSql = fs.readFileSync(path.join(process.cwd(), 'supabase/schema.sql'), 'utf8');
  assert.ok(schemaSql.includes('char_length(note) <= 4000'));
  assert.ok(schemaSql.includes('char_length(memory) <= 20000'));
  assert.ok(schemaSql.includes('char_length(content) <= 4000'));
});

test('offlineSession stores only non-secret account metadata and resolves all boot modes safely', () => {
  const map = new Map();
  const memStorage = {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };

  assert.equal(validateOfflineAccount({ id: 'bad id with spaces!' }), null);
  assert.equal(validateOfflineAccount(null), null);

  setGuestModePref(true, memStorage);
  assert.equal(getGuestModePref(memStorage), true);

  const saved = saveLastAccountMeta(
    {
      id: 'user_abc-123',
      email: 'nina@example.com',
      access_token: 'SECRET_SHOULD_NOT_BE_STORED',
      refresh_token: 'REFRESH_SHOULD_NOT_BE_STORED',
      password: 'PASSWORD_SHOULD_NOT_BE_STORED',
      user_metadata: { display_name: 'Nina' },
    },
    '',
    memStorage,
    '2026-12-31T10:00:00.000Z'
  );
  assert.deepEqual(saved, {
    id: 'user_abc-123',
    email: 'nina@example.com',
    displayName: 'Nina',
    savedAt: '2026-12-31T10:00:00.000Z',
  });
  const rawStored = map.get(LAST_ACCOUNT_KEY);
  assert.ok(rawStored && !rawStored.includes('SECRET_SHOULD_NOT_BE_STORED'));
  assert.ok(!rawStored.includes('REFRESH_SHOULD_NOT_BE_STORED'));
  assert.ok(!rawStored.includes('PASSWORD_SHOULD_NOT_BE_STORED'));
  assert.equal(getGuestModePref(memStorage), false, 'Saving real account clears guest preference');
  assert.equal(map.has(GUEST_MODE_KEY), false);

  const loaded = readLastAccountMeta(memStorage);
  assert.deepEqual(loaded, saved);

  // Boot resolution matrix
  assert.equal(
    resolveOfflineBootMode({ online: false, hasSession: false, sessionLookupFailed: false, lastAccount: loaded, guestPref: false, hasRecovery: true }),
    'recovery'
  );
  assert.equal(
    resolveOfflineBootMode({ online: true, hasSession: true, sessionLookupFailed: false, lastAccount: loaded, guestPref: true }),
    'session'
  );
  assert.equal(
    resolveOfflineBootMode({ online: false, hasSession: false, sessionLookupFailed: false, lastAccount: loaded, guestPref: false }),
    'offline-account'
  );
  assert.equal(
    resolveOfflineBootMode({ online: true, hasSession: false, sessionLookupFailed: true, lastAccount: loaded, guestPref: false }),
    'offline-account'
  );
  // Online clean null session (e.g. revoked or signed out) must return to landing instead of auto-opening cached account
  assert.equal(
    resolveOfflineBootMode({ online: true, hasSession: false, sessionLookupFailed: false, lastAccount: loaded, guestPref: false }),
    'landing'
  );
  assert.equal(
    resolveOfflineBootMode({ online: false, hasSession: false, sessionLookupFailed: true, lastAccount: null, guestPref: true }),
    'guest'
  );
  assert.equal(
    resolveOfflineBootMode({ online: false, hasSession: false, sessionLookupFailed: true, lastAccount: null, guestPref: false }),
    'landing'
  );

  clearLastAccountMeta(memStorage);
  assert.equal(readLastAccountMeta(memStorage), null);
});

test('Service worker precaches build assets placeholder with Promise.allSettled and Vite injects dist/assets', () => {
  const sw = fs.readFileSync(path.join(process.cwd(), 'public', 'sw.js'), 'utf8');
  assert.match(sw, /const BUILD_ASSETS = \[\];/);
  assert.match(sw, /\.\.\.BUILD_ASSETS/);
  assert.match(sw, /Promise\.allSettled\(/);
  assert.match(sw, /const copy = resp\.clone\(\);/);

  const viteCfg = fs.readFileSync(path.join(process.cwd(), 'vite.config.js'), 'utf8');
  assert.match(viteCfg, /daynouraSwPrecachePlugin/);
  assert.match(viteCfg, /BUILD_ASSETS/);
  assert.match(viteCfg, /daynoura-shell-v9-/);
});

test('sync.js and main.js wire offline real-account mode with queueOnly writes/deletes and flush-before-pull', () => {
  const syncJs = fs.readFileSync(path.join(process.cwd(), 'src', 'lib', 'sync.js'), 'utf8');
  assert.match(syncJs, /const \{ queueOnly = false \} = options \|\| \{\};/);
  assert.match(syncJs, /if \(queueOnly \|\| !isOnline\(\)\)/);
  assert.match(syncJs, /if \(!queueOnly && isOnline\(\) && supabase && isSupabaseConfigured\)/);

  const mainJs = fs.readFileSync(path.join(process.cwd(), 'src', 'main.js'), 'utf8');
  assert.ok(mainJs.includes('function activeSyncUserId()'));
  assert.ok(mainJs.includes('function queueItemDelete('));
  assert.ok(mainJs.includes('function queueSelfCareDelete('));
  assert.ok(mainJs.includes('async function enterOfflineAccountMode('));
  assert.ok(mainJs.includes('if (!currentUser && !offlineAccount)'));
  assert.ok(mainJs.includes('queueOnly: Boolean(offlineAccount && !currentUser)'));
  assert.ok(mainJs.includes('const pendingBeforePull = await getQueueForScope(scope);'));
  assert.ok(mainJs.includes('resolveOfflineBootMode({'));
  assert.ok(mainJs.includes("clearLastAccountMeta();"));
  assert.ok(mainJs.includes("Sign in to sync"));
  assert.ok(mainJs.includes('if (!guestMode && !offlineAccount)'));
  assert.ok(mainJs.includes('function scheduleOfflineBarAutoHide('));
  assert.ok(!mainJs.includes('Offline mode — showing your saved account'));
  assert.ok(!mainJs.includes('Working offline — showing your last locally saved planner'));

  const html = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8');
  assert.match(html, /id="offlineBar"[\s\S]*class="offline-dot"[\s\S]*<span>Offline<\/span>/);
});
