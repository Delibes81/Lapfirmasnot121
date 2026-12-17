import { supabase } from '../lib/supabase';
import { AppRole } from '../types';

export const roleService = {
  async getMyRole(userId: string): Promise<{ role: AppRole; displayName: string | null } | null> {
    const { data, error } = await supabase
      .from('user_roles')
      .select('role, display_name')
      .eq('user_id', userId)
      .maybeSingle();
    if (error) throw error;
    return data ? { role: data.role, displayName: data.display_name } : null;
  }
};
