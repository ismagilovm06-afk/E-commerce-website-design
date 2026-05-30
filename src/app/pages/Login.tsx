import { useState, useId } from 'react';
import { Link, Navigate, useNavigate, useLocation } from 'react-router';
import { useApp } from '../context/AppContext';
import { isClientAllowedPath } from '../lib/clientArea';
import { motion } from 'motion/react';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import AuthShell from '../components/AuthShell';
import { loginFormSchema } from '../../lib/validation/schemas';
import { fieldErrorsFromZod } from '../../lib/validation/helpers';

export default function Login() {
  const emailId = useId();
  const passwordId = useId();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const { login, user } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;

  if (user && !user.isAdmin) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    const parsed = loginFormSchema.safeParse({ email, password });
    if (!parsed.success) {
      setFieldErrors(fieldErrorsFromZod(parsed.error));
      return;
    }
    setPending(true);
    const res = await login(parsed.data.email, parsed.data.password);
    setPending(false);
    if (res.ok) {
      if (res.isAdmin) {
        navigate('/admin', { replace: true });
      } else {
        const dest =
          from &&
          from !== '/login' &&
          from !== '/register' &&
          isClientAllowedPath(from)
            ? from
            : '/';
        navigate(dest, { replace: true });
      }
    } else {
      setError(res.message);
    }
  };

  return (
    <AuthShell
      title="С возвращением"
      subtitle="Войдите под своим email — история заказов и профиль в одном месте."
      variant="narrow"
    >
      {error && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          role="alert"
          className="mb-6 bg-red-50 text-red-700 px-4 py-3 rounded-xl text-sm border border-red-100"
        >
          {error}
        </motion.div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor={emailId} className="block text-sm font-medium text-gray-700 mb-1.5">
            Email
          </label>
          <input
            id={emailId}
            type="email"
            autoComplete="email"
            inputMode="email"
            maxLength={254}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setFieldErrors((f) => {
                const n = { ...f };
                delete n.email;
                return n;
              });
            }}
            disabled={pending}
            aria-invalid={Boolean(fieldErrors.email)}
            className={`w-full px-4 py-3 rounded-xl border bg-white focus:outline-none focus:ring-2 focus:ring-[var(--orange)]/35 focus:border-[var(--orange)] disabled:bg-gray-50 disabled:text-gray-500 transition-shadow ${
              fieldErrors.email ? 'border-red-300' : 'border-gray-200'
            }`}
            placeholder="you@example.com"
          />
          {fieldErrors.email && <p className="mt-1.5 text-xs text-red-600">{fieldErrors.email}</p>}
        </div>

        <div>
          <label htmlFor={passwordId} className="block text-sm font-medium text-gray-700 mb-1.5">
            Пароль
          </label>
          <div className="relative">
            <input
              id={passwordId}
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              maxLength={35}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setFieldErrors((f) => {
                  const n = { ...f };
                  delete n.password;
                  return n;
                });
              }}
              disabled={pending}
              aria-invalid={Boolean(fieldErrors.password)}
              className={`w-full px-4 py-3 pr-12 rounded-xl border bg-white focus:outline-none focus:ring-2 focus:ring-[var(--orange)]/35 focus:border-[var(--orange)] disabled:bg-gray-50 transition-shadow ${
                fieldErrors.password ? 'border-red-300' : 'border-gray-200'
              }`}
              placeholder="Введите пароль"
            />
            <button
              type="button"
              tabIndex={-1}
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-800"
              aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
            >
              {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>
          {fieldErrors.password && <p className="mt-1.5 text-xs text-red-600">{fieldErrors.password}</p>}
        </div>

        <button
          type="submit"
          disabled={pending}
          className="w-full py-3.5 rounded-xl text-white font-semibold transition-all duration-200 hover:shadow-lg hover:brightness-[1.03] disabled:opacity-70 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
          style={{ background: 'var(--orange)' }}
        >
          {pending ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Входим…
            </>
          ) : (
            'Войти'
          )}
        </button>
      </form>

      <p className="mt-8 text-center text-sm text-gray-600">
        Нет аккаунта?{' '}
        <Link
          to="/register"
          state={location.state}
          className="font-semibold hover:underline"
          style={{ color: 'var(--orange)' }}
        >
          Зарегистрироваться
        </Link>
      </p>

      <details className="mt-8 pt-6 border-t border-gray-100 text-xs text-gray-500">
        <summary className="cursor-pointer select-none text-gray-700 hover:text-gray-900 font-semibold">
          Демо-входы (логин и пароль)
        </summary>
        <div className="mt-4 space-y-3 text-left">
          <div className="rounded-xl border border-orange-100 bg-orange-50/60 px-3 py-3 text-gray-800">
            <p className="font-semibold text-gray-900 text-[13px] mb-1.5">Клиент — личный кабинет</p>
            <p className="leading-relaxed">
              Email:{' '}
              <code className="bg-white/80 px-1.5 py-0.5 rounded text-[12px] font-mono">client@shop.ru</code>
            </p>
            <p className="leading-relaxed mt-1">
              Пароль: <code className="bg-white/80 px-1.5 py-0.5 rounded text-[12px] font-mono">client2026</code>
            </p>
          </div>
          <div className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-3 text-gray-800">
            <p className="font-semibold text-gray-900 text-[13px] mb-1.5">Администратор</p>
            <p className="leading-relaxed">
              Email: <code className="bg-white px-1.5 py-0.5 rounded text-[12px] font-mono">admin@shop.ru</code>
            </p>
            <p className="leading-relaxed mt-1">
              Пароль: <code className="bg-white px-1.5 py-0.5 rounded text-[12px] font-mono">admin123</code>
            </p>
          </div>
        </div>
      </details>
    </AuthShell>
  );
}
