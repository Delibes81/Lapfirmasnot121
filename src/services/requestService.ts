import { supabase, type LaptopRequestRow } from '../lib/supabase';
import { LaptopRequest } from '../types';

const ok = <T>({ data, error }: { data: T | null; error: unknown }): T => {
  if (error) throw error;
  return data as T;
};

const mapRequestFromDB = (r: LaptopRequestRow): LaptopRequest => ({
  id: r.id,
  applicantName: r.applicant_name,
  lawyerName: r.lawyer_name,
  reason: r.reason,
  requestedLaptopId: r.requested_laptop_id,
  status: r.status as LaptopRequest['status'],
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

export const requestService = {
  async getPendingRequests(): Promise<LaptopRequest[]> {
    const data = await supabase.from('laptop_requests').select('*').eq('status', 'pendiente')
      .order('created_at', { ascending: false }).then(ok);
    return data.map(mapRequestFromDB);
  },

  /** Desde la vista pública: sin sesión solo se puede crear (no leer) la solicitud. */
  async createRequest(requestData: Omit<LaptopRequest, 'id' | 'status' | 'createdAt' | 'updatedAt'>): Promise<void> {
    await supabase.from('laptop_requests').insert({
      applicant_name: requestData.applicantName,
      lawyer_name: requestData.lawyerName,
      reason: requestData.reason,
      requested_laptop_id: requestData.requestedLaptopId,
      status: 'pendiente',
    }).then(ok);
  },

  async rejectRequest(id: string): Promise<void> {
    const data = await supabase.from('laptop_requests').update({ status: 'rechazada' }).eq('id', id).eq('status', 'pendiente').select().then(ok);
    if (!data.length) throw new Error('La solicitud ya no está pendiente');
  },

  /** Aprueba y asigna la laptop en una sola transacción. */
  async approveRequest(id: string, a: { laptopId: string; userName: string; biometricSerial?: string; internName?: string | null; includesModem?: boolean; includesModemCable?: boolean }): Promise<void> {
    await supabase.rpc('approve_laptop_request', {
      p_request: id, p_laptop: a.laptopId, p_user_name: a.userName, p_intern: a.internName || undefined,
      p_biometric_serial: a.biometricSerial || undefined, p_modem: !!a.includesModem, p_modem_cable: !!a.includesModemCable,
    }).then(ok);
  },
};
