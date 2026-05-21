import { Link } from 'react-router';
import { motion } from 'motion/react';
import { ClipboardList, Package, ShieldCheck, Sparkles } from 'lucide-react';
import Logo from './Logo';

const features = [
  { Icon: Package, text: 'Быстрое оформление и сохранённые данные доставки' },
  { Icon: ClipboardList, text: 'История заказов в личном кабинете' },
  { Icon: ShieldCheck, text: 'Данные хранятся локально в браузере (демо)' },
];

type AuthShellProps = {
  title: string;
  subtitle: string;
  /** Ширина блока формы */
  variant?: 'narrow' | 'wide';
  children: React.ReactNode;
};

export default function AuthShell({ title, subtitle, variant = 'narrow', children }: AuthShellProps) {
  const maxW = variant === 'wide' ? 'max-w-xl' : 'max-w-md';

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col lg:flex-row bg-[#0c0f14]">
      <div className="relative lg:w-[44%] xl:w-[40%] min-h-[220px] lg:min-h-0 overflow-hidden">
        <div
          className="absolute inset-0 opacity-90"
          style={{
            background:
              'radial-gradient(ellipse 120% 80% at 20% 20%, rgba(255,120,40,0.35) 0%, transparent 50%), radial-gradient(ellipse 90% 70% at 80% 90%, rgba(255,90,30,0.2) 0%, transparent 45%), linear-gradient(165deg, #12161f 0%, #0a0c10 100%)',
          }}
        />
        <motion.div
          aria-hidden
          className="absolute -top-24 -right-24 w-72 h-72 rounded-full blur-3xl opacity-40"
          style={{ background: 'var(--orange)' }}
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 0.4 }}
          transition={{ duration: 1.2, ease: 'easeOut' }}
        />
        <motion.div
          aria-hidden
          className="absolute bottom-0 left-0 w-96 h-96 rounded-full blur-3xl opacity-25"
          style={{ background: '#3b82f6' }}
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 0.25 }}
          transition={{ duration: 1, delay: 0.15 }}
        />

        <Link
          to="/"
          className="absolute top-5 left-5 sm:top-8 sm:left-8 z-10 inline-flex items-center gap-2 rounded-xl bg-white/10 backdrop-blur-md px-3 py-2 text-white/95 hover:bg-white/15 transition-colors border border-white/10"
        >
          <Logo size={28} className="drop-shadow-md" />
          <span className="font-semibold text-sm tracking-tight">На главную</span>
        </Link>

        <div className="relative z-[1] h-full flex flex-col justify-end p-8 sm:p-10 lg:p-12 xl:p-14 pt-24 lg:pt-14">
          <div className="lg:hidden text-center text-white mb-2">
            <Sparkles className="w-8 h-8 mx-auto mb-3 text-amber-300/90" aria-hidden />
            <p className="text-sm text-white/80">ТМ-сервис · техника для дома</p>
          </div>

          <div className="hidden lg:block text-white">
            <p className="text-sm font-medium uppercase tracking-widest text-amber-200/80 mb-3">
              Личный кабинет
            </p>
            <h2 className="text-3xl xl:text-4xl font-bold leading-tight tracking-tight">
              Один вход — ваши заказы всегда под рукой
            </h2>
            <ul className="mt-10 space-y-5">
              {features.map(({ Icon, text }) => (
                <li key={text} className="flex gap-4 items-start">
                  <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 border border-white/10">
                    <Icon className="w-5 h-5 text-amber-200" aria-hidden />
                  </span>
                  <span className="text-white/85 text-sm leading-relaxed pt-1.5">{text}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="flex-1 flex items-stretch justify-center bg-gradient-to-br from-gray-50 via-white to-orange-50/30">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className={`w-full ${maxW} my-auto mx-auto px-5 py-10 sm:px-8 sm:py-12`}
        >
          <div className="rounded-3xl bg-white/80 backdrop-blur-sm border border-gray-200/80 shadow-[0_25px_50px_-12px_rgba(0,0,0,0.12)] p-7 sm:p-9">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">{title}</h1>
            <p className="text-gray-500 mt-2 text-sm sm:text-base leading-relaxed">{subtitle}</p>
            <div className="mt-8">{children}</div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
