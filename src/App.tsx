import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { LogIn, LogOut, ShieldAlert } from 'lucide-react';
import PublicView from './components/PublicView';
import LoginModal from './components/LoginModal';
import { Laptop } from './types';
import { laptopService } from './services/laptopService';
import { useAuth } from './hooks/useAuth';
import { Loading, errorText } from './lib/ui';

const StaffApp = lazy(() => import('./features/staff/StaffApp'));

function Brand() {
  return (
    <div className="flex items-center gap-3">
      <img src="/Logo_Notaria121_ALTA.png" alt="Notaría 121" className="h-10 w-auto" />
      <div>
        <h1 className="text-xl font-bold text-notaria-800">Sistema de Laptops</h1>
        <p className="text-sm text-notaria-600">Notaría 121 - Gestión de Equipos</p>
      </div>
    </div>
  );
}

/** Sin sesión: la vista pública de siempre (solo lectura) y el formulario de solicitud. */
function PublicApp({ onLogin }: { onLogin: () => void }) {
  const [laptops, setLaptops] = useState<Laptop[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(() => {
    setError(null);
    laptopService.getPublicLaptops().then(setLaptops).catch(e => setError(errorText(e)));
  }, []);
  useEffect(() => { load(); }, [load]);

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
            <button onClick={load} className="rounded-lg bg-notaria-600 px-4 py-2 text-white hover:bg-notaria-700">Reintentar</button>
          </div>
        ) : !laptops ? <Loading text="Conectando con la base de datos…" /> : <PublicView laptops={laptops} />}
      </main>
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
  const { user, profile, loading, signOut } = useAuth();
  const [showLogin, setShowLogin] = useState(false);

  if (loading) return <div className="min-h-screen bg-gradient-to-br from-slate-50 to-teal-50"><Loading text="Cargando…" /></div>;
  if (user && profile) {
    return (
      <Suspense fallback={<Loading />}>
        <StaffApp profile={profile} onSignOut={signOut} />
      </Suspense>
    );
  }
  if (user) return <NoRole email={user.email} onSignOut={signOut} />;

  return (
    <>
      <PublicApp onLogin={() => setShowLogin(true)} />
      {showLogin && <LoginModal onClose={() => setShowLogin(false)} onLoginSuccess={() => setShowLogin(false)} />}
    </>
  );
}

export default App;
