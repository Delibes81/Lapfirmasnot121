/* eslint-disable react-refresh/only-export-components -- este módulo junta componentes y etiquetas/formatos que usan; no afecta a la app */
// Piezas de interfaz compartidas por las pantallas de salas, recepción, fallas, etc.
import { useEffect, useId, useState, type ReactNode } from 'react';
import { AlertTriangle, Car, CheckCircle2, Clock, FlaskConical, Ban, X, Loader2 } from 'lucide-react';
import type { Enums } from './database.types';

export type LaptopCondition = Enums<'laptop_condition'>;
export type ReaderStatus = Enums<'reader_status'>;
export type IncidentStatus = Enums<'incident_status'>;
export type BorrowerKind = Enums<'borrower_kind'>;
export type SignatureType = Enums<'signature_type'>;

export const conditionMeta: Record<LaptopCondition, { label: string; cls: string; icon: ReactNode }> = {
  disponible: { label: 'Disponible', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20', icon: <CheckCircle2 className="h-3 w-3" /> },
  entregada: { label: 'Entregada', cls: 'bg-amber-50 text-amber-700 ring-amber-600/20', icon: <Clock className="h-3 w-3" /> },
  en_calle: { label: 'En calle', cls: 'bg-sky-50 text-sky-700 ring-sky-600/20', icon: <Car className="h-3 w-3" /> },
  con_falla: { label: 'Con falla', cls: 'bg-red-50 text-red-700 ring-red-600/20', icon: <AlertTriangle className="h-3 w-3" /> },
  laboratorio: { label: 'En laboratorio', cls: 'bg-violet-50 text-violet-700 ring-violet-600/20', icon: <FlaskConical className="h-3 w-3" /> },
  baja: { label: 'Dada de baja', cls: 'bg-slate-100 text-slate-600 ring-slate-500/20', icon: <Ban className="h-3 w-3" /> },
};

export const readerMeta: Record<ReaderStatus, { label: string; cls: string }> = {
  activo: { label: 'Activo', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20' },
  con_falla: { label: 'Con falla', cls: 'bg-red-50 text-red-700 ring-red-600/20' },
  reportado_colegio: { label: 'Reportado al Colegio', cls: 'bg-orange-50 text-orange-700 ring-orange-600/20' },
  baja: { label: 'Dado de baja', cls: 'bg-slate-100 text-slate-600 ring-slate-500/20' },
  reemplazo: { label: 'Reemplazo · por desechar', cls: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20' },
};

export const incidentMeta: Record<IncidentStatus, { label: string; cls: string }> = {
  abierta: { label: 'Abierta', cls: 'bg-red-50 text-red-700 ring-red-600/20' },
  en_revision: { label: 'En revisión', cls: 'bg-amber-50 text-amber-700 ring-amber-600/20' },
  enviada_laboratorio: { label: 'En laboratorio', cls: 'bg-violet-50 text-violet-700 ring-violet-600/20' },
  reportada_colegio: { label: 'Reportada al Colegio', cls: 'bg-orange-50 text-orange-700 ring-orange-600/20' },
  resuelta: { label: 'Resuelta', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20' },
};

export const incidentCategories: { value: string; label: string }[] = [
  { value: 'usb', label: 'Puerto USB' },
  { value: 'bateria', label: 'Batería' },
  { value: 'pantalla', label: 'Pantalla' },
  { value: 'no_enciende', label: 'No enciende' },
  { value: 'software', label: 'Software / firma' },
  { value: 'lector_no_captura', label: 'Lector no captura' },
  { value: 'otra', label: 'Otra' },
];
export const categoryLabel = (v: string) => incidentCategories.find(c => c.value === v)?.label ?? v;

export const borrowerMeta: Record<BorrowerKind, { label: string; cls: string }> = {
  pasante: { label: 'Pasante', cls: 'bg-teal-50 text-teal-700 ring-teal-600/20' },
  asistente: { label: 'Asistente', cls: 'bg-fuchsia-50 text-fuchsia-700 ring-fuchsia-600/20' },
  abogado: { label: 'Abogado', cls: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20' },
};

export const folio = (id: number) => `F-${String(id).padStart(4, '0')}`;

const tz = 'America/Mexico_City';
export const fmtDateTime = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString('es-MX', { timeZone: tz, day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';
export const fmtTime = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleTimeString('es-MX', { timeZone: tz, hour: '2-digit', minute: '2-digit' }) : '—';
export const fmtDate = (d: string | null | undefined) =>
  d ? new Date(d.length === 10 ? `${d}T12:00:00` : d).toLocaleDateString('es-MX', { timeZone: tz, weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }) : '—';
export const duration = (from: string, to?: string | null) => {
  const mins = Math.max(0, Math.round(((to ? new Date(to) : new Date()).getTime() - new Date(from).getTime()) / 60000));
  const h = Math.floor(mins / 60);
  return h ? `${h} h ${String(mins % 60).padStart(2, '0')} min` : `${mins} min`;
};

/** Fecha local (Ciudad de México) en formato YYYY-MM-DD. */
export const localISODate = (d = new Date()) => d.toLocaleDateString('en-CA', { timeZone: tz });
/** El viernes de la semana de `d` (si es sábado o domingo, el viernes anterior). */
export function fridayOf(d = new Date()): string {
  const [y, m, day] = localISODate(d).split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, day));
  const dow = date.getUTCDay(); // 0 dom … 5 vie
  const diff = dow >= 5 ? dow - 5 : dow + 2;
  date.setUTCDate(date.getUTCDate() - diff);
  return date.toISOString().slice(0, 10);
}

export const errorText = (e: unknown) => {
  if (e && typeof e === 'object' && 'message' in e) return String((e as { message: unknown }).message);
  return 'Ocurrió un error inesperado';
};

export function Pill({ cls, children }: { cls: string; children: ReactNode }) {
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${cls}`}>{children}</span>;
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-gray-200/60 bg-white/80 shadow-sm backdrop-blur-sm ${className}`}>{children}</div>;
}

export function PageTitle({ title, subtitle, action }: { title: string; subtitle?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">{title}</h2>
        {subtitle && <p className="mt-0.5 text-sm text-gray-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

type Tone = 'primary' | 'ghost' | 'danger' | 'violet' | 'success' | 'soft-danger' | 'soft';
const tones: Record<Tone, string> = {
  primary: 'bg-gradient-to-r from-notaria-600 to-notaria-700 text-white shadow-sm hover:from-notaria-700 hover:to-notaria-800',
  ghost: 'bg-white text-gray-700 ring-1 ring-gray-200 hover:bg-gray-50',
  danger: 'bg-red-600 text-white shadow-sm hover:bg-red-700',
  violet: 'bg-violet-600 text-white shadow-sm hover:bg-violet-700',
  success: 'bg-emerald-600 text-white shadow-sm hover:bg-emerald-700',
  'soft-danger': 'bg-red-50 text-red-700 hover:bg-red-100',
  soft: 'bg-gray-50 text-gray-700 hover:bg-gray-100',
};

export function Btn({ children, tone = 'primary', icon, onClick, disabled, type = 'button', size = 'md', busy, title }: {
  children: ReactNode; tone?: Tone; icon?: ReactNode; onClick?: () => void; disabled?: boolean;
  type?: 'button' | 'submit'; size?: 'sm' | 'md'; busy?: boolean; title?: string;
}) {
  const sz = size === 'sm' ? 'rounded-lg px-2 py-1 text-[11px] font-semibold gap-1' : 'rounded-xl px-3.5 py-2 text-sm font-medium gap-2';
  return (
    <button type={type} onClick={onClick} disabled={disabled || busy} title={title}
      className={`inline-flex items-center justify-center transition-colors disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-notaria-600 ${sz} ${tones[tone]}`}>
      {busy ? <Loader2 className={size === 'sm' ? 'h-3 w-3 animate-spin' : 'h-4 w-4 animate-spin'} /> : icon}{children}
    </button>
  );
}

/** Etiqueta + control. Con `group`, envuelve controles que no son un input (botones, segmentos, texto). */
export function Field({ label, children, hint, group }: { label: string; children: ReactNode; hint?: ReactNode; group?: boolean }) {
  const id = useId();
  if (group) {
    return (
      <div role="group" aria-labelledby={id}>
        <span id={id} className="mb-1 block text-xs font-semibold text-gray-600">{label}</span>
        {children}
        {hint && <span className="mt-1 block text-[11px] text-gray-500">{hint}</span>}
      </div>
    );
  }
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-gray-600">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-gray-500">{hint}</span>}
    </label>
  );
}

export const inputCls = 'w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 focus:border-notaria-500 focus:outline-none focus:ring-2 focus:ring-notaria-500/20 disabled:bg-gray-50';

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string; disabled?: boolean }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex rounded-xl bg-gray-100 p-1 text-sm font-medium" role="radiogroup">
      {options.map(o => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value} disabled={o.disabled}
          onClick={() => onChange(o.value)}
          className={`flex-1 rounded-lg py-1.5 text-center transition-colors disabled:opacity-40 ${value === o.value ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-800'}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function ErrorNote({ error }: { error: string | null }) {
  if (!error) return null;
  return <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>;
}

export function Modal({ title, icon, children, footer, onClose, wide }: {
  title: string; icon: ReactNode; children: ReactNode; footer: ReactNode; onClose: () => void; wide?: boolean;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/40 p-4 backdrop-blur-[2px]" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-label={title} className={`w-full ${wide ? 'max-w-2xl' : 'max-w-lg'} rounded-2xl bg-white shadow-2xl`}>
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <div className="flex items-center gap-3"><div className="grid h-9 w-9 place-items-center rounded-xl bg-notaria-600 text-white">{icon}</div><h3 className="text-lg font-bold text-gray-900">{title}</h3></div>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"><X className="h-5 w-5" /></button>
        </div>
        <div className="space-y-4 px-6 py-5">{children}</div>
        <div className="flex justify-end gap-2 border-t border-gray-100 px-6 py-4">{footer}</div>
      </div>
    </div>
  );
}

export function Loading({ text = 'Cargando…' }: { text?: string }) {
  return <div className="flex items-center justify-center gap-3 py-16 text-gray-500"><Loader2 className="h-5 w-5 animate-spin text-notaria-600" />{text}</div>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-dashed border-gray-200 p-6 text-center text-sm text-gray-500">{children}</p>;
}

export const initials = (name: string) =>
  name.replace(/^Lic\.?\s+/i, '').split(/\s+/).filter(Boolean).map(s => s[0]).join('').slice(0, 2).toUpperCase();

/** Ejecuta una acción con estado de "guardando" y error; cierra al terminar bien. */
export function useAction(onDone: () => void) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true); setError(null);
    try { await fn(); onDone(); } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };
  return { busy, error, setError, run };
}
