import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Car, Undo2, Wrench, Pencil, Trash2, Fingerprint, Router, Cable, EyeOff, Search, ChevronLeft, ChevronRight, Inbox, Clock } from 'lucide-react';
import { Card, PageTitle, Btn, Pill, Segmented, Empty, Loading, ErrorNote, inputCls, conditionMeta, fmtDateTime, duration, errorText } from '../../lib/ui';
import type { StaffData } from './data';
import type { LaptopRow } from '../../lib/supabase';
import type { Assignment, LaptopRequest } from '../../types';
import { assignmentService } from '../../services/assignmentService';
import { requestService } from '../../services/requestService';
import { laptopService } from '../../services/laptopService';
import { AsignarCalleModal, DevolverCalleModal, LaptopFormModal, EliminarLaptopModal, RechazarSolicitudModal } from './calleModals';

type Tab = 'equipos' | 'historial' | 'solicitudes';
type Dialog =
  | { kind: 'asignar'; laptop?: string; request?: LaptopRequest }
  | { kind: 'devolver' | 'editar' | 'eliminar'; laptop: LaptopRow }
  | { kind: 'nueva' }
  | { kind: 'rechazar'; request: LaptopRequest };

const order: Record<string, number> = { en_calle: 0, disponible: 1, con_falla: 2, laboratorio: 3 };

/** Firmas a calle: las laptops que salen con abogado y pasante. Solo Sistemas. */
export function CalleScreen({ data, reload }: { data: StaffData; reload: () => void }) {
  const [tab, setTab] = useState<Tab>('equipos');
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [requests, setRequests] = useState<LaptopRequest[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadRequests = useCallback(() => { requestService.getPendingRequests().then(setRequests).catch(e => setError(errorText(e))); }, []);
  useEffect(() => { loadRequests(); }, [loadRequests]);
  const saved = () => { reload(); loadRequests(); };

  const calle = useMemo(() => data.laptops.filter(l => l.pool === 'calle')
    .sort((a, b) => (order[a.condition] ?? 9) - (order[b.condition] ?? 9) || (a.name ?? a.id).localeCompare(b.name ?? b.id, 'es', { numeric: true })), [data.laptops]);
  const count = (c: string) => calle.filter(l => l.condition === c).length;

  const toggleMaintenance = async (l: LaptopRow) => {
    setBusyId(l.id); setError(null);
    try { await laptopService.setMaintenanceStatus(l.id, l.condition !== 'con_falla'); reload(); }
    catch (e) { setError(errorText(e)); } finally { setBusyId(null); }
  };

  return (
    <div>
      <PageTitle title="Firmas a calle"
        subtitle={<>{calle.length} laptops · <b className="text-sky-700">{count('en_calle')} en calle</b> · <b className="text-emerald-700">{count('disponible')} disponibles</b>{count('con_falla') + count('laboratorio') > 0 && <> · <b className="text-red-700">{count('con_falla') + count('laboratorio')} fuera de servicio</b></>}</>}
        action={<div className="flex gap-2">
          <Btn tone="ghost" icon={<Plus className="h-4 w-4" />} onClick={() => setDialog({ kind: 'nueva' })}>Agregar laptop</Btn>
          <Btn icon={<Car className="h-4 w-4" />} disabled={!count('disponible')} onClick={() => setDialog({ kind: 'asignar' })}>Asignar</Btn>
        </div>} />

      <div className="mb-5 max-w-md">
        <Segmented value={tab} onChange={setTab} options={[
          { value: 'equipos', label: 'Equipos' },
          { value: 'historial', label: 'Historial' },
          { value: 'solicitudes', label: requests.length ? `Solicitudes (${requests.length})` : 'Solicitudes' },
        ]} />
      </div>
      <ErrorNote error={error} />

      {tab === 'equipos' && (
        calle.length === 0 ? <Empty>No hay laptops de firmas a calle.</Empty> :
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {calle.map(l => <CalleCard key={l.id} l={l} reader={data.readerOf(l.id)?.serial_number ?? l.default_biometric}
            busy={busyId === l.id} pending={requests.filter(r => r.requestedLaptopId === l.id).length}
            onAssign={() => setDialog({ kind: 'asignar', laptop: l.id })} onReturn={() => setDialog({ kind: 'devolver', laptop: l })}
            onMaintenance={() => toggleMaintenance(l)} onEdit={() => setDialog({ kind: 'editar', laptop: l })} onDelete={() => setDialog({ kind: 'eliminar', laptop: l })} />)}
        </div>
      )}
      {tab === 'historial' && <Historial laptops={calle} />}
      {tab === 'solicitudes' && (
        requests.length === 0 ? <Empty>No hay solicitudes pendientes.</Empty> :
        <div className="grid gap-3 md:grid-cols-2">
          {requests.map(r => {
            const l = data.laptops.find(x => x.id === r.requestedLaptopId);
            return (
              <Card key={r.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-gray-900">{r.applicantName}</p>
                    <p className="text-sm text-gray-600">para {r.lawyerName}</p>
                  </div>
                  <span className="flex shrink-0 items-center gap-1 text-xs text-gray-500"><Clock className="h-3 w-3" />{fmtDateTime(r.createdAt)}</span>
                </div>
                <p className="mt-2 rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-700">{r.reason}</p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-sm text-gray-700">Pide <b>{l?.name ?? r.requestedLaptopId}</b>{l && <Pill cls={conditionMeta[l.condition].cls}>{conditionMeta[l.condition].label}</Pill>}</span>
                  <div className="flex gap-2">
                    <Btn tone="soft-danger" onClick={() => setDialog({ kind: 'rechazar', request: r })}>Rechazar</Btn>
                    <Btn icon={<Inbox className="h-4 w-4" />} onClick={() => setDialog({ kind: 'asignar', request: r })}>Aprobar</Btn>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {dialog?.kind === 'asignar' && <AsignarCalleModal data={data} laptopId={dialog.laptop} request={dialog.request} onClose={() => setDialog(null)} onSaved={saved} />}
      {dialog?.kind === 'devolver' && <DevolverCalleModal laptop={dialog.laptop} onClose={() => setDialog(null)} onSaved={saved} />}
      {dialog?.kind === 'nueva' && <LaptopFormModal data={data} onClose={() => setDialog(null)} onSaved={saved} />}
      {dialog?.kind === 'editar' && <LaptopFormModal data={data} laptop={dialog.laptop} onClose={() => setDialog(null)} onSaved={saved} />}
      {dialog?.kind === 'eliminar' && <EliminarLaptopModal laptop={dialog.laptop} onClose={() => setDialog(null)} onSaved={saved} />}
      {dialog?.kind === 'rechazar' && <RechazarSolicitudModal request={dialog.request} onClose={() => setDialog(null)} onSaved={saved} />}
    </div>
  );
}

function CalleCard({ l, reader, busy, pending, onAssign, onReturn, onMaintenance, onEdit, onDelete }: {
  l: LaptopRow; reader: string | null | undefined; busy: boolean; pending: number;
  onAssign: () => void; onReturn: () => void; onMaintenance: () => void; onEdit: () => void; onDelete: () => void;
}) {
  const m = conditionMeta[l.condition];
  const enCalle = l.condition === 'en_calle';
  return (
    <Card className={`flex flex-col p-4 ${enCalle ? 'ring-1 ring-sky-200' : ''}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-lg font-bold text-gray-900">{l.name ?? l.id}</p>
          <p className="truncate text-xs text-gray-500"><span className="font-mono">{l.id}</span> · {l.brand} {l.model}</p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <Pill cls={m.cls}>{m.icon}{m.label}</Pill>
          {!l.is_public && <Pill cls="bg-slate-50 text-slate-600 ring-slate-500/20"><EyeOff className="h-3 w-3" />Oculta al público</Pill>}
        </div>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-lg bg-gray-50 px-2.5 py-1.5"><dt className="text-gray-500">Serie</dt><dd className="truncate font-mono font-semibold text-gray-800">{l.serial_number}</dd></div>
        <div className="rounded-lg bg-gray-50 px-2.5 py-1.5"><dt className="flex items-center gap-1 text-gray-500"><Fingerprint className="h-3 w-3" />Lector</dt><dd className="truncate font-mono font-semibold text-gray-800">{(enCalle ? l.biometric_serial : reader) || '—'}</dd></div>
      </dl>
      {enCalle && (
        <div className="mt-3 rounded-xl bg-sky-50 p-3 text-sm">
          <p className="font-semibold text-gray-900">{l.assigned_user}</p>
          {l.assigned_intern && <p className="text-gray-700">Pasante: {l.assigned_intern}</p>}
          {l.assigned_at && <p className="mt-1 text-xs text-gray-600">Salió {fmtDateTime(l.assigned_at)} · {duration(l.assigned_at)}</p>}
          {(l.includes_modem || l.includes_modem_cable) && (
            <p className="mt-2 flex gap-1.5">
              {l.includes_modem && <Pill cls="bg-white text-sky-800 ring-sky-600/20"><Router className="h-3 w-3" />Módem</Pill>}
              {l.includes_modem_cable && <Pill cls="bg-white text-sky-800 ring-sky-600/20"><Cable className="h-3 w-3" />Cable</Pill>}
            </p>
          )}
        </div>
      )}
      {pending > 0 && !enCalle && <p className="mt-3 rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800">{pending} solicitud{pending > 1 ? 'es' : ''} pendiente{pending > 1 ? 's' : ''}</p>}
      <div className="mt-auto flex flex-wrap gap-2 pt-4">
        {l.condition === 'disponible' && <Btn icon={<Car className="h-4 w-4" />} onClick={onAssign}>Asignar</Btn>}
        {enCalle && <Btn tone="success" icon={<Undo2 className="h-4 w-4" />} onClick={onReturn}>Devolver</Btn>}
        {(l.condition === 'disponible' || l.condition === 'con_falla') &&
          <Btn tone="ghost" busy={busy} icon={<Wrench className="h-4 w-4" />} onClick={onMaintenance}>{l.condition === 'con_falla' ? 'Quitar de mantenimiento' : 'Mantenimiento'}</Btn>}
        <span className="ml-auto flex gap-1">
          <button type="button" onClick={onEdit} title="Editar" aria-label={`Editar ${l.name ?? l.id}`} className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-800"><Pencil className="h-4 w-4" /></button>
          <button type="button" onClick={onDelete} title="Eliminar" aria-label={`Eliminar ${l.name ?? l.id}`} className="rounded-lg p-2 text-gray-500 hover:bg-red-50 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
        </span>
      </div>
    </Card>
  );
}

const PAGE = 20;

function Historial({ laptops }: { laptops: LaptopRow[] }) {
  const [rows, setRows] = useState<Assignment[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [laptop, setLaptop] = useState('');
  const [estado, setEstado] = useState<'todas' | 'activas' | 'devueltas'>('todas');
  const [page, setPage] = useState(0);
  useEffect(() => { assignmentService.getAllAssignments().then(setRows).catch(e => setError(errorText(e))); }, []);
  const names = useMemo(() => new Map(laptops.map(l => [l.id, l.name ?? l.id])), [laptops]);
  const nameOf = (id: string) => names.get(id) ?? id;

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    return (rows ?? []).filter(a =>
      (!laptop || a.laptopId === laptop) &&
      (estado === 'todas' || (estado === 'activas' ? !a.returnedAt : !!a.returnedAt)) &&
      (!t || [a.userName, a.assignedIntern, a.laptopId, names.get(a.laptopId), a.biometricSerial].some(v => v?.toLowerCase().includes(t))));
  }, [rows, q, laptop, estado, names]);
  useEffect(() => { setPage(0); }, [q, laptop, estado]);

  if (error) return <ErrorNote error={error} />;
  if (!rows) return <Loading text="Cargando historial…" />;
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const shown = filtered.slice(page * PAGE, page * PAGE + PAGE);
  const activas = rows.filter(a => !a.returnedAt).length;

  return (
    <Card className="p-4">
      <div className="mb-4 grid gap-3 md:grid-cols-[1fr_auto_auto]">
        <label className="relative block">
          <span className="sr-only">Buscar en el historial</span>
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
          <input className={`${inputCls} pl-9`} value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar abogado, pasante, laptop o lector…" />
        </label>
        <label className="block">
          <span className="sr-only">Laptop</span>
          <select className={inputCls} value={laptop} onChange={e => setLaptop(e.target.value)}>
            <option value="">Todas las laptops</option>
            {laptops.map(l => <option key={l.id} value={l.id}>{l.name ?? l.id}</option>)}
          </select>
        </label>
        <div className="min-w-[260px]"><Segmented value={estado} onChange={setEstado} options={[{ value: 'todas', label: 'Todas' }, { value: 'activas', label: `En calle (${activas})` }, { value: 'devueltas', label: 'Devueltas' }]} /></div>
      </div>
      {shown.length === 0 ? <Empty>Sin resultados.</Empty> : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead><tr className="border-b border-gray-100 text-left text-xs uppercase tracking-wide text-gray-500">
              <th className="py-2 pr-3 font-semibold">Laptop</th><th className="py-2 pr-3 font-semibold">Abogado</th><th className="py-2 pr-3 font-semibold">Pasante</th>
              <th className="py-2 pr-3 font-semibold">Lector</th><th className="py-2 pr-3 font-semibold">Salió</th><th className="py-2 pr-3 font-semibold">Regresó</th><th className="py-2 font-semibold">Duración</th>
            </tr></thead>
            <tbody>
              {shown.map(a => (
                <tr key={a.id} className="border-b border-gray-50 last:border-0">
                  <td className="py-2 pr-3"><b className="text-gray-900">{nameOf(a.laptopId)}</b>{(a.includesModem || a.includesModemCable) && <span className="ml-1 text-[11px] text-sky-700">{[a.includesModem && 'módem', a.includesModemCable && 'cable'].filter(Boolean).join(' + ')}</span>}</td>
                  <td className="py-2 pr-3 text-gray-800">{a.userName}</td>
                  <td className="py-2 pr-3 text-gray-600">{a.assignedIntern ?? '—'}</td>
                  <td className="py-2 pr-3 font-mono text-xs text-gray-600">{a.biometricSerial ?? '—'}</td>
                  <td className="py-2 pr-3 whitespace-nowrap text-gray-600">{fmtDateTime(a.assignedAt)}</td>
                  <td className="py-2 pr-3 whitespace-nowrap">{a.returnedAt ? <span className="text-gray-600">{fmtDateTime(a.returnedAt)}</span> : <Pill cls={conditionMeta.en_calle.cls}>En calle</Pill>}</td>
                  <td className="py-2 whitespace-nowrap text-gray-600">{duration(a.assignedAt, a.returnedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="mt-3 flex items-center justify-between text-xs text-gray-500">
        <span>{filtered.length} registro{filtered.length === 1 ? '' : 's'}</span>
        {pages > 1 && <span className="flex items-center gap-2">
          <Btn size="sm" tone="ghost" icon={<ChevronLeft className="h-3 w-3" />} disabled={page === 0} onClick={() => setPage(p => p - 1)}>Anterior</Btn>
          {page + 1} de {pages}
          <Btn size="sm" tone="ghost" disabled={page >= pages - 1} onClick={() => setPage(p => p + 1)}>Siguiente<ChevronRight className="h-3 w-3" /></Btn>
        </span>}
      </div>
    </Card>
  );
}
