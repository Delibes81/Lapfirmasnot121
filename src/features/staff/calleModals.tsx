import { useMemo, useState } from 'react';
import { Car, Undo2, Laptop as LaptopIcon, Pencil, Trash2, Inbox } from 'lucide-react';
import { useAction, Modal, Btn, Field, inputCls, ErrorNote, fmtDateTime, duration } from '../../lib/ui';
import type { StaffData } from './data';
import type { LaptopRow } from '../../lib/supabase';
import type { LaptopRequest } from '../../types';
import { laptopService } from '../../services/laptopService';
import { requestService } from '../../services/requestService';
import { addPerson } from '../../services/salasService';

const sameName = (a: string, b: string) => a.trim().localeCompare(b.trim(), 'es', { sensitivity: 'base' }) === 0;

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-gray-200 px-3 py-2 text-sm text-gray-700 has-[:checked]:border-notaria-300 has-[:checked]:bg-notaria-50">
      <input type="checkbox" className="h-4 w-4 accent-notaria-600" checked={checked} onChange={e => onChange(e.target.checked)} />{label}
    </label>
  );
}

// ---------- Asignar (o aprobar una solicitud) ----------
export function AsignarCalleModal({ data, laptopId, request, onClose, onSaved }: {
  data: StaffData; laptopId?: string; request?: LaptopRequest; onClose: () => void; onSaved: () => void;
}) {
  const disponibles = data.laptops.filter(l => l.pool === 'calle' && l.condition === 'disponible');
  const [laptop, setLaptop] = useState(laptopId ?? (request && disponibles.some(l => l.id === request.requestedLaptopId) ? request.requestedLaptopId : disponibles[0]?.id ?? ''));
  const row = data.laptops.find(l => l.id === laptop);
  const readerDefault = (id: string) => data.readerOf(id)?.serial_number ?? data.laptops.find(l => l.id === id)?.default_biometric ?? '';
  const [lawyer, setLawyer] = useState(request?.lawyerName ?? '');
  const [intern, setIntern] = useState(request?.applicantName ?? '');
  const [reader, setReader] = useState(laptop ? readerDefault(laptop) : '');
  const [modem, setModem] = useState(false);
  const [cable, setCable] = useState(false);
  const act = useAction(() => { onSaved(); onClose(); });
  const readers = useMemo(() => data.readers.filter(r => r.status !== 'baja').sort((a, b) => a.serial_number.localeCompare(b.serial_number)), [data.readers]);
  const lawyerKnown = !lawyer || data.abogados.some(a => a.name === lawyer);

  const submit = () => {
    if (!laptop) { act.setError('No hay laptops de calle disponibles'); return; }
    if (!lawyer.trim() && !intern.trim()) { act.setError('Indica el abogado, el pasante o ambos'); return; }
    act.run(async () => {
      // Pasante nuevo: se agrega a la lista para la próxima vez.
      const name = intern.trim();
      if (name && !data.pasantes.some(p => sameName(p.name, name))) await addPerson('pasante', name);
      const userName = lawyer.trim() || 'Asignación Temporal';
      if (request) {
        await requestService.approveRequest(request.id, { laptopId: laptop, userName, biometricSerial: reader || undefined, internName: name || null, includesModem: modem, includesModemCable: cable });
      } else {
        await laptopService.assignLaptop(laptop, userName, reader || undefined, name || null, modem, cable);
      }
    });
  };

  return (
    <Modal title={request ? 'Aprobar solicitud' : 'Asignar laptop de calle'} icon={request ? <Inbox className="h-4 w-4" /> : <Car className="h-4 w-4" />} onClose={onClose}
      footer={<><Btn tone="ghost" onClick={onClose}>Cancelar</Btn><Btn busy={act.busy} onClick={submit}>{request ? 'Aprobar y asignar' : 'Asignar laptop'}</Btn></>}>
      {request && (
        <div className="rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
          <p><b>{request.applicantName}</b> pidió <b>{request.requestedLaptopId}</b> para {request.lawyerName}.</p>
          <p className="mt-1 text-xs text-slate-500">Motivo: {request.reason}</p>
          {!disponibles.some(l => l.id === request.requestedLaptopId) && <p className="mt-1 text-xs font-semibold text-amber-700">Esa laptop ya no está disponible: elige otra.</p>}
        </div>
      )}
      {laptopId ? (
        <p className="text-sm text-gray-600">Laptop <b className="text-gray-900">{row?.name ?? laptopId}</b> <span className="font-mono text-xs text-gray-500">{laptopId}</span></p>
      ) : (
        <Field label="Laptop">
          <select className={inputCls} value={laptop} onChange={e => { setLaptop(e.target.value); setReader(readerDefault(e.target.value)); }}>
            {disponibles.length === 0 && <option value="">Sin laptops disponibles</option>}
            {disponibles.map(l => <option key={l.id} value={l.id}>{l.name ? `${l.name} · ` : ''}{l.id} · {l.brand} {l.model}</option>)}
          </select>
        </Field>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Abogado" hint={!lawyerKnown ? 'No está en la lista de abogados; se guarda tal cual.' : 'Opcional si va un pasante.'}>
          <select className={inputCls} value={lawyer} onChange={e => setLawyer(e.target.value)}>
            <option value="">Sin abogado</option>
            {!lawyerKnown && <option value={lawyer}>{lawyer}</option>}
            {data.abogados.map(a => <option key={a.id} value={a.name}>{a.name}</option>)}
          </select>
        </Field>
        <Field label="Pasante" hint="Si es nuevo, se agrega a la lista.">
          <input className={inputCls} list="calle-pasantes" value={intern} onChange={e => setIntern(e.target.value)} placeholder="Ej: Juan Pérez" />
          <datalist id="calle-pasantes">{data.pasantes.map(p => <option key={p.id} value={p.name} />)}</datalist>
        </Field>
      </div>
      <Field label="Lector biométrico">
        <select className={inputCls} value={reader} onChange={e => setReader(e.target.value)}>
          <option value="">Sin lector</option>
          {reader && !readers.some(r => r.serial_number === reader) && <option value={reader}>{reader}</option>}
          {readers.map(r => <option key={r.id} value={r.serial_number}>{r.serial_number}{r.laptop_id === laptop ? ' (el de esta laptop)' : r.laptop_id ? ` (de ${r.laptop_id})` : ''}</option>)}
        </select>
      </Field>
      <Field group label="Se lleva también">
        <div className="grid grid-cols-2 gap-2"><Check label="Módem" checked={modem} onChange={setModem} /><Check label="Cable del módem" checked={cable} onChange={setCable} /></div>
      </Field>
      <ErrorNote error={act.error} />
    </Modal>
  );
}

// ---------- Devolver ----------
export function DevolverCalleModal({ laptop, onClose, onSaved }: { laptop: LaptopRow; onClose: () => void; onSaved: () => void }) {
  const act = useAction(() => { onSaved(); onClose(); });
  const extras = [laptop.includes_modem && 'módem', laptop.includes_modem_cable && 'cable del módem'].filter(Boolean);
  return (
    <Modal title="Registrar devolución" icon={<Undo2 className="h-4 w-4" />} onClose={onClose}
      footer={<><Btn tone="ghost" onClick={onClose}>Cancelar</Btn><Btn tone="success" busy={act.busy} onClick={() => act.run(() => laptopService.returnLaptop(laptop.id))}>Confirmar devolución</Btn></>}>
      <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-700">
        <p className="font-semibold text-gray-900">{laptop.name ?? laptop.id} <span className="font-mono text-xs font-normal text-gray-500">{laptop.id}</span></p>
        {laptop.assigned_user && <p className="mt-1">Abogado: {laptop.assigned_user}</p>}
        {laptop.assigned_intern && <p>Pasante: {laptop.assigned_intern}</p>}
        {laptop.biometric_serial && <p>Lector: <span className="font-mono">{laptop.biometric_serial}</span></p>}
        {laptop.assigned_at && <p className="mt-1 text-xs text-slate-500">Salió {fmtDateTime(laptop.assigned_at)} · hace {duration(laptop.assigned_at)}</p>}
      </div>
      {extras.length > 0 && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">Revisa que regrese también: <b>{extras.join(' y ')}</b>.</p>}
      <ErrorNote error={act.error} />
    </Modal>
  );
}

// ---------- Alta / edición ----------
export function LaptopFormModal({ data, laptop, onClose, onSaved }: { data: StaffData; laptop?: LaptopRow; onClose: () => void; onSaved: () => void }) {
  const [id, setId] = useState('');
  const [name, setName] = useState(laptop?.name ?? '');
  const [brand, setBrand] = useState(laptop?.brand ?? '');
  const [model, setModel] = useState(laptop?.model ?? '');
  const [serial, setSerial] = useState(laptop?.serial_number ?? '');
  const [reader, setReader] = useState(laptop?.default_biometric ?? '');
  const [isPublic, setIsPublic] = useState(laptop?.is_public ?? true);
  const act = useAction(() => { onSaved(); onClose(); });
  const readers = data.readers.filter(r => r.status !== 'baja');

  const submit = () => {
    if (!brand.trim() || !model.trim() || !serial.trim()) { act.setError('Marca, modelo y número de serie son obligatorios'); return; }
    const sn = serial.trim().toUpperCase();
    if (data.laptops.some(l => l.serial_number.toUpperCase() === sn && l.id !== laptop?.id)) { act.setError('Ya hay una laptop con ese número de serie'); return; }
    if (!laptop && id.trim() && data.laptops.some(l => l.id === id.trim().toUpperCase())) { act.setError('Ya existe una laptop con ese ID'); return; }
    const fields = { name: name.trim() || null, brand: brand.trim(), model: model.trim(), serialNumber: sn, isPublic, defaultBiometric: reader || null };
    act.run(() => laptop ? laptopService.updateLaptop(laptop.id, fields) : laptopService.createLaptop({ ...fields, name: fields.name ?? undefined, id: id.trim() || undefined }));
  };

  return (
    <Modal title={laptop ? 'Editar laptop' : 'Agregar laptop'} icon={laptop ? <Pencil className="h-4 w-4" /> : <LaptopIcon className="h-4 w-4" />} onClose={onClose}
      footer={<><Btn tone="ghost" onClick={onClose}>Cancelar</Btn><Btn busy={act.busy} onClick={submit}>{laptop ? 'Guardar cambios' : 'Agregar laptop'}</Btn></>}>
      <div className="grid gap-3 sm:grid-cols-2">
        {laptop
          ? <Field group label="ID del equipo"><p className="rounded-xl bg-gray-50 px-3 py-2 font-mono text-sm text-gray-700">{laptop.id}</p></Field>
          : <Field label="ID del equipo" hint="Si lo dejas vacío se genera uno."><input className={inputCls} value={id} onChange={e => setId(e.target.value)} placeholder="Ej: LT-006" /></Field>}
        <Field label="Nombre"><input className={inputCls} value={name} onChange={e => setName(e.target.value)} placeholder="Ej: C6" /></Field>
        <Field label="Marca"><input className={inputCls} value={brand} onChange={e => setBrand(e.target.value)} placeholder="Ej: Dell, HP, Lenovo" /></Field>
        <Field label="Modelo"><input className={inputCls} value={model} onChange={e => setModel(e.target.value)} placeholder="Ej: Latitude 5520" /></Field>
        <Field label="Número de serie"><input className={inputCls} value={serial} onChange={e => setSerial(e.target.value)} placeholder="Ej: DL5520001" /></Field>
        <Field label="Lector por defecto">
          <select className={inputCls} value={reader} onChange={e => setReader(e.target.value)}>
            <option value="">Sin lector</option>
            {reader && !readers.some(r => r.serial_number === reader) && <option value={reader}>{reader}</option>}
            {readers.map(r => <option key={r.id} value={r.serial_number}>{r.serial_number}</option>)}
          </select>
        </Field>
      </div>
      <Check label="Se muestra en la vista pública" checked={isPublic} onChange={setIsPublic} />
      {!laptop && <p className="text-xs text-gray-500">Entra como laptop de firmas a calle. Para fijarla en una sala usa Salas → Asignar laptop.</p>}
      <ErrorNote error={act.error} />
    </Modal>
  );
}

// ---------- Eliminar ----------
export function EliminarLaptopModal({ laptop, onClose, onSaved }: { laptop: LaptopRow; onClose: () => void; onSaved: () => void }) {
  const act = useAction(() => { onSaved(); onClose(); });
  const enUso = laptop.condition === 'en_calle';
  return (
    <Modal title="Eliminar laptop" icon={<Trash2 className="h-4 w-4" />} onClose={onClose}
      footer={<><Btn tone="ghost" onClick={onClose}>Cancelar</Btn>{!enUso && <Btn tone="danger" busy={act.busy} onClick={() => act.run(() => laptopService.deleteLaptop(laptop.id))}>Eliminar definitivamente</Btn>}</>}>
      <p className="text-sm text-gray-700"><b>{laptop.name ?? laptop.id}</b> <span className="font-mono text-xs text-gray-500">{laptop.id} · SN {laptop.serial_number}</span></p>
      {enUso
        ? <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">Está asignada a <b>{laptop.assigned_user}</b>. Registra la devolución antes de eliminarla.</p>
        : <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">Se borra la laptop <b>y todo su historial de asignaciones</b>. No se puede deshacer.</p>}
      <ErrorNote error={act.error} />
    </Modal>
  );
}

// ---------- Rechazar solicitud ----------
export function RechazarSolicitudModal({ request, onClose, onSaved }: { request: LaptopRequest; onClose: () => void; onSaved: () => void }) {
  const act = useAction(() => { onSaved(); onClose(); });
  return (
    <Modal title="Rechazar solicitud" icon={<Inbox className="h-4 w-4" />} onClose={onClose}
      footer={<><Btn tone="ghost" onClick={onClose}>Cancelar</Btn><Btn tone="danger" busy={act.busy} onClick={() => act.run(() => requestService.rejectRequest(request.id))}>Rechazar</Btn></>}>
      <p className="text-sm text-gray-700">¿Rechazar la solicitud de <b>{request.applicantName}</b> ({request.lawyerName}) para <b>{request.requestedLaptopId}</b>?</p>
      <ErrorNote error={act.error} />
    </Modal>
  );
}
