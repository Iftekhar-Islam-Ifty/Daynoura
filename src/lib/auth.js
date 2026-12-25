// Authentication, profile, export, and account deletion service (Supabase Auth)
// Never logs passwords, tokens, journal content, or sensitive user fields.

import { supabase, isSupabaseConfigured, supabaseUrl } from './supabase.js';
import {
  buildRedirectUrl,
  checkCooldown,
  clearSensitiveUrlState,
  isValidEmail,
  toGenericAuthError,
  validatePassword,
} from './security.js';
import { clearConflictsForScope, clearQueueForScope, deleteLocalState, deleteMeta } from './idb.js';

export function getAuthCapabilities() {
  return {
    emailPassword: isSupabaseConfigured,
    // Prepared placeholders — disabled until email login is verified and providers are configured
    googleLogin: false,
    githubLogin: false,
    passkeys: false,
    mfa: false,
    sessionManagement: false,
  };
}

export async function getCurrentSession() {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data?.session || null;
}

export function subscribeAuthChanges(callback) {
  if (!supabase) return () => {};
  const { data } = supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN') {
      clearSensitiveUrlState();
    }
    callback(event, session);
  });
  return () => data?.subscription?.unsubscribe?.();
}

export async function signUpWithEmail(email, password, displayName = '') {
  if (!supabase) return { ok: false, error: 'Cloud accounts are not configured yet. Add Supabase keys to .env.' };
  const wait = checkCooldown('signup', 4000);
  if (wait) return { ok: false, error: `Please wait ${wait}s before trying again.` };

  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!isValidEmail(cleanEmail)) return { ok: false, error: 'Enter a valid email address.' };
  const pwErr = validatePassword(password);
  if (pwErr) return { ok: false, error: pwErr };

  try {
    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        emailRedirectTo: buildRedirectUrl(),
        // Note: display_name here is purely cosmetic; NEVER used for authorization.
        data: { display_name: String(displayName || '').trim().slice(0, 64) },
      },
    });

    if (error) return { ok: false, error: toGenericAuthError(error, 'signup') };
    const needsVerification = !data?.session;
    return { ok: true, needsVerification, user: data?.user || null };
  } catch {
    return { ok: false, error: 'Could not reach Supabase Auth. Check your connection and try again.' };
  }
}

export async function resendVerificationEmail(email) {
  if (!supabase) return { ok: false, error: 'Cloud accounts are not configured yet.' };
  const wait = checkCooldown('resend', 15000);
  if (wait) return { ok: false, error: `Please wait ${wait}s before resending.` };
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!isValidEmail(cleanEmail)) return { ok: false, error: 'Enter a valid email address.' };

  try {
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: cleanEmail,
      options: { emailRedirectTo: buildRedirectUrl() },
    });
    if (error) return { ok: false, error: 'Could not resend verification email right now.' };
    return { ok: true };
  } catch {
    return { ok: false, error: 'Could not reach Supabase Auth. Check your connection and try again.' };
  }
}

export async function signInWithEmail(email, password) {
  if (!supabase) return { ok: false, error: 'Cloud accounts are not configured yet. Add Supabase keys to .env.' };
  const wait = checkCooldown('login', 2000);
  if (wait) return { ok: false, error: `Please wait ${wait}s before trying again.` };

  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!isValidEmail(cleanEmail) || !password) {
    return { ok: false, error: 'Invalid email or password.' };
  }

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (error || !data?.session) {
      return { ok: false, error: toGenericAuthError(error, 'login') };
    }
    return { ok: true, session: data.session, user: data.user };
  } catch {
    return { ok: false, error: 'Could not reach Supabase Auth. Check your connection and try again.' };
  }
}

export async function signOutAccount() {
  if (!supabase) return { ok: true };
  await supabase.auth.signOut({ scope: 'local' });
  return { ok: true };
}

export async function requestPasswordReset(email) {
  if (!supabase) return { ok: false, error: 'Cloud accounts are not configured yet.' };
  const wait = checkCooldown('reset', 10000);
  if (wait) return { ok: false, error: `Please wait ${wait}s before requesting another link.` };

  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!isValidEmail(cleanEmail)) return { ok: false, error: 'Enter a valid email address.' };

  await supabase.auth.resetPasswordForEmail(cleanEmail, {
    redirectTo: buildRedirectUrl(),
  });
  // Always return a generic message so account existence is never leaked.
  return { ok: true, message: 'If an account matches that email, a password reset link has been sent.' };
}

export async function reauthenticateWithPassword(email, currentPassword) {
  if (!supabase) return { ok: false, error: 'Not connected.' };
  const wait = checkCooldown('reauth', 2000);
  if (wait) return { ok: false, error: `Please wait ${wait}s before trying again.` };
  if (!email || !currentPassword) return { ok: false, error: 'Enter your current password to continue.' };

  const { error } = await supabase.auth.signInWithPassword({
    email: String(email).trim().toLowerCase(),
    password: currentPassword,
  });
  if (error) return { ok: false, error: 'Current password could not be verified.' };
  return { ok: true };
}

export async function updatePassword(newPassword) {
  if (!supabase) return { ok: false, error: 'Not connected.' };
  const pwErr = validatePassword(newPassword);
  if (pwErr) return { ok: false, error: pwErr };

  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) return { ok: false, error: toGenericAuthError(error, 'password') };
  return { ok: true };
}

export async function fetchOwnProfile(userId) {
  if (!supabase || !userId) return null;
  const { data } = await supabase
    .from('profiles')
    .select('id, display_name, avatar_url, timezone, created_at, updated_at')
    .eq('id', userId)
    .maybeSingle();
  return data || null;
}

export async function updateOwnProfile(userId, { displayName, timezone }) {
  if (!supabase || !userId) return { ok: false, error: 'Not connected.' };
  const { error } = await supabase.from('profiles').upsert(
    {
      id: userId,
      display_name: String(displayName || '').trim().slice(0, 64),
      timezone: String(timezone || 'UTC').trim().slice(0, 64),
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' }
  );
  if (error) return { ok: false, error: 'Could not update profile.' };
  return { ok: true };
}

// Export strictly the authenticated user's own planner data from Supabase
export async function exportAccountData(userId, fallbackLocalState) {
  if (!supabase || !userId) {
    return {
      exportedAt: new Date().toISOString(),
      source: 'local',
      data: fallbackLocalState,
    };
  }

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
    supabase.from('profiles').select('id, display_name, timezone, created_at, updated_at').eq('id', userId).maybeSingle(),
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

  return {
    exportedAt: new Date().toISOString(),
    source: 'supabase',
    userId,
    planner: {
      profile: profileRes.data || null,
      settings: settingsRes.data || null,
      habits: habitsRes.data || [],
      habit_logs: habitLogsRes.data || [],
      daily_entries: dailyRes.data || [],
      water_logs: waterRes.data || [],
      sleep_logs: sleepRes.data || [],
      tasks: tasksRes.data || [],
      goals: goalsRes.data || [],
      dreams: dreamsRes.data || [],
      journal_entries: journalRes.data || [],
      library_books: libraryRes.data || [],
      self_care_logs: careRes.data || [],
      planner_items: itemsRes.data || [],
      weekly_reviews: reviewsRes.data || [],
    },
    localSnapshot: fallbackLocalState || null,
  };
}

// Deletes all planner data via RLS-protected RPC and attempts full auth user removal
// through the server-side `delete-account` Edge Function (service_role stays server-side only).
export async function deleteAccountAndData(user) {
  if (!supabase || !user?.id) return { ok: false, error: 'Not connected.' };

  const { error: rpcErr } = await supabase.rpc('delete_my_planner_data');
  if (rpcErr) {
    return { ok: false, error: 'Could not delete planner data. Please try again.' };
  }

  let authUserDeleted = false;
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData?.session?.access_token;
    if (token && supabaseUrl) {
      const resp = await fetch(`${supabaseUrl}/functions/v1/delete-account`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      authUserDeleted = resp.ok;
    }
  } catch {
    authUserDeleted = false;
  }

  const scope = `user:${user.id}`;
  await deleteLocalState(scope);
  await clearQueueForScope(scope);
  await clearConflictsForScope(scope);
  await deleteMeta(`migrated:${user.id}`);
  await deleteMeta(`lastSync:${scope}`);

  await supabase.auth.signOut({ scope: 'local' });

  return {
    ok: true,
    authUserDeleted,
    message: authUserDeleted
      ? 'Your account and all planner data have been permanently deleted.'
      : 'All planner data has been permanently deleted and you have been signed out. Deploy the delete-account Edge Function to also remove the login record automatically.',
  };
}
