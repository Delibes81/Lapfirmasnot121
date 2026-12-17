import { supabase } from '../lib/supabase';
import { SigningType } from '../types';

// Recepción no escribe directo en las tablas: usa dos funciones de la base de datos
// que revisan el rol y que la laptop sea de sala.
export const receptionService = {
  async handOut(laptopId: string, pasante: string, lawyer: string, signingType: Exclude<SigningType, 'firma_calle'>) {
    const { error } = await supabase.rpc('reception_hand_out', {
      p_laptop_id: laptopId,
      p_pasante: pasante,
      p_lawyer: lawyer,
      p_signing_type: signingType
    });
    if (error) throw error;
  },

  async receive(laptopId: string) {
    const { error } = await supabase.rpc('reception_return', { p_laptop_id: laptopId });
    if (error) throw error;
  }
};
