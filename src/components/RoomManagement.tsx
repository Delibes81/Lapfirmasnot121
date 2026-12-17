// Pestaña "Salas" del administrador: qué laptop y qué lector hay en cada sala,
// cuántas fallas abiertas tiene y quién la trae ahora.
import { useEffect, useState } from 'react';
import { DoorOpen, Fingerprint, Laptop as LaptopIcon, Plus, Pencil, AlertTriangle, Power } from 'lucide-react';
import { BiometricDevice, Incident, Laptop, Room } from '../types';
import { roomService } from '../services/roomService';
import { biometricService } from '../services/biometricService';
import { incidentService } from '../services/incidentService';
import { biometricStatusLabel } from '../lib/labels';
import { Badge, EmptyState, Field, Loading, Modal, Panel, SectionHeader, inputClass, primaryBtn, secondaryBtn } from './ui/kit';
import { errorText } from '../lib/errors';

export default function RoomManagement({ laptops }: { laptops: Laptop[] }) {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [readers, setReaders] = useState<BiometricDevice[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Room | 'new' | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const [r, b, i] = await Promise.all([roomService.getAll(), biometricService.getAllBiometricDevices(), incidentService.getAll()]);
      setRooms(r);
      setReaders(b);
      setIncidents(i);
    } catch (e) {
      alert('No se pudieron cargar las salas: ' + errorText(e));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    load();
  }, []);

  if (loading) return <Loading text="Cargando salas..." />;

  const unassigned = laptops.filter(l => l.locationType === 'sala' && !l.roomId);
  const streetCount = laptops.filter(l => l.locationType === 'calle').length;

  return (
    <div>
      <SectionHeader
        title="Salas"
        subtitle={`${rooms.filter(r => r.active).length} salas activas, ${laptops.filter(l => l.locationType === 'sala').length} laptops de sala y ${streetCount} de firmas a calle`}
        action={
          <button className={primaryBtn} onClick={() => setEditing('new')}>
            <Plus className="h-4 w-4 mr-1" /> Agregar sala
          </button>
        }
      />

      {unassigned.length > 0 && (
        <Panel className="p-4 mb-5 border-amber-200 bg-amber-50/70">
          <p className="text-sm text-amber-800 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            {unassigned.length} laptop(s) marcadas como de sala sin sala elegida: {unassigned.map(l => l.name || l.id).join(', ')}
          </p>
        </Panel>
      )}

      {rooms.length === 0 ? (
        <EmptyState icon={<DoorOpen className="h-7 w-7" />} title="Todavía no hay salas" text="Agrega las salas para ligar cada laptop a la suya." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {rooms.map(room => {
            const roomLaptops = laptops.filter(l => l.roomId === room.id);
            const openIncidents = incidents.filter(
              i => i.status !== 'resuelta' && i.status !== 'baja' && (i.roomId === room.id || roomLaptops.some(l => l.id === i.laptopId))
            ).length;
            return (
              <Panel key={room.id} className={`p-4 ${room.active ? '' : 'opacity-60'}`}>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-9 h-9 rounded-xl bg-notaria-600 text-white flex items-center justify-center">
                      <DoorOpen className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-bold text-gray-900">{room.name}</p>
                      {!room.active && <Badge>Inactiva</Badge>}
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button className="p-1.5 text-gray-500 hover:text-notaria-700" title="Editar sala" onClick={() => setEditing(room)}>
                      <Pencil className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-3 space-y-2">
                  {roomLaptops.length === 0 && <p className="text-sm text-gray-500">Sin laptop asignada</p>}
                  {roomLaptops.map(l => {
                    const reader = readers.find(r => r.laptopId === l.id && r.status !== 'baja');
                    return (
                      <div key={l.id} className="rounded-xl bg-gray-50 p-3 text-sm">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-gray-900 flex items-center gap-1">
                            <LaptopIcon className="h-4 w-4 text-gray-500" />
                            {l.name || l.id}
                          </span>
                          <Badge tone={l.status === 'disponible' ? 'green' : l.status === 'en-uso' ? 'blue' : 'amber'}>
                            {l.status === 'disponible' ? 'En sala' : l.status === 'en-uso' ? 'Prestada' : 'Mantenimiento'}
                          </Badge>
                        </div>
                        <div className="mt-1.5 flex items-center justify-between text-gray-600">
                          <span className="flex items-center gap-1">
                            <Fingerprint className="h-3.5 w-3.5" />
                            {reader ? <span className="font-mono">{reader.serialNumber}</span> : 'Sin lector ligado'}
                          </span>
                          {reader && reader.status !== 'activo' && <Badge tone="red">{biometricStatusLabel[reader.status]}</Badge>}
                        </div>
                        {l.status === 'en-uso' && l.assignedIntern && <p className="mt-1 text-xs text-gray-500">La trae: {l.assignedIntern}</p>}
                      </div>
                    );
                  })}
                </div>

                {openIncidents > 0 && (
                  <p className="mt-3 text-xs font-semibold text-red-600 flex items-center gap-1">
                    <AlertTriangle className="h-3.5 w-3.5" /> {openIncidents} falla(s) sin cerrar
                  </p>
                )}
              </Panel>
            );
          })}
        </div>
      )}

      {editing && (
        <RoomModal
          room={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      )}
    </div>
  );
}

function RoomModal({ room, onClose, onSaved }: { room: Room | null; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(room?.name ?? '');
  const [notes, setNotes] = useState(room?.notes ?? '');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      if (room) await roomService.update(room.id, { name: name.trim(), notes: notes.trim() || null });
      else await roomService.create({ name: name.trim(), notes: notes.trim() || undefined });
      onSaved();
    } catch (e) {
      alert('No se pudo guardar la sala: ' + errorText(e));
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async () => {
    if (!room) return;
    setSaving(true);
    try {
      await roomService.update(room.id, { active: !room.active });
      onSaved();
    } catch (e) {
      alert(errorText(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={room ? `Editar ${room.name}` : 'Agregar sala'} icon={<DoorOpen className="h-5 w-5" />} onClose={onClose}>
      <div className="space-y-4">
        <Field label="Nombre">
          <input className={inputClass} value={name} onChange={e => setName(e.target.value)} placeholder="Sala 12" />
        </Field>
        <Field label="Notas">
          <textarea className={inputClass} rows={2} value={notes} onChange={e => setNotes(e.target.value)} />
        </Field>
        <div className="flex justify-between gap-2 pt-2">
          {room ? (
            <button className={secondaryBtn} onClick={toggleActive} disabled={saving}>
              <Power className="h-4 w-4 mr-1" /> {room.active ? 'Desactivar' : 'Activar'}
            </button>
          ) : (
            <span />
          )}
          <button className={primaryBtn} onClick={save} disabled={saving || !name.trim()}>
            Guardar
          </button>
        </div>
      </div>
    </Modal>
  );
}
