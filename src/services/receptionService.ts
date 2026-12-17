import { supabase } from '../lib/supabase';
import { BorrowerRole, SigningType } from '../types';

// Recepción no escribe directo en las tablas: usa dos funciones de la base de datos
// que revisan el rol y que la laptop sea de sala.
export const receptionService = {
  // Se presta a quien le toque la sala. Si es abogado, él mismo queda como responsable.
  async handOut(
    laptopId: string,
    borrower: string,
    borrowerRole: BorrowerRole,
    lawyer: string,
    signingType: Exclude<SigningType, 'firma_calle'>
  ) {
    const { error } = await supabase.rpc('reception_hand_out', {
      p_laptop_id: laptopId,
      p_borrower: borrower,
      p_borrower_role: borrowerRole,
      p_lawyer: borrowerRole === 'abogado' ? borrower : lawyer,
      p_signing_type: signingType
    });
    if (error) throw error;
  },

  async receive(laptopId: string) {
    const { error } = await supabase.rpc('reception_return', { p_laptop_id: laptopId });
    if (error) throw error;
  }
};
