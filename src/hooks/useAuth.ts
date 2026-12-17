import { useState, useEffect } from 'react';
import { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { roleService } from '../services/roleService';
import { AppRole } from '../types';

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<AppRole | null>(null);
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const applyUser = async (nextUser: User | null) => {
      setUser(nextUser);
      if (!nextUser) {
        setRole(null);
        setDisplayName(null);
        return;
      }
      try {
        const r = await roleService.getMyRole(nextUser.id);
        if (!cancelled) {
          setRole(r?.role ?? null);
          setDisplayName(r?.displayName ?? nextUser.email ?? null);
        }
      } catch (error) {
        console.error('Error obteniendo el rol del usuario:', error);
        if (!cancelled) setRole(null);
      }
    };

    supabase.auth.getSession()
      .then(({ data: { session } }) => applyUser(session?.user ?? null))
      .catch((error) => console.error('Error getting initial session:', error))
      .finally(() => !cancelled && setLoading(false));

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      applyUser(session?.user ?? null).finally(() => !cancelled && setLoading(false));
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);

  const signOut = async () => {
    try {
      await supabase.auth.signOut();
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  return {
    user,
    role,
    displayName,
    loading,
    signOut,
    isAuthenticated: !!user,
    isAdmin: role === 'admin',
    isReception: role === 'recepcion'
  };
}
