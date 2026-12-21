import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CalendarDays, CheckCircle2, FlaskConical, Fingerprint, Laptop as LaptopIcon, Plus, RefreshCw, Search, ShieldCheck, Hash, Users, Save } from 'lucide-react';
import { Card, PageTitle, Pill, Btn, Empty, Loading, ErrorNote, Modal, Field, Segmented, inputCls, errorText, folio, fmtDate, fmtDateTime,
  incidentMeta, categoryLabel, readerMeta, conditionMeta, fridayOf, localISODate, type IncidentStatus, type ReaderStatus } from '../../lib/ui';
import type { StaffData } from './data';
import type { IncidentRow, MaintenanceRow, BiometricDeviceRow } from '../../lib/supabase';
import * as api from '../../services/salasService';
import { ReportarFallaModal, LaboratorioModal, RegresoLabModal, ColegioModal, InstalarLectorModal } from './modals';

// ---------- Bitácora de fallas ----------
export function FallasScreen({ data, reload }: { data: StaffData; reload: () => void }) {
  const [rows, setRows] = useState<IncidentRow[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<'abiertas' | 'todas' | 'laptops' | 'lectores' | 'mes'>('abiertas');
  const [reporting, setReporting] = useState(false);
  const [editing, setEditing] = useState<IncidentRow | null>(null);
  const load = useCallback(() => api.listIncidents().then(setRows).catch(e => setErr(errorText(e))), []);
  useEffect(() => { load(); }, [load, data]);
  const serial = (id: string | null) => data.readers.find(r => r.id === id)?.serial_number;
  const monthStart = localISODate().slice(0, 8) + '01';
  const shown = (rows ?? []).filter(i => {
    if (filter === 'abiertas' && i.status === 'resuelta') return false;
    if (filter === 'laptops' && i.device_id) return false;
    if (filter === 'lectores' && !i.device_id) return false;
    if (filter === 'mes' && i.reported_at.slice(0, 10) < monthStart) return false;
    const hay = `${folio(i.id)} ${i.laptop_id ?? ''} ${serial(i.device_id) ?? ''} ${i.description} ${categoryLabel(i.category)}`.toLowerCase();
    return hay.includes(q.trim().toLowerCase());
  });
  const after = () => { load(); reload(); };
  return (
    <>
      <PageTitle title="Bitácora de fallas" subtitle="Laptops y lectores. Cada falla tiene seguimiento hasta que se resuelve."
        action={<Btn tone="danger" icon={<AlertTriangle className="h-4 w-4" />} onClick={() => setReporting(true)}>Reportar falla</Btn>} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative w-72"><Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" /><input className={`${inputCls} pl-9`} placeholder="Buscar equipo, folio, descripción…" value={q} onChange={e => setQ(e.target.value)} aria-label="Buscar falla" /></div>
        {([['abiertas', 'Abiertas'], ['todas', 'Todas'], ['laptops', 'Laptops'], ['lectores', 'Lectores'], ['mes', 'Este mes']] as const).map(([k, t]) => (
          <button key={k} type="button" onClick={() => setFilter(k)} className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${filter === k ? 'bg-notaria-100 text-notaria-800' : 'bg-white text-gray-600 ring-1 ring-gray-200 hover:bg-gray-50'}`}>{t}</button>
        ))}
      </div>
      <ErrorNote error={err} />
      {!rows ? <Loading /> : shown.length === 0 ? <Empty>No hay fallas con ese filtro.</Empty> : (
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50/80 text-left text-[11px] uppercase tracking-wide text-gray-500"><tr><th className="px-4 py-2.5">Folio</th><th>Fecha</th><th>Equipo</th><th>Tipo</th><th>Descripción</th><th>Estado</th><th className="pr-4" /></tr></thead>
            <tbody className="divide-y divide-gray-100">
              {shown.map(i => (
                <tr key={i.id} className="align-top">
                  <td className="px-4 py-3 font-mono font-semibold">{folio(i.id)}</td>
                  <td className="py-3 text-xs text-gray-500">{fmtDateTime(i.reported_at)}</td>
                  <td className="py-3"><span className="inline-flex flex-col">
                    {i.laptop_id && <span className="inline-flex items-center gap-1.5"><LaptopIcon className="h-3.5 w-3.5 text-gray-400" /><b className="font-mono">{data.laptopLabel(i.laptop_id)}</b></span>}
                    {i.device_id && <span className="inline-flex items-center gap-1.5 text-xs"><Fingerprint className="h-3.5 w-3.5 text-gray-400" /><span className="font-mono">{serial(i.device_id) ?? 'lector'}</span></span>}
                  </span></td>
                  <td className="py-3 text-xs">{categoryLabel(i.category)}{i.blocks_use && <span className="block font-semibold text-red-600">Impide usarla</span>}</td>
                  <td className="max-w-xs py-3 text-gray-700">{i.description}{i.resolution && <span className="mt-1 block text-xs text-emerald-700">✓ {i.resolution}</span>}</td>
                  <td className="py-3"><Pill cls={incidentMeta[i.status].cls}>{incidentMeta[i.status].label}</Pill></td>
                  <td className="py-3 pr-4 text-right">{i.status !== 'resuelta' && <Btn size="sm" tone="ghost" onClick={() => setEditing(i)}>Seguimiento</Btn>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
      {reporting && <ReportarFallaModal data={data} admin onClose={() => setReporting(false)} onSaved={after} />}
      {editing && <SeguimientoModal data={data} incident={editing} onClose={() => setEditing(null)} onSaved={after} />}
    </>
  );
}

function SeguimientoModal({ data, incident, onClose, onSaved }: { data: StaffData; incident: IncidentRow; onClose: () => void; onSaved: () => void }) {
  const [status, setStatus] = useState<IncidentStatus>(incident.status === 'abierta' ? 'en_revision' : 'resuelta');
  const [resolution, setResolution] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [lab, setLab] = useState(false);
  const save = async () => {
    setBusy(true); setErr(null);
    try { await api.setIncidentStatus(incident.id, status, resolution); onSaved(); onClose(); }
    catch (e) { setErr(errorText(e)); } finally { setBusy(false); }
  };
  if (lab && incident.laptop_id) return <LaboratorioModal data={data} laptopId={incident.laptop_id} onClose={onClose} onSaved={onSaved} />;
  const laptop = incident.laptop_id ? data.laptops.find(l => l.id === incident.laptop_id) : undefined;
  return (
    <Modal title={`Seguimiento ${folio(incident.id)}`} icon={<AlertTriangle className="h-4 w-4" />} onClose={onClose}
      footer={<>
        {laptop && !incident.device_id && !['laboratorio', 'entregada', 'en_calle'].includes(laptop.condition) && <Btn tone="violet" icon={<FlaskConical className="h-4 w-4" />} onClick={() => setLab(true)}>Enviar a laboratorio</Btn>}
        <Btn tone="ghost" onClick={onClose}>Cancelar</Btn><Btn busy={busy} onClick={save}>Guardar</Btn></>}>
      <div className="rounded-xl bg-gray-50 p-3 text-sm"><b>{data.laptopLabel(incident.laptop_id)}</b> · {categoryLabel(incident.category)}<br /><span className="text-gray-600">{incident.description}</span></div>
      <Field group label="Nuevo estado">
        <Segmented value={status} onChange={setStatus} options={[{ value: 'en_revision', label: 'En revisión' }, { value: 'resuelta', label: 'Resuelta' }]} />
      </Field>
      {status === 'resuelta' && <Field label="¿Qué se hizo?"><textarea rows={2} className={inputCls} value={resolution} onChange={e => setResolution(e.target.value)} /></Field>}
      <ErrorNote error={err} />
    </Modal>
  );
}

// ---------- Mantenimiento de los viernes ----------
type Draft = { battery: '' | 'buena' | 'regular' | 'mala'; pct: string; usb: '' | 'ok' | 'falla'; notes: string };
const tone = (v: string) => v === 'buena' || v === 'ok' ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20' : v === 'regular' ? 'bg-amber-50 text-amber-700 ring-amber-600/20' : 'bg-red-50 text-red-700 ring-red-600/20';

export function MantenimientoScreen({ data, reload }: { data: StaffData; reload: () => void }) {
  const [date, setDate] = useState(fridayOf());
  const [checks, setChecks] = useState<MaintenanceRow[] | null>(null);
  const [dates, setDates] = useState<string[]>([]);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [lab, setLab] = useState<{ laptop: string; maintenance?: number } | null>(null);
  const [regreso, setRegreso] = useState<string | null>(null);
  const load = useCallback(() => {
    api.listMaintenance(date).then(setChecks).catch(e => setErr(errorText(e)));
    api.listMaintenanceDates().then(setDates).catch(() => undefined);
  }, [date]);
  useEffect(() => { setChecks(null); load(); }, [load]);

  // Las 13: primero las de sala (por número de sala), luego las de calle.
  const rows = useMemo(() => [...data.laptops].sort((a, b) =>
    (a.pool === b.pool ? 0 : a.pool === 'sala' ? -1 : 1) || ((data.roomOf(a.id)?.number ?? 99) - (data.roomOf(b.id)?.number ?? 99)) || a.id.localeCompare(b.id)), [data]);
  const done = rows.filter(l => checks?.some(c => c.laptop_id === l.id)).length;
  const inLab = rows.filter(l => l.condition === 'laboratorio' && !checks?.some(c => c.laptop_id === l.id)).length;
  const goal = rows.length - inLab;
  const fridays = [...new Set([fridayOf(), ...dates])].sort().reverse();
  const draft = (id: string): Draft => drafts[id] ?? { battery: '', pct: '', usb: '', notes: '' };
  const setD = (id: string, p: Partial<Draft>) => setDrafts(d => ({ ...d, [id]: { ...draft(id), ...p } }));

  const save = async (id: string) => {
    const d = draft(id);
    if (!d.battery || !d.usb) { setErr(`${id}: elige batería y puerto USB`); return; }
    const pct = d.pct === '' ? null : Number(d.pct);
    if (pct != null && (!Number.isInteger(pct) || pct < 0 || pct > 100)) { setErr(`${id}: el % de batería va de 0 a 100`); return; }
    setSaving(id); setErr(null);
    try {
      await api.saveMaintenance({ laptop: id, date, battery: d.battery, pct, usb: d.usb, notes: d.notes });
      setDrafts(x => { const n = { ...x }; delete n[id]; return n; });
      load();
    } catch (e) { setErr(errorText(e)); } finally { setSaving(null); }
  };

  return (
    <>
      <PageTitle title="Mantenimiento del viernes"
        subtitle={`${fmtDate(date)} · ${done} de ${goal} revisadas · ${rows.filter(l => l.pool === 'sala').length} de sala + ${rows.filter(l => l.pool === 'calle').length} de calle${inLab ? `, ${inLab} en laboratorio` : ''}`}
        action={<label className="flex items-center gap-2 text-sm text-gray-600"><CalendarDays className="h-4 w-4" />
          <select className={`${inputCls} w-56`} value={date} onChange={e => setDate(e.target.value)} aria-label="Viernes">
            {fridays.map(f => <option key={f} value={f}>{fmtDate(f)}{f === fridayOf() ? ' (esta semana)' : ''}</option>)}
          </select></label>} />
      <div className="mb-4 h-2 overflow-hidden rounded-full bg-gray-200"><div className="h-full rounded-full bg-notaria-600 transition-all" style={{ width: `${goal ? Math.round((done / goal) * 100) : 0}%` }} /></div>
      <ErrorNote error={err} />
      {!checks ? <Loading /> : (
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50/80 text-left text-[11px] uppercase tracking-wide text-gray-500"><tr><th className="px-4 py-2.5">Laptop</th><th>Batería</th><th>Salud %</th><th>Puerto USB</th><th>Notas</th><th className="pr-4 text-right">Decisión del encargado</th></tr></thead>
            <tbody className="divide-y divide-gray-100">
              {rows.map(l => {
                const c = checks.find(x => x.laptop_id === l.id);
                const room = data.roomOf(l.id);
                const label = `${l.id} · ${room ? room.name : l.pool === 'calle' ? 'Calle' : 'Sin sala'}`;
                const editing = !c || drafts[l.id];
                if (l.condition === 'laboratorio' && !c) return (
                  <tr key={l.id}><td className="px-4 py-3 font-bold">{label}</td><td colSpan={4} className="text-xs text-violet-700">En laboratorio: no se revisa este viernes</td>
                    <td className="pr-4 text-right"><Btn size="sm" tone="violet" onClick={() => setRegreso(l.id)}>Registrar regreso</Btn></td></tr>
                );
                if (!c && l.condition === 'en_calle' && !drafts[l.id]) return (
                  <tr key={l.id}><td className="px-4 py-3 font-bold">{label}</td><td colSpan={4} className="text-xs text-gray-500">En calle ({l.assigned_user}): se revisa al regresar y se guarda en este mismo viernes</td>
                    <td className="pr-4 text-right"><Btn size="sm" tone="ghost" onClick={() => setD(l.id, {})}>Revisar ahora</Btn></td></tr>
                );
                if (editing) {
                  const d = drafts[l.id] ?? (c ? { battery: c.battery, pct: c.battery_pct?.toString() ?? '', usb: c.usb, notes: c.notes ?? '' } : draft(l.id));
                  return (
                    <tr key={l.id} className="bg-teal-50/40">
                      <td className="px-4 py-3 font-bold">{label}</td>
                      <td><select aria-label={`Batería ${l.id}`} className="rounded-lg border border-gray-200 px-2 py-1 text-xs" value={d.battery} onChange={e => setD(l.id, { ...d, battery: e.target.value as Draft['battery'] })}><option value="">Elegir…</option><option value="buena">Buena</option><option value="regular">Regular</option><option value="mala">Mala</option></select></td>
                      <td><input aria-label={`Porcentaje ${l.id}`} inputMode="numeric" className="w-16 rounded-lg border border-gray-200 px-2 py-1 text-xs" placeholder="%" value={d.pct} onChange={e => setD(l.id, { ...d, pct: e.target.value.replace(/\D/g, '').slice(0, 3) })} /></td>
                      <td><select aria-label={`USB ${l.id}`} className="rounded-lg border border-gray-200 px-2 py-1 text-xs" value={d.usb} onChange={e => setD(l.id, { ...d, usb: e.target.value as Draft['usb'] })}><option value="">Elegir…</option><option value="ok">OK</option><option value="falla">Falla</option></select></td>
                      <td><input aria-label={`Notas ${l.id}`} className="w-full min-w-40 rounded-lg border border-gray-200 px-2 py-1 text-xs" placeholder="Notas…" value={d.notes} onChange={e => setD(l.id, { ...d, notes: e.target.value })} /></td>
                      <td className="pr-4 text-right"><Btn size="sm" icon={<Save className="h-3 w-3" />} busy={saving === l.id} onClick={() => save(l.id)}>Guardar</Btn></td>
                    </tr>
                  );
                }
                const needsLab = c.usb === 'falla' || c.battery === 'mala';
                return (
                  <tr key={l.id}>
                    <td className="px-4 py-3 font-bold">{label}</td>
                    <td><Pill cls={tone(c.battery)}>{c.battery[0].toUpperCase() + c.battery.slice(1)}</Pill></td>
                    <td className="text-xs">{c.battery_pct != null ? `${c.battery_pct}%` : '—'}</td>
                    <td><Pill cls={tone(c.usb)}>{c.usb === 'ok' ? 'OK' : 'Falla'}</Pill></td>
                    <td className="max-w-xs text-xs text-gray-600">{c.notes}</td>
                    <td className="pr-4 text-right">
                      <span className="inline-flex items-center gap-2">
                        <button type="button" className="text-[11px] text-gray-400 underline hover:text-gray-600" onClick={() => setD(l.id, { battery: c.battery, pct: c.battery_pct?.toString() ?? '', usb: c.usb, notes: c.notes ?? '' })}>Editar</button>
                        {l.condition === 'laboratorio' ? <span className="text-xs font-medium text-violet-600">Enviada a laboratorio</span>
                          : ['entregada', 'en_calle'].includes(l.condition) ? <span className="text-xs text-gray-500">{conditionMeta[l.condition].label}</span>
                          : needsLab ? <Btn size="sm" tone="violet" icon={<FlaskConical className="h-3 w-3" />} onClick={() => setLab({ laptop: l.id, maintenance: c.id })}>Enviar a laboratorio</Btn>
                          : <span className="text-xs font-medium text-emerald-600">{l.pool === 'calle' ? 'Lista para calle' : 'Sigue en sala'}</span>}
                        {!needsLab && l.condition !== 'laboratorio' && !['entregada', 'en_calle'].includes(l.condition) && <button type="button" title="Enviar a laboratorio" aria-label={`Enviar ${l.id} a laboratorio`} onClick={() => setLab({ laptop: l.id, maintenance: c.id })} className="rounded p-1 text-gray-300 hover:bg-violet-50 hover:text-violet-600"><FlaskConical className="h-3.5 w-3.5" /></button>}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}
      <p className="mt-3 flex items-center gap-2 text-xs text-gray-500"><CheckCircle2 className="h-3.5 w-3.5" />Cada renglón se guarda al momento. Enviar a laboratorio es decisión del encargado.</p>
      {lab && <LaboratorioModal data={data} laptopId={lab.laptop} maintenanceId={lab.maintenance} onClose={() => setLab(null)} onSaved={() => { reload(); load(); }} />}
      {regreso && (() => { const v = data.openLab.find(x => x.laptop_id === regreso); return v ? <RegresoLabModal visit={v} roomName={data.roomOf(regreso)?.name} onClose={() => setRegreso(null)} onSaved={() => { reload(); load(); }} /> : null; })()}
    </>
  );
}

// ---------- Lectores ----------
export function LectoresScreen({ data, reload }: { data: StaffData; reload: () => void }) {
  type D = { kind: 'colegio' | 'falla' | 'instalar' | 'historial'; reader?: BiometricDeviceRow } | { kind: 'nuevo' };
  const [dialog, setDialog] = useState<D | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [showBaja, setShowBaja] = useState(false);
  const close = () => setDialog(null);
  const label = (r: BiometricDeviceRow) => r.laptop_id ? data.laptopLabel(r.laptop_id) : 'Sin laptop';
  const act = async (fn: () => Promise<unknown>, confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return;
    try { await fn(); setErr(null); reload(); } catch (e) { setErr(errorText(e)); }
  };
  const list = data.readers.filter(r => showBaja || r.status !== 'baja');
  const serialOf = (id: string | null) => data.readers.find(x => x.id === id)?.serial_number;
  return (
    <>
      <PageTitle title="Lectores biométricos" subtitle="Cada lector está ligado a una laptop. El historial de estados queda guardado."
        action={<div className="flex gap-2"><Btn tone="ghost" icon={<Fingerprint className="h-4 w-4" />} onClick={() => setDialog({ kind: 'instalar' })}>Ligar lector a laptop</Btn><Btn icon={<Plus className="h-4 w-4" />} onClick={() => setDialog({ kind: 'nuevo' })}>Registrar lector</Btn></div>} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {(Object.keys(readerMeta) as ReaderStatus[]).map(k => <Pill key={k} cls={readerMeta[k].cls}>{readerMeta[k].label} · {data.readers.filter(r => r.status === k).length}</Pill>)}
        <label className="ml-auto flex items-center gap-2 text-xs text-gray-600"><input type="checkbox" checked={showBaja} onChange={e => setShowBaja(e.target.checked)} />Mostrar dados de baja</label>
      </div>
      <ErrorNote error={err} />
      <Card className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50/80 text-left text-[11px] uppercase tracking-wide text-gray-500"><tr><th className="px-4 py-2.5">Serie</th><th>Laptop / sala</th><th>Estado</th><th>Colegio de Notarios</th><th>Reemplazo</th><th className="pr-4 text-right">Acciones</th></tr></thead>
          <tbody className="divide-y divide-gray-100">
            {list.map(r => {
              const replacedBy = data.readers.find(x => x.replaces_id === r.id);
              return (
                <tr key={r.id} className={r.status === 'baja' ? 'opacity-60' : ''}>
                  <td className="px-4 py-2.5 font-mono font-semibold">{r.serial_number}</td>
                  <td>{r.laptop_id ? <b>{label(r)}</b> : <span className="italic text-gray-400">Sin laptop</span>}</td>
                  <td><Pill cls={readerMeta[r.status].cls}>{readerMeta[r.status].label}</Pill></td>
                  <td className="text-xs">{r.colegio_folio ? <div><div className="flex items-center gap-1"><CalendarDays className="h-3 w-3 text-gray-400" />{fmtDate(r.colegio_date)}</div><div className="flex items-center gap-1 font-mono"><Hash className="h-3 w-3 text-gray-400" />{r.colegio_folio}</div></div> : <span className="text-gray-300">—</span>}</td>
                  <td className="text-xs">{r.status === 'reemplazo'
                    ? <span className="flex flex-col gap-1"><span className="text-indigo-700">Se va a desechar · esperando lector nuevo</span>{r.laptop_id && <Btn size="sm" onClick={() => setDialog({ kind: 'instalar', reader: r })}>Ligar lector nuevo</Btn>}</span>
                    : r.replaces_id ? <span className="flex items-center gap-1"><RefreshCw className="h-3 w-3 text-indigo-500" />Sustituye a <b className="font-mono">{serialOf(r.replaces_id)}</b></span>
                    : replacedBy ? <span className="flex items-center gap-1"><RefreshCw className="h-3 w-3 text-indigo-500" />Sustituido por <b className="font-mono">{replacedBy.serial_number}</b></span>
                    : <span className="text-gray-300">—</span>}</td>
                  <td className="pr-4 text-right">{r.status !== 'baja' && <span className="inline-flex flex-wrap justify-end gap-1">
                    <Btn size="sm" tone="soft-danger" onClick={() => setDialog({ kind: 'falla', reader: r })}>Falla</Btn>
                    {r.status !== 'reportado_colegio' && <Btn size="sm" tone="soft" onClick={() => setDialog({ kind: 'colegio', reader: r })}>Colegio</Btn>}
                    {r.status !== 'reemplazo' && r.laptop_id && <Btn size="sm" tone="soft" onClick={() => act(() => api.markReaderForReplacement(r.id), `¿Marcar ${r.serial_number} para reemplazo? Se va a desechar y ${r.laptop_id} solo servirá para fe de hechos hasta que llegue el nuevo.`)}>Reemplazo</Btn>}
                    {r.status !== 'activo' && <Btn size="sm" tone="soft" onClick={() => act(() => api.setReaderStatus(r.id, 'activo'))}>Activar</Btn>}
                    {!r.laptop_id && <Btn size="sm" tone="soft" onClick={() => setDialog({ kind: 'instalar', reader: r })}>Ligar</Btn>}
                    <Btn size="sm" tone="soft" title="Dar de baja" onClick={() => act(() => api.setReaderStatus(r.id, 'baja'), `¿Dar de baja ${r.serial_number}? Se desliga de su laptop.`)}>Baja</Btn>
                    <Btn size="sm" tone="soft" onClick={() => setDialog({ kind: 'historial', reader: r })}>Historial</Btn>
                  </span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
      {dialog?.kind === 'colegio' && dialog.reader && <ColegioModal reader={dialog.reader} laptopLabel={label(dialog.reader)} onClose={close} onSaved={reload} />}
      {dialog?.kind === 'falla' && dialog.reader && <ReportarFallaModal data={data} admin initialDevice={dialog.reader.id} initialLaptop={dialog.reader.laptop_id ?? undefined} onClose={close} onSaved={reload} />}
      {dialog?.kind === 'instalar' && <InstalarLectorModal data={data}
        laptopId={dialog.reader?.laptop_id ?? undefined}
        deviceId={dialog.reader && !dialog.reader.laptop_id ? dialog.reader.id : undefined} onClose={close} onSaved={reload} />}
      {dialog?.kind === 'historial' && dialog.reader && <HistorialLector reader={dialog.reader} data={data} onClose={close} />}
      {dialog?.kind === 'nuevo' && <NuevoLectorModal onClose={close} onSaved={reload} />}
    </>
  );
}

function NuevoLectorModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [serial, setSerial] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const save = async () => {
    if (!serial.trim()) { setErr('Escribe la serie'); return; }
    setBusy(true); try { await api.createReader(serial); onSaved(); onClose(); } catch (e) { setErr(errorText(e)); } finally { setBusy(false); }
  };
  return (
    <Modal title="Registrar lector" icon={<Fingerprint className="h-4 w-4" />} onClose={onClose}
      footer={<><Btn tone="ghost" onClick={onClose}>Cancelar</Btn><Btn busy={busy} onClick={save}>Registrar</Btn></>}>
      <Field label="Número de serie" hint="Queda sin laptop; después lígalo con “Ligar”."><input className={inputCls} value={serial} onChange={e => setSerial(e.target.value)} autoFocus /></Field>
      <ErrorNote error={err} />
    </Modal>
  );
}

function HistorialLector({ reader, data, onClose }: { reader: BiometricDeviceRow; data: StaffData; onClose: () => void }) {
  const [rows, setRows] = useState<Awaited<ReturnType<typeof api.readerHistory>> | null>(null);
  useEffect(() => { api.readerHistory(reader.id).then(setRows).catch(() => setRows([])); }, [reader.id]);
  return (
    <Modal title={`Historial · ${reader.serial_number}`} icon={<Fingerprint className="h-4 w-4" />} onClose={onClose} footer={<Btn tone="ghost" onClick={onClose}>Cerrar</Btn>}>
      {!rows ? <Loading /> : rows.length === 0 ? <p className="text-sm text-gray-500">Sin cambios registrados.</p> : (
        <ol className="space-y-2 text-sm">{rows.map(h => (
          <li key={h.id} className="flex gap-3"><span className="w-28 shrink-0 text-xs text-gray-400">{fmtDateTime(h.changed_at)}</span>
            <span>{h.old_status ? <>{readerMeta[h.old_status].label} → </> : 'Alta: '}<b>{readerMeta[h.new_status].label}</b>{h.laptop_id ? <span className="text-gray-500"> · {data.laptopLabel(h.laptop_id)}</span> : <span className="text-gray-400"> · sin laptop</span>}</span></li>
        ))}</ol>
      )}
    </Modal>
  );
}

// ---------- Usuarios ----------
type UserRow = Awaited<ReturnType<typeof api.listUsers>>[number];
export function UsuariosScreen({ currentUserId }: { currentUserId: string }) {
  const [rows, setRows] = useState<UserRow[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [edit, setEdit] = useState<UserRow | null>(null);
  const load = useCallback(() => api.listUsers().then(setRows).catch(e => setErr(errorText(e))), []);
  useEffect(() => { load(); }, [load]);
  const roleText = { admin_sistemas: 'Administrador de sistemas', recepcion: 'Recepción' } as const;
  return (
    <>
      <PageTitle title="Usuarios y permisos" subtitle="Las cuentas se crean (o invitan) en Supabase › Authentication. Aquí se les asigna el rol." />
      <ErrorNote error={err} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="overflow-x-auto lg:col-span-2">
          {!rows ? <Loading /> : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50/80 text-left text-[11px] uppercase tracking-wide text-gray-500"><tr><th className="px-4 py-2.5">Nombre</th><th>Correo</th><th>Rol</th><th>Último acceso</th><th className="pr-4" /></tr></thead>
              <tbody className="divide-y divide-gray-100">
                {rows.map(u => (
                  <tr key={u.user_id} className={u.role && !u.active ? 'opacity-60' : ''}>
                    <td className="px-4 py-2.5 font-semibold">{u.full_name ?? <span className="italic text-gray-400">Sin rol asignado</span>}{u.user_id === currentUserId && <span className="ml-1 text-xs font-normal text-gray-400">(tú)</span>}</td>
                    <td className="text-gray-600">{u.email}</td>
                    <td>{u.role ? <Pill cls={u.role === 'admin_sistemas' ? 'bg-notaria-50 text-notaria-700 ring-notaria-600/20' : 'bg-sky-50 text-sky-700 ring-sky-600/20'}>{roleText[u.role]}{!u.active && ' · inactivo'}</Pill> : <Pill cls="bg-amber-50 text-amber-700 ring-amber-600/20">Sin acceso</Pill>}</td>
                    <td className="text-xs text-gray-500">{fmtDateTime(u.last_sign_in_at)}</td>
                    <td className="pr-4 text-right"><Btn size="sm" tone="ghost" onClick={() => setEdit(u)}>{u.role ? 'Editar' : 'Dar acceso'}</Btn></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
        <Card className="p-5 text-sm">
          <p className="mb-3 flex items-center gap-2 font-bold text-gray-900"><ShieldCheck className="h-4 w-4 text-notaria-600" />Qué puede hacer cada rol</p>
          <p className="font-semibold text-gray-800">Administrador de sistemas</p>
          <p className="mb-3 text-gray-600">Ve y registra todo: salas, firmas a calle, lectores, fallas, mantenimiento, laboratorio, personas y usuarios.</p>
          <p className="font-semibold text-gray-800">Recepción</p>
          <p className="text-gray-600">Ve la asignación por sala y la lista de pasantes, asistentes y abogados. Entrega y recibe laptops de sala y reporta fallas. No ve las laptops de firmas a calle.</p>
          <p className="mt-3 flex items-center gap-2 text-xs text-gray-500"><Users className="h-3.5 w-3.5" />Una cuenta sin rol no puede ver nada.</p>
        </Card>
      </div>
      {edit && <EditUserModal user={edit} onClose={() => setEdit(null)} onSaved={load} />}
    </>
  );
}

function EditUserModal({ user, onClose, onSaved }: { user: UserRow; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(user.full_name ?? '');
  const [role, setRole] = useState<'admin_sistemas' | 'recepcion'>(user.role ?? 'recepcion');
  const [active, setActive] = useState(user.role ? user.active : true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const save = async () => {
    setBusy(true); setErr(null);
    try { await api.setUserRole(user.user_id, name, role, active); onSaved(); onClose(); } catch (e) { setErr(errorText(e)); } finally { setBusy(false); }
  };
  return (
    <Modal title={user.role ? 'Editar usuario' : 'Dar acceso'} icon={<Users className="h-4 w-4" />} onClose={onClose}
      footer={<><Btn tone="ghost" onClick={onClose}>Cancelar</Btn><Btn busy={busy} onClick={save}>Guardar</Btn></>}>
      <p className="text-sm text-gray-600">{user.email}</p>
      <Field label="Nombre"><input className={inputCls} value={name} onChange={e => setName(e.target.value)} /></Field>
      <Field group label="Rol"><Segmented value={role} onChange={setRole} options={[{ value: 'admin_sistemas', label: 'Sistemas' }, { value: 'recepcion', label: 'Recepción' }]} /></Field>
      <Field group label="Acceso"><Segmented value={active ? 'si' : 'no'} onChange={v => setActive(v === 'si')} options={[{ value: 'si', label: 'Activo' }, { value: 'no', label: 'Sin acceso' }]} /></Field>
      <ErrorNote error={err} />
    </Modal>
  );
}
