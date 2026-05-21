import { Link, useLocation } from 'react-router';
import {
  ShoppingCart,
  User,
  Menu,
  X,
  ChevronDown,
  Snowflake,
  Flame,
  Wind,
  Sparkles,
  Wrench,
  ClipboardList,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import Logo from './Logo';

const categories = [
  { name: 'Холодильники', Icon: Snowflake, slug: 'Холодильники' },
  { name: 'Плиты газовые', Icon: Flame, slug: 'Плиты газовые' },
  { name: 'Кондиционеры', Icon: Wind, slug: 'Кондиционеры' },
  { name: 'Пылесосы', Icon: Sparkles, slug: 'Пылесосы' },
  { name: 'Запчасти', Icon: Wrench, slug: 'Запчасти' },
];

export default function Header() {
  const { cart, user } = useApp();
  const location = useLocation();
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  const isClient = Boolean(user && !user.isAdmin);

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  useEffect(() => {
    setAccountMenuOpen(false);
  }, [location.pathname]);

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-2">
              <Logo size={32} className="shrink-0" />
              <span className="font-semibold text-lg">ТМ-сервис</span>
            </Link>

            <nav className="hidden md:flex items-center gap-6">
              <div className="relative">
                <button
                  onClick={() => setCatalogOpen(!catalogOpen)}
                  className="flex items-center gap-1 px-4 py-2 rounded-lg transition-all duration-200"
                  style={{
                    background: catalogOpen ? 'var(--orange)' : 'var(--gray-bg)',
                    color: catalogOpen ? 'white' : 'inherit'
                  }}
                >
                  Каталог
                  <ChevronDown className={`w-4 h-4 transition-transform ${catalogOpen ? 'rotate-180' : ''}`} />
                </button>

                <AnimatePresence>
                  {catalogOpen && (
                    <>
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black/20 z-40"
                        onClick={() => setCatalogOpen(false)}
                      />
                      <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="absolute top-full left-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden z-50"
                      >
                        {categories.map((cat, i) => (
                          <Link
                            key={cat.slug}
                            to={`/catalog/${cat.slug}`}
                            onClick={() => setCatalogOpen(false)}
                            className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors border-b border-gray-100 last:border-0"
                            style={{
                              animation: `slideIn 0.3s ease-out ${i * 0.05}s both`
                            }}
                          >
                            <span
                              className="w-9 h-9 rounded-lg flex items-center justify-center"
                              style={{ background: 'var(--gray-bg)', color: 'var(--orange)' }}
                              aria-hidden="true"
                            >
                              <cat.Icon className="w-5 h-5" />
                            </span>
                            <span>{cat.name}</span>
                          </Link>
                        ))}
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>
              </div>

              <Link
                to="/about"
                className={`hover:text-[var(--orange)] transition-colors ${
                  location.pathname === '/about' ? 'text-[var(--orange)]' : ''
                }`}
              >
                О нас
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-4">
            <Link
              to="/cart"
              className="relative p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ShoppingCart className="w-6 h-6" />
              {totalItems > 0 && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center text-xs text-white"
                  style={{ background: 'var(--orange)' }}
                >
                  {totalItems}
                </motion.span>
              )}
            </Link>

            {user?.isAdmin ? (
              <Link
                to="/admin"
                title="Админ-панель"
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <User className="w-6 h-6" />
              </Link>
            ) : isClient ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setCatalogOpen(false);
                    setAccountMenuOpen((o) => !o);
                  }}
                  aria-expanded={accountMenuOpen}
                  aria-haspopup="menu"
                  aria-label="Личный кабинет"
                  title="Личный кабинет"
                  className={`p-2 rounded-lg transition-colors ${
                    accountMenuOpen || location.pathname === '/account'
                      ? 'bg-orange-50 text-[var(--orange)] ring-2 ring-[var(--orange)]/25'
                      : 'hover:bg-gray-100 text-gray-800'
                  }`}
                >
                  <User className="w-6 h-6" />
                </button>
                <AnimatePresence>
                  {accountMenuOpen && (
                    <>
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-40"
                        aria-hidden
                        onClick={() => setAccountMenuOpen(false)}
                      />
                      <motion.div
                        role="menu"
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.15 }}
                        className="absolute right-0 top-full mt-2 w-56 rounded-xl bg-white shadow-xl border border-gray-100 overflow-hidden z-50 py-1"
                      >
                        <Link
                          role="menuitem"
                          to="/account"
                          onClick={() => setAccountMenuOpen(false)}
                          className="flex items-center gap-3 px-4 py-3 font-semibold transition-colors hover:bg-orange-50/80"
                          style={{ color: 'var(--orange)' }}
                        >
                          <ClipboardList className="w-5 h-5 shrink-0" strokeWidth={2} aria-hidden />
                          Мои заказы
                        </Link>
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <Link
                to="/login"
                title="Войти"
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-800"
              >
                <User className="w-6 h-6" />
              </Link>
            )}

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 hover:bg-gray-100 rounded-lg"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="md:hidden border-t border-gray-100 overflow-hidden"
            >
              <nav className="py-4 space-y-2">
                <div className="space-y-1">
                  <div className="px-4 py-2 text-sm text-gray-500">Категории</div>
                  {categories.map(cat => (
                    <Link
                      key={cat.slug}
                      to={`/catalog/${cat.slug}`}
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-3 px-4 py-2 hover:bg-gray-50"
                    >
                      <span
                        className="w-9 h-9 rounded-lg flex items-center justify-center"
                        style={{ background: 'var(--gray-bg)', color: 'var(--orange)' }}
                        aria-hidden="true"
                      >
                        <cat.Icon className="w-5 h-5" />
                      </span>
                      <span>{cat.name}</span>
                    </Link>
                  ))}
                </div>
                <Link
                  to="/about"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-4 py-2 hover:bg-gray-50"
                >
                  О нас
                </Link>
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <style>{`
        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateX(-10px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }
      `}</style>
    </header>
  );
}
