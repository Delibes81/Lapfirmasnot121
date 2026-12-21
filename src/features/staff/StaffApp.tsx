import { useCallback, useEffect, useState } from 'react';
import { LayoutGrid, ConciergeBell, Wrench, AlertTriangle, Fingerprint, Users, BookUser, Car, Eye, LogOut, RefreshCw } from 'lucide-react';
import { useStaffData } from './data';
import { SalasScreen } from './SalasScreen';
import { RecepcionScreen, PersonasScreen } from './RecepcionScreen';
import { FallasScreen, MantenimientoScreen, LectoresScreen, UsuariosScreen } from './AdminScreens';
import AdminView from '../../components/AdminView';
import PublicView from '../../components/PublicView';
import { laptopService } from '../../services/laptopService';
import { Loading, ErrorNote, Btn, initials, errorText } from '../../lib/ui';
import type { Laptop } from '../../types';
import type { ProfileRow } from '../../lib/supabase';

const adminNav = [
  { id: 'salas', label: 'Salas', icon: LayoutGrid },
  { id: 'recepcion', label: 'Recepción', icon: ConciergeBell },
  { id: 'calle', label: 'Firmas a calle', icon: Car },
  { id: 'mantenimiento', label: 'Mantenimiento', icon: Wrench },
  { id: 'fallas', label: 'Fallas', icon: AlertTriangle },
  { id: 'lectores', label: 'Lectores', icon: Fingerprint },
  { id: 'personas', label: 'Personas', icon: BookUser },
  { id: 'usuarios', label: 'Usuarios', icon: Users },
  { id: 'publica', label: 'Vista pública', icon: Eye },
] as const;
const recepNav = [
  { id: 'salas', label: 'Salas', icon: LayoutGrid },
  { id: 'recepcion', label: 'Recepción', icon: ConciergeBell },
  { id: 'personas', label: 'Personas', icon: BookUser },
] as const;

function useHashTab(valid: readonly string[], fallback: string) {
  const read = useCallback(() => { const h = location.hash.slice(1); return valid.includes(h) ? h : fallback; }, [valid, fallback]);
  const [tab, setTab] = useState(read);
  useEffect(() => {
    const on = () => setTab(read());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, [read]);
  return [tab, (t: string) => { location.hash = t; }] as const;
}

export default function StaffApp({ profile, onSignOut }: { profile: ProfileRow; onSignOut: () => void }) {
  const admin = profile.role === 'admin_sistemas';
  const nav = admin ? adminNav : recepNav;
  const [tab, go] = useHashTab(nav.map(n => n.id), admin ? 'salas' : 'recepcion');
  const { data, error, loading, reload } = useStaffData();

  // Pantallas heredadas (firmas a calle y vista pública) usan el tipo Laptop de siempre.
  const [calle, setCalle] = useState<Laptop[]>([]);
  const [publicLaptops, setPublicLaptops] = useState<Laptop[]>([]);
  const [legacyError, setLegacyError] = useState<string | null>(null);
  const loadCalle = useCallback(() => {
    laptopService.getAllLaptops().then(ls => setCalle(ls.filter(l => l.pool === 'calle'))).catch(e => setLegacyError(errorText(e)));
  }, []);
  useEffect(() => { if (admin && tab === 'calle') loadCalle(); }, [admin, tab, loadCalle]);
  useEffect(() => { if (admin && tab === 'publica') laptopService.getPublicLaptops().then(setPublicLaptops).catch(e => setLegacyError(errorText(e))); }, [admin, tab]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-teal-50">
      <header className="sticky top-0 z-40 border-b border-gray-200/50 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <img src="/Logo_Notaria121_ALTA.png" alt="Notaría 121" className="h-10 w-auto" />
            <div className="min-w-0"><h1 className="truncate text-lg font-bold leading-tight text-notaria-800">Sistema de Laptops</h1><p className="truncate text-xs text-notaria-600">Notaría 121 · Gestión de equipos</p></div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-gray-800">{profile.full_name}</p>
              <p className="text-[11px] font-medium text-notaria-700">{admin ? 'Administrador de sistemas' : 'Recepción'}</p>
            </div>
            <div className="grid h-9 w-9 place-items-center rounded-full bg-notaria-100 text-sm font-bold text-notaria-700" aria-hidden>{initials(profile.full_name)}</div>
            <button type="button" onClick={onSignOut} title="Cerrar sesión" aria-label="Cerrar sesión" className="rounded-lg p-2 text-gray-500 hover:bg-red-50 hover:text-red-600"><LogOut className="h-4 w-4" /></button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 pb-2 sm:px-6" aria-label="Secciones">
          {nav.map(n => (
            <a key={n.id} href={`#${n.id}`} aria-current={tab === n.id ? 'page' : undefined}
              className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${tab === n.id ? 'bg-notaria-100 text-notaria-800' : 'text-gray-500 hover:bg-gray-100 hover:text-gray-800'}`}>
              <n.icon className="h-4 w-4" />{n.label}
            </a>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {error && <div className="mb-4 flex items-center justify-between gap-3 rounded-xl bg-red-50 p-3 text-sm text-red-700"><span>No se pudieron cargar los datos: {error}</span><Btn size="sm" tone="ghost" icon={<RefreshCw className="h-3 w-3" />} onClick={reload}>Reintentar</Btn></div>}
        <ErrorNote error={legacyError} />
        {tab === 'calle' && admin ? <AdminView laptops={calle} setLaptops={setCalle} onDataChange={() => { loadCalle(); reload(); }} />
          : tab === 'publica' && admin ? <div className="-mx-4 sm:-mx-6"><PublicView laptops={publicLaptops} /></div>
          : tab === 'usuarios' && admin ? <UsuariosScreen currentUserId={profile.user_id} />
          : loading || !data ? <Loading />
          : tab === 'salas' ? <SalasScreen data={data} admin={admin} reload={reload} onGoCalle={admin ? () => go('calle') : undefined} />
          : tab === 'recepcion' ? <RecepcionScreen data={data} admin={admin} reload={reload} />
          : tab === 'personas' ? <PersonasScreen data={data} admin={admin} reload={reload} />
          : tab === 'mantenimiento' ? <MantenimientoScreen data={data} reload={reload} />
          : tab === 'fallas' ? <FallasScreen data={data} reload={reload} />
          : tab === 'lectores' ? <LectoresScreen data={data} reload={reload} />
          : null}
      </main>
    </div>
  );
}
