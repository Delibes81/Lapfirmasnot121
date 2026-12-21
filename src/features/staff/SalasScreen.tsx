import { useEffect, useState } from 'react';
import { ArrowRightLeft, Car, FlaskConical, Fingerprint, Laptop as LaptopIcon, Lock, Users, AlertTriangle, Plus, Battery, Usb, X } from 'lucide-react';
import { Card, PageTitle, Pill, Btn, conditionMeta, readerMeta, incidentMeta, categoryLabel, folio, fmtDate, fmtDateTime, duration,
  borrowerMeta, type LaptopCondition, Loading, errorText } from '../../lib/ui';
import type { StaffData, RoomView } from './data';
import type { LaptopRow } from '../../lib/supabase';
import { laptopHistory } from '../../services/salasService';
import { ReportarFallaModal, LaboratorioModal, RegresoLabModal, SalaLaptopModal, EntregarModal, RecibirModal, InstalarLectorModal } from './modals';

type Dialog =
  | { kind: 'falla'; laptop?: string }
  | { kind: 'lab'; laptop: string }
  | { kind: 'regreso'; laptop: string }
  | { kind: 'sala'; view: RoomView }
  | { kind: 'entregar'; room: string }
  | { kind: 'recibir'; view: RoomView }
  | { kind: 'lector'; laptop: string }
  | { kind: 'ficha'; laptop: string };

export function LaptopTile({ data, l, admin, onAction, holder }: {
  data: StaffData; l: LaptopRow; admin: boolean; holder?: string | null; onAction?: (d: Dialog) => void;
}) {
  const r = data.readerOf(l.id);
  const s = conditionMeta[l.condition];
  const view = data.roomViews.find(v => v.laptop?.id === l.id);
  const openInc = data.openIncidents.filter(i => i.laptop_id === l.id).length;
  return (
    <div className="rounded-xl border border-gray-200/70 bg-white p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-600"><LaptopIcon className="h-4 w-4" /></div>
          <div className="min-w-0"><p className="truncate text-sm font-bold text-gray-900">{l.id}</p><p className="truncate text-[11px] text-gray-500">{l.brand} {l.model}</p></div>
        </div>
        <Pill cls={s.cls}>{s.icon}{s.label}</Pill>
      </div>
      <div className="mt-2.5 space-y-1 text-[12px]">
        <div className="flex flex-wrap items-center gap-1.5 text-gray-600"><Fingerprint className="h-3.5 w-3.5 text-gray-400" />
          {r ? <>{r.serial_number} <Pill cls={readerMeta[r.status].cls}>{readerMeta[r.status].label}</Pill></> : <span className="italic text-gray-400">Sin lector ligado</span>}</div>
        {(!r || r.status !== 'activo') && ['disponible', 'entregada'].includes(l.condition) && l.pool === 'sala' &&
          <div className="text-[11px] font-medium text-amber-700">{r?.status === 'reemplazo' ? 'Esperando lector nuevo · ' : ''}Solo fe de hechos</div>}
        {holder && <div className="flex items-center gap-1.5 text-gray-700"><Users className="h-3.5 w-3.5 text-gray-400" />{holder}</div>}
        {openInc > 0 && <div className="flex items-center gap-1.5 text-red-700"><AlertTriangle className="h-3.5 w-3.5" />{openInc} falla(s) abierta(s)</div>}
      </div>
      {onAction && (
        <div className="mt-3 flex flex-wrap gap-1.5 border-t border-gray-100 pt-2.5">
          {view && l.condition === 'disponible' && <Btn size="sm" onClick={() => onAction({ kind: 'entregar', room: view.room.id })}>Entregar</Btn>}
          {view?.loan && <Btn size="sm" tone="success" onClick={() => onAction({ kind: 'recibir', view })}>Recibir</Btn>}
          <Btn size="sm" tone="soft-danger" onClick={() => onAction({ kind: 'falla', laptop: l.id })}>Reportar falla</Btn>
          {admin && <Btn size="sm" tone="soft" onClick={() => onAction({ kind: 'ficha', laptop: l.id })}>Ficha</Btn>}
        </div>
      )}
    </div>
  );
}

export function SalasScreen({ data, admin, reload, onGoCalle }: { data: StaffData; admin: boolean; reload: () => void; onGoCalle?: () => void }) {
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const close = () => setDialog(null);
  const visible = admin ? data.laptops : data.laptops.filter(l => l.pool === 'sala');
  const states = (['disponible', 'entregada', 'en_calle', 'con_falla', 'laboratorio'] as LaptopCondition[]).filter(k => admin || k !== 'en_calle');
  const calle = data.laptops.filter(l => l.pool === 'calle');
  const sinSala = data.laptops.filter(l => l.pool === 'sala' && !data.roomOf(l.id));

  return (
    <>
      <PageTitle title="Asignación por sala"
        subtitle={admin ? `${data.rooms.length} salas, cada una con su laptop fija. Más ${calle.length} laptops de firmas a calle.` : 'Entrega, recibe y reporta fallas de las laptops de las salas.'}
        action={<Btn tone="danger" icon={<AlertTriangle className="h-4 w-4" />} onClick={() => setDialog({ kind: 'falla' })}>Reportar falla</Btn>} />
      <div className={`mb-5 grid gap-3 ${admin ? 'grid-cols-2 sm:grid-cols-5' : 'grid-cols-2 sm:grid-cols-4'}`}>
        {states.map(k => (
          <Card key={k} className="px-4 py-3"><p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">{conditionMeta[k].label}</p><p className="text-2xl font-bold text-gray-900">{visible.filter(l => l.condition === k).length}</p></Card>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {data.roomViews.map(v => (
          <Card key={v.room.id} className="p-3">
            <div className="mb-2 flex items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-2"><div className="grid h-7 w-7 place-items-center rounded-lg bg-notaria-600 text-xs font-bold text-white">{v.room.number}</div><p className="font-bold text-gray-900">{v.room.name}</p></div>
              {admin && v.laptop && v.laptop.condition !== 'laboratorio' && <button type="button" title="Reemplazo definitivo de la laptop" onClick={() => setDialog({ kind: 'sala', view: v })} className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"><ArrowRightLeft className="h-4 w-4" /></button>}
            </div>
            {!v.laptop ? (
              <div className="rounded-xl border-2 border-dashed border-gray-200 p-4 text-center">
                <p className="text-sm font-semibold text-gray-600">Sala sin laptop configurada</p>
                {admin ? <div className="mt-2"><Btn size="sm" icon={<Plus className="h-3 w-3" />} onClick={() => setDialog({ kind: 'sala', view: v })}>Asignar laptop</Btn></div>
                  : <p className="mt-1 text-[11px] text-gray-400">Sistemas debe asignarle una</p>}
              </div>
            ) : v.laptop.condition === 'laboratorio' ? (
              <div className="rounded-xl border-2 border-dashed border-violet-200 bg-violet-50/40 p-3 text-center">
                <FlaskConical className="mx-auto mb-1 h-5 w-5 text-violet-500" />
                <p className="text-sm font-bold text-violet-800">Sala sin laptop</p>
                <p className="text-[11px] text-violet-700">{v.laptop.id} en laboratorio{v.lab && <> desde {fmtDate(v.lab.sent_at)}</>}</p>
                {v.lab?.expected_back && <p className="text-[11px] text-violet-600">Regreso estimado: {fmtDate(v.lab.expected_back)}</p>}
                <p className="text-[11px] text-violet-600">Sin laptop temporal</p>
                {admin ? <div className="mt-2"><Btn size="sm" tone="violet" onClick={() => setDialog({ kind: 'regreso', laptop: v.laptop!.id })}>Registrar regreso</Btn></div>
                  : <p className="mt-2 text-[11px] font-medium text-gray-400">No se puede entregar</p>}
              </div>
            ) : (
              <LaptopTile data={data} l={v.laptop} admin={admin}
                holder={v.loan ? `${v.loan.borrower_name} · desde ${fmtDateTime(v.loan.delivered_at)}` : null}
                onAction={setDialog} />
            )}
          </Card>
        ))}
      </div>

      {admin && sinSala.length > 0 && (
        <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">Laptops marcadas como de sala pero sin sala: {sinSala.map(l => l.id).join(', ')}.</p>
      )}

      {admin && (
        <Card className="mt-4 p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2"><div className="grid h-8 w-8 place-items-center rounded-lg bg-sky-600 text-white"><Car className="h-4 w-4" /></div>
              <div><p className="font-bold text-gray-900">Firmas a calle</p><p className="text-[11px] text-gray-500">{calle.length} laptops que salen con abogado y pasante. Recepción no las ve.</p></div></div>
            {onGoCalle && <Btn tone="ghost" onClick={onGoCalle}>Asignar / devolver</Btn>}
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {calle.map(l => <LaptopTile key={l.id} data={data} l={l} admin holder={l.assigned_user} onAction={setDialog} />)}
          </div>
        </Card>
      )}

      {!admin && (
        <p className="mt-4 flex items-center gap-2 text-xs text-gray-500"><Lock className="h-3.5 w-3.5" />Las laptops de firmas a calle las gestiona Sistemas.</p>
      )}

      {dialog?.kind === 'falla' && <ReportarFallaModal data={data} admin={admin} initialLaptop={dialog.laptop} onClose={close} onSaved={reload} />}
      {dialog?.kind === 'lab' && <LaboratorioModal data={data} laptopId={dialog.laptop} onClose={close} onSaved={reload} />}
      {dialog?.kind === 'regreso' && (() => { const visit = data.openLab.find(x => x.laptop_id === dialog.laptop); return visit ? <RegresoLabModal visit={visit} roomName={data.roomOf(dialog.laptop)?.name} onClose={close} onSaved={reload} /> : null; })()}
      {dialog?.kind === 'sala' && <SalaLaptopModal data={data} view={dialog.view} onClose={close} onSaved={reload} />}
      {dialog?.kind === 'entregar' && <EntregarModal data={data} initialRoom={dialog.room} onClose={close} onSaved={reload} />}
      {dialog?.kind === 'recibir' && dialog.view.loan && <RecibirModal loan={dialog.view.loan} roomName={dialog.view.room.name} onClose={close} onSaved={reload} />}
      {dialog?.kind === 'lector' && <InstalarLectorModal data={data} laptopId={dialog.laptop} onClose={close} onSaved={reload} />}
      {dialog?.kind === 'ficha' && <FichaPanel data={data} laptopId={dialog.laptop} onClose={close} onAction={setDialog} />}
    </>
  );
}

type History = Awaited<ReturnType<typeof laptopHistory>>;

function FichaPanel({ data, laptopId, onClose, onAction }: { data: StaffData; laptopId: string; onClose: () => void; onAction: (d: Dialog) => void }) {
  const l = data.laptops.find(x => x.id === laptopId);
  const room = data.roomOf(laptopId);
  const r = data.readerOf(laptopId);
  const [h, setH] = useState<History | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { laptopHistory(laptopId).then(setH).catch(e => setErr(errorText(e))); }, [laptopId]);
  if (!l) return null;
  const lastM = h?.maintenance[0];
  type Ev = { at: string; title: string; sub: string; cls: string; pill?: { label: string; cls: string } };
  const events: Ev[] = [];
  if (h) {
    for (const i of h.incidents) events.push({ at: i.reported_at, title: `Falla ${folio(i.id)} · ${categoryLabel(i.category)}`, sub: i.description, cls: 'text-red-600', pill: incidentMeta[i.status] });
    for (const x of h.loans) {
      const firma = x.signature === 'fe_hechos' ? 'Fe de hechos' : 'Biométricos con INE';
      const dur = x.received_at ? ` · ${duration(x.delivered_at, x.received_at)}` : '';
      events.push({ at: x.delivered_at, title: x.received_at ? 'Prestada y recibida' : 'Prestada (sin recibir)', sub: `${x.borrower_name} · ${borrowerMeta[x.borrower_kind].label} · ${firma}${dur}`, cls: 'text-gray-700' });
    }
    for (const m of h.maintenance) {
      const pct = m.battery_pct != null ? ` (${m.battery_pct}%)` : '';
      events.push({ at: `${m.check_date}T18:00:00`, title: 'Mantenimiento de viernes', sub: `Batería ${m.battery}${pct} · USB ${m.usb === 'ok' ? 'OK' : 'con falla'}${m.notes ? ` · ${m.notes}` : ''}`, cls: 'text-amber-700' });
    }
    for (const v of h.lab) events.push({ at: v.sent_at, title: v.returned_at ? 'Laboratorio (regresó)' : 'Enviada a laboratorio', sub: v.result ? `${v.reason} → ${v.result}` : v.reason, cls: 'text-violet-700' });
    events.sort((x, y) => y.at.localeCompare(x.at));
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/30" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <aside role="dialog" aria-label={`Ficha ${l.id}`} className="h-full w-full max-w-xl overflow-y-auto bg-slate-50 p-5 shadow-2xl">
        <div className="mb-4 flex items-start justify-between">
          <div><h3 className="text-xl font-bold text-gray-900">{l.id}{room && <> · {room.name}</>}</h3><p className="text-sm text-gray-500">{l.brand} {l.model} · Serie {l.serial_number}</p></div>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="rounded-lg p-1 text-gray-400 hover:bg-gray-200"><X className="h-5 w-5" /></button>
        </div>
        <div className="mb-4 flex flex-wrap gap-2">
          {l.condition !== 'laboratorio' && !['entregada', 'en_calle'].includes(l.condition) && <Btn tone="violet" icon={<FlaskConical className="h-4 w-4" />} onClick={() => onAction({ kind: 'lab', laptop: l.id })}>Enviar a laboratorio</Btn>}
          {l.condition === 'laboratorio' && <Btn tone="violet" onClick={() => onAction({ kind: 'regreso', laptop: l.id })}>Registrar regreso</Btn>}
          <Btn tone="danger" icon={<AlertTriangle className="h-4 w-4" />} onClick={() => onAction({ kind: 'falla', laptop: l.id })}>Reportar falla</Btn>
          <Btn tone="ghost" icon={<Fingerprint className="h-4 w-4" />} onClick={() => onAction({ kind: 'lector', laptop: l.id })}>{r ? 'Cambiar lector' : 'Ligar lector'}</Btn>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Card className="p-4">
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-500">Estado</p>
            <Pill cls={conditionMeta[l.condition].cls}>{conditionMeta[l.condition].icon}{conditionMeta[l.condition].label}</Pill>
            <p className="mt-2 text-xs text-gray-500">{l.pool === 'sala' ? (room ? `${room.name} (fija)` : 'De sala, sin sala') : 'Firmas a calle'}</p>
          </Card>
          <Card className="p-4">
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-500">Lector ligado</p>
            {r ? <><p className="font-mono font-bold">{r.serial_number}</p><Pill cls={readerMeta[r.status].cls}>{readerMeta[r.status].label}</Pill></> : <p className="text-sm italic text-gray-400">Sin lector</p>}
          </Card>
          <Card className="col-span-2 p-4">
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-500">Último mantenimiento</p>
            {lastM ? <div className="flex flex-wrap gap-4 text-sm">
              <span>{fmtDate(lastM.check_date)}</span>
              <span className="flex items-center gap-1"><Battery className="h-4 w-4 text-gray-400" />{lastM.battery}{lastM.battery_pct != null && ` · ${lastM.battery_pct}%`}</span>
              <span className="flex items-center gap-1"><Usb className="h-4 w-4 text-gray-400" />{lastM.usb === 'ok' ? 'OK' : 'Falla'}</span>
            </div> : <p className="text-sm text-gray-400">{h ? 'Sin registros' : '…'}</p>}
          </Card>
        </div>
        <Card className="mt-3 p-4">
          <p className="mb-3 text-xs font-bold uppercase tracking-wide text-gray-500">Historial del equipo</p>
          {err ? <p className="text-sm text-red-600">{err}</p> : !h ? <Loading /> : events.length === 0 ? <p className="text-sm text-gray-400">Sin movimientos todavía.</p> : (
            <ol className="space-y-3 text-sm">
              {events.map((e, i) => (
                <li key={i} className="flex gap-3"><span className="w-28 shrink-0 text-xs text-gray-400">{fmtDateTime(e.at)}</span>
                  <div><p className={`font-semibold ${e.cls}`}>{e.title} {e.pill && <Pill cls={e.pill.cls}>{e.pill.label}</Pill>}</p><p className="text-xs text-gray-500">{e.sub}</p></div></li>
              ))}
            </ol>
          )}
        </Card>
      </aside>
    </div>
  );
}
