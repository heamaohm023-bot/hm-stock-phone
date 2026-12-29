import { createClient, type User } from '@supabase/supabase-js';

export type UserRole = 'admin' | 'staff';

export type AuthResult =
  | { ok: true; user: User; role: UserRole }
  | { ok: false; status: number; error: string };

function getSupabaseServer() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error('Missing Supabase env variables');
  }
  return createClient(url, key);
}

function resolveUserRole(user: User): UserRole {
  // ១. អាទិភាពទី១: ពិនិត្យ app_metadata.role (កំណត់ដោយ Admin តែប៉ុណ្ណោះ — សុវត្ថិភាពបំផុត)
  const appRole = user.app_metadata?.role;
  if (appRole === 'admin' || appRole === 'staff') {
    return appRole;
  }

  // ២. អាទិភាពទី២: ពិនិត្យ ADMIN_EMAILS ក្នុង Environment Variables (ឧ. owner@gmail.com,admin@gmail.com)
  const adminEmailsEnv = process.env.ADMIN_EMAILS || '';
  const adminEmails = adminEmailsEnv
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  if (user.email && adminEmails.includes(user.email.toLowerCase())) {
    return 'admin';
  }

  // ៣. Default: បុគ្គលិកទូទៅ
  return 'staff';
}

/**
 * ផ្ទៀងផ្ទាត់ថាអ្នកប្រើប្រាស់បាន Login (អនុញ្ញាតទាំង admin និង staff)
 */
export async function requireStaffAuth(req: Request): Promise<AuthResult> {
  const authHeader = req.headers.get('authorization') || '';
  if (!authHeader.startsWith('Bearer ')) {
    return {
      ok: false,
      status: 401,
      error: 'Unauthorized: Missing token',
    };
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return {
      ok: false,
      status: 401,
      error: 'Unauthorized: Missing token',
    };
  }

  try {
    const supabase = getSupabaseServer();
    const { data, error } = await supabase.auth.getUser(token);

    if (error || !data?.user) {
      return {
        ok: false,
        status: 401,
        error: `Unauthorized: ${error?.message || 'Invalid or expired token'}`,
      };
    }

    const role = resolveUserRole(data.user);
    return { ok: true, user: data.user, role };
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Authentication error';
    return { ok: false, status: 500, error: message };
  }
}

/**
 * ផ្ទៀងផ្ទាត់ថាជា Admin តែប៉ុណ្ណោះ (ប្រើសម្រាប់សកម្មភាពសំខាន់ៗ)
 */
export async function requireAdminAuth(req: Request): Promise<AuthResult> {
  const auth = await requireStaffAuth(req);
  if (!auth.ok) {
    return auth;
  }

  if (auth.role !== 'admin') {
    return {
      ok: false,
      status: 403,
      error: 'Forbidden: Admin access required',
    };
  }

  return auth;
}