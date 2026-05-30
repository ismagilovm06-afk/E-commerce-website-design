import { useApp } from '../context/AppContext';
import { motion, AnimatePresence } from 'motion/react';
import {
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  Sparkles,
  Truck,
  Shield,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Copy,
  Package,
  ArrowRight,
} from 'lucide-react';
import { Link } from 'react-router';
import { useEffect, useMemo, useState } from 'react';
import { sendOrderToEmail, buildMailtoOrderUrl, type OrderPayload } from '../../lib/orderEmail';
import { checkoutFormSchema } from '../../lib/validation/schemas';
import { fieldErrorsFromZod } from '../../lib/validation/helpers';

const WEB3_KEY = import.meta.env.VITE_WEB3FORMS_ACCESS_KEY as string | undefined;
const FALLBACK_MAIL = import.meta.env.VITE_ORDER_FALLBACK_EMAIL as string | undefined;

export default function Cart() {
  const {
    cart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    user,
    createShopOrderOnServer,
    patchOrderEmailNotification,
  } = useApp();
  const [orderForm, setOrderForm] = useState({
    name: user ? [user.firstName, user.lastName].filter(Boolean).join(' ') : '',
    email: user?.email ?? '',
    address: '',
    phone: user?.phone ?? '',
    comment: '',
  });
  const [phase, setPhase] = useState<'cart' | 'success'>('cart');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [emailSent, setEmailSent] = useState(false);
  /** Снимок заказа после отправки (корзина уже очищена) */
  const [lastOrder, setLastOrder] = useState<OrderPayload | null>(null);

  const total = useMemo(
    () => cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0),
    [cart]
  );
  const units = useMemo(() => cart.reduce((s, i) => s + i.quantity, 0), [cart]);

  const payloadFromForm = (): OrderPayload => ({
    customerName: orderForm.name.trim(),
    customerEmail: orderForm.email.trim(),
    phone: orderForm.phone.trim(),
    address: orderForm.address.trim(),
    comment: orderForm.comment.trim() || undefined,
    lines: cart.map((i) => ({
      productId: i.product.id,
      name: i.product.name,
      quantity: i.quantity,
      unitPrice: i.product.price,
    })),
    total,
  });

  useEffect(() => {
    if (!user || phase !== 'cart') return;
    setOrderForm((f) => ({
      ...f,
      name: f.name || [user.firstName, user.lastName].filter(Boolean).join(' '),
      email: f.email || user.email,
      phone: f.phone || user.phone,
    }));
  }, [user, phase]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    setError(null);
    setFieldErrors({});
    const formParsed = checkoutFormSchema.safeParse(orderForm);
    if (!formParsed.success) {
      setFieldErrors(fieldErrorsFromZod(formParsed.error));
      return;
    }
    const fd = formParsed.data;
    setSubmitting(true);
    setEmailSent(false);

    const payload: OrderPayload = {
      customerName: fd.name,
      customerEmail: fd.email,
      phone: fd.phone,
      address: fd.address,
      comment: fd.comment,
      lines: cart.map((i) => ({
        productId: i.product.id,
        name: i.product.name,
        quantity: i.quantity,
        unitPrice: i.product.price,
      })),
      total,
    };
    setLastOrder(payload);

    const lines = payload.lines.map((l) => ({
      productId: l.productId!,
      name: l.name,
      quantity: l.quantity,
      unitPrice: l.unitPrice,
    }));

    const saved = await createShopOrderOnServer(
      {
        customerName: payload.customerName,
        customerEmail: payload.customerEmail,
        phone: payload.phone,
        address: payload.address,
        comment: payload.comment,
        lines,
        total: payload.total,
      },
      false
    );

    if (!saved.ok) {
      setSubmitting(false);
      setLastOrder(null);
      setError(saved.message);
      return;
    }

    const key = typeof WEB3_KEY === 'string' ? WEB3_KEY : '';

    if (key) {
      const res = await sendOrderToEmail(key, payload);
      if (res.ok && saved.notificationUpdateToken) {
        await patchOrderEmailNotification(saved.order.id, saved.notificationUpdateToken, true);
        setEmailSent(true);
      } else if (!res.ok) {
        setError(res.message);
        setEmailSent(false);
      }
    } else {
      try {
        const rub = '\u20BD';
        await navigator.clipboard.writeText(
          `${payload.customerName}\n${payload.customerEmail}\n${payload.phone}\n${payload.address}\n\n` +
            payload.lines.map((l) => `${l.name} ×${l.quantity}`).join('\n') +
            `\n\nИтого: ${payload.total.toLocaleString('ru-RU')} ${rub}`
        );
      } catch {
        /* clipboard optional */
      }
      setEmailSent(false);
    }

    clearCart();
    setOrderForm({ name: '', email: '', address: '', phone: '', comment: '' });
    setSubmitting(false);
    setPhase('success');
  };

  const copyOrderText = () => {
    const p = lastOrder ?? payloadFromForm();
    const text =
      `${p.customerName}\n${p.customerEmail}\n${p.phone}\n${p.address}` +
      (p.comment ? `\nКомментарий: ${p.comment}` : '') +
      '\n\n' +
      p.lines.map((l) => `${l.name} ×${l.quantity} — ${(l.unitPrice * l.quantity).toLocaleString('ru-RU')} ₽`).join('\n') +
      `\n\nИтого: ${p.total.toLocaleString('ru-RU')} ₽`;
    void navigator.clipboard.writeText(text);
  };

  if (phase === 'success') {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-gradient-to-br from-gray-50 via-white to-orange-50/40 px-4 py-16">
        <motion.div
          initial={{ scale: 0.92, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="bg-white rounded-3xl p-10 sm:p-12 text-center max-w-lg w-full shadow-2xl border border-gray-100"
        >
          <div
            className="w-20 h-20 rounded-2xl mx-auto mb-6 flex items-center justify-center shadow-lg"
            style={{ background: 'linear-gradient(135deg, var(--orange), #e65c00)' }}
          >
            <CheckCircle2 className="w-10 h-10 text-white" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-3">Заказ принят!</h2>
          {emailSent ? (
            <p className="text-gray-600 leading-relaxed">
              Детали заказа отправлены на почту магазина. Мы свяжемся с вами по телефону для подтверждения.
            </p>
          ) : (
            <div className="text-left space-y-4">
              <p className="text-gray-600 text-sm leading-relaxed">
                В проекте не задан ключ <code className="text-xs bg-gray-100 px-1 rounded">VITE_WEB3FORMS_ACCESS_KEY</code>.
                Текст заказа скопирован в буфер обмена (если браузер разрешил).
              </p>
              <p className="text-xs text-gray-500">
                Получите бесплатный ключ на{' '}
                <a href="https://web3forms.com" className="text-[var(--orange)] underline" target="_blank" rel="noreferrer">
                  web3forms.com
                </a>{' '}
                и добавьте в файл <code className="bg-gray-100 px-1 rounded">.env</code>, затем перезапустите{' '}
                <code className="bg-gray-100 px-1 rounded">npm run dev</code>.
              </p>
              {FALLBACK_MAIL && lastOrder && (
                <a
                  href={buildMailtoOrderUrl(FALLBACK_MAIL, lastOrder)}
                  className="inline-flex items-center justify-center w-full gap-2 py-3 rounded-xl border-2 border-[var(--orange)] text-[var(--orange)] font-medium hover:bg-orange-50"
                >
                  Открыть письмо в почте
                </a>
              )}
            </div>
          )}
          <Link
            to="/"
            className="mt-8 inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl text-white font-medium shadow-md hover:shadow-lg transition-shadow"
            style={{ background: 'var(--orange)' }}
          >
            На главную
            <ArrowRight className="w-4 h-4" />
          </Link>
        </motion.div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center bg-gradient-to-b from-gray-50 to-gray-100 px-4 py-20">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center max-w-md"
        >
          <div className="relative mx-auto w-28 h-28 mb-8">
            <div className="absolute inset-0 rounded-3xl bg-[var(--orange)]/15 blur-xl" />
            <div className="relative w-full h-full rounded-3xl bg-white border border-gray-100 shadow-lg flex items-center justify-center">
              <ShoppingBag className="w-12 h-12 text-gray-300" />
            </div>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Корзина пуста</h2>
          <p className="text-gray-500 mb-8">Добавьте технику из каталога — доставка по России.</p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl text-white font-medium shadow-lg"
            style={{ background: 'var(--orange)' }}
          >
            <Sparkles className="w-5 h-5" />
            В каталог
          </Link>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 via-white to-gray-50 pb-20">
      <div className="relative overflow-hidden border-b border-gray-200/80 bg-[#0f1419] text-white">
        <div className="absolute inset-0 opacity-40 bg-[radial-gradient(800px_400px_at_20%_0%,rgba(255,102,0,0.35),transparent),radial-gradient(600px_300px_at_90%_100%,rgba(255,255,255,0.08),transparent)]" />
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <p className="text-sm text-white/60 font-medium uppercase tracking-wider">Оформление</p>
            <h1 className="text-3xl sm:text-4xl font-bold mt-2">Корзина</h1>
            <p className="text-white/70 mt-2 max-w-xl">
              {units} {units === 1 ? 'товар' : units < 5 ? 'товара' : 'товаров'} · на сумму{' '}
              <span className="text-white font-semibold tabular-nums">{total.toLocaleString('ru-RU')} ₽</span>
            </p>
          </motion.div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 relative z-10">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 lg:gap-8">
          {/* Список товаров */}
          <div className="xl:col-span-7 space-y-4">
            <AnimatePresence mode="popLayout">
              {cart.map((item, index) => (
                <motion.article
                  layout
                  key={item.product.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ delay: index * 0.04 }}
                  className="group bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow overflow-hidden"
                >
                  <div className="flex flex-col sm:flex-row sm:items-stretch gap-4 p-4 sm:p-5">
                    <Link
                      to={`/product/${item.product.id}`}
                      className="shrink-0 self-center sm:self-stretch w-28 h-28 sm:w-32 sm:h-32 rounded-xl overflow-hidden bg-gray-100 ring-1 ring-gray-100"
                    >
                      <img
                        src={item.product.imageUrl}
                        alt=""
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </Link>
                    <div className="flex-1 min-w-0 flex flex-col">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <Link
                            to={`/product/${item.product.id}`}
                            className="text-lg font-semibold text-gray-900 hover:text-[var(--orange)] transition-colors line-clamp-2"
                          >
                            {item.product.name}
                          </Link>
                          <p className="text-sm text-gray-500 mt-0.5">{item.product.category}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.product.id)}
                          className="p-2 rounded-xl text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                          aria-label="Удалить"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                      <div className="mt-auto pt-4 flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center gap-1 rounded-xl border border-gray-200 p-1 bg-gray-50/80">
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(item.product.id, item.quantity - 1)}
                            className="p-2 rounded-lg hover:bg-white hover:shadow-sm transition-all"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <span className="min-w-[2.5rem] text-center font-semibold tabular-nums">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(item.product.id, item.quantity + 1)}
                            disabled={item.quantity >= item.product.stock}
                            className="p-2 rounded-lg hover:bg-white hover:shadow-sm transition-all disabled:opacity-35 disabled:cursor-not-allowed"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-gray-500">Сумма</p>
                          <p className="text-xl font-bold tabular-nums" style={{ color: 'var(--orange)' }}>
                            {(item.product.price * item.quantity).toLocaleString('ru-RU')} ₽
                          </p>
                          <p className="text-xs text-gray-400 mt-0.5">
                            {item.product.price.toLocaleString('ru-RU')} ₽ / шт.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.article>
              ))}
            </AnimatePresence>
          </div>

          {/* Оформление */}
          <div className="xl:col-span-5">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08 }}
              className="xl:sticky xl:top-24 space-y-4"
            >
              <div className="bg-white rounded-2xl border border-gray-100 shadow-xl shadow-gray-200/50 overflow-hidden">
                <div
                  className="px-6 py-4 text-white flex items-center gap-2"
                  style={{ background: 'linear-gradient(90deg, #0f1419, #1a2332)' }}
                >
                  <Package className="w-5 h-5 text-[var(--orange)]" />
                  <span className="font-semibold">Ваш заказ</span>
                </div>
                <div className="p-6 space-y-4">
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>Товары ({units})</span>
                    <span className="tabular-nums">{total.toLocaleString('ru-RU')} ₽</span>
                  </div>
                  <div className="flex justify-between text-sm text-gray-600">
                    <span className="inline-flex items-center gap-1">
                      <Truck className="w-4 h-4 text-green-600" />
                      Доставка
                    </span>
                    <span className="text-green-700 font-medium">Бесплатно</span>
                  </div>
                  <div className="h-px bg-gray-100" />
                  <div className="flex justify-between items-baseline">
                    <span className="text-lg font-semibold text-gray-900">К оплате</span>
                    <span className="text-2xl font-bold tabular-nums" style={{ color: 'var(--orange)' }}>
                      {total.toLocaleString('ru-RU')} ₽
                    </span>
                  </div>
                  <div className="flex gap-3 text-xs text-gray-500">
                    <span className="inline-flex items-center gap-1">
                      <Shield className="w-3.5 h-3.5 text-[var(--orange)]" />
                      Гарантия магазина
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-gray-100 shadow-lg p-6 sm:p-7">
                <h2 className="text-lg font-semibold text-gray-900 mb-1">Контакты и доставка</h2>
                <p className="text-sm text-gray-500 mb-4">
                  После отправки на почту магазина мы подтвердим заказ по телефону.
                </p>
                {user && (
                  <div className="mb-6 rounded-xl border border-orange-100 bg-orange-50/90 px-3 py-2.5 text-xs text-gray-800 leading-relaxed">
                    Вы вошли как <span className="font-semibold">{user.email}</span>. После оформления заказ
                    появится в разделе{' '}
                    <Link to="/account" className="font-semibold text-[var(--orange)] hover:underline">
                      Мои заказы
                    </Link>{' '}
                    в личном кабинете.
                  </div>
                )}

                <AnimatePresence>
                  {error && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="mb-4 flex gap-3 rounded-xl bg-red-50 border border-red-100 px-4 py-3 text-sm text-red-700"
                    >
                      <AlertCircle className="w-5 h-5 shrink-0" />
                      <span>{error}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1.5">Имя и фамилия</label>
                    <input
                      type="text"
                      maxLength={51}
                      value={orderForm.name}
                      onChange={(e) => {
                        setOrderForm({ ...orderForm, name: e.target.value });
                        setFieldErrors((f) => {
                          const n = { ...f };
                          delete n.name;
                          return n;
                        });
                      }}
                      disabled={submitting}
                      aria-invalid={Boolean(fieldErrors.name)}
                      className={`w-full px-4 py-3 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[var(--orange)]/30 disabled:bg-gray-50 ${
                        fieldErrors.name ? 'border-red-300' : 'border-gray-200'
                      }`}
                      placeholder="Иван Иванов"
                    />
                    {fieldErrors.name && <p className="mt-1 text-xs text-red-600">{fieldErrors.name}</p>}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1.5">Email</label>
                    <input
                      type="email"
                      maxLength={254}
                      value={orderForm.email}
                      onChange={(e) => {
                        setOrderForm({ ...orderForm, email: e.target.value });
                        setFieldErrors((f) => {
                          const n = { ...f };
                          delete n.email;
                          return n;
                        });
                      }}
                      disabled={submitting}
                      aria-invalid={Boolean(fieldErrors.email)}
                      className={`w-full px-4 py-3 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[var(--orange)]/30 disabled:bg-gray-50 ${
                        fieldErrors.email ? 'border-red-300' : 'border-gray-200'
                      }`}
                      placeholder="you@mail.ru"
                    />
                    {fieldErrors.email && <p className="mt-1 text-xs text-red-600">{fieldErrors.email}</p>}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1.5">Телефон</label>
                    <input
                      type="tel"
                      maxLength={16}
                      value={orderForm.phone}
                      onChange={(e) => {
                        setOrderForm({ ...orderForm, phone: e.target.value });
                        setFieldErrors((f) => {
                          const n = { ...f };
                          delete n.phone;
                          return n;
                        });
                      }}
                      disabled={submitting}
                      aria-invalid={Boolean(fieldErrors.phone)}
                      className={`w-full px-4 py-3 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[var(--orange)]/30 disabled:bg-gray-50 ${
                        fieldErrors.phone ? 'border-red-300' : 'border-gray-200'
                      }`}
                      placeholder="+7 900 000-00-00"
                    />
                    {fieldErrors.phone && <p className="mt-1 text-xs text-red-600">{fieldErrors.phone}</p>}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1.5">Адрес доставки</label>
                    <input
                      type="text"
                      value={orderForm.address}
                      onChange={(e) => {
                        setOrderForm({ ...orderForm, address: e.target.value });
                        setFieldErrors((f) => {
                          const n = { ...f };
                          delete n.address;
                          return n;
                        });
                      }}
                      disabled={submitting}
                      aria-invalid={Boolean(fieldErrors.address)}
                      className={`w-full px-4 py-3 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[var(--orange)]/30 disabled:bg-gray-50 ${
                        fieldErrors.address ? 'border-red-300' : 'border-gray-200'
                      }`}
                      placeholder="Город, улица, дом, квартира"
                    />
                    {fieldErrors.address && (
                      <p className="mt-1 text-xs text-red-600">{fieldErrors.address}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1.5">Комментарий к заказу</label>
                    <textarea
                      value={orderForm.comment}
                      onChange={(e) => {
                        setOrderForm({ ...orderForm, comment: e.target.value });
                        setFieldErrors((f) => {
                          const n = { ...f };
                          delete n.comment;
                          return n;
                        });
                      }}
                      disabled={submitting}
                      rows={2}
                      aria-invalid={Boolean(fieldErrors.comment)}
                      className={`w-full px-4 py-3 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[var(--orange)]/30 resize-none disabled:bg-gray-50 ${
                        fieldErrors.comment ? 'border-red-300' : 'border-gray-200'
                      }`}
                      placeholder="Удобное время звонка, подъезд…"
                    />
                    {fieldErrors.comment && (
                      <p className="mt-1 text-xs text-red-600">{fieldErrors.comment}</p>
                    )}
                  </div>

                  {!WEB3_KEY && (
                    <p className="text-xs text-amber-800 bg-amber-50 border border-amber-100 rounded-xl px-3 py-2">
                      Для письма на почту добавьте в <code className="bg-white/80 px-1 rounded">.env</code> переменную{' '}
                      <code className="bg-white/80 px-1 rounded">VITE_WEB3FORMS_ACCESS_KEY</code> (см. web3forms.com).
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-4 rounded-xl text-white font-semibold text-base shadow-lg hover:shadow-xl transition-all disabled:opacity-70 inline-flex items-center justify-center gap-2"
                    style={{ background: 'linear-gradient(135deg, var(--orange), #e65c00)' }}
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        Отправляем заказ…
                      </>
                    ) : (
                      <>
                        Подтвердить заказ
                        <ArrowRight className="w-5 h-5" />
                      </>
                    )}
                  </button>

                  {cart.length > 0 && (
                    <button
                      type="button"
                      onClick={copyOrderText}
                      className="w-full py-2.5 rounded-xl border border-gray-200 text-sm text-gray-600 hover:bg-gray-50 inline-flex items-center justify-center gap-2"
                    >
                      <Copy className="w-4 h-4" />
                      Скопировать состав заказа
                    </button>
                  )}
                </form>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}
