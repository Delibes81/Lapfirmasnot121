// Campos de inventario que comparten "Agregar laptop" y "Editar laptop":
// ubicación (sala o firmas a calle), sala, número de inventario y datos del equipo.
import { useEffect, useState } from 'react';
import { MapPin } from 'lucide-react';
import { LocationType, Room } from '../types';
import { InventoryValues } from '../lib/inventory';
import { roomService } from '../services/roomService';
import { Field, inputClass } from './ui/kit';

export default function InventoryFields({ value, onChange }: { value: InventoryValues; onChange: (v: InventoryValues) => void }) {
  const [rooms, setRooms] = useState<Room[]>([]);
  useEffect(() => {
    roomService.getAll().then(r => setRooms(r.filter(x => x.active))).catch(console.error);
  }, []);
  const set = <K extends keyof InventoryValues>(k: K, v: InventoryValues[K]) => onChange({ ...value, [k]: v });

  return (
    <div className="space-y-4 rounded-xl border border-notaria-100 bg-notaria-50/40 p-4">
      <p className="text-sm font-semibold text-notaria-800 flex items-center gap-1">
        <MapPin className="h-4 w-4" /> Ubicación e inventario
      </p>
      <div className="grid grid-cols-2 gap-2">
        {(['sala', 'calle'] as LocationType[]).map(t => (
          <button
            type="button"
            key={t}
            onClick={() => set('locationType', t)}
            className={`px-3 py-2 rounded-xl text-sm font-medium border ${
              value.locationType === t ? 'bg-notaria-600 text-white border-notaria-600' : 'bg-white text-gray-700 border-gray-300'
            }`}
          >
            {t === 'sala' ? 'Fija en sala' : 'Firmas a calle'}
          </button>
        ))}
      </div>
      {value.locationType === 'sala' && (
        <Field label="Sala" hint="Solo se usa dentro de esta sala. Recepción la entrega y la recibe.">
          <select className={inputClass} value={value.roomId} onChange={e => set('roomId', e.target.value)}>
            <option value="">Elige una sala</option>
            {rooms.map(r => (
              <option key={r.id} value={r.id}>{r.name}</option>
            ))}
          </select>
        </Field>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Field label="No. de inventario">
          <input className={inputClass} value={value.inventoryNumber} onChange={e => set('inventoryNumber', e.target.value)} placeholder="N121-LAP-01" />
        </Field>
        <Field label="Procesador">
          <input className={inputClass} value={value.processor} onChange={e => set('processor', e.target.value)} placeholder="Core i5 11a" />
        </Field>
        <Field label="RAM">
          <input className={inputClass} value={value.ram} onChange={e => set('ram', e.target.value)} placeholder="16 GB" />
        </Field>
        <Field label="Disco">
          <input className={inputClass} value={value.storage} onChange={e => set('storage', e.target.value)} placeholder="512 GB SSD" />
        </Field>
        <Field label="Fecha de compra">
          <input type="date" className={inputClass} value={value.purchaseDate} onChange={e => set('purchaseDate', e.target.value)} />
        </Field>
        <Field label="Garantía hasta">
          <input type="date" className={inputClass} value={value.warrantyUntil} onChange={e => set('warrantyUntil', e.target.value)} />
        </Field>
      </div>
      <Field label="Notas">
        <textarea className={inputClass} rows={2} value={value.notes} onChange={e => set('notes', e.target.value)} />
      </Field>
    </div>
  );
}
