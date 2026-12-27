'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { User } from '@supabase/supabase-js';

export type UserRole = 'admin' | 'staff';

const ADMIN_EMAILS = ['admin@hmphoneshop.com'];

export function useAuthRole() {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<UserRole>('staff');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    function resolveRole(u: User | null): UserRole {
      if (!u) return 'staff';
      if (u.app_metadata?.role === 'admin') return 'admin';
      if (u.email && ADMIN_EMAILS.includes(u.email.toLowerCase())) {
        return 'admin';
      }
      return 'staff';
    }

    async function load() {
      const { data } = await supabase.auth.getUser();
      if (!mounted) return;
      const currentUser = data.user ?? null;
      setUser(currentUser);
      setRole(resolveRole(currentUser));
      setLoading(false);
    }

    load();

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      setRole(resolveRole(currentUser));
      setLoading(false);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  return {
    user,
    role,
    isAdmin: role === 'admin',
    loading,
  };
}