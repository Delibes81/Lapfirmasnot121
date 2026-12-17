// Piezas visuales compartidas por las pantallas nuevas (salas, bitácora, mantenimiento, recepción).
import { ReactNode } from 'react';
import { X } from 'lucide-react';

export const inputClass =
  'w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-notaria-500 focus:border-notaria-500 bg-white';

export const primaryBtn =
  'inline-flex items-center justify-center px-4 py-2 bg-gradient-to-r from-notaria-600 to-notaria-700 text-white rounded-xl text-sm font-medium hover:from-notaria-700 hover:to-notaria-800 transition-all shadow-sm disabled:opacity-50';

export const secondaryBtn =
  'inline-flex items-center justify-center px-3 py-2 bg-white border border-gray-200 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-50 transition-colors disabled:opacity-50';

export const dangerBtn =
  'inline-flex items-center justify-center px-3 py-2 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm font-medium hover:bg-red-100 transition-colors disabled:opacity-50';

export function Panel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`bg-white/80 backdrop-blur-sm rounded-2xl border border-gray-200/60 shadow-sm ${className}`}>
      {children}
    </div>
  );
}

export function SectionHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
      <div>
        <h3 className="text-2xl font-bold text-gray-900">{title}</h3>
        {subtitle && <p className="text-gray-600 mt-1 text-sm">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

type Tone = 'gray' | 'green' | 'amber' | 'red' | 'blue' | 'purple' | 'teal';
const toneClass: Record<Tone, string> = {
  gray: 'bg-gray-100 text-gray-700 ring-gray-200',
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  amber: 'bg-amber-50 text-amber-800 ring-amber-200',
  red: 'bg-red-50 text-red-700 ring-red-200',
  blue: 'bg-blue-50 text-blue-700 ring-blue-200',
  purple: 'bg-purple-50 text-purple-700 ring-purple-200',
  teal: 'bg-notaria-50 text-notaria-700 ring-notaria-200'
};

export function Badge({ tone = 'gray', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold ring-1 ring-inset ${toneClass[tone]}`}>
      {children}
    </span>
  );
}

export function Stat({ label, value, tone = 'gray' }: { label: string; value: ReactNode; tone?: Tone }) {
  return (
    <Panel className="p-4">
      <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">{label}</p>
      <p className={`text-2xl font-bold mt-1 ${tone === 'red' ? 'text-red-600' : tone === 'amber' ? 'text-amber-600' : tone === 'green' ? 'text-emerald-600' : 'text-gray-900'}`}>
        {value}
      </p>
    </Panel>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="block text-sm font-medium text-gray-700 mb-1">{label}</span>
      {children}
      {hint && <span className="block text-xs text-gray-500 mt-1">{hint}</span>}
    </label>
  );
}

export function Modal({ title, icon, onClose, children, wide }: { title: string; icon?: ReactNode; onClose: () => void; children: ReactNode; wide?: boolean }) {
  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className={`bg-white rounded-2xl shadow-2xl w-full ${wide ? 'max-w-2xl' : 'max-w-md'} max-h-[90vh] overflow-y-auto`}>
        <div className="flex items-center justify-between p-5 border-b border-gray-200">
          <div className="flex items-center gap-3">
            {icon && <div className="w-10 h-10 bg-gradient-to-r from-notaria-600 to-notaria-700 rounded-xl flex items-center justify-center text-white">{icon}</div>}
            <h2 className="text-lg font-bold text-gray-900">{title}</h2>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600" aria-label="Cerrar">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function EmptyState({ icon, title, text }: { icon: ReactNode; title: string; text?: string }) {
  return (
    <Panel className="p-10 text-center">
      <div className="w-14 h-14 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-3 text-gray-400">{icon}</div>
      <p className="font-semibold text-gray-900">{title}</p>
      {text && <p className="text-sm text-gray-600 mt-1">{text}</p>}
    </Panel>
  );
}

export function Loading({ text = 'Cargando...' }: { text?: string }) {
  return (
    <div className="flex items-center justify-center py-12 text-gray-600">
      <div className="w-6 h-6 border-4 border-notaria-600 border-t-transparent rounded-full animate-spin mr-3" />
      {text}
    </div>
  );
}
