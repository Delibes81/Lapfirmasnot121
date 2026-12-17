import { supabase, IncidentRow } from '../lib/supabase';
import { Incident, IncidentCategory, Severity } from '../types';

const mapIncident = (r: IncidentRow): Incident => ({
  id: r.id,
  equipmentType: r.equipment_type,
  laptopId: r.laptop_id,
  biometricDeviceId: r.biometric_device_id,
  roomId: r.room_id,
  category: r.category,
  severity: r.severity,
  description: r.description,
  reportedBy: r.reported_by,
  lastUser: r.last_user,
  status: r.status,
  labSentAt: r.lab_sent_at,
  labReturnedAt: r.lab_returned_at,
  labNotes: r.lab_notes,
  resolution: r.resolution,
  resolvedAt: r.resolved_at,
  createdAt: r.created_at,
  updatedAt: r.updated_at
});

export const incidentService = {
  async getAll(): Promise<Incident[]> {
    const { data, error } = await supabase.from('incidents').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    return (data ?? []).map(mapIncident);
  },

  // Cualquiera puede reportar (vista pública, recepción o administrador).
  // No pedimos de vuelta el registro porque el público no tiene permiso de leer la bitácora.
  async report(input: {
    equipmentType: 'laptop' | 'biometrico';
    laptopId?: string | null;
    biometricDeviceId?: string | null;
    category: IncidentCategory;
    severity: Severity;
    description: string;
    reportedBy: string;
  }): Promise<void> {
    const { error } = await supabase.from('incidents').insert({
      equipment_type: input.equipmentType,
      laptop_id: input.laptopId || null,
      biometric_device_id: input.biometricDeviceId || null,
      category: input.category,
      severity: input.severity,
      description: input.description.trim(),
      reported_by: input.reportedBy.trim()
    });
    if (error) throw error;
  },

  async sendToLab(incident: Incident, notes?: string): Promise<void> {
    const { error } = await supabase
      .from('incidents')
      .update({ status: 'en_laboratorio', lab_sent_at: new Date().toISOString(), lab_notes: notes?.trim() || incident.labNotes })
      .eq('id', incident.id);
    if (error) throw error;
    if (incident.laptopId) {
      // Mientras está en el laboratorio no se puede prestar.
      const { error: lErr } = await supabase
        .from('laptops')
        .update({ status: 'mantenimiento', assigned_user: null, assigned_intern: null, biometric_serial: null, assigned_at: null })
        .eq('id', incident.laptopId);
      if (lErr) throw lErr;
    }
  },

  async returnFromLab(incident: Incident, resolution: string): Promise<void> {
    const now = new Date().toISOString();
    const { error } = await supabase
      .from('incidents')
      .update({ status: 'resuelta', lab_returned_at: now, resolved_at: now, resolution: resolution.trim() || 'Regresó del laboratorio' })
      .eq('id', incident.id);
    if (error) throw error;
    if (incident.laptopId) {
      const { error: lErr } = await supabase.from('laptops').update({ status: 'disponible' }).eq('id', incident.laptopId);
      if (lErr) throw lErr;
    }
  },

  async resolve(incident: Incident, resolution: string): Promise<void> {
    const { error } = await supabase
      .from('incidents')
      .update({ status: 'resuelta', resolved_at: new Date().toISOString(), resolution: resolution.trim() || 'Resuelta' })
      .eq('id', incident.id);
    if (error) throw error;
  },

  // Lector: falla → reportado al Colegio (con folio) → dado de baja.
  async reportReaderToColegio(incident: Incident, folio: string): Promise<void> {
    const now = new Date().toISOString();
    const { error } = await supabase.from('incidents').update({ status: 'reportada_colegio' }).eq('id', incident.id);
    if (error) throw error;
    if (incident.biometricDeviceId) {
      const { error: bErr } = await supabase
        .from('biometric_devices')
        .update({ status: 'reportado_colegio', colegio_reported_at: now, colegio_folio: folio.trim() || null })
        .eq('id', incident.biometricDeviceId);
      if (bErr) throw bErr;
    }
  },

  async retireReader(incident: Incident, replacementId?: string | null): Promise<void> {
    const now = new Date().toISOString();
    const { error } = await supabase
      .from('incidents')
      .update({ status: 'baja', resolved_at: now, resolution: replacementId ? 'Lector dado de baja y reemplazado' : 'Lector dado de baja' })
      .eq('id', incident.id);
    if (error) throw error;
    if (!incident.biometricDeviceId) return;

    const { data: old, error: oErr } = await supabase
      .from('biometric_devices')
      .update({ status: 'baja', retired_at: now, replaced_by: replacementId || null })
      .eq('id', incident.biometricDeviceId)
      .select()
      .single();
    if (oErr) throw oErr;

    // El lector nuevo queda ligado a la misma laptop.
    if (replacementId && old?.laptop_id) {
      const { error: nErr } = await supabase
        .from('biometric_devices')
        .update({ laptop_id: old.laptop_id, status: 'activo' })
        .eq('id', replacementId);
      if (nErr) throw nErr;
    }
  }
};
