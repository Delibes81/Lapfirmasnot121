import { supabase, BiometricDeviceRow, BiometricDeviceUpdate } from '../lib/supabase';
import { BiometricDevice } from '../types';

// Convertir datos de Supabase a tipos de la aplicación
const mapBiometricDeviceFromDB = (dbDevice: BiometricDeviceRow): BiometricDevice => ({
  id: dbDevice.id,
  serialNumber: dbDevice.serial_number,
  laptopId: dbDevice.laptop_id ?? null,
  model: dbDevice.model ?? null,
  status: dbDevice.status ?? 'activo',
  colegioReportedAt: dbDevice.colegio_reported_at ?? null,
  colegioFolio: dbDevice.colegio_folio ?? null,
  retiredAt: dbDevice.retired_at ?? null,
  replacedBy: dbDevice.replaced_by ?? null,
  notes: dbDevice.notes ?? null,
  createdAt: dbDevice.created_at,
  updatedAt: dbDevice.updated_at
});

// Servicios para dispositivos biométricos
export const biometricService = {
  // Obtener todos los dispositivos biométricos
  async getAllBiometricDevices(): Promise<BiometricDevice[]> {
    const { data, error } = await supabase
      .from('biometric_devices')
      .select('*')
      .order('serial_number');

    if (error) {
      console.error('Error fetching biometric devices:', error);
      throw error;
    }

    return (data as BiometricDeviceRow[]).map(mapBiometricDeviceFromDB);
  },

  // Crear nuevo dispositivo biométrico
  async createBiometricDevice(device: { 
    serialNumber: string;
    model?: string | null;
    laptopId?: string | null;
  }): Promise<BiometricDevice> {
    const { data, error } = await supabase
      .from('biometric_devices')
      .insert({
        serial_number: device.serialNumber,
        model: device.model || null,
        laptop_id: device.laptopId || null
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating biometric device:', error);
      throw error;
    }

    return mapBiometricDeviceFromDB(data as BiometricDeviceRow);
  },

  // Actualizar dispositivo biométrico
  async updateBiometricDevice(id: string, updates: Partial<BiometricDevice>): Promise<BiometricDevice> {
    const dbUpdates: BiometricDeviceUpdate = {};
    
    if (updates.serialNumber !== undefined) dbUpdates.serial_number = updates.serialNumber;
    if (updates.model !== undefined) dbUpdates.model = updates.model;
    if (updates.laptopId !== undefined) dbUpdates.laptop_id = updates.laptopId;
    if (updates.notes !== undefined) dbUpdates.notes = updates.notes;

    const { data, error } = await supabase
      .from('biometric_devices')
      .update(dbUpdates)
      .eq('id', id)
      .select();

    if (error) {
      console.error('Error updating biometric device:', error);
      throw error;
    }

    if (!data || data.length === 0) {
      throw new Error(`Biometric device with id ${id} not found`);
    }

    return mapBiometricDeviceFromDB(data[0] as BiometricDeviceRow);
  },

  // Eliminar dispositivo biométrico
  async deleteBiometricDevice(id: string): Promise<void> {
    const { error } = await supabase
      .from('biometric_devices')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting biometric device:', error);
      throw error;
    }
  }
};