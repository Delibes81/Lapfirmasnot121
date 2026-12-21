import { useState, useEffect, useCallback } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase, type ProfileRow } from '../lib/supabase';

export type AppRole = ProfileRow['role'];

/** Sesión de Supabase y el perfil (rol) de la cuenta. Sin perfil activo, la cuenta no tiene acceso. */
export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async (u: User | null) => {
    if (!u) { setProfile(null); return; }
    const { data } = await supabase.from('profiles').select('*').eq('user_id', u.id).maybeSingle();
    setProfile(data && data.active ? data : null);
  }, []);

  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!alive) return;
      setUser(session?.user ?? null);
      await loadProfile(session?.user ?? null);
      if (alive) setLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      // Fuera del callback para no bloquear al cliente de auth.
      setTimeout(() => { loadProfile(session?.user ?? null).finally(() => setLoading(false)); }, 0);
    });
    return () => { alive = false; subscription.unsubscribe(); };
  }, [loadProfile]);

  const signOut = async () => {
    // Solo esta computadora: recepción comparte una cuenta en 2 equipos y no debe cerrarse la otra sesión.
    await supabase.auth.signOut({ scope: 'local' });
  };

  return {
    user,
    profile,
    role: profile?.role ?? null,
    loading,
    signOut,
    isAuthenticated: !!user,
  };
}
