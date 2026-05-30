import { useState, useId, useMemo } from 'react';
import { Link, Navigate, useNavigate, useLocation } from 'react-router';
import { useApp } from '../context/AppContext';
import { motion, AnimatePresence } from 'motion/react';
import { UserPlus, Eye, EyeOff, Loader2, Check, X, ArrowLeft, ArrowRight } from 'lucide-react';
import AuthShell from '../components/AuthShell';
import { registerStep1Schema, registerClientSchema } from '../../lib/validation/schemas';
import { fieldErrorsFromZod } from '../../lib/validation/helpers';

function passwordChecks(p: string) {
  return {
    len: p.length >= 8,
    letter: /[A-Za-zА-Яа-яЁё]/.test(p),
    digit: /[0-9]/.test(p),
  };
}

export default function Register() {
  const baseId = useId();
  const [step, setStep] = useState<1 | 2>(1);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [newsletter, setNewsletter] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const { register, user } = useApp();
  const navigate = useNavigate();
  const location = useLocation();

  const checks = useMemo(() => passwordChecks(password), [password]);
  const passwordsMatch = confirmPassword.length > 0 && password === confirmPassword;

  if (user && !user.isAdmin) {
    return <Navigate to="/" replace />;
  }

  const goNext = () => {
    setError('');
    const parsed = registerStep1Schema.safeParse({ firstName, lastName, email, phone });
    if (!parsed.success) {
      setFieldErrors(fieldErrorsFromZod(parsed.error));
      return;
    }
    setFieldErrors({});
    setStep(2);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const parsed = registerClientSchema.safeParse({
      firstName,
      lastName,
      email,
      phone,
      password,
      confirmPassword,
      agreeTerms,
      newsletter,
    });
    if (!parsed.success) {
      setFieldErrors(fieldErrorsFromZod(parsed.error));
      return;
    }
    setFieldErrors({});

    setPending(true);
    const res = await register({
      email: parsed.data.email,
      password: parsed.data.password,
      firstName: parsed.data.firstName,
      lastName: parsed.data.lastName,
      phone: parsed.data.phone,
      newsletter: parsed.data.newsletter,
      agreeTerms: parsed.data.agreeTerms,
    });
    setPending(false);
    if (res.ok) {
      navigate('/', { replace: true });
    } else {
      setError(res.message);
    }
  };

  const chk = (ok: boolean) => (
    <span
      className={`inline-flex items-center justify-center w-4 h-4 rounded-full shrink-0 ${
        ok ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-400'
      }`}
    >
      {ok ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
    </span>
  );

  const shellTitle = step === 1 ? 'Создайте аккаунт' : 'Защитите аккаунт';
  const shellSubtitle =
    step === 1
      ? 'Шаг 1 из 2: как с вами связаться и куда присылать чеки.'
      : 'Шаг 2 из 2: пароль и согласия. Аккаунт создаётся на сервере магазина.';

  return (
    <AuthShell title={shellTitle} subtitle={shellSubtitle} variant="wide">
      <div className="flex items-center gap-3 mb-8">
        <div
          className="w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg shrink-0"
          style={{ background: 'var(--orange)' }}
        >
          <UserPlus className="w-6 h-6 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex gap-1.5" role="progressbar" aria-valuenow={step} aria-valuemin={1} aria-valuemax={2}>
            <div
              className={`h-1.5 flex-1 rounded-full transition-colors ${step >= 1 ? 'bg-[var(--orange)]' : 'bg-gray-200'}`}
            />
            <div
              className={`h-1.5 flex-1 rounded-full transition-colors ${step >= 2 ? 'bg-[var(--orange)]' : 'bg-gray-200'}`}
            />
          </div>
          <p className="text-xs text-gray-500 mt-2">Шаг {step} из 2</p>
        </div>
      </div>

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

      <AnimatePresence mode="wait">
        {step === 1 ? (
          <motion.div
            key="s1"
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.22 }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor={`${baseId}-fn`} className="block text-sm font-medium text-gray-700 mb-1.5">
                  Имя
                </label>
                <input
                  id={`${baseId}-fn`}
                  type="text"
                  autoComplete="given-name"
                  maxLength={25}
                  value={firstName}
                  onChange={(e) => {
                    setFirstName(e.target.value);
                    setFieldErrors((f) => {
                      const n = { ...f };
                      delete n.firstName;
                      return n;
                    });
                  }}
                  aria-invalid={Boolean(fieldErrors.firstName)}
                  className={`w-full px-4 py-3 rounded-xl border bg-white focus:outline-none focus:ring-2 focus:ring-[var(--orange)]/35 ${
                    fieldErrors.firstName ? 'border-red-300' : 'border-gray-200'
                  }`}
                  placeholder="Иван"
                />
                {fieldErrors.firstName && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.firstName}</p>
                )}
              </div>
              <div>
                <label htmlFor={`${baseId}-ln`} className="block text-sm font-medium text-gray-700 mb-1.5">
                  Фамилия
                </label>
                <input
                  id={`${baseId}-ln`}
                  type="text"
                  autoComplete="family-name"
                  maxLength={25}
                  value={lastName}
                  onChange={(e) => {
                    setLastName(e.target.value);
                    setFieldErrors((f) => {
                      const n = { ...f };
                      delete n.lastName;
                      return n;
                    });
                  }}
                  aria-invalid={Boolean(fieldErrors.lastName)}
                  className={`w-full px-4 py-3 rounded-xl border bg-white focus:outline-none focus:ring-2 focus:ring-[var(--orange)]/35 ${
                    fieldErrors.lastName ? 'border-red-300' : 'border-gray-200'
                  }`}
                  placeholder="Иванов"
                />
                {fieldErrors.lastName && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.lastName}</p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor={`${baseId}-email`} className="block text-sm font-medium text-gray-700 mb-1.5">
                Email
              </label>
              <input
                id={`${baseId}-email`}
                type="email"
                autoComplete="email"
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
                aria-invalid={Boolean(fieldErrors.email)}
                className={`w-full px-4 py-3 rounded-xl border bg-white focus:outline-none focus:ring-2 focus:ring-[var(--orange)]/35 ${
                  fieldErrors.email ? 'border-red-300' : 'border-gray-200'
                }`}
                placeholder="you@example.com"
              />
              {fieldErrors.email && <p className="mt-1 text-xs text-red-600">{fieldErrors.email}</p>}
            </div>

            <div>
              <label htmlFor={`${baseId}-phone`} className="block text-sm font-medium text-gray-700 mb-1.5">
                Телефон
              </label>
              <input
                id={`${baseId}-phone`}
                type="tel"
                autoComplete="tel"
                maxLength={16}
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  setFieldErrors((f) => {
                    const n = { ...f };
                    delete n.phone;
                    return n;
                  });
                }}
                aria-invalid={Boolean(fieldErrors.phone)}
                className={`w-full px-4 py-3 rounded-xl border bg-white focus:outline-none focus:ring-2 focus:ring-[var(--orange)]/35 ${
                  fieldErrors.phone ? 'border-red-300' : 'border-gray-200'
                }`}
                placeholder="+7 900 000-00-00"
              />
              <p className="text-xs text-gray-500 mt-1">Не менее 10 цифр, можно с + и скобками</p>
              {fieldErrors.phone && <p className="mt-1 text-xs text-red-600">{fieldErrors.phone}</p>}
            </div>

            <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
              <Link
                to="/login"
                state={location.state}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-gray-200 text-gray-700 font-medium hover:bg-gray-50"
              >
                Уже есть аккаунт
              </Link>
              <button
                type="button"
                onClick={goNext}
                className="inline-flex flex-1 items-center justify-center gap-2 py-3.5 rounded-xl text-white font-semibold sm:flex-none sm:min-w-[200px]"
                style={{ background: 'var(--orange)' }}
              >
                Далее
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.form
            key="s2"
            initial={{ opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 16 }}
            transition={{ duration: 0.22 }}
            onSubmit={handleSubmit}
            className="space-y-4"
          >
            <div>
              <label htmlFor={`${baseId}-pw`} className="block text-sm font-medium text-gray-700 mb-1.5">
                Пароль
              </label>
              <div className="relative">
                <input
                  id={`${baseId}-pw`}
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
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
                  className={`w-full px-4 py-3 pr-12 rounded-xl border bg-white focus:outline-none focus:ring-2 focus:ring-[var(--orange)]/35 disabled:bg-gray-50 ${
                    fieldErrors.password ? 'border-red-300' : 'border-gray-200'
                  }`}
                  placeholder="Надёжный пароль"
                />
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-lg text-gray-500 hover:bg-gray-100"
                  aria-label={showPassword ? 'Скрыть' : 'Показать пароль'}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              <ul className="mt-2 space-y-1 text-xs text-gray-600">
                <li className="flex items-center gap-2">
                  {chk(checks.len)}
                  Не короче 8 символов
                </li>
                <li className="flex items-center gap-2">
                  {chk(checks.letter)}
                  Есть буква
                </li>
                <li className="flex items-center gap-2">
                  {chk(checks.digit)}
                  Есть цифра
                </li>
              </ul>
              {fieldErrors.password && (
                <p className="mt-2 text-xs text-red-600">{fieldErrors.password}</p>
              )}
            </div>

            <div>
              <label htmlFor={`${baseId}-pw2`} className="block text-sm font-medium text-gray-700 mb-1.5">
                Повторите пароль
              </label>
              <div className="relative">
                <input
                  id={`${baseId}-pw2`}
                  type={showConfirm ? 'text' : 'password'}
                  autoComplete="new-password"
                  maxLength={35}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setFieldErrors((f) => {
                      const n = { ...f };
                      delete n.confirmPassword;
                      return n;
                    });
                  }}
                  disabled={pending}
                  aria-invalid={Boolean(fieldErrors.confirmPassword)}
                  className={`w-full px-4 py-3 pr-12 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[var(--orange)]/35 disabled:bg-gray-50 ${
                    fieldErrors.confirmPassword
                      ? 'border-red-300'
                      : confirmPassword.length > 0
                        ? passwordsMatch
                          ? 'border-green-300'
                          : 'border-red-200'
                        : 'border-gray-200'
                  }`}
                  placeholder="Ещё раз"
                />
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setShowConfirm((v) => !v)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-lg text-gray-500 hover:bg-gray-100"
                  aria-label={showConfirm ? 'Скрыть' : 'Показать'}
                >
                  {showConfirm ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              {fieldErrors.confirmPassword && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.confirmPassword}</p>
              )}
            </div>

            <label className="flex items-start gap-3 cursor-pointer group pt-1">
              <input
                type="checkbox"
                checked={newsletter}
                onChange={(e) => setNewsletter(e.target.checked)}
                disabled={pending}
                className="mt-1 w-4 h-4 rounded border-gray-300 accent-[var(--orange)]"
              />
              <span className="text-sm text-gray-600 group-hover:text-gray-800">
                Получать письма о скидках и новинках
              </span>
            </label>

            <div>
              <label className="flex items-start gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={(e) => {
                    setAgreeTerms(e.target.checked);
                    setFieldErrors((f) => {
                      const n = { ...f };
                      delete n.agreeTerms;
                      return n;
                    });
                  }}
                  disabled={pending}
                  aria-invalid={Boolean(fieldErrors.agreeTerms)}
                  className="mt-1 w-4 h-4 rounded border-gray-300 accent-[var(--orange)]"
                />
                <span className="text-sm text-gray-600 group-hover:text-gray-800">
                  Соглашаюсь с{' '}
                  <Link
                    to="/about"
                    className="font-semibold underline decoration-gray-300 hover:decoration-[var(--orange)]"
                    style={{ color: 'var(--orange)' }}
                  >
                    условиями и политикой магазина
                  </Link>
                </span>
              </label>
              {fieldErrors.agreeTerms && (
                <p className="mt-1.5 text-xs text-red-600 pl-7">{fieldErrors.agreeTerms}</p>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setStep(1);
                  setError('');
                  setFieldErrors({});
                }}
                disabled={pending}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-gray-200 text-gray-700 font-medium hover:bg-gray-50 disabled:opacity-50"
              >
                <ArrowLeft className="w-4 h-4" />
                Назад
              </button>
              <button
                type="submit"
                disabled={pending}
                className="flex-1 py-3.5 rounded-xl text-white font-semibold inline-flex items-center justify-center gap-2 hover:shadow-lg disabled:opacity-70"
                style={{ background: 'var(--orange)' }}
              >
                {pending ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Создаём…
                  </>
                ) : (
                  'Зарегистрироваться'
                )}
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>
    </AuthShell>
  );
}
