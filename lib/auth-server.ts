import { createClient } from '@supabase/supabase-js';

export async function requireStaffAuth(req: Request) {
  const authHeader = req.headers.get('authorization') || '';
  const token = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : '';

  if (!token) {
    return { ok: false as const, status: 401, error: 'Unauthorized: Missing token' };
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return { ok: false as const, status: 500, error: 'Missing Supabase auth env' };
  }

  const authClient = createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  const { data, error } = await authClient.auth.getUser(token);

  if (error || !data.user) {
    return { ok: false as const, status: 401, error: 'Unauthorized: Invalid session' };
  }

  return { ok: true as const, user: data.user };
}
