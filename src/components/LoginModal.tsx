import { useEffect, useState, type FormEvent } from 'react';
import { X, Lock, Eye, EyeOff, LogIn, Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Field, inputCls, ErrorNote } from '../lib/ui';

interface LoginModalProps {
  onClose: () => void;
  onLoginSuccess: () => void;
}

/** Inicio de sesión del personal (Sistemas y Recepción). */
export default function LoginModal({ onClose, onLoginSuccess }: LoginModalProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) { setError('Escribe tu correo y tu contraseña'); return; }
    setBusy(true); setError(null);
    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (authError) {
        setError(authError.message.includes('Invalid login credentials')
          ? 'Correo o contraseña incorrectos.'
          : 'No se pudo iniciar sesión. Revisa tu conexión e inténtalo de nuevo.');
        return;
      }
      if (data.user) onLoginSuccess();
    } catch {
      setError('No se pudo iniciar sesión. Revisa tu conexión e inténtalo de nuevo.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <form onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby="login-title" className="w-full max-w-sm rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-notaria-600 text-white"><Lock className="h-4 w-4" /></div>
            <div><h3 id="login-title" className="text-lg font-bold text-gray-900">Iniciar sesión</h3><p className="text-xs text-gray-500">Personal de Sistemas y Recepción</p></div>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"><X className="h-5 w-5" /></button>
        </div>
        <div className="space-y-4 px-6 py-5">
          <Field label="Correo">
            <input type="email" autoComplete="username" autoFocus className={inputCls} value={email} onChange={e => setEmail(e.target.value)} placeholder="nombre@notaria121cdmx.com" />
          </Field>
          <Field label="Contraseña">
            <span className="relative block">
              <input type={showPassword ? 'text' : 'password'} autoComplete="current-password" className={`${inputCls} pr-10`} value={password} onChange={e => setPassword(e.target.value)} />
              <button type="button" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                className="absolute inset-y-0 right-0 grid w-10 place-items-center text-gray-400 hover:text-gray-600">
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </span>
          </Field>
          <ErrorNote error={error} />
        </div>
        <div className="border-t border-gray-100 px-6 py-4">
          <button type="submit" disabled={busy}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-notaria-600 to-notaria-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:from-notaria-700 hover:to-notaria-800 disabled:opacity-60">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}Entrar
          </button>
        </div>
      </form>
    </div>
  );
}
