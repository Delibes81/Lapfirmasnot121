import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { LogIn, LogOut, ShieldAlert } from 'lucide-react';
import PublicView from './components/PublicView';
import PublicRooms, { type PublicRoom } from './components/PublicRooms';
import LoginModal from './components/LoginModal';
import { Laptop } from './types';
import { laptopService } from './services/laptopService';
import { useAuth } from './hooks/useAuth';
import { Loading, errorText } from './lib/ui';

// Si Vercel publicó una versión nueva mientras la pestaña estaba abierta, el archivo viejo ya no existe:
// se recarga la página una vez para tomar la versión actual en lugar de quedarse en blanco.
const StaffApp = lazy(() => import('./features/staff/StaffApp').then(m => {
  sessionStorage.removeItem('staff-chunk-reload');
  return m;
}).catch(err => {
  if (!sessionStorage.getItem('staff-chunk-reload')) {
    sessionStorage.setItem('staff-chunk-reload', '1');
    window.location.reload();
    return new Promise<never>(() => {});
  }
  throw err;
}));

function Brand() {
  return (
    <div className="flex items-center gap-3">
      <img src="/Logo_Notaria121_ALTA.png" alt="Notaría 121" className="h-10 w-auto" />
      <div>
        <h1 className="text-lg font-bold text-notaria-800 sm:text-xl">Sistema de Laptops</h1>
        <p className="hidden text-sm text-notaria-600 sm:block">Notaría 121 - Gestión de Equipos</p>
      </div>
    </div>
  );
}

/** Sin sesión: la vista pública de siempre (solo lectura) y el formulario de solicitud. */
function PublicApp({ onLogin }: { onLogin: () => void }) {
  const [laptops, setLaptops] = useState<Laptop[] | null>(null);
  const [rooms, setRooms] = useState<PublicRoom[]>([]);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback((quiet = false) => {
    if (!quiet) setError(null);
    Promise.all([laptopService.getPublicLaptops(), laptopService.getPublicRooms()])
      .then(([l, r]) => { setLaptops(l); setRooms(r); setUpdatedAt(new Date()); setError(null); })
      // En las recargas automáticas un fallo pasajero no tapa lo que ya se ve.
      .catch(e => { if (!quiet) setError(errorText(e)); });
  }, []);
  useEffect(() => {
    load();
    // El estado de las salas cambia durante el día: se refresca cada minuto y al volver a la pestaña.
    const t = setInterval(() => load(true), 60_000);
    const onVisible = () => { if (document.visibilityState === 'visible') load(true); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', onVisible); };
  }, [load]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-teal-50">
      <header className="sticky top-0 z-40 border-b border-gray-200/50 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Brand />
          <button onClick={onLogin} className="inline-flex items-center rounded-lg px-4 py-2 text-sm font-medium text-gray-600 transition-all hover:bg-gray-100 hover:text-gray-900">
            <LogIn className="mr-2 h-4 w-4" />Iniciar sesión
          </button>
        </div>
      </header>
      <main>
        {error ? (
          <div className="mx-auto max-w-md p-6 text-center">
            <h2 className="mb-2 text-xl font-semibold text-gray-900">Error de conexión</h2>
            <p className="mb-4 text-gray-600">{error}</p>
            <button onClick={() => load()} className="rounded-lg bg-notaria-600 px-4 py-2 text-white hover:bg-notaria-700">Reintentar</button>
          </div>
        ) : !laptops ? <Loading text="Conectando con la base de datos…" /> : <><PublicRooms rooms={rooms} updatedAt={updatedAt} /><PublicView laptops={laptops} /></>}
      </main>
    </div>
  );
}

function ProfileError({ message, onRetry, onSignOut }: { message: string; onRetry: () => void; onSignOut: () => void }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 to-teal-50 p-6">
      <div className="max-w-md rounded-2xl bg-white p-8 text-center shadow-sm">
        <ShieldAlert className="mx-auto mb-3 h-10 w-10 text-amber-500" />
        <h2 className="mb-2 text-xl font-semibold text-gray-900">No se pudo cargar tu cuenta</h2>
        <p className="mb-5 text-gray-600">Revisa la conexión a internet e inténtalo de nuevo. ({message})</p>
        <div className="flex justify-center gap-2">
          <button onClick={onRetry} className="rounded-lg bg-notaria-600 px-4 py-2 text-white hover:bg-notaria-700">Reintentar</button>
          <button onClick={onSignOut} className="inline-flex items-center rounded-lg px-4 py-2 text-gray-600 hover:bg-gray-100"><LogOut className="mr-2 h-4 w-4" />Cerrar sesión</button>
        </div>
      </div>
    </div>
  );
}

function NoRole({ email, onSignOut }: { email?: string; onSignOut: () => void }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 to-teal-50 p-6">
      <div className="max-w-md rounded-2xl bg-white p-8 text-center shadow-sm">
        <ShieldAlert className="mx-auto mb-3 h-10 w-10 text-amber-500" />
        <h2 className="mb-2 text-xl font-semibold text-gray-900">Tu cuenta no tiene acceso</h2>
        <p className="mb-5 text-gray-600">La cuenta {email} todavía no tiene un rol asignado. Pídele a un administrador de sistemas que te dé acceso en “Usuarios”.</p>
        <button onClick={onSignOut} className="inline-flex items-center rounded-lg bg-notaria-600 px-4 py-2 text-white hover:bg-notaria-700"><LogOut className="mr-2 h-4 w-4" />Cerrar sesión</button>
      </div>
    </div>
  );
}

function App() {
  const { user, profile, profileError, loading, signOut, retry } = useAuth();
  const [showLogin, setShowLogin] = useState(false);

  if (loading) return <div className="min-h-screen bg-gradient-to-br from-slate-50 to-teal-50"><Loading text="Cargando…" /></div>;
  if (user && profile) {
    return (
      <Suspense fallback={<Loading />}>
        <StaffApp profile={profile} onSignOut={signOut} />
      </Suspense>
    );
  }
  if (user && profileError) return <ProfileError message={profileError} onRetry={retry} onSignOut={signOut} />;
  if (user) return <NoRole email={user.email} onSignOut={signOut} />;

  return (
    <>
      <PublicApp onLogin={() => setShowLogin(true)} />
      {showLogin && <LoginModal onClose={() => setShowLogin(false)} onLoginSuccess={() => setShowLogin(false)} />}
    </>
  );
}

export default App;
