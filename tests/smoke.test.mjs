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
  buildStateFromSupabaseRows,
  buildSupabaseRecordsFromState,
  createDefaultPlannerState,
  deduplicateRecords,
  hasMeaningfulPlannerData,
  resolveLastWriteWins,
} from '../src/lib/migration.js';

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
