import { useEffect, useState } from 'react';
import { ConciergeBell, Laptop as LaptopIcon, FileText, Fingerprint, AlertTriangle, Search, Plus, Lock, UserMinus } from 'lucide-react';
import { Card, PageTitle, Pill, Btn, Empty, borrowerMeta, fmtTime, duration, localISODate, fmtDate, inputCls, initials, Modal, Field,
  Segmented, ErrorNote, errorText, type BorrowerKind } from '../../lib/ui';
import type { StaffData, RoomView } from './data';
import type { RoomLoanRow } from '../../lib/supabase';
import { loansOfDay, addPerson, removePerson } from '../../services/salasService';
import { EntregarModal, RecibirModal, ReportarFallaModal } from './modals';
import { LaptopTile } from './SalasScreen';

export function RecepcionScreen({ data, admin, reload }: { data: StaffData; admin: boolean; reload: () => void }) {
  const [dialog, setDialog] = useState<null | { kind: 'entregar'; room?: string } | { kind: 'recibir'; view: RoomView } | { kind: 'falla'; laptop?: string }>(null);
  const [today, setToday] = useState<RoomLoanRow[]>([]);
  const [, tick] = useState(0);
  const close = () => setDialog(null);
  const refresh = () => { reload(); loansOfDay(localISODate()).then(setToday).catch(() => setToday([])); };
  useEffect(() => { loansOfDay(localISODate()).then(setToday).catch(() => setToday([])); }, [data]);
  useEffect(() => { const t = setInterval(() => tick(x => x + 1), 30_000); return () => clearInterval(t); }, []);

  const out = data.roomViews.filter(v => v.loan);
  const avail = data.roomViews.filter(v => v.laptop?.condition === 'disponible');
  const blocked = data.roomViews.filter(v => !v.laptop || ['con_falla', 'laboratorio'].includes(v.laptop.condition));
  const returnedToday = today.filter(l => l.received_at);

  return (
    <>
      <PageTitle title="Recepción" subtitle={`Entrega y recepción de laptops de sala · ${fmtDate(localISODate())}`}
        action={<Btn icon={<ConciergeBell className="h-4 w-4" />} onClick={() => setDialog({ kind: 'entregar' })} disabled={avail.length === 0}>Entregar laptop</Btn>} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          <p className="text-xs font-bold uppercase tracking-wide text-gray-500">Entregadas ahora ({out.length})</p>
          {out.length === 0 && <Empty>No hay laptops de sala prestadas.</Empty>}
          {out.map(v => {
            const loan = v.loan!;
            return (
              <Card key={loan.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="flex items-center gap-4">
                  <div className="grid h-11 w-11 place-items-center rounded-xl bg-amber-100 text-amber-700"><LaptopIcon className="h-5 w-5" /></div>
                  <div>
                    <p className="font-bold text-gray-900">{loan.laptop_id} <span className="font-normal text-gray-500">· {v.room.name}</span></p>
                    <p className="flex items-center gap-2 text-sm text-gray-700">{loan.borrower_name}<Pill cls={borrowerMeta[loan.borrower_kind].cls}>{borrowerMeta[loan.borrower_kind].label}</Pill></p>
                    <div className="mt-1 flex gap-1.5">{loan.signature === 'fe_hechos'
                      ? <Pill cls="bg-slate-100 text-slate-700 ring-slate-400/20"><FileText className="h-3 w-3" />Fe de hechos</Pill>
                      : <Pill cls="bg-teal-50 text-teal-700 ring-teal-600/20"><Fingerprint className="h-3 w-3" />Biométricos con INE</Pill>}</div>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-500">Entregada {fmtTime(loan.delivered_at)}</p>
                  <p className="text-lg font-bold text-gray-900">{duration(loan.delivered_at)}</p>
                  <div className="mt-1 flex justify-end gap-1.5">
                    <Btn size="sm" tone="soft-danger" onClick={() => setDialog({ kind: 'falla', laptop: loan.laptop_id })}>Falla</Btn>
                    <Btn size="sm" tone="success" onClick={() => setDialog({ kind: 'recibir', view: v })}>Recibir</Btn>
                  </div>
                </div>
              </Card>
            );
          })}

          <p className="pt-2 text-xs font-bold uppercase tracking-wide text-gray-500">Regresadas hoy ({returnedToday.length})</p>
          {returnedToday.length === 0 ? <p className="text-sm text-gray-400">Todavía ninguna.</p> : (
            <Card className="overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-50/80 text-left text-[11px] uppercase tracking-wide text-gray-500"><tr><th className="px-4 py-2">Laptop</th><th>Persona</th><th>Firma</th><th>Entrega</th><th>Regreso</th><th className="pr-4">Duración</th></tr></thead>
                <tbody className="divide-y divide-gray-100">
                  {returnedToday.map(l => (
                    <tr key={l.id}><td className="px-4 py-2 font-semibold">{data.laptopLabel(l.laptop_id)}</td><td>{l.borrower_name}</td>
                      <td className="text-xs">{l.signature === 'fe_hechos' ? 'Fe de hechos' : 'Biométrico'}</td>
                      <td>{fmtTime(l.delivered_at)}</td><td>{fmtTime(l.received_at)}</td><td className="pr-4">{duration(l.delivered_at, l.received_at)}</td></tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}
        </div>
        <div className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-wide text-gray-500">Disponibles para entregar ({avail.length})</p>
          {avail.map(v => (
            <div key={v.room.id} className="space-y-1">
              <p className="text-xs font-semibold text-gray-600">{v.room.name}</p>
              <LaptopTile data={data} l={v.laptop!} admin={admin} onAction={d => d.kind === 'entregar' ? setDialog({ kind: 'entregar', room: v.room.id }) : d.kind === 'falla' ? setDialog({ kind: 'falla', laptop: v.laptop!.id }) : undefined} />
            </div>
          ))}
          <div className="flex items-center justify-between pt-2">
            <p className="text-xs font-bold uppercase tracking-wide text-gray-500">No disponibles ({blocked.length})</p>
            <Btn size="sm" tone="soft-danger" icon={<AlertTriangle className="h-3 w-3" />} onClick={() => setDialog({ kind: 'falla' })}>Reportar falla</Btn>
          </div>
          {blocked.map(v => !v.laptop ? (
            <div key={v.room.id} className="rounded-xl border-2 border-dashed border-gray-200 px-3 py-2.5 text-sm text-gray-600"><b>{v.room.name}</b>: sin laptop configurada</div>
          ) : v.laptop.condition === 'laboratorio' ? (
            <div key={v.room.id} className="rounded-xl border-2 border-dashed border-violet-200 bg-violet-50/40 px-3 py-2.5 text-sm"><p className="font-bold text-violet-800">{v.room.name}: sin laptop</p><p className="text-[11px] text-violet-700">{v.laptop.id} en laboratorio · sin laptop temporal</p></div>
          ) : (
            <div key={v.room.id} className="space-y-1"><p className="text-xs font-semibold text-gray-600">{v.room.name}</p><LaptopTile data={data} l={v.laptop} admin={admin} /></div>
          ))}
        </div>
      </div>

      {dialog?.kind === 'entregar' && <EntregarModal data={data} initialRoom={dialog.room} onClose={close} onSaved={refresh} />}
      {dialog?.kind === 'recibir' && dialog.view.loan && <RecibirModal loan={dialog.view.loan} roomName={dialog.view.room.name} onClose={close} onSaved={refresh} />}
      {dialog?.kind === 'falla' && <ReportarFallaModal data={data} admin={admin} initialLaptop={dialog.laptop} onClose={close} onSaved={refresh} />}
    </>
  );
}

// ---------- Personas ----------
export function PersonasScreen({ data, admin, reload }: { data: StaffData; admin: boolean; reload: () => void }) {
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState<BorrowerKind | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const match = (s: string, d?: string | null) => `${s} ${d ?? ''}`.toLowerCase().includes(q.trim().toLowerCase());
  const holderOf = (name: string) => data.openLoans.find(l => l.borrower_name === name);
  const lists: { kind: BorrowerKind; title: string; note?: string; rows: { id: string; name: string; detail?: string | null }[] }[] = [
    { kind: 'abogado', title: 'Abogados', rows: data.abogados.filter(p => match(p.name, p.detail)) },
    { kind: 'asistente', title: 'Asistentes', rows: data.asistentes.filter(p => p.active && match(p.name, p.detail)) },
    { kind: 'pasante', title: 'Pasantes', note: 'se capturan a mano', rows: data.pasantes.filter(p => match(p.name)) },
  ];
  const remove = async (kind: BorrowerKind, id: string, name: string) => {
    if (!window.confirm(`¿Quitar a ${name} de la lista?`)) return;
    try { await removePerson(kind, id); setErr(null); reload(); } catch (e) { setErr(errorText(e)); }
  };
  return (
    <>
      <PageTitle title="Pasantes, asistentes y abogados" subtitle="Cualquiera de ellos puede recibir la laptop de la sala que le toque."
        action={<div className="flex flex-wrap items-center gap-2">
          <div className="relative w-64"><Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" /><input className={`${inputCls} pl-9`} placeholder="Buscar persona…" value={q} onChange={e => setQ(e.target.value)} aria-label="Buscar persona" /></div>
          {admin ? <Btn icon={<Plus className="h-4 w-4" />} onClick={() => setAdding('pasante')}>Agregar persona</Btn>
            : <Pill cls="bg-slate-100 text-slate-600 ring-slate-400/20"><Lock className="h-3 w-3" />Altas y bajas: Sistemas</Pill>}
        </div>} />
      <ErrorNote error={err} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {lists.map(list => (
          <Card key={list.kind} className="p-5">
            <p className="mb-2 font-bold text-gray-900">{list.title} <span className="text-sm font-normal text-gray-400">({list.rows.length})</span>{list.note && <span className="ml-2 text-[11px] font-normal text-gray-400">{list.note}</span>}</p>
            {list.rows.length === 0 ? <p className="py-4 text-sm text-gray-400">{q ? 'Sin coincidencias' : 'Nadie capturado todavía'}</p> : (
              <ul className="max-h-[60vh] divide-y divide-gray-100 overflow-y-auto pr-1">
                {list.rows.map(p => {
                  const has = holderOf(p.name);
                  return (
                    <li key={p.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                      <span className="flex min-w-0 items-center gap-2">
                        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-notaria-50 text-[11px] font-bold text-notaria-700">{initials(p.name)}</span>
                        <span className="min-w-0"><span className="block truncate">{p.name}</span>{p.detail && <span className="block truncate text-[11px] text-gray-500">{p.detail}</span>}</span>
                      </span>
                      <span className="flex shrink-0 items-center gap-1">
                        {has && <Pill cls="bg-amber-50 text-amber-700 ring-amber-600/20">{has.laptop_id}</Pill>}
                        {admin && <button type="button" title="Quitar" aria-label={`Quitar a ${p.name}`} onClick={() => remove(list.kind, p.id, p.name)} className="rounded p-1 text-gray-300 hover:bg-red-50 hover:text-red-600"><UserMinus className="h-3.5 w-3.5" /></button>}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        ))}
      </div>
      {adding && <AddPersonModal initial={adding} onClose={() => setAdding(null)} onSaved={reload} />}
    </>
  );
}

function AddPersonModal({ initial, onClose, onSaved }: { initial: BorrowerKind; onClose: () => void; onSaved: () => void }) {
  const [kind, setKind] = useState<BorrowerKind>(initial);
  const [names, setNames] = useState('');
  const [detail, setDetail] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const save = async () => {
    const list = names.split('\n').map(s => s.trim()).filter(Boolean);
    if (!list.length) { setErr('Escribe al menos un nombre'); return; }
    setBusy(true); setErr(null);
    try { for (const n of list) await addPerson(kind, n, detail); onSaved(); onClose(); }
    catch (e) { setErr(errorText(e)); } finally { setBusy(false); }
  };
  return (
    <Modal title="Agregar personas" icon={<Plus className="h-4 w-4" />} onClose={onClose}
      footer={<><Btn tone="ghost" onClick={onClose}>Cancelar</Btn><Btn busy={busy} onClick={save}>Guardar</Btn></>}>
      <Field group label="Tipo"><Segmented value={kind} onChange={setKind} options={[{ value: 'pasante', label: 'Pasante' }, { value: 'asistente', label: 'Asistente' }, { value: 'abogado', label: 'Abogado' }]} /></Field>
      <Field label="Nombre(s)" hint="Uno por renglón: puedes pegar varios a la vez."><textarea rows={4} className={inputCls} value={names} onChange={e => setNames(e.target.value)} /></Field>
      {kind !== 'pasante' && <Field label="Puesto / equipo (opcional)"><input className={inputCls} value={detail} onChange={e => setDetail(e.target.value)} placeholder="Ej. Asist. A · equipo Lic. Rocha Arreola" /></Field>}
      <ErrorNote error={err} />
    </Modal>
  );
}
