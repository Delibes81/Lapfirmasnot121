import { supabase, MaintenanceCheckRow } from '../lib/supabase';
import { MaintenanceCheck } from '../types';

const mapCheck = (r: MaintenanceCheckRow): MaintenanceCheck => ({
  id: r.id,
  laptopId: r.laptop_id,
  checkDate: r.check_date,
  batteryStatus: r.battery_status,
  usbStatus: r.usb_status,
  notes: r.notes,
  checkedBy: r.checked_by,
  incidentId: r.incident_id,
  createdAt: r.created_at
});

export const maintenanceService = {
  async getSince(fromDate: string): Promise<MaintenanceCheck[]> {
    const { data, error } = await supabase
      .from('maintenance_checks')
      .select('*')
      .gte('check_date', fromDate)
      .order('check_date', { ascending: false });
    if (error) throw error;
    return (data ?? []).map(mapCheck);
  },

  async getForLaptop(laptopId: string): Promise<MaintenanceCheck[]> {
    const { data, error } = await supabase
      .from('maintenance_checks')
      .select('*')
      .eq('laptop_id', laptopId)
      .order('check_date', { ascending: false })
      .limit(12);
    if (error) throw error;
    return (data ?? []).map(mapCheck);
  },

  // Guarda la revisión. Si la batería o el USB fallan, abre una falla en la bitácora
  // para que sistemas decida si la manda al laboratorio (no se manda sola).
  async save(input: {
    laptopId: string;
    checkDate: string;
    batteryStatus: MaintenanceCheck['batteryStatus'];
    usbStatus: MaintenanceCheck['usbStatus'];
    notes?: string;
    checkedBy?: string;
  }): Promise<MaintenanceCheck> {
    let incidentId: string | null = null;
    const problems: string[] = [];
    if (input.batteryStatus === 'falla') problems.push('batería con falla');
    if (input.usbStatus === 'falla') problems.push('puerto USB con falla');

    if (problems.length > 0) {
      const { data: inc, error: iErr } = await supabase
        .from('incidents')
        .insert({
          equipment_type: 'laptop',
          laptop_id: input.laptopId,
          category: input.batteryStatus === 'falla' ? 'bateria' : 'usb',
          severity: 'media',
          description: `Revisión del ${input.checkDate}: ${problems.join(' y ')}.${input.notes ? ' ' + input.notes : ''}`,
          reported_by: input.checkedBy || 'Mantenimiento semanal'
        })
        .select()
        .single();
      if (iErr) throw iErr;
      incidentId = inc.id;
    }

    const { data, error } = await supabase
      .from('maintenance_checks')
      .upsert(
        {
          laptop_id: input.laptopId,
          check_date: input.checkDate,
          battery_status: input.batteryStatus,
          usb_status: input.usbStatus,
          notes: input.notes?.trim() || null,
          checked_by: input.checkedBy || null,
          incident_id: incidentId
        },
        { onConflict: 'laptop_id,check_date' }
      )
      .select()
      .single();
    if (error) throw error;
    return mapCheck(data);
  }
};
