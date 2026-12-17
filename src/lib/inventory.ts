// Valores del bloque "Ubicación e inventario" de los formularios de laptop.
import { LocationType } from '../types';

export interface InventoryValues {
  locationType: LocationType;
  roomId: string;
  inventoryNumber: string;
  processor: string;
  ram: string;
  storage: string;
  purchaseDate: string;
  warrantyUntil: string;
  notes: string;
}

export const emptyInventory: InventoryValues = {
  locationType: 'calle',
  roomId: '',
  inventoryNumber: '',
  processor: '',
  ram: '',
  storage: '',
  purchaseDate: '',
  warrantyUntil: '',
  notes: ''
};

export const toInventoryPayload = (v: InventoryValues) => ({
  locationType: v.locationType,
  roomId: v.locationType === 'sala' ? v.roomId || null : null,
  inventoryNumber: v.inventoryNumber.trim() || null,
  processor: v.processor.trim() || null,
  ram: v.ram.trim() || null,
  storage: v.storage.trim() || null,
  purchaseDate: v.purchaseDate || null,
  warrantyUntil: v.warrantyUntil || null,
  notes: v.notes.trim() || null
});
