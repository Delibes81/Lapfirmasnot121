import { supabase } from '../lib/supabase';
import type { Lawyer } from '../types';

// El alta y baja de abogados está en salasService (pantalla Personas).
export const lawyerService = {
  /** Nombres de abogados para el formulario de solicitud de la vista pública (no requiere sesión). */
  async getPublicLawyerNames(): Promise<Lawyer[]> {
    const { data, error } = await supabase.from('public_lawyer_names').select('id, name').order('name');
    if (error) throw error;
    return (data ?? []).map(l => ({ id: l.id ?? '', name: l.name ?? '', createdAt: '', updatedAt: '' }));
  },
};
