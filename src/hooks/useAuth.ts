import { useState, useEffect, useCallback, useRef } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase, type ProfileRow } from '../lib/supabase';

export type AppRole = ProfileRow['role'];

/**
 * Sesión de Supabase y el perfil (rol) de la cuenta. Sin perfil activo, la cuenta no tiene acceso.
 *
 * El usuario y su perfil se publican juntos: mientras el perfil carga se queda en "Cargando…",
 * así no aparece "Tu cuenta no tiene acceso" justo después de iniciar sesión. Si la consulta del
 * perfil falla (sin red), se muestra el error con "Reintentar"
 * en lugar de tratar la cuenta como sin rol.
 */
export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const seq = useRef(0);
  const loadedFor = useRef<string | null>(null);

  const apply = useCallback(async (u: User | null, force = false) => {
    const my = ++seq.current;
    if (!u) {
      loadedFor.current = null;
      setUser(null); setProfile(null); setProfileError(null); setLoading(false);
      return;
    }
    // Renovación del token de la misma cuenta: no hace falta volver a cargar el perfil.
    if (!force && loadedFor.current === u.id) { setUser(u); return; }

    setLoading(true);
    let data: ProfileRow | null = null;
    let error: string | null = null;
    // El cliente de Supabase ya reintenta solo las fallas de red (unos 7 s en total).
    try {
      const r = await supabase.from('profiles').select('*').eq('user_id', u.id).maybeSingle();
      if (r.error) error = r.error.message; else data = r.data;
    } catch (e) {
      // Sin red, el cliente lanza en vez de devolver { error }.
      error = e instanceof Error ? e.message : String(e);
    }
    if (my !== seq.current) return; // llegó otro evento mientras tanto
    loadedFor.current = error ? null : u.id;
    setUser(u);
    setProfile(data && data.active ? data : null);
    setProfileError(error);
    setLoading(false);
  }, []);

  useEffect(() => {
    const pending = seq;
    // onAuthStateChange también emite INITIAL_SESSION al suscribirse.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      // Fuera del callback para no bloquear al cliente de auth.
      setTimeout(() => { apply(session?.user ?? null); }, 0);
    });
    return () => { pending.current++; subscription.unsubscribe(); };
  }, [apply]);

  const signOut = async () => {
    // Solo esta computadora: recepción comparte una cuenta en 2 equipos y no debe cerrarse la otra sesión.
    await supabase.auth.signOut({ scope: 'local' });
  };

  const retry = useCallback(() => { apply(user, true); }, [apply, user]);

  return {
    user,
    profile,
    profileError,
    role: profile?.role ?? null,
    loading,
    signOut,
    retry,
    isAuthenticated: !!user,
  };
}
