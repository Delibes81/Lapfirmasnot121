import { useMemo, useState } from 'react';
import { AlertTriangle, ConciergeBell, FileText, Fingerprint, FlaskConical, ShieldCheck, Lock, ArrowRightLeft, PackageCheck, Undo2 } from 'lucide-react';
import { Modal, Btn, Field, inputCls, Segmented, ErrorNote, errorText, incidentCategories, fmtTime, duration,
  localISODate, type BorrowerKind, type SignatureType, borrowerMeta } from '../../lib/ui';
import * as api from '../../services/salasService';
import type { StaffData, RoomView } from './data';
import type { BiometricDeviceRow, LabVisitRow, RoomLoanRow } from '../../lib/supabase';

/** Ejecuta una acción con estado de "guardando" y error; cierra al terminar bien. */
function useAction(onDone: () => void) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true); setError(null);
    try { await fn(); onDone(); } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };
  return { busy, error, setError, run };
}

// ---------- Reportar falla ----------
export function ReportarFallaModal({ data, admin, initialLaptop, initialDevice, onClose, onSaved }: {
  data: StaffData; admin: boolean; initialLaptop?: string; initialDevice?: string; onClose: () => void; onSaved: () => void;
}) {
  // Recepción solo ve (por permisos) las laptops de sala; Sistemas ve todas.
  const options = useMemo(() => data.laptops
    .filter(l => admin || l.pool === 'sala')
    .map(l => ({ id: l.id, label: data.laptopLabel(l.id) + (l.pool === 'calle' ? ' (firmas a calle)' : '') }))
    .sort((a, b) => a.label.localeCompare(b.label, 'es', { numeric: true })), [data, admin]);
  const [laptop, setLaptop] = useState(initialLaptop ?? (initialDevice ? data.readers.find(r => r.id === initialDevice)?.laptop_id ?? '' : options[0]?.id ?? ''));
  const [what, setWhat] = useState<'laptop' | 'lector'>(initialDevice ? 'lector' : 'laptop');
  const reader = laptop ? data.readerOf(laptop) : undefined;
  const device = initialDevice && !laptop ? initialDevice : what === 'lector' ? reader?.id : undefined;
  const [category, setCategory] = useState(initialDevice ? 'lector_no_captura' : 'usb');
  const [description, setDescription] = useState('');
  const [blocks, setBlocks] = useState(false);
  const act = useAction(() => { onSaved(); onClose(); });

  const submit = () => {
    if (!description.trim()) { act.setError('Describe la falla'); return; }
    if (what === 'lector' && !device) { act.setError('Esa laptop no tiene lector ligado'); return; }
    act.run(() => api.reportIncident({ laptop: laptop || null, device: device ?? null, category, description, blocksUse: blocks }));
  };

  return (
    <Modal title="Reportar falla" icon={<AlertTriangle className="h-4 w-4" />} onClose={onClose}
      footer={<><Btn tone="ghost" onClick={onClose}>Cancelar</Btn><Btn tone="danger" busy={act.busy} onClick={submit}>Registrar falla</Btn></>}>
      {!(initialDevice && !laptop) && (
        <Field label={admin ? 'Laptop' : 'Sala'}>
          <select className={inputCls} value={laptop} onChange={e => setLaptop(e.target.value)}>
            {options.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}
          </select>
        </Field>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Field group label="¿Qué falla?">
          <Segmented value={what} onChange={v => { setWhat(v); setCategory(v === 'lector' ? 'lector_no_captura' : 'usb'); }}
            options={[{ value: 'laptop', label: 'Laptop' }, { value: 'lector', label: 'Lector', disabled: !reader && !initialDevice }]} />
        </Field>
        <Field label="Tipo de falla">
          <select className={inputCls} value={category} onChange={e => setCategory(e.target.value)}>
            {incidentCategories.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
        </Field>
      </div>
      {what === 'lector' && reader && <p className="text-xs text-gray-500">Lector <b className="font-mono">{reader.serial_number}</b></p>}
      <Field label="Descripción"><textarea rows={3} className={inputCls} value={description} onChange={e => setDescription(e.target.value)} placeholder="Qué pasa, desde cuándo, qué se intentó…" /></Field>
      <Field group label="¿Se puede seguir usando?">
        <Segmented value={blocks ? 'no' : 'si'} onChange={v => setBlocks(v === 'no')}
          options={[{ value: 'si', label: 'Sí, con limitaciones' }, { value: 'no', label: what === 'lector' ? 'No, el lector no sirve' : 'No, retirarla' }]} />
      </Field>
      {blocks && <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
        {what === 'lector'
          ? <>El lector pasa a <b>Con falla</b>: la laptop solo se podrá entregar para fe de hechos.</>
          : <>La laptop pasa a <b>Con falla</b> y deja de estar disponible en recepción (si está prestada, al recibirla).</>}
      </p>}
      {!admin && <p className="flex items-center gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-700"><Lock className="h-4 w-4" />Recepción solo ve y reporta las laptops de las 8 salas y sus lectores.</p>}
      <ErrorNote error={act.error} />
    </Modal>
  );
}

// ---------- Entregar laptop de sala ----------
export function EntregarModal({ data, initialRoom, onClose, onSaved }: { data: StaffData; initialRoom?: string; onClose: () => void; onSaved: () => void }) {
  const deliverable = data.roomViews.filter(v => v.laptop && v.laptop.condition === 'disponible');
  const [roomId, setRoomId] = useState(initialRoom && deliverable.some(v => v.room.id === initialRoom) ? initialRoom : deliverable[0]?.room.id ?? '');
  const view = deliverable.find(v => v.room.id === roomId);
  const readerOk = view?.reader?.status === 'activo';
  const [kind, setKind] = useState<BorrowerKind>('pasante');
  const [person, setPerson] = useState('');
  const [signature, setSignature] = useState<SignatureType>('biometrico_ine');
  const [notes, setNotes] = useState('');
  const act = useAction(() => { onSaved(); onClose(); });
  const people = kind === 'pasante' ? data.pasantes : kind === 'asistente' ? data.asistentes.filter(a => a.active) : data.abogados;
  const effectiveSignature: SignatureType = readerOk ? signature : 'fe_hechos';

  const submit = () => {
    if (!view) { act.setError('Elige una sala con laptop disponible'); return; }
    if (!person) { act.setError(`Elige al ${borrowerMeta[kind].label.toLowerCase()}`); return; }
    act.run(() => api.deliverRoomLaptop(view.room.id, kind, person, effectiveSignature, notes));
  };

  return (
    <Modal title="Entregar laptop de sala" icon={<ConciergeBell className="h-4 w-4" />} onClose={onClose}
      footer={<><Btn tone="ghost" onClick={onClose}>Cancelar</Btn><Btn busy={act.busy} onClick={submit} disabled={!view}>Registrar entrega</Btn></>}>
      {deliverable.length === 0 ? <p className="rounded-xl bg-gray-50 p-3 text-sm text-gray-600">No hay salas con laptop disponible en este momento.</p> : (<>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Sala">
            <select className={inputCls} value={roomId} onChange={e => setRoomId(e.target.value)}>
              {deliverable.map(v => <option key={v.room.id} value={v.room.id}>{v.room.name}</option>)}
            </select>
          </Field>
          <Field group label="Laptop de la sala (fija)">
            <div className={`${inputCls} bg-gray-50`}>{view?.laptop?.id} {view?.reader ? <span className={readerOk ? 'text-emerald-700' : 'text-amber-700'}>· lector {view.reader.serial_number} {readerOk ? '✓' : '✗'}</span> : <span className="text-gray-400">· sin lector</span>}</div>
          </Field>
        </div>
        <Field group label="¿A quién le toca la sala?">
          <Segmented value={kind} onChange={v => { setKind(v); setPerson(''); }}
            options={[{ value: 'pasante', label: 'Pasante' }, { value: 'asistente', label: 'Asistente' }, { value: 'abogado', label: 'Abogado' }]} />
        </Field>
        <Field label="Nombre" hint={kind === 'pasante' && data.pasantes.length === 0 ? 'No hay pasantes capturados; pídele a Sistemas que los dé de alta.' : undefined}>
          <select className={inputCls} value={person} onChange={e => setPerson(e.target.value)}>
            <option value="">Elegir…</option>
            {people.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </Field>
        <Field group label="Tipo de firma">
          <div className="grid grid-cols-2 gap-2">
            {([['biometrico_ine', 'Biométricos con INE', readerOk ? 'Usa el lector de la sala' : 'Sin lector activo: no disponible', <Fingerprint key="f" className="mb-1 h-5 w-5" />],
               ['fe_hechos', 'Fe de hechos', 'Sin lector', <FileText key="t" className="mb-1 h-5 w-5" />]] as const).map(([v, t, s, icon]) => {
              const disabled = v === 'biometrico_ine' && !readerOk;
              const on = effectiveSignature === v;
              return (
                <button key={v} type="button" disabled={disabled} onClick={() => setSignature(v)}
                  className={`rounded-xl p-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${on ? 'border-2 border-notaria-600 bg-notaria-50 text-notaria-700' : 'border border-gray-200 text-gray-500 hover:bg-gray-50'}`}>
                  {icon}<p className="text-sm font-bold text-gray-900">{t}</p><p className="text-[11px] text-gray-500">{s}</p>
                </button>
              );
            })}
          </div>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field group label="Hora de entrega"><div className={`${inputCls} bg-gray-50`}>Al registrar ({fmtTime(new Date().toISOString())})</div></Field>
          <Field group label="Hora de regreso"><div className={`${inputCls} bg-gray-50 text-gray-400`}>Se registra al recibir</div></Field>
        </div>
        <Field label="Notas (opcional)"><input className={inputCls} value={notes} onChange={e => setNotes(e.target.value)} /></Field>
      </>)}
      <ErrorNote error={act.error} />
    </Modal>
  );
}

// ---------- Recibir ----------
export function RecibirModal({ loan, roomName, onClose, onSaved }: { loan: RoomLoanRow; roomName: string | null; onClose: () => void; onSaved: () => void }) {
  const [notes, setNotes] = useState('');
  const act = useAction(() => { onSaved(); onClose(); });
  return (
    <Modal title="Recibir laptop" icon={<PackageCheck className="h-4 w-4" />} onClose={onClose}
      footer={<><Btn tone="ghost" onClick={onClose}>Cancelar</Btn><Btn tone="success" busy={act.busy} onClick={() => act.run(() => api.receiveRoomLaptop(loan.id, notes))}>Registrar regreso</Btn></>}>
      <div className="rounded-xl bg-gray-50 p-3 text-sm"><b>{loan.laptop_id}</b> · {roomName} · {loan.borrower_name}<br />
        <span className="text-gray-500">Entregada a las {fmtTime(loan.delivered_at)} · lleva {duration(loan.delivered_at)}</span></div>
      <Field label="Observaciones al recibir (opcional)" hint="Si viene con un problema, además repórtalo con “Reportar falla”.">
        <input className={inputCls} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Ej. regresó sin cargador" />
      </Field>
      <ErrorNote error={act.error} />
    </Modal>
  );
}

// ---------- Laboratorio ----------
export function LaboratorioModal({ data, laptopId, maintenanceId, onClose, onSaved }: {
  data: StaffData; laptopId: string; maintenanceId?: number; onClose: () => void; onSaved: () => void;
}) {
  const laptop = data.laptops.find(l => l.id === laptopId);
  const room = data.roomOf(laptopId);
  const openInc = data.openIncidents.filter(i => i.laptop_id === laptopId && !i.device_id);
  const reader = data.readerOf(laptopId);
  const [reason, setReason] = useState(openInc[0]?.description ?? '');
  const [provider, setProvider] = useState('');
  const [expected, setExpected] = useState('');
  const [readerKept, setReaderKept] = useState(false);
  const act = useAction(() => { onSaved(); onClose(); });
  return (
    <Modal title="Enviar a laboratorio" icon={<FlaskConical className="h-4 w-4" />} onClose={onClose}
      footer={<><Btn tone="ghost" onClick={onClose}>{room ? 'Mantener en sala' : 'Cancelar'}</Btn>
        <Btn tone="violet" busy={act.busy} onClick={() => reason.trim() ? act.run(() => api.sendToLab({ laptop: laptopId, reason, provider, expectedBack: expected, readerKept, maintenance: maintenanceId, incident: openInc[0]?.id })) : act.setError('Escribe el motivo')}>Confirmar envío</Btn></>}>
      <div className="rounded-xl bg-gray-50 p-3 text-sm"><b>{laptopId}</b>{room && <> · {room.name}</>} · {laptop?.brand} {laptop?.model}{openInc.length > 0 && <> · {openInc.length} falla(s) abierta(s)</>}</div>
      <Field label="Motivo"><textarea rows={2} className={inputCls} value={reason} onChange={e => setReason(e.target.value)} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Laboratorio / proveedor"><input className={inputCls} value={provider} onChange={e => setProvider(e.target.value)} /></Field>
        <Field label="Fecha estimada de regreso"><input type="date" className={inputCls} value={expected} min={localISODate()} onChange={e => setExpected(e.target.value)} /></Field>
      </div>
      {reader && (
        <Field group label={`Lector ligado (${reader.serial_number})`}>
          <Segmented value={readerKept ? 'si' : 'no'} onChange={v => setReaderKept(v === 'si')}
            options={[{ value: 'no', label: 'Se queda en bodega' }, { value: 'si', label: 'Viaja con la laptop' }]} />
        </Field>
      )}
      {room && <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800"><b>{room.name} se quedará sin laptop</b> hasta que se registre el regreso. No se asigna una laptop temporal y recepción no podrá entregar en esa sala.</p>}
      <p className="flex items-center gap-2 rounded-xl bg-violet-50 p-3 text-xs text-violet-800"><ShieldCheck className="h-4 w-4" />Solo un administrador de sistemas puede confirmar el envío.</p>
      <ErrorNote error={act.error} />
    </Modal>
  );
}

export function RegresoLabModal({ visit, roomName, onClose, onSaved }: { visit: LabVisitRow; roomName?: string | null; onClose: () => void; onSaved: () => void }) {
  const [result, setResult] = useState('');
  const [fixed, setFixed] = useState(true);
  const act = useAction(() => { onSaved(); onClose(); });
  return (
    <Modal title="Registrar regreso de laboratorio" icon={<Undo2 className="h-4 w-4" />} onClose={onClose}
      footer={<><Btn tone="ghost" onClick={onClose}>Cancelar</Btn><Btn tone="violet" busy={act.busy} onClick={() => act.run(() => api.returnFromLab(visit.id, result, fixed))}>Registrar regreso</Btn></>}>
      <div className="rounded-xl bg-gray-50 p-3 text-sm"><b>{visit.laptop_id}</b>{roomName && <> · {roomName}</>} · enviada por: {visit.reason}{visit.provider && <> · {visit.provider}</>}</div>
      <Field label="¿Qué le hicieron?"><textarea rows={2} className={inputCls} value={result} onChange={e => setResult(e.target.value)} /></Field>
      <Field group label="¿Quedó lista?">
        <Segmented value={fixed ? 'si' : 'no'} onChange={v => setFixed(v === 'si')}
          options={[{ value: 'si', label: 'Sí, vuelve disponible' }, { value: 'no', label: 'No, sigue con falla' }]} />
      </Field>
      <ErrorNote error={act.error} />
    </Modal>
  );
}

// ---------- Lectores ----------
export function ColegioModal({ reader, laptopLabel, onClose, onSaved }: { reader: BiometricDeviceRow; laptopLabel: string; onClose: () => void; onSaved: () => void }) {
  const [date, setDate] = useState(localISODate());
  const [folioC, setFolioC] = useState('');
  const [notes, setNotes] = useState('');
  const act = useAction(() => { onSaved(); onClose(); });
  return (
    <Modal title="Reportar lector al Colegio de Notarios" icon={<FileText className="h-4 w-4" />} onClose={onClose}
      footer={<><Btn tone="ghost" onClick={onClose}>Cancelar</Btn><Btn busy={act.busy} onClick={() => act.run(() => api.reportReaderToColegio(reader.id, date, folioC, notes))}>Guardar reporte</Btn></>}>
      <div className="rounded-xl bg-gray-50 p-3 text-sm"><b className="font-mono">{reader.serial_number}</b> · {laptopLabel}</div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Fecha del reporte"><input type="date" className={inputCls} value={date} max={localISODate()} onChange={e => setDate(e.target.value)} /></Field>
        <Field label="Folio del Colegio"><input className={inputCls} value={folioC} onChange={e => setFolioC(e.target.value)} placeholder="CNCDMX-2026-…" /></Field>
      </div>
      <Field label="Observaciones"><textarea rows={2} className={inputCls} value={notes} onChange={e => setNotes(e.target.value)} /></Field>
      <ErrorNote error={act.error} />
    </Modal>
  );
}

export function InstalarLectorModal({ data, laptopId, deviceId, onClose, onSaved }: {
  data: StaffData; laptopId?: string; deviceId?: string; onClose: () => void; onSaved: () => void;
}) {
  const free = data.readers.filter(r => !r.laptop_id && r.status !== 'baja');
  const [laptop, setLaptop] = useState(laptopId ?? '');
  const [device, setDevice] = useState(deviceId ?? free[0]?.id ?? '');
  const [serial, setSerial] = useState('');
  const current = laptop ? data.readerOf(laptop) : undefined;
  const act = useAction(() => { onSaved(); onClose(); });
  const submit = () => act.run(async () => {
    let id = device;
    if (device === '__nuevo') {
      if (!serial.trim()) throw new Error('Escribe la serie del lector nuevo');
      id = (await api.createReader(serial)).id;
    }
    if (!laptop) throw new Error('Elige la laptop');
    if (!id) throw new Error('Elige el lector');
    await api.installReader(laptop, id);
  });
  return (
    <Modal title="Ligar lector a laptop" icon={<Fingerprint className="h-4 w-4" />} onClose={onClose}
      footer={<><Btn tone="ghost" onClick={onClose}>Cancelar</Btn><Btn busy={act.busy} onClick={submit}>Ligar lector</Btn></>}>
      <Field label="Laptop">
        <select className={inputCls} value={laptop} onChange={e => setLaptop(e.target.value)} disabled={!!laptopId}>
          <option value="">Elegir…</option>
          {data.laptops.map(l => <option key={l.id} value={l.id}>{data.laptopLabel(l.id)}</option>)}
        </select>
      </Field>
      <Field label="Lector">
        <select className={inputCls} value={device} onChange={e => setDevice(e.target.value)} disabled={!!deviceId}>
          {deviceId && <option value={deviceId}>{data.readers.find(r => r.id === deviceId)?.serial_number}</option>}
          {!deviceId && free.map(r => <option key={r.id} value={r.id}>{r.serial_number} (sin laptop)</option>)}
          {!deviceId && <option value="__nuevo">+ Registrar uno nuevo…</option>}
        </select>
      </Field>
      {device === '__nuevo' && <Field label="Serie del lector nuevo"><input className={inputCls} value={serial} onChange={e => setSerial(e.target.value)} /></Field>}
      {current && <p className="rounded-xl bg-indigo-50 p-3 text-xs text-indigo-800">El lector actual <b className="font-mono">{current.serial_number}</b> ({current.status === 'reemplazo' ? 'en reemplazo' : current.status.replace('_', ' ')}) pasará a <b>dado de baja</b> y el nuevo quedará activo.</p>}
      <ErrorNote error={act.error} />
    </Modal>
  );
}

// ---------- Laptop de una sala (alta o reemplazo definitivo) ----------
export function SalaLaptopModal({ data, view, onClose, onSaved }: { data: StaffData; view: RoomView; onClose: () => void; onSaved: () => void }) {
  const candidates = data.laptops.filter(l => !data.roomOf(l.id) && ['disponible', 'con_falla'].includes(l.condition));
  const [laptop, setLaptop] = useState(candidates[0]?.id ?? '');
  const [retire, setRetire] = useState(true);
  const act = useAction(() => { onSaved(); onClose(); });
  return (
    <Modal title={view.laptop ? `Reemplazo definitivo · ${view.room.name}` : `Asignar laptop · ${view.room.name}`} icon={<ArrowRightLeft className="h-4 w-4" />} onClose={onClose}
      footer={<><Btn tone="ghost" onClick={onClose}>Cancelar</Btn><Btn busy={act.busy} disabled={!laptop} onClick={() => act.run(() => api.setRoomLaptop(view.room.id, laptop, retire))}>Guardar</Btn></>}>
      {view.laptop && <div className="rounded-xl bg-gray-50 p-3 text-sm">Laptop actual: <b>{view.laptop.id}</b> · {view.laptop.brand} {view.laptop.model}</div>}
      <Field label="Laptop nueva" hint="Solo laptops que no están en otra sala y que están en la notaría.">
        <select className={inputCls} value={laptop} onChange={e => setLaptop(e.target.value)}>
          {candidates.length === 0 && <option value="">No hay laptops libres</option>}
          {candidates.map(l => <option key={l.id} value={l.id}>{l.id} · {l.brand} {l.model}{l.pool === 'calle' ? ' (hoy es de calle)' : ''}</option>)}
        </select>
      </Field>
      {view.laptop && (
        <Field group label="¿Qué pasa con la laptop actual?">
          <Segmented value={retire ? 'baja' : 'calle'} onChange={v => setRetire(v === 'baja')}
            options={[{ value: 'baja', label: 'Se da de baja' }, { value: 'calle', label: 'Pasa a firmas a calle' }]} />
        </Field>
      )}
      <p className="text-xs text-gray-500">Este cambio es para reemplazos definitivos. Si la laptop va a laboratorio, la sala se queda sin laptop: no se pone una temporal.</p>
      <ErrorNote error={act.error} />
    </Modal>
  );
}
