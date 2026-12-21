// PROTOTIPO DE PANTALLAS — solo para revisión. Datos ficticios, sin conexión a Supabase.
// Se abre en /prototype.html#<pantalla>. No forma parte del build de producción.
import { useEffect, useState, type ReactNode } from 'react';
import {
  LayoutGrid, ConciergeBell, Wrench, AlertTriangle, Fingerprint, Users, BookUser, LogOut,
  Laptop as LaptopIcon, CheckCircle2, Clock, Car, FlaskConical, ShieldCheck, Battery, Usb,
  X, ArrowRightLeft, FileText, Plus, Search, Lock, CalendarDays, Hash, RefreshCw, Ban,
} from 'lucide-react';
import { rooms, laptops, readers, incidents, pasantes, asistentes, abogados, type BorrowerKind, type LaptopState, type ReaderState, type MockLaptop } from './mockData';

type Role = 'admin' | 'recepcion';

// ---------- piezas comunes ----------
const laptopState: Record<LaptopState, { label: string; cls: string; icon: ReactNode }> = {
  disponible: { label: 'Disponible', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20', icon: <CheckCircle2 className="h-3 w-3" /> },
  entregada: { label: 'Entregada', cls: 'bg-amber-50 text-amber-700 ring-amber-600/20', icon: <Clock className="h-3 w-3" /> },
  en_calle: { label: 'En calle', cls: 'bg-sky-50 text-sky-700 ring-sky-600/20', icon: <Car className="h-3 w-3" /> },
  con_falla: { label: 'Con falla', cls: 'bg-red-50 text-red-700 ring-red-600/20', icon: <AlertTriangle className="h-3 w-3" /> },
  laboratorio: { label: 'En laboratorio', cls: 'bg-violet-50 text-violet-700 ring-violet-600/20', icon: <FlaskConical className="h-3 w-3" /> },
};
const readerState: Record<ReaderState, { label: string; cls: string }> = {
  activo: { label: 'Activo', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20' },
  con_falla: { label: 'Con falla', cls: 'bg-red-50 text-red-700 ring-red-600/20' },
  reportado_colegio: { label: 'Reportado al Colegio', cls: 'bg-orange-50 text-orange-700 ring-orange-600/20' },
  baja: { label: 'Dado de baja', cls: 'bg-slate-100 text-slate-600 ring-slate-500/20' },
  reemplazo: { label: 'Reemplazo · por desechar', cls: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20' },
};

function Pill({ cls, children }: { cls: string; children: ReactNode }) {
  return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${cls}`}>{children}</span>;
}
function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`bg-white/80 backdrop-blur-sm rounded-2xl border border-gray-200/60 shadow-sm ${className}`}>{children}</div>;
}
function PageTitle({ title, subtitle, action }: { title: string; subtitle: string; action?: ReactNode }) {
  return (
    <div className="flex items-end justify-between mb-5">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">{title}</h2>
        <p className="text-sm text-gray-500 mt-0.5">{subtitle}</p>
      </div>
      {action}
    </div>
  );
}
function Btn({ children, tone = 'primary', icon }: { children: ReactNode; tone?: 'primary' | 'ghost' | 'danger' | 'violet'; icon?: ReactNode }) {
  const tones = {
    primary: 'bg-gradient-to-r from-notaria-600 to-notaria-700 text-white shadow-sm',
    ghost: 'bg-white text-gray-700 ring-1 ring-gray-200',
    danger: 'bg-red-600 text-white shadow-sm',
    violet: 'bg-violet-600 text-white shadow-sm',
  };
  return <button className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium ${tones[tone]}`}>{icon}{children}</button>;
}
function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block"><span className="block text-xs font-semibold text-gray-600 mb-1">{label}</span>{children}</label>;
}
const inputCls = 'w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800';
function Modal({ title, icon, children, footer }: { title: string; icon: ReactNode; children: ReactNode; footer: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[2px] p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <div className="flex items-center gap-3"><div className="grid h-9 w-9 place-items-center rounded-xl bg-notaria-600 text-white">{icon}</div><h3 className="text-lg font-bold text-gray-900">{title}</h3></div>
          <X className="h-5 w-5 text-gray-400" />
        </div>
        <div className="space-y-4 px-6 py-5">{children}</div>
        <div className="flex justify-end gap-2 border-t border-gray-100 px-6 py-4">{footer}</div>
      </div>
    </div>
  );
}

// ---------- layout ----------
const adminNav = [
  { id: 'salas', label: 'Salas', icon: LayoutGrid },
  { id: 'recepcion', label: 'Recepción', icon: ConciergeBell },
  { id: 'mantenimiento', label: 'Mantenimiento', icon: Wrench },
  { id: 'fallas', label: 'Bitácora de fallas', icon: AlertTriangle },
  { id: 'biometricos', label: 'Lectores', icon: Fingerprint },
  { id: 'usuarios', label: 'Usuarios', icon: Users },
];
const recepNav = [
  { id: 'recepcionista', label: 'Salas', icon: LayoutGrid },
  { id: 'recepcion', label: 'Recepción', icon: ConciergeBell },
  { id: 'directorio', label: 'Personas', icon: BookUser },
];

function Shell({ role, active, children }: { role: Role; active: string; children: ReactNode }) {
  const nav = role === 'admin' ? adminNav : recepNav;
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-teal-50">
      <header className="sticky top-0 z-40 border-b border-gray-200/50 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          <div className="flex items-center gap-4">
            <img src={`${import.meta.env.BASE_URL}Logo_Notaria121_ALTA.png`} alt="Notaría 121" className="h-10 w-auto" />
            <div><h1 className="text-lg font-bold text-notaria-800 leading-tight">Sistema de Laptops</h1><p className="text-xs text-notaria-600">Notaría 121 · Gestión de equipos</p></div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm font-semibold text-gray-800">{role === 'admin' ? 'Alberto T.' : 'Mariana R.'}</p>
              <p className="text-[11px] font-medium text-notaria-700">{role === 'admin' ? 'Administrador de sistemas' : 'Recepción'}</p>
            </div>
            <div className="grid h-9 w-9 place-items-center rounded-full bg-notaria-100 text-sm font-bold text-notaria-700">{role === 'admin' ? 'AT' : 'MR'}</div>
            <LogOut className="h-4 w-4 text-gray-400" />
          </div>
        </div>
        <nav className="mx-auto flex max-w-7xl gap-1 px-6 pb-2">
          {nav.map(n => (
            <span key={n.id} className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium ${active === n.id ? 'bg-notaria-100 text-notaria-800' : 'text-gray-500'}`}>
              <n.icon className="h-4 w-4" />{n.label}
            </span>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-7xl px-6 py-6">{children}</main>
    </div>
  );
}

const readerOf = (l: MockLaptop) => readers.find(r => r.id === l.readerId);

// ---------- 1. Salas (admin) ----------
function LaptopTile({ l, compact = false, admin = true, actions = true }: { l: MockLaptop; compact?: boolean; admin?: boolean; actions?: boolean }) {
  const isCalle = l.roomId === 'calle';
  const r = readerOf(l);
  const s = laptopState[l.state];
  return (
    <div className="rounded-xl border border-gray-200/70 bg-white p-3">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2">
          <div className="grid h-8 w-8 place-items-center rounded-lg bg-slate-100 text-slate-600"><LaptopIcon className="h-4 w-4" /></div>
          <div><p className="text-sm font-bold text-gray-900">{l.id}</p><p className="text-[11px] text-gray-500">{l.model}</p></div>
        </div>
        <Pill cls={s.cls}>{s.icon}{s.label}</Pill>
      </div>
      {!compact && (
        <div className="mt-2.5 space-y-1 text-[12px]">
          <div className="flex items-center gap-1.5 text-gray-600"><Fingerprint className="h-3.5 w-3.5 text-gray-400" />{r ? <>{r.serial} <Pill cls={readerState[r.state].cls}>{readerState[r.state].label}</Pill></> : <span className="italic text-gray-400">Sin lector ligado</span>}</div>
          {r && r.state !== 'activo' && ['disponible', 'entregada'].includes(l.state) && <div className="text-[11px] font-medium text-amber-700">{r.state === 'reemplazo' ? 'Esperando lector nuevo · ' : ''}Solo fe de hechos</div>}
          {l.holder && <div className="flex items-center gap-1.5 text-gray-700"><Users className="h-3.5 w-3.5 text-gray-400" />{l.holder}{l.since && <span className="text-gray-400">· desde {l.since}</span>}</div>}
        </div>
      )}
      {actions && !compact && (
        <div className="mt-3 flex flex-wrap gap-1.5 border-t border-gray-100 pt-2.5">
          {!admin && isCalle ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-gray-400"><Lock className="h-3 w-3" />La gestiona Sistemas</span>
          ) : (
            <>
              {!admin && l.state === 'disponible' && <span className="rounded-lg bg-notaria-600 px-2 py-1 text-[11px] font-semibold text-white">Entregar</span>}
              {!admin && l.state === 'entregada' && <span className="rounded-lg bg-emerald-600 px-2 py-1 text-[11px] font-semibold text-white">Recibir</span>}
              <span className="rounded-lg bg-red-50 px-2 py-1 text-[11px] font-semibold text-red-700">Reportar falla</span>
              {admin && <span className="rounded-lg bg-gray-50 px-2 py-1 text-[11px] font-semibold text-gray-600">Ficha</span>}
            </>
          )}
        </div>
      )}
    </div>
  );
}

function SalasScreen({ admin }: { admin: boolean }) {
  // Recepción no ve las laptops de firmas a calle (ni en los contadores)
  const visible = admin ? laptops : laptops.filter(l => l.roomId !== 'calle');
  const states = (Object.keys(laptopState) as LaptopState[]).filter(k => admin || k !== 'en_calle');
  const counts = (st: LaptopState) => visible.filter(l => l.state === st).length;
  return (
    <>
      <PageTitle title="Asignación por sala" subtitle={admin ? '8 salas, cada una con su laptop fija. Más las 5 laptops de firmas a calle.' : 'Entrega, recibe y reporta fallas de las laptops de las 8 salas.'}
        action={admin ? <Btn tone="ghost" icon={<ArrowRightLeft className="h-4 w-4" />}>Reemplazo definitivo de laptop</Btn> : undefined} />
      <div className={`mb-5 grid gap-3 ${admin ? 'grid-cols-5' : 'grid-cols-4'}`}>
        {states.map(k => (
          <Card key={k} className="px-4 py-3"><p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">{laptopState[k].label}</p><p className="text-2xl font-bold text-gray-900">{counts(k)}</p></Card>
        ))}
      </div>
      <div className="grid grid-cols-4 gap-4">
        {rooms.filter(r => r.kind === 'sala').map(room => (
          <Card key={room.id} className="p-3">
            <div className="mb-2 flex items-center gap-2 px-1"><div className="grid h-7 w-7 place-items-center rounded-lg bg-notaria-600 text-xs font-bold text-white">{room.name.replace('Sala ', '')}</div><p className="font-bold text-gray-900">{room.name}</p></div>
            {laptops.filter(l => l.roomId === room.id).map(l => l.state === 'laboratorio' ? (
              <div key={l.id} className="rounded-xl border-2 border-dashed border-violet-200 bg-violet-50/40 p-3 text-center">
                <FlaskConical className="mx-auto mb-1 h-5 w-5 text-violet-500" />
                <p className="text-sm font-bold text-violet-800">Sala sin laptop</p>
                <p className="text-[11px] text-violet-700">{l.id} en laboratorio desde 15 dic</p>
                <p className="text-[11px] text-violet-600">Regreso estimado: 08 ene · sin laptop temporal</p>
                {!admin && <p className="mt-2 text-[11px] font-medium text-gray-400">No se puede entregar</p>}
                {admin && <span className="mt-2 inline-block rounded-lg bg-violet-600 px-2 py-1 text-[11px] font-semibold text-white">Registrar regreso</span>}
              </div>
            ) : <LaptopTile key={l.id} l={l} admin={admin} />)}
          </Card>
        ))}
      </div>
      {admin && (
        <Card className="mt-4 p-4">
          <div className="mb-3 flex items-center gap-2"><div className="grid h-8 w-8 place-items-center rounded-lg bg-sky-600 text-white"><Car className="h-4 w-4" /></div><div><p className="font-bold text-gray-900">Firmas a calle</p><p className="text-[11px] text-gray-500">5 laptops que salen con abogado y pasante (flujo de asignación actual, con módem). Recepción no las ve.</p></div></div>
          <div className="grid grid-cols-5 gap-2">{laptops.filter(l => l.roomId === 'calle').map(l => <LaptopTile key={l.id} l={l} admin={admin} />)}</div>
        </Card>
      )}
    </>
  );
}

// ---------- 2. Ficha de laptop ----------
function FichaScreen() {
  const l = laptops.find(x => x.id === 'LAP-S06')!;
  const r = readerOf(l)!;
  return (
    <>
      <PageTitle title="LAP-S06 · Sala 6" subtitle="HP ProBook 440 · Serie 5CD3271XQ" action={<div className="flex gap-2"><Btn tone="ghost" icon={<ArrowRightLeft className="h-4 w-4" />}>Reemplazo definitivo</Btn><Btn tone="violet" icon={<FlaskConical className="h-4 w-4" />}>Enviar a laboratorio</Btn><Btn tone="danger" icon={<AlertTriangle className="h-4 w-4" />}>Reportar falla</Btn></div>} />
      <div className="grid grid-cols-3 gap-4">
        <Card className="p-5">
          <p className="mb-3 text-xs font-bold uppercase tracking-wide text-gray-500">Estado</p>
          <Pill cls={laptopState[l.state].cls}>{laptopState[l.state].icon}{laptopState[l.state].label}</Pill>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-gray-500">Sala</dt><dd className="font-medium">Sala 6 (fija)</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">Último mantenimiento</dt><dd className="font-medium">Vie 12 dic</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">Fallas abiertas</dt><dd className="font-medium text-red-600">1</dd></div>
          </dl>
        </Card>
        <Card className="p-5">
          <p className="mb-3 text-xs font-bold uppercase tracking-wide text-gray-500">Lector biométrico ligado</p>
          <div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-slate-100"><Fingerprint className="h-5 w-5 text-slate-600" /></div><div><p className="font-bold">{r.serial}</p><Pill cls={readerState[r.state].cls}>{readerState[r.state].label}</Pill></div></div>
          <div className="mt-4 flex flex-wrap gap-1.5">
            <span className="rounded-lg bg-orange-50 px-2 py-1 text-[11px] font-semibold text-orange-700">Reportar al Colegio</span>
            <span className="rounded-lg bg-indigo-50 px-2 py-1 text-[11px] font-semibold text-indigo-700">Marcar para reemplazo</span>
            <span className="rounded-lg bg-gray-50 px-2 py-1 text-[11px] font-semibold text-gray-600">Dar de baja</span>
          </div>
        </Card>
        <Card className="p-5">
          <p className="mb-3 text-xs font-bold uppercase tracking-wide text-gray-500">Mantenimiento del viernes 12 dic</p>
          <div className="space-y-2 text-sm">
            <div className="flex items-center justify-between"><span className="flex items-center gap-2"><Battery className="h-4 w-4 text-gray-400" />Batería</span><Pill cls="bg-amber-50 text-amber-700 ring-amber-600/20">Regular · 71%</Pill></div>
            <div className="flex items-center justify-between"><span className="flex items-center gap-2"><Usb className="h-4 w-4 text-gray-400" />Puerto USB</span><Pill cls="bg-red-50 text-red-700 ring-red-600/20">Falla</Pill></div>
            <p className="rounded-lg bg-gray-50 p-2 text-xs text-gray-600">“USB izquierdo flojo; el lector se desconecta.” — Alberto</p>
          </div>
        </Card>
      </div>
      <Card className="mt-4 p-5">
        <p className="mb-3 text-xs font-bold uppercase tracking-wide text-gray-500">Historial del equipo</p>
        <ol className="space-y-3 text-sm">
          {[
            ['17 dic 10:12', 'Falla F-0042 reportada por Recepción', 'Puerto USB izquierdo no reconoce el lector', 'text-red-600'],
            ['12 dic 17:30', 'Mantenimiento de viernes', 'Batería regular, USB con falla', 'text-amber-600'],
            ['11 dic 13:00', 'Recibida en recepción', 'Pas. Jorge Méndez · Biométrico con INE · 2 h 15 min', 'text-gray-600'],
            ['02 mar 2025 09:00', 'Ligada a Sala 6', 'por Raúl (Sistemas)', 'text-gray-600'],
          ].map(([d, t, s, c]) => (
            <li key={d} className="flex gap-4"><span className="w-28 shrink-0 text-xs text-gray-400">{d}</span><div><p className={`font-semibold ${c}`}>{t}</p><p className="text-xs text-gray-500">{s}</p></div></li>
          ))}
        </ol>
      </Card>
    </>
  );
}

function ReportarFallaModal({ recepcion = false }: { recepcion?: boolean }) {
  return (
    <Modal title="Reportar falla" icon={<AlertTriangle className="h-4 w-4" />} footer={<><Btn tone="ghost">Cancelar</Btn><Btn tone="danger">Registrar falla</Btn></>}>
      <div className="grid grid-cols-2 gap-3">
        {recepcion
          ? <Field label="Sala"><select className={inputCls}><option>Sala 6 · LAP-S06</option></select></Field>
          : <Field label="Laptop"><select className={inputCls}><option>Sala 6 · LAP-S06</option><option>CAL-01 (firmas a calle)</option></select></Field>}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="¿Qué falla?"><div className="flex rounded-xl bg-gray-100 p-1 text-sm font-medium"><span className="flex-1 rounded-lg bg-white py-1.5 text-center shadow-sm">Laptop</span><span className="flex-1 py-1.5 text-center text-gray-500">Lector</span></div></Field>
        <Field label="Tipo de falla"><select className={inputCls}><option>Puerto USB</option><option>Batería</option><option>Pantalla</option><option>No enciende</option><option>Software / Firma</option><option>Lector no captura</option><option>Otra</option></select></Field>
      </div>
      <Field label="Descripción"><textarea rows={3} className={inputCls} defaultValue="El puerto USB izquierdo no reconoce el lector; con el derecho sí funciona." /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="¿Se puede seguir usando?"><select className={inputCls}><option>Sí, con limitaciones</option><option>No, retirar de la sala</option></select></Field>
        <Field label="Detectada por"><input className={inputCls} defaultValue="Mariana R. (Recepción)" /></Field>
      </div>
      {recepcion && <p className="flex items-center gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-700"><Lock className="h-4 w-4" />Recepción solo ve y reporta las laptops de las 8 salas y sus lectores.</p>}
      <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">Si eliges “No, retirar de la sala”, la laptop pasa a <b>Con falla</b> y deja de aparecer como disponible en recepción.</p>
    </Modal>
  );
}

// ---------- 3. Lectores biométricos ----------
function BiometricosScreen() {
  const lapOf = (id: string | null) => laptops.find(l => l.id === id);
  return (
    <>
      <PageTitle title="Lectores biométricos" subtitle="Cada lector está ligado a una laptop. El historial de estados queda guardado." action={<Btn icon={<Plus className="h-4 w-4" />}>Registrar lector</Btn>} />
      <div className="mb-4 flex gap-2">{(Object.keys(readerState) as ReaderState[]).map(k => <Pill key={k} cls={readerState[k].cls}>{readerState[k].label} · {readers.filter(r => r.state === k).length}</Pill>)}</div>
      <Card className="overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50/80 text-left text-[11px] uppercase tracking-wide text-gray-500"><tr><th className="px-4 py-2.5">Serie</th><th>Laptop / sala</th><th>Estado</th><th>Colegio de Notarios</th><th>Reemplazo</th><th className="pr-4 text-right">Acciones</th></tr></thead>
          <tbody className="divide-y divide-gray-100">
            {readers.map(r => {
              const l = lapOf(r.laptopId);
              const repl = r.replacedBy ? readers.find(x => x.id === r.replacedBy) : r.replaces ? readers.find(x => x.id === r.replaces) : undefined;
              return (
                <tr key={r.id} className={r.state === 'baja' ? 'opacity-60' : ''}>
                  <td className="px-4 py-2.5 font-mono font-semibold">{r.serial}</td>
                  <td>{l ? <span><b>{l.id}</b> <span className="text-gray-500">· {rooms.find(x => x.id === l.roomId)?.name}</span></span> : <span className="italic text-gray-400">Sin laptop</span>}</td>
                  <td><Pill cls={readerState[r.state].cls}>{readerState[r.state].label}</Pill></td>
                  <td className="text-xs">{r.colegioFolio ? <div><div className="flex items-center gap-1"><CalendarDays className="h-3 w-3 text-gray-400" />{r.colegioDate}</div><div className="flex items-center gap-1 font-mono"><Hash className="h-3 w-3 text-gray-400" />{r.colegioFolio}</div></div> : <span className="text-gray-300">—</span>}</td>
                  <td className="text-xs">{r.state === 'reemplazo'
                    ? <span className="flex flex-col gap-1"><span className="text-indigo-700">Se va a desechar · esperando lector nuevo</span><span className="w-fit rounded-lg bg-indigo-600 px-2 py-0.5 text-[11px] font-semibold text-white">Ligar lector nuevo</span></span>
                    : repl ? <span className="flex items-center gap-1"><RefreshCw className="h-3 w-3 text-indigo-500" />{r.replacedBy ? 'Sustituido por ' : 'Sustituye a '}<b className="font-mono">{repl.serial}</b></span> : <span className="text-gray-300">—</span>}</td>
                  <td className="pr-4 text-right"><span className="inline-flex gap-1">
                    <span className="rounded-lg bg-red-50 px-2 py-1 text-[11px] font-semibold text-red-700">Falla</span>
                    <span className="rounded-lg bg-orange-50 px-2 py-1 text-[11px] font-semibold text-orange-700">Colegio</span>
                    <span className="rounded-lg bg-gray-50 px-2 py-1 text-[11px] font-semibold text-gray-600"><Ban className="inline h-3 w-3" /></span>
                  </span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    </>
  );
}

function ColegioModal() {
  return (
    <Modal title="Reportar lector al Colegio de Notarios" icon={<FileText className="h-4 w-4" />} footer={<><Btn tone="ghost">Cancelar</Btn><Btn>Guardar reporte</Btn></>}>
      <div className="rounded-xl bg-gray-50 p-3 text-sm"><b className="font-mono">P320E09641</b> · ligado a LAP-S06 (Sala 6) · falla F-0041</div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Fecha del reporte"><input className={inputCls} defaultValue="17/12/2026" /></Field>
        <Field label="Folio del Colegio"><input className={inputCls} defaultValue="CNCDMX-2026-02011" /></Field>
      </div>
      <Field label="Observaciones"><textarea rows={2} className={inputCls} defaultValue="Se entrega lector en oficinas del Colegio; esperan reposición en 10 días hábiles." /></Field>
      <Field label="Lector de reemplazo (opcional)"><select className={inputCls}><option>— Todavía no llega —</option><option>P320E10305 (en bodega)</option></select></Field>
    </Modal>
  );
}

// ---------- 4. Bitácora de fallas ----------
const incStatus = {
  abierta: ['Abierta', 'bg-red-50 text-red-700 ring-red-600/20'],
  en_revision: ['En revisión', 'bg-amber-50 text-amber-700 ring-amber-600/20'],
  enviada_laboratorio: ['En laboratorio', 'bg-violet-50 text-violet-700 ring-violet-600/20'],
  reportada_colegio: ['Reportada al Colegio', 'bg-orange-50 text-orange-700 ring-orange-600/20'],
  resuelta: ['Resuelta', 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'],
} as const;
function FallasScreen() {
  return (
    <>
      <PageTitle title="Bitácora de fallas" subtitle="Laptops y lectores. Cada falla tiene seguimiento hasta que se resuelve." action={<Btn tone="danger" icon={<AlertTriangle className="h-4 w-4" />}>Reportar falla</Btn>} />
      <div className="mb-4 flex items-center gap-2">
        <div className="relative w-72"><Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" /><input className={`${inputCls} pl-9`} placeholder="Buscar equipo, folio, descripción…" /></div>
        {['Todas', 'Abiertas', 'Laptops', 'Lectores', 'Este mes'].map((f, i) => <span key={f} className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${i === 1 ? 'bg-notaria-100 text-notaria-800' : 'bg-white text-gray-600 ring-1 ring-gray-200'}`}>{f}</span>)}
      </div>
      <Card className="overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50/80 text-left text-[11px] uppercase tracking-wide text-gray-500"><tr><th className="px-4 py-2.5">Folio</th><th>Fecha</th><th>Equipo</th><th>Descripción</th><th>Reportó</th><th>Estado</th></tr></thead>
          <tbody className="divide-y divide-gray-100">
            {incidents.map(i => (
              <tr key={i.id}>
                <td className="px-4 py-3 font-mono font-semibold">{i.id}</td>
                <td className="text-xs text-gray-500">{i.date}</td>
                <td><span className="inline-flex items-center gap-1.5">{i.assetKind === 'laptop' ? <LaptopIcon className="h-3.5 w-3.5 text-gray-400" /> : <Fingerprint className="h-3.5 w-3.5 text-gray-400" />}<b className="font-mono">{i.asset}</b></span></td>
                <td className="max-w-xs text-gray-700">{i.summary}</td>
                <td className="text-xs text-gray-500">{i.reportedBy}</td>
                <td><Pill cls={incStatus[i.status][1]}>{incStatus[i.status][0]}</Pill></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </>
  );
}

// ---------- 5. Mantenimiento de viernes ----------
function MantenimientoScreen() {
  const rows = [
    ['LAP-S03 · Sala 3', 'Buena', '92%', 'OK', '', 'done'],
    ['LAP-S04 · Sala 4', 'Buena', '88%', 'OK', '', 'done'],
    ['LAP-S05 · Sala 5', 'Regular', '74%', 'OK', 'Limpieza de teclado', 'done'],
    ['LAP-S06 · Sala 6', 'Regular', '71%', 'Falla', 'USB izquierdo flojo; el lector se desconecta.', 'lab'],
    ['LAP-S07 · Sala 7', '', '', '', '', 'pending'],
    ['LAP-S08 · Sala 8', '—', '', '', 'En laboratorio desde 15 dic', 'inlab'],
    ['LAP-S09 · Sala 9', '', '', '', '', 'pending'],
    ['LAP-S11 · Sala 11', '', '', '', '', 'pending'],
    ['CAL-01 · Calle', '—', '', '', 'En calle, se revisa al regresar', 'skip'],
    ['CAL-02 · Calle', 'Buena', '90%', 'OK', 'Módem y cable completos', 'done'],
    ['CAL-03 · Calle', '—', '', '', 'En calle, se revisa al regresar', 'skip'],
    ['CAL-04 · Calle', '', '', '', '', 'pending'],
    ['CAL-05 · Calle', '—', '', '', 'En calle, se revisa al regresar', 'skip'],
  ];
  const tone = (v: string) => v === 'Buena' || v === 'OK' ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20' : v === 'Regular' ? 'bg-amber-50 text-amber-700 ring-amber-600/20' : v === 'Falla' || v === 'Mala' ? 'bg-red-50 text-red-700 ring-red-600/20' : 'bg-gray-50 text-gray-400 ring-gray-300/30';
  return (
    <>
      <PageTitle title="Mantenimiento del viernes" subtitle="Viernes 18 de diciembre de 2026 · 5 de 12 revisadas · 8 de sala + 5 de calle, 1 en laboratorio" action={<div className="flex gap-2"><Btn tone="ghost" icon={<CalendarDays className="h-4 w-4" />}>Viernes anteriores</Btn><Btn icon={<CheckCircle2 className="h-4 w-4" />}>Cerrar revisión</Btn></div>} />
      <div className="mb-4 h-2 overflow-hidden rounded-full bg-gray-200"><div className="h-full w-1/3 rounded-full bg-notaria-600" /></div>
      <Card className="overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50/80 text-left text-[11px] uppercase tracking-wide text-gray-500"><tr><th className="px-4 py-2.5">Laptop</th><th>Batería</th><th>Salud %</th><th>Puerto USB</th><th>Notas</th><th className="pr-4 text-right">Decisión del encargado</th></tr></thead>
          <tbody className="divide-y divide-gray-100">
            {rows.map(([id, bat, pct, usb, notes, st]) => (
              <tr key={id} className={st === 'pending' ? 'bg-teal-50/40' : ''}>
                <td className="px-4 py-3 font-bold">{id}</td>
                <td>{st === 'pending' ? <select className="rounded-lg border border-gray-200 px-2 py-1 text-xs"><option>Elegir…</option><option>Buena</option><option>Regular</option><option>Mala</option></select> : bat && <Pill cls={tone(bat)}>{bat}</Pill>}</td>
                <td className="text-xs">{st === 'pending' ? <input className="w-16 rounded-lg border border-gray-200 px-2 py-1 text-xs" placeholder="%" /> : pct}</td>
                <td>{st === 'pending' ? <select className="rounded-lg border border-gray-200 px-2 py-1 text-xs"><option>Elegir…</option><option>OK</option><option>Falla</option></select> : usb && <Pill cls={tone(usb)}>{usb}</Pill>}</td>
                <td className="max-w-xs text-xs text-gray-600">{st === 'pending' ? <input className="w-full rounded-lg border border-gray-200 px-2 py-1 text-xs" placeholder="Notas…" /> : notes}</td>
                <td className="pr-4 text-right">
                  {st === 'lab' ? <span className="inline-flex items-center gap-1 rounded-lg bg-violet-600 px-2.5 py-1 text-[11px] font-semibold text-white"><FlaskConical className="h-3 w-3" />Enviar a laboratorio</span>
                    : st === 'done' ? <span className="text-xs font-medium text-emerald-600">{id.startsWith('CAL') ? 'Lista para calle' : 'Sigue en sala'}</span>
                    : st === 'inlab' ? <span className="text-xs font-medium text-violet-600">No se revisa</span>
                    : st === 'skip' ? <span className="text-xs text-gray-400">Pendiente</span>
                    : <span className="rounded-lg bg-notaria-600 px-2.5 py-1 text-[11px] font-semibold text-white">Guardar</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </>
  );
}

function LaboratorioModal() {
  return (
    <Modal title="Enviar a laboratorio" icon={<FlaskConical className="h-4 w-4" />} footer={<><Btn tone="ghost">Mantener en sala</Btn><Btn tone="violet">Confirmar envío</Btn></>}>
      <div className="rounded-xl bg-gray-50 p-3 text-sm"><b>LAP-S06</b> · Sala 6 · Batería regular (71%) · USB con falla · 1 falla abierta (F-0042)</div>
      <Field label="Motivo"><textarea rows={2} className={inputCls} defaultValue="Cambio de puerto USB izquierdo y revisión de batería." /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Laboratorio / proveedor"><input className={inputCls} defaultValue="Soporte externo" /></Field>
        <Field label="Fecha estimada de regreso"><input className={inputCls} defaultValue="08/01/2027" /></Field>
      </div>
      <Field label="Lector ligado"><select className={inputCls}><option>Desligar y guardar en bodega</option><option>Mantener ligado (viaja con la laptop)</option></select></Field>
      <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800"><b>La Sala 6 se quedará sin laptop</b> hasta que se registre el regreso. No se asigna una laptop temporal y recepción no podrá entregar en esa sala.</p>
      <p className="flex items-center gap-2 rounded-xl bg-violet-50 p-3 text-xs text-violet-800"><ShieldCheck className="h-4 w-4" />Solo un administrador de sistemas puede confirmar el envío.</p>
    </Modal>
  );
}

// ---------- 6. Recepción ----------
const roleLabel: Record<BorrowerKind, string> = { pasante: 'Pasante', asistente: 'Asistente', abogado: 'Abogado' };
const roleCls: Record<BorrowerKind, string> = {
  pasante: 'bg-teal-50 text-teal-700 ring-teal-600/20', asistente: 'bg-fuchsia-50 text-fuchsia-700 ring-fuchsia-600/20', abogado: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
};
function RecepcionScreen() {
  const out = laptops.filter(l => l.state === 'entregada');
  const avail = laptops.filter(l => l.state === 'disponible' && l.roomId !== 'calle');
  return (
    <>
      <PageTitle title="Recepción" subtitle="Entrega y recepción de laptops de sala · Jueves 17 de diciembre" action={<Btn icon={<ConciergeBell className="h-4 w-4" />}>Entregar laptop</Btn>} />
      <div className="grid grid-cols-3 gap-4">
        <div className="col-span-2 space-y-3">
          <p className="text-xs font-bold uppercase tracking-wide text-gray-500">Entregadas ahora ({out.length})</p>
          {out.map(l => (
            <Card key={l.id} className="flex items-center justify-between p-4">
              <div className="flex items-center gap-4">
                <div className="grid h-11 w-11 place-items-center rounded-xl bg-amber-100 text-amber-700"><LaptopIcon className="h-5 w-5" /></div>
                <div>
                  <p className="font-bold text-gray-900">{l.id} <span className="font-normal text-gray-500">· {rooms.find(r => r.id === l.roomId)?.name}</span></p>
                  <p className="flex items-center gap-2 text-sm text-gray-700">{l.holder}{l.holderRole && <Pill cls={roleCls[l.holderRole]}>{roleLabel[l.holderRole]}</Pill>}</p>
                  <div className="mt-1 flex gap-1.5">{l.signature === 'fe_hechos' ? <Pill cls="bg-slate-100 text-slate-700 ring-slate-400/20"><FileText className="h-3 w-3" />Fe de hechos</Pill> : <Pill cls="bg-teal-50 text-teal-700 ring-teal-600/20"><Fingerprint className="h-3 w-3" />Biométricos con INE</Pill>}</div>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs text-gray-500">Entregada {l.since}</p>
                <p className="text-lg font-bold text-gray-900">{l.id === 'LAP-S05' ? '2 h 05 min' : l.id === 'LAP-S03' ? '1 h 40 min' : '25 min'}</p>
                <span className="mt-1 inline-block rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white">Recibir</span>
              </div>
            </Card>
          ))}
        </div>
        <div className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-wide text-gray-500">Disponibles para entregar ({avail.length})</p>
          {avail.map(l => <LaptopTile key={l.id} l={l} compact admin={false} />)}
          <p className="text-xs font-bold uppercase tracking-wide text-gray-500 pt-2">No disponibles</p>
          <div className="flex justify-end"><span className="rounded-lg bg-red-50 px-2 py-1 text-[11px] font-semibold text-red-700">Reportar falla de una sala</span></div>
          {laptops.filter(l => l.state === 'con_falla').map(l => <LaptopTile key={l.id} l={l} compact admin={false} />)}
          {laptops.filter(l => l.state === 'laboratorio' && l.roomId !== 'calle').map(l => (
            <div key={l.id} className="rounded-xl border-2 border-dashed border-violet-200 bg-violet-50/40 px-3 py-2.5 text-sm"><p className="font-bold text-violet-800">{rooms.find(r => r.id === l.roomId)?.name}: sin laptop</p><p className="text-[11px] text-violet-700">{l.id} en laboratorio · regreso estimado 08 ene</p></div>
          ))}
        </div>
      </div>
    </>
  );
}

function EntregarModal() {
  return (
    <Modal title="Entregar laptop de sala" icon={<ConciergeBell className="h-4 w-4" />} footer={<><Btn tone="ghost">Cancelar</Btn><Btn>Registrar entrega</Btn></>}>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Sala"><select className={inputCls}><option>Sala 7</option></select></Field>
        <Field label="Laptop de la sala (fija)"><div className={`${inputCls} bg-gray-50`}>LAP-S07 · lector P320E09642 ✓</div></Field>
      </div>
      <Field label="¿A quién le toca la sala?">
        <div className="flex rounded-xl bg-gray-100 p-1 text-sm font-medium"><span className="flex-1 rounded-lg bg-white py-1.5 text-center shadow-sm">Pasante</span><span className="flex-1 py-1.5 text-center text-gray-500">Asistente</span><span className="flex-1 py-1.5 text-center text-gray-500">Abogado</span></div>
      </Field>
      <Field label="Nombre"><select className={inputCls}><option>Paola Núñez</option>{pasantes.map(p => <option key={p}>{p}</option>)}</select></Field>
      <Field label="Tipo de firma">
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl border-2 border-notaria-600 bg-notaria-50 p-3"><Fingerprint className="mb-1 h-5 w-5 text-notaria-700" /><p className="text-sm font-bold text-gray-900">Biométricos con INE</p><p className="text-[11px] text-gray-500">Requiere lector activo</p></div>
          <div className="rounded-xl border border-gray-200 p-3"><FileText className="mb-1 h-5 w-5 text-gray-500" /><p className="text-sm font-bold text-gray-900">Fe de hechos</p><p className="text-[11px] text-gray-500">Sin lector</p></div>
        </div>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Hora de entrega"><input className={inputCls} defaultValue="12:35" /></Field>
        <Field label="Hora de regreso"><div className={`${inputCls} bg-gray-50 text-gray-400`}>Se registra al recibir</div></Field>
      </div>
    </Modal>
  );
}

// ---------- 7. Directorio (recepción) ----------
function DirectorioScreen() {
  const Row = ({ name, detail }: { name: string; detail?: string }) => {
    const has = laptops.find(l => l.holder === name && l.state === 'entregada');
    return (
      <li className="flex items-center justify-between gap-2 py-2 text-sm">
        <span className="flex min-w-0 items-center gap-2">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-notaria-50 text-[11px] font-bold text-notaria-700">{name.replace('Lic. ', '').split(' ').map(s => s[0]).join('').slice(0, 2).toUpperCase()}</span>
          <span className="min-w-0"><span className="block truncate">{name}</span>{detail && <span className="block truncate text-[11px] text-gray-500">{detail}</span>}</span>
        </span>
        {has ? <span className="shrink-0 whitespace-nowrap"><Pill cls={laptopState.entregada.cls}>{has.id}</Pill></span> : null}
      </li>
    );
  };
  const Head = ({ t, n, note }: { t: string; n: number; note?: string }) => (
    <p className="mb-2 font-bold text-gray-900">{t} <span className="text-sm font-normal text-gray-400">({n})</span>{note && <span className="ml-2 text-[11px] font-normal text-gray-400">{note}</span>}</p>
  );
  const half = Math.ceil(asistentes.length / 2);
  return (
    <>
      <PageTitle title="Pasantes, asistentes y abogados" subtitle="Abogados y asistentes según el Organigrama 2026. Cualquiera puede recibir la laptop de la sala que le toque." action={<div className="flex items-center gap-2"><div className="relative w-64"><Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" /><input className={`${inputCls} pl-9`} placeholder="Buscar persona…" /></div><Pill cls="bg-slate-100 text-slate-600 ring-slate-400/20"><Lock className="h-3 w-3" />Altas y bajas: Sistemas</Pill></div>} />
      <div className="grid grid-cols-4 gap-4">
        <Card className="p-5"><Head t="Abogados" n={abogados.length} /><ul className="divide-y divide-gray-100">{abogados.map(p => <Row key={p.name} {...p} />)}</ul></Card>
        <Card className="col-span-2 p-5"><Head t="Asistentes" n={asistentes.length} />
          <div className="grid grid-cols-2 gap-x-6">
            <ul className="divide-y divide-gray-100">{asistentes.slice(0, half).map(p => <Row key={p.name} {...p} />)}</ul>
            <ul className="divide-y divide-gray-100">{asistentes.slice(half).map(p => <Row key={p.name} {...p} />)}</ul>
          </div>
        </Card>
        <Card className="p-5"><Head t="Pasantes" n={pasantes.length} note="se capturan a mano" /><ul className="divide-y divide-gray-100">{pasantes.map(n => <Row key={n} name={n} />)}</ul></Card>
      </div>
    </>
  );
}

// ---------- 8. Usuarios y permisos ----------
function UsuariosScreen() {
  const perms = [
    ['Ver asignación de las 8 salas', true, true], ['Ver laptops de firmas a calle', true, false], ['Ver pasantes, asistentes y abogados', true, true], ['Entregar / recibir laptops de sala', true, true],
    ['Reportar falla de laptops de sala y sus lectores', true, true], ['Entregar / recibir / reportar falla de firmas a calle', true, false],
    ['Registrar mantenimiento del viernes', true, false], ['Enviar a laboratorio', true, false],
    ['Lectores: estados, Colegio, reemplazos', true, false], ['Altas/bajas de laptops, pasantes, asistentes, abogados; reemplazo definitivo de la laptop de una sala', true, false], ['Gestionar usuarios', true, false],
  ] as const;
  return (
    <>
      <PageTitle title="Usuarios y permisos" subtitle="Cuentas de Supabase Auth con un rol asignado" action={<Btn icon={<Plus className="h-4 w-4" />}>Invitar usuario</Btn>} />
      <div className="grid grid-cols-5 gap-4">
        <Card className="col-span-2 p-5">
          <ul className="divide-y divide-gray-100">
            {[['Alberto T.', 'Administrador de sistemas'], ['Raúl G.', 'Administrador de sistemas'], ['Mariana R.', 'Recepción'], ['Lucía P.', 'Recepción']].map(([n, r]) => (
              <li key={n} className="flex items-center justify-between py-3"><div className="flex items-center gap-3"><div className="grid h-9 w-9 place-items-center rounded-full bg-notaria-100 text-xs font-bold text-notaria-700">{n.split(' ').map(s => s[0]).join('')}</div><div><p className="text-sm font-semibold">{n}</p><p className="text-[11px] text-gray-500">correo@notaria121cdmx.com</p></div></div><Pill cls={r.startsWith('Admin') ? 'bg-notaria-50 text-notaria-700 ring-notaria-600/20' : 'bg-sky-50 text-sky-700 ring-sky-600/20'}>{r}</Pill></li>
            ))}
          </ul>
        </Card>
        <Card className="col-span-3 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50/80 text-left text-[11px] uppercase tracking-wide text-gray-500"><tr><th className="px-4 py-2.5">Permiso</th><th className="text-center">Admin sistemas</th><th className="text-center">Recepción</th></tr></thead>
            <tbody className="divide-y divide-gray-100">{perms.map(([p, a, r]) => (
              <tr key={p}><td className="px-4 py-2.5">{p}</td><td className="text-center">{a ? <CheckCircle2 className="mx-auto h-4 w-4 text-emerald-600" /> : <X className="mx-auto h-4 w-4 text-gray-300" />}</td><td className="text-center">{r ? <CheckCircle2 className="mx-auto h-4 w-4 text-emerald-600" /> : <X className="mx-auto h-4 w-4 text-gray-300" />}</td></tr>
            ))}</tbody>
          </table>
          <p className="border-t border-gray-100 px-4 py-2.5 text-[11px] text-gray-500">Las restricciones de Recepción se validan en la base de datos (RLS + funciones), no solo en pantalla.</p>
        </Card>
      </div>
    </>
  );
}

// ---------- router por hash ----------
const screens: Record<string, { role: Role; nav: string; body: ReactNode }> = {
  salas: { role: 'admin', nav: 'salas', body: <SalasScreen admin /> },
  ficha: { role: 'admin', nav: 'salas', body: <FichaScreen /> },
  'reportar-falla': { role: 'admin', nav: 'salas', body: <><FichaScreen /><ReportarFallaModal /></> },
  biometricos: { role: 'admin', nav: 'biometricos', body: <BiometricosScreen /> },
  colegio: { role: 'admin', nav: 'biometricos', body: <><BiometricosScreen /><ColegioModal /></> },
  fallas: { role: 'admin', nav: 'fallas', body: <FallasScreen /> },
  mantenimiento: { role: 'admin', nav: 'mantenimiento', body: <MantenimientoScreen /> },
  laboratorio: { role: 'admin', nav: 'mantenimiento', body: <><MantenimientoScreen /><LaboratorioModal /></> },
  recepcion: { role: 'recepcion', nav: 'recepcion', body: <RecepcionScreen /> },
  entregar: { role: 'recepcion', nav: 'recepcion', body: <><RecepcionScreen /><EntregarModal /></> },
  recepcionista: { role: 'recepcion', nav: 'recepcionista', body: <SalasScreen admin={false} /> },
  'falla-recepcion': { role: 'recepcion', nav: 'recepcion', body: <><RecepcionScreen /><ReportarFallaModal recepcion /></> },
  directorio: { role: 'recepcion', nav: 'directorio', body: <DirectorioScreen /> },
  usuarios: { role: 'admin', nav: 'usuarios', body: <UsuariosScreen /> },
};

export default function Prototype() {
  const [key, setKey] = useState(() => location.hash.slice(1) || 'salas');
  useEffect(() => {
    const on = () => setKey(location.hash.slice(1) || 'salas');
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const s = screens[key] ?? screens.salas;
  return <Shell role={s.role} active={s.nav}>{s.body}</Shell>;
}
