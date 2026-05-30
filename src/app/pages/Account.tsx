import { useEffect, useMemo, useState, type Dispatch, type SetStateAction } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { useApp, DEMO_CLIENT_EMAIL, type ShopOrder, type OrderClientPatch } from '../context/AppContext';
import { CLIENT_CATALOG_PATH } from '../lib/clientArea';
import { motion, AnimatePresence } from 'motion/react';
import { profileFormSchema } from '../../lib/validation/schemas';
import { fieldErrorsFromZod } from '../../lib/validation/helpers';
import {
  User,
  Save,
  Check,
  Package,
  ChevronDown,
  Mail,
  MailX,
  LogOut,
  LayoutDashboard,
  ShoppingBag,
  Sparkles,
  Phone,
  AtSign,
  Bell,
  Home,
  Receipt,
  CalendarDays,
  TrendingUp,
  Pencil,
  Loader2,
  X,
  Plus,
  Trash2,
} from 'lucide-react';

type Tab = 'profile' | 'orders';

type OrderEditDraft = {
  customerName: string;
  customerEmail: string;
  phone: string;
  address: string;
  comment: string;
  lines: Array<{ productId?: string | null; name: string; quantity: number; unitPrice: number }>;
};

function draftFromOrder(order: ShopOrder): OrderEditDraft {
  return {
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    phone: order.phone,
    address: order.address,
    comment: order.comment ?? '',
    lines: order.lines.map((l) => ({
      productId: l.productId ?? undefined,
      name: l.name,
      quantity: l.quantity,
      unitPrice: l.unitPrice,
    })),
  };
}

function AccountOrderList({
  myOrders,
  expandedId,
  setExpandedId,
  patchShopOrder,
}: {
  myOrders: ShopOrder[];
  expandedId: string | null;
  setExpandedId: Dispatch<SetStateAction<string | null>>;
  patchShopOrder: (orderId: string, body: OrderClientPatch) => Promise<ShopOrder>;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<OrderEditDraft | null>(null);
  const [patchError, setPatchError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  useEffect(() => {
    if (editingId && expandedId !== editingId) {
      setEditingId(null);
      setDraft(null);
      setPatchError(null);
    }
  }, [expandedId, editingId]);

  const beginEdit = (order: ShopOrder) => {
    setPatchError(null);
    setEditingId(order.id);
    setDraft(draftFromOrder(order));
  };

  const cancelEdit = () => {
    setEditingId(null);
    setDraft(null);
    setPatchError(null);
  };

  const saveEdit = async (orderId: string) => {
    if (!draft) return;
    setPatchError(null);
    setSavingId(orderId);
    try {
      const lines = draft.lines.map((l) => ({
        productId: l.productId && String(l.productId).trim() ? String(l.productId).trim() : null,
        name: l.name.trim(),
        quantity: Math.max(1, Math.floor(Number(l.quantity)) || 1),
        unitPrice: Math.max(0, Math.floor(Number(l.unitPrice)) || 0),
      }));
      if (lines.some((l) => !l.name)) {
        setPatchError('У каждой позиции должно быть название.');
        return;
      }
      const body: OrderClientPatch = {
        customerName: draft.customerName.trim(),
        customerEmail: draft.customerEmail.trim(),
        phone: draft.phone.trim(),
        address: draft.address.trim(),
        comment: draft.comment.trim() ? draft.comment.trim() : null,
        lines,
      };
      await patchShopOrder(orderId, body);
      cancelEdit();
    } catch (e) {
      setPatchError((e as Error).message);
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-gray-900">Мои заказы</h2>
        <p className="text-sm text-gray-500 mt-1">
          Состав и сумма каждой заявки. Заказы с авторизацией привязаны к аккаунту автоматически.
        </p>
      </div>

      <div className="rounded-2xl border border-amber-100/80 bg-gradient-to-r from-amber-50/90 to-orange-50/40 px-4 py-3.5 text-sm text-amber-950/90 leading-relaxed">
        Если оформляли без входа, здесь отобразятся заказы, где в форме указан тот же email, что и в профиле.
      </div>

      {myOrders.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-gray-200 bg-gray-50/50 px-6 py-14 text-center">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-white shadow-sm border border-gray-100 flex items-center justify-center mb-5">
            <Package className="w-8 h-8 text-gray-300" />
          </div>
          <p className="text-lg font-semibold text-gray-800">Пока пусто</p>
          <p className="text-sm text-gray-500 mt-2 max-w-sm mx-auto">
            Добавьте товары в корзину и отправьте заявку — она появится в этом списке.
          </p>
          <Link
            to="/cart"
            className="inline-flex mt-8 px-6 py-3 rounded-2xl text-white text-sm font-bold shadow-lg"
            style={{ background: 'var(--orange)' }}
          >
            Перейти в корзину
          </Link>
        </div>
      ) : (
        <ul className="space-y-4">
          {myOrders.map((order, index) => {
            const expanded = expandedId === order.id;
            const when = new Date(order.createdAt).toLocaleString('ru-RU', {
              dateStyle: 'medium',
              timeStyle: 'short',
            });
            return (
              <motion.li
                key={order.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(index * 0.05, 0.2) }}
                className="group rounded-2xl border border-gray-200 bg-white shadow-sm hover:shadow-md hover:border-gray-300/80 transition-all overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setExpandedId((id) => (id === order.id ? null : order.id))}
                  className="w-full flex gap-4 text-left p-4 sm:p-5"
                >
                  <div
                    className="hidden sm:flex w-1 self-stretch rounded-full shrink-0"
                    style={{ background: 'var(--orange)' }}
                    aria-hidden
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 gap-y-1">
                      <span className="text-lg font-bold tabular-nums text-gray-900">
                        {order.total.toLocaleString('ru-RU')} ₽
                      </span>
                      {order.emailNotificationSent ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-100">
                          <Mail className="w-3.5 h-3.5" />
                          Уведомление ушло
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-semibold bg-gray-100 text-gray-600 border border-gray-200">
                          <MailX className="w-3.5 h-3.5" />
                          Без письма
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-600 mt-2 line-clamp-2 leading-snug">
                      {order.lines.map((l) => `${l.name} ×${l.quantity}`).join(' · ')}
                    </p>
                    <p className="text-xs text-gray-400 mt-2 font-medium">{when}</p>
                  </div>
                  <ChevronDown
                    className={`w-6 h-6 text-gray-400 shrink-0 mt-1 transition-transform duration-200 ${
                      expanded ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {expanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.22 }}
                      className="overflow-hidden border-t border-gray-100"
                    >
                      <div className="px-4 sm:px-5 py-5 space-y-5 bg-gradient-to-b from-gray-50/90 to-white text-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          {editingId === order.id ? (
                            <p className="text-xs font-semibold text-gray-600">
                              Исправьте данные и нажмите «Сохранить». Для позиций из каталога цена должна совпадать с
                              текущей ценой товара.
                            </p>
                          ) : (
                            <p className="text-xs text-gray-500">
                              Ошиблись в адресе или контактах? Нажмите «Исправить данные».
                            </p>
                          )}
                          {editingId === order.id ? (
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => saveEdit(order.id)}
                                disabled={savingId === order.id || !draft}
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-white disabled:opacity-50"
                                style={{ background: 'var(--orange)' }}
                              >
                                {savingId === order.id ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Save className="w-3.5 h-3.5" />
                                )}
                                Сохранить
                              </button>
                              <button
                                type="button"
                                onClick={cancelEdit}
                                disabled={savingId === order.id}
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                              >
                                <X className="w-3.5 h-3.5" />
                                Отмена
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => beginEdit(order)}
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-gray-200 bg-white text-gray-800 hover:bg-gray-50 shadow-sm"
                            >
                              <Pencil className="w-3.5 h-3.5 text-gray-500" />
                              Исправить данные
                            </button>
                          )}
                        </div>
                        {patchError && editingId === order.id ? (
                          <div className="rounded-xl border border-red-100 bg-red-50 text-red-800 text-xs px-3 py-2">
                            {patchError}
                          </div>
                        ) : null}
                        {editingId === order.id && draft ? (
                          <>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                              <div className="rounded-xl bg-white border border-gray-100 p-4 shadow-sm space-y-3">
                                <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                                  Получатель
                                </p>
                                <div>
                                  <label className="block text-[11px] font-medium text-gray-500 mb-1">Имя</label>
                                  <input
                                    type="text"
                                    maxLength={51}
                                    value={draft.customerName}
                                    onChange={(e) => setDraft((d) => (d ? { ...d, customerName: e.target.value } : d))}
                                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:ring-2 focus:ring-[var(--orange)]/25 focus:border-[var(--orange)]/40 focus:outline-none"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[11px] font-medium text-gray-500 mb-1">Email</label>
                                  <input
                                    type="email"
                                    maxLength={254}
                                    value={draft.customerEmail}
                                    onChange={(e) =>
                                      setDraft((d) => (d ? { ...d, customerEmail: e.target.value } : d))
                                    }
                                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:ring-2 focus:ring-[var(--orange)]/25 focus:border-[var(--orange)]/40 focus:outline-none"
                                  />
                                </div>
                                <div>
                                  <label className="flex items-center gap-1 text-[11px] font-medium text-gray-500 mb-1">
                                    <Phone className="w-3 h-3" />
                                    Телефон
                                  </label>
                                  <input
                                    type="tel"
                                    maxLength={16}
                                    value={draft.phone}
                                    onChange={(e) => setDraft((d) => (d ? { ...d, phone: e.target.value } : d))}
                                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:ring-2 focus:ring-[var(--orange)]/25 focus:border-[var(--orange)]/40 focus:outline-none"
                                  />
                                </div>
                              </div>
                              <div className="rounded-xl bg-white border border-gray-100 p-4 shadow-sm space-y-3">
                                <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Доставка</p>
                                <div>
                                  <label className="block text-[11px] font-medium text-gray-500 mb-1">Адрес</label>
                                  <textarea
                                    value={draft.address}
                                    onChange={(e) => setDraft((d) => (d ? { ...d, address: e.target.value } : d))}
                                    rows={4}
                                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm resize-y min-h-[88px] focus:ring-2 focus:ring-[var(--orange)]/25 focus:border-[var(--orange)]/40 focus:outline-none"
                                  />
                                </div>
                              </div>
                            </div>
                            <div className="rounded-xl bg-white border border-gray-100 p-4 shadow-sm space-y-2">
                              <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Комментарий</p>
                              <textarea
                                value={draft.comment}
                                onChange={(e) => setDraft((d) => (d ? { ...d, comment: e.target.value } : d))}
                                rows={2}
                                placeholder="Пусто — если не нужен"
                                className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm resize-y focus:ring-2 focus:ring-[var(--orange)]/25 focus:border-[var(--orange)]/40 focus:outline-none"
                              />
                            </div>
                            <div className="rounded-xl border border-gray-200 overflow-hidden shadow-sm">
                              <div className="flex items-center justify-between gap-2 px-3 py-2 bg-gray-50 border-b border-gray-200">
                                <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                                  Позиции заказа
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDraft((d) =>
                                      d
                                        ? {
                                            ...d,
                                            lines: [
                                              ...d.lines,
                                              { productId: null, name: '', quantity: 1, unitPrice: 0 },
                                            ],
                                          }
                                        : d
                                    )
                                  }
                                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--orange)] hover:underline"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                  Строка
                                </button>
                              </div>
                              <table className="w-full text-sm">
                                <thead>
                                  <tr className="bg-gray-100 text-left text-gray-600 border-b border-gray-200">
                                    <th className="px-3 py-2 font-semibold">Товар</th>
                                    <th className="px-3 py-2 font-semibold w-16">Кол-во</th>
                                    <th className="px-3 py-2 font-semibold w-28">Цена, ₽</th>
                                    <th className="px-3 py-2 font-semibold text-right w-28">Сумма</th>
                                    <th className="w-10" />
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 bg-white">
                                  {draft.lines.map((line, i) => {
                                    const sum = (Number(line.quantity) || 0) * (Number(line.unitPrice) || 0);
                                    return (
                                      <tr key={`${order.id}-edit-${i}`}>
                                        <td className="px-3 py-2 align-top">
                                          <input
                                            type="text"
                                            value={line.name}
                                            onChange={(e) =>
                                              setDraft((d) => {
                                                if (!d) return d;
                                                const next = [...d.lines];
                                                next[i] = { ...next[i], name: e.target.value };
                                                return { ...d, lines: next };
                                              })
                                            }
                                            className="w-full min-w-[120px] px-2 py-1.5 rounded-md border border-gray-200 text-xs"
                                          />
                                          {line.productId ? (
                                            <p className="mt-1 text-[10px] text-gray-400">Позиция из каталога</p>
                                          ) : (
                                            <p className="mt-1 text-[10px] text-amber-700/80">Строка без каталога</p>
                                          )}
                                        </td>
                                        <td className="px-3 py-2 align-top">
                                          <input
                                            type="number"
                                            min={1}
                                            value={line.quantity}
                                            onChange={(e) =>
                                              setDraft((d) => {
                                                if (!d) return d;
                                                const next = [...d.lines];
                                                next[i] = {
                                                  ...next[i],
                                                  quantity: Math.max(1, parseInt(e.target.value, 10) || 1),
                                                };
                                                return { ...d, lines: next };
                                              })
                                            }
                                            className="w-full px-2 py-1.5 rounded-md border border-gray-200 text-xs tabular-nums"
                                          />
                                        </td>
                                        <td className="px-3 py-2 align-top">
                                          <input
                                            type="number"
                                            min={0}
                                            value={line.unitPrice}
                                            onChange={(e) =>
                                              setDraft((d) => {
                                                if (!d) return d;
                                                const next = [...d.lines];
                                                next[i] = {
                                                  ...next[i],
                                                  unitPrice: Math.max(0, parseInt(e.target.value, 10) || 0),
                                                };
                                                return { ...d, lines: next };
                                              })
                                            }
                                            className="w-full px-2 py-1.5 rounded-md border border-gray-200 text-xs tabular-nums"
                                          />
                                        </td>
                                        <td className="px-3 py-2 text-right tabular-nums text-xs font-semibold text-gray-900 align-top pt-3">
                                          {sum.toLocaleString('ru-RU')} ₽
                                        </td>
                                        <td className="px-1 py-2 align-top">
                                          {draft.lines.length > 1 ? (
                                            <button
                                              type="button"
                                              aria-label="Удалить строку"
                                              onClick={() =>
                                                setDraft((d) => {
                                                  if (!d) return d;
                                                  const next = d.lines.filter((_, j) => j !== i);
                                                  return { ...d, lines: next };
                                                })
                                              }
                                              className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50"
                                            >
                                              <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                          ) : null}
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                              <div className="px-3 py-2 bg-gray-50 border-t border-gray-200 text-right text-sm font-bold text-gray-900 tabular-nums">
                                Итого:{' '}
                                {draft.lines
                                  .reduce((s, l) => s + (Number(l.quantity) || 0) * (Number(l.unitPrice) || 0), 0)
                                  .toLocaleString('ru-RU')}{' '}
                                ₽
                              </div>
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                              <div className="rounded-xl bg-white border border-gray-100 p-4 shadow-sm">
                                <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-2">
                                  Получатель
                                </p>
                                <p className="font-semibold text-gray-900">{order.customerName}</p>
                                <p className="text-gray-600 mt-1">{order.customerEmail}</p>
                                <p className="text-gray-600 flex items-center gap-1.5 mt-1">
                                  <Phone className="w-3.5 h-3.5 text-gray-400" />
                                  {order.phone}
                                </p>
                              </div>
                              <div className="rounded-xl bg-white border border-gray-100 p-4 shadow-sm">
                                <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-2">
                                  Доставка
                                </p>
                                <p className="text-gray-800 whitespace-pre-wrap leading-relaxed">
                                  {order.address || '—'}
                                </p>
                              </div>
                            </div>
                            {order.comment ? (
                              <div className="rounded-xl bg-amber-50/60 border border-amber-100 px-4 py-3">
                                <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800/70 mb-1">
                                  Комментарий
                                </p>
                                <p className="text-gray-800 whitespace-pre-wrap">{order.comment}</p>
                              </div>
                            ) : null}
                            <div className="rounded-xl border border-gray-200 overflow-hidden shadow-sm">
                              <table className="w-full text-sm">
                                <thead>
                                  <tr className="bg-gray-100 text-left text-gray-600 border-b border-gray-200">
                                    <th className="px-4 py-2.5 font-semibold">Товар</th>
                                    <th className="px-4 py-2.5 font-semibold w-20">Кол-во</th>
                                    <th className="px-4 py-2.5 font-semibold text-right">Сумма</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 bg-white">
                                  {order.lines.map((line, i) => (
                                    <tr key={`${order.id}-l-${i}`} className="hover:bg-gray-50/50">
                                      <td className="px-4 py-2.5 text-gray-900">{line.name}</td>
                                      <td className="px-4 py-2.5 tabular-nums text-gray-600">{line.quantity}</td>
                                      <td className="px-4 py-2.5 text-right tabular-nums font-semibold text-gray-900">
                                        {(line.quantity * line.unitPrice).toLocaleString('ru-RU')} ₽
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function initials(firstName: string, lastName: string, email: string) {
  const a = firstName.trim().charAt(0);
  const b = lastName.trim().charAt(0);
  if (a && b) return (a + b).toUpperCase();
  if (a) return a.toUpperCase();
  return email.charAt(0).toUpperCase() || '?';
}

export default function Account() {
  const { user, updateProfile, logout, getMyOrders, patchShopOrder } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>('profile');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [newsletter, setNewsletter] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [profileFieldErrors, setProfileFieldErrors] = useState<Record<string, string>>({});
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const myOrders = getMyOrders();

  const stats = useMemo(() => {
    const count = myOrders.length;
    const totalSum = myOrders.reduce((s, o) => s + o.total, 0);
    return { count, totalSum };
  }, [myOrders]);

  const isDemoClient = user ? normalizeEmail(user.email) === normalizeEmail(DEMO_CLIENT_EMAIL) : false;

  useEffect(() => {
    if (!user) return;
    setFirstName(user.firstName);
    setLastName(user.lastName);
    setPhone(user.phone);
    setNewsletter(user.newsletter);
  }, [user]);

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (!user.isAdmin) {
    const displayNameShort = [user.firstName, user.lastName].filter(Boolean).join(' ') || 'Клиент';
    const isDemo = normalizeEmail(user.email) === normalizeEmail(DEMO_CLIENT_EMAIL);
    const logOutClient = () => {
      logout();
      navigate('/', { replace: true });
    };
    return (
      <div className="min-h-screen bg-gray-50">
        <header className="border-b border-gray-200 bg-white shadow-sm">
          <div className="max-w-3xl mx-auto px-4 py-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Мои заказы</h1>
              <p className="text-sm text-gray-500 mt-1">
                {displayNameShort} · {user.email}
              </p>
              {isDemo && (
                <span className="inline-block mt-2 text-[11px] font-semibold uppercase tracking-wider text-amber-900 bg-amber-50 px-2 py-1 rounded-md border border-amber-100">
                  Демо-профиль
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                to="/"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm font-semibold text-gray-800 hover:bg-gray-50"
              >
                <Home className="w-4 h-4" />
                На главную
              </Link>
              <Link
                to={CLIENT_CATALOG_PATH}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm font-semibold text-gray-800 hover:bg-gray-50"
              >
                <ShoppingBag className="w-4 h-4" />
                В каталог
              </Link>
              <button
                type="button"
                onClick={logOutClient}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700"
              >
                <LogOut className="w-4 h-4" />
                Выйти
              </button>
            </div>
          </div>
        </header>
        <div className="max-w-3xl mx-auto px-4 py-8">
          <p className="text-sm text-gray-600 mb-6 rounded-xl border border-gray-200 bg-white px-4 py-3 leading-relaxed">
            Раздел <strong>«Мои заказы»</strong> — здесь. Каталог, главная, страница{' '}
            <Link to="/about" className="font-semibold text-[var(--orange)] hover:underline">
              «О нас»
            </Link>{' '}
            и корзина доступны из шапки сайта.
          </p>
          <AccountOrderList
            myOrders={myOrders}
            expandedId={expandedId}
            setExpandedId={setExpandedId}
            patchShopOrder={patchShopOrder}
          />
        </div>
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    setProfileFieldErrors({});
    const parsed = profileFormSchema.safeParse({ firstName, lastName, phone, newsletter });
    if (!parsed.success) {
      setProfileFieldErrors(fieldErrorsFromZod(parsed.error));
      return;
    }
    try {
      await updateProfile(parsed.data);
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      setSaveError((err as Error).message);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };

  const displayName = [user.firstName, user.lastName].filter(Boolean).join(' ') || 'Клиент';
  const memberSince = new Date(user.createdAt).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const av = initials(user.firstName, user.lastName, user.email);

  const tabs: { id: Tab; label: string; desc: string; icon: typeof User }[] = [
    { id: 'profile', label: 'Профиль', desc: 'Контакты и рассылка', icon: User },
    { id: 'orders', label: 'Заказы', desc: 'История покупок', icon: Package },
  ];

  return (
    <div className="min-h-screen bg-[#080a0d] text-gray-900">
      <div className="relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.97]"
          style={{
            background:
              'radial-gradient(ellipse 100% 80% at 15% -10%, rgba(255,110,40,0.45) 0%, transparent 55%), radial-gradient(ellipse 70% 50% at 90% 20%, rgba(59,130,246,0.18) 0%, transparent 50%), linear-gradient(180deg, #121826 0%, #0c1018 55%, #080a0d 100%)',
          }}
        />
        <motion.div
          aria-hidden
          className="absolute top-20 right-[10%] w-72 h-72 rounded-full blur-3xl opacity-30"
          style={{ background: 'var(--orange)' }}
          initial={{ scale: 0.85 }}
          animate={{ scale: 1 }}
          transition={{ duration: 1.2 }}
        />

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-10 sm:pt-14 pb-28 sm:pb-32">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-8">
            <div className="flex flex-col sm:flex-row sm:items-end gap-6">
              <motion.div
                initial={{ scale: 0.92, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                className="relative shrink-0"
              >
                <div
                  className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl flex items-center justify-center text-2xl sm:text-3xl font-bold text-white shadow-2xl ring-4 ring-white/10"
                  style={{
                    background: 'linear-gradient(145deg, #ff7a2e 0%, #e85d00 50%, #c2410c 100%)',
                  }}
                >
                  {av}
                </div>
                <span className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500 text-white shadow-lg ring-2 ring-[#0c1018]">
                  <Sparkles className="w-4 h-4" aria-hidden />
                </span>
              </motion.div>

              <div className="space-y-3 pb-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">{displayName}</h1>
                  {isDemoClient && (
                    <span className="text-xs font-semibold uppercase tracking-wider px-2.5 py-1 rounded-lg bg-white/10 text-amber-200 border border-white/15">
                      Демо-профиль
                    </span>
                  )}
                </div>
                <p className="text-white/55 text-sm sm:text-base flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="inline-flex items-center gap-1.5">
                    <AtSign className="w-4 h-4 text-white/40" />
                    {user.email}
                  </span>
                  <span className="hidden sm:inline text-white/25">·</span>
                  <span className="inline-flex items-center gap-1.5 text-white/55">
                    <CalendarDays className="w-4 h-4 text-white/40" />
                    с {memberSince}
                  </span>
                </p>
                {user.isAdmin && (
                  <Link
                    to="/admin"
                    className="inline-flex items-center gap-2 text-sm font-medium text-amber-200 hover:text-amber-100 transition-colors"
                  >
                    <LayoutDashboard className="w-4 h-4" />
                    Панель администратора
                  </Link>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 lg:justify-end">
              <Link
                to="/catalog/Холодильники"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 text-white text-sm font-medium border border-white/15 hover:bg-white/15 backdrop-blur-sm transition-colors"
              >
                <ShoppingBag className="w-4 h-4" />
                В каталог
              </Link>
              <Link
                to="/"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/5 text-white/90 text-sm font-medium border border-white/10 hover:bg-white/10 transition-colors"
              >
                <Home className="w-4 h-4" />
                На главную
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-500/90 text-white text-sm font-semibold hover:bg-red-500 shadow-lg shadow-red-900/20 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Выйти
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-10 sm:mt-12">
            {[
              {
                label: 'Заказов',
                value: String(stats.count),
                hint: 'в вашей истории',
                icon: Package,
              },
              {
                label: 'Сумма заказов',
                value: `${stats.totalSum.toLocaleString('ru-RU')} ₽`,
                hint: 'всего оформлено',
                icon: Receipt,
              },
              {
                label: 'Статус',
                value: stats.count > 0 ? 'Активен' : 'Новичок',
                hint: stats.count > 0 ? 'Спасибо за покупки' : 'Сделайте первый заказ',
                icon: TrendingUp,
              },
            ].map(({ label, value, hint, icon: Icon }, i) => (
              <motion.div
                key={label}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.08 + i * 0.06 }}
                className="rounded-2xl border border-white/10 bg-white/[0.06] backdrop-blur-md px-5 py-4 text-white"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-white/45">{label}</p>
                    <p className="text-xl sm:text-2xl font-bold tabular-nums mt-1">{value}</p>
                    <p className="text-xs text-white/40 mt-1">{hint}</p>
                  </div>
                  <div className="p-2 rounded-xl bg-white/10 text-amber-200/90">
                    <Icon className="w-5 h-5" />
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 -mt-16 sm:-mt-20 relative z-10 pb-14">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="rounded-3xl bg-white shadow-[0_32px_64px_-16px_rgba(0,0,0,0.35)] border border-gray-200/90 overflow-hidden flex flex-col lg:flex-row min-h-[420px]"
        >
          <aside className="lg:w-56 xl:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-gray-100 bg-gradient-to-b from-gray-50/95 to-white p-3 sm:p-4">
            <p className="px-3 pt-2 pb-3 text-[11px] font-semibold uppercase tracking-widest text-gray-400 hidden lg:block">
              Разделы
            </p>
            <nav className="flex lg:flex-col gap-2 overflow-x-auto lg:overflow-visible pb-1 lg:pb-0 -mx-1 px-1 lg:mx-0 lg:px-0">
              {tabs.map(({ id, label, desc, icon: Icon }) => {
                const active = tab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTab(id)}
                    className={`flex items-center gap-3 px-3 py-3 rounded-2xl text-left transition-all min-w-[calc(50%-4px)] sm:min-w-0 lg:w-full shrink-0 lg:shrink ${
                      active
                        ? 'bg-[var(--orange)] text-white shadow-lg shadow-orange-900/25'
                        : 'text-gray-600 hover:bg-gray-100/80'
                    }`}
                  >
                    <span
                      className={`flex h-10 w-10 items-center justify-center rounded-xl shrink-0 ${
                        active ? 'bg-white/20' : 'bg-gray-200/80 text-gray-700'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </span>
                    <span className="min-w-0">
                      <span className="block font-semibold text-sm leading-tight">{label}</span>
                      <span className={`block text-xs mt-0.5 truncate ${active ? 'text-white/80' : 'text-gray-500'}`}>
                        {desc}
                      </span>
                    </span>
                    {id === 'orders' && stats.count > 0 && (
                      <span
                        className={`ml-auto text-xs font-bold tabular-nums px-2 py-0.5 rounded-lg shrink-0 ${
                          active ? 'bg-white/25' : 'bg-gray-200 text-gray-700'
                        }`}
                      >
                        {stats.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </aside>

          <main className="flex-1 min-w-0 p-6 sm:p-8 lg:p-10 bg-white">
            {tab === 'profile' && (
              <motion.div
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.25 }}
                className="max-w-2xl"
              >
                <h2 className="text-xl font-bold text-gray-900">Данные профиля</h2>
                <p className="text-sm text-gray-500 mt-1 mb-8">
                  Контакты для связи по заказам. Данные хранятся в базе магазина.
                </p>

                <form onSubmit={handleSave} className="space-y-8">
                  {saveError && (
                    <div className="rounded-xl border border-red-100 bg-red-50 text-red-800 text-sm px-4 py-3">
                      {saveError}
                    </div>
                  )}
                  <div className="rounded-2xl border border-gray-100 bg-gray-50/50 p-5 sm:p-6 space-y-5">
                    <div className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                      <AtSign className="w-4 h-4 text-[var(--orange)]" />
                      Email
                    </div>
                    <input
                      type="email"
                      maxLength={254}
                      value={user.email}
                      disabled
                      className="w-full px-4 py-3.5 rounded-xl border border-gray-200 bg-white text-gray-600 cursor-not-allowed font-mono text-sm"
                    />
                    <p className="text-xs text-gray-500 -mt-2">Изменение email в этой демо-версии недоступно.</p>
                  </div>

                  <div className="rounded-2xl border border-gray-100 bg-gray-50/50 p-5 sm:p-6 space-y-5">
                    <div className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                      <User className="w-4 h-4 text-[var(--orange)]" />
                      Как к вам обращаться
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-gray-500 mb-1.5">Имя</label>
                        <input
                          type="text"
                          maxLength={25}
                          value={firstName}
                          onChange={(e) => {
                            setFirstName(e.target.value);
                            setProfileFieldErrors((f) => {
                              const n = { ...f };
                              delete n.firstName;
                              return n;
                            });
                          }}
                          aria-invalid={Boolean(profileFieldErrors.firstName)}
                          className={`w-full px-4 py-3 rounded-xl border bg-white focus:ring-2 focus:ring-[var(--orange)]/25 focus:border-[var(--orange)]/40 focus:outline-none transition-shadow ${
                            profileFieldErrors.firstName ? 'border-red-300' : 'border-gray-200'
                          }`}
                        />
                        {profileFieldErrors.firstName && (
                          <p className="mt-1 text-xs text-red-600">{profileFieldErrors.firstName}</p>
                        )}
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-500 mb-1.5">Фамилия</label>
                        <input
                          type="text"
                          maxLength={25}
                          value={lastName}
                          onChange={(e) => {
                            setLastName(e.target.value);
                            setProfileFieldErrors((f) => {
                              const n = { ...f };
                              delete n.lastName;
                              return n;
                            });
                          }}
                          aria-invalid={Boolean(profileFieldErrors.lastName)}
                          className={`w-full px-4 py-3 rounded-xl border bg-white focus:ring-2 focus:ring-[var(--orange)]/25 focus:border-[var(--orange)]/40 focus:outline-none transition-shadow ${
                            profileFieldErrors.lastName ? 'border-red-300' : 'border-gray-200'
                          }`}
                        />
                        {profileFieldErrors.lastName && (
                          <p className="mt-1 text-xs text-red-600">{profileFieldErrors.lastName}</p>
                        )}
                      </div>
                    </div>
                    <div>
                      <label className="flex items-center gap-2 text-xs font-medium text-gray-500 mb-1.5">
                        <Phone className="w-3.5 h-3.5" />
                        Телефон
                      </label>
                      <input
                        type="tel"
                        maxLength={16}
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          setProfileFieldErrors((f) => {
                            const n = { ...f };
                            delete n.phone;
                            return n;
                          });
                        }}
                        aria-invalid={Boolean(profileFieldErrors.phone)}
                        className={`w-full px-4 py-3 rounded-xl border bg-white focus:ring-2 focus:ring-[var(--orange)]/25 focus:border-[var(--orange)]/40 focus:outline-none transition-shadow ${
                          profileFieldErrors.phone ? 'border-red-300' : 'border-gray-200'
                        }`}
                      />
                      {profileFieldErrors.phone && (
                        <p className="mt-1 text-xs text-red-600">{profileFieldErrors.phone}</p>
                      )}
                    </div>
                  </div>

                  <label className="flex items-start gap-4 cursor-pointer rounded-2xl border border-gray-100 p-5 hover:border-orange-100 hover:bg-orange-50/20 transition-colors">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                      <Bell className="w-5 h-5" />
                    </span>
                    <span className="pt-1">
                      <span className="block text-sm font-semibold text-gray-900">Рассылка</span>
                      <span className="block text-sm text-gray-500 mt-1 leading-relaxed">
                        Уведомления о скидках и новых поступлениях на этот аккаунт.
                      </span>
                      <span className="inline-flex items-center gap-2 mt-3">
                        <input
                          type="checkbox"
                          checked={newsletter}
                          onChange={(e) => setNewsletter(e.target.checked)}
                          className="w-4 h-4 rounded border-gray-300 accent-[var(--orange)]"
                        />
                        <span className="text-sm text-gray-700">Да, хочу получать письма</span>
                      </span>
                    </span>
                  </label>

                  <div className="flex flex-col sm:flex-row sm:items-center gap-4 pt-2">
                    <button
                      type="submit"
                      className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-2xl text-white font-semibold shadow-lg shadow-orange-900/20 hover:brightness-[1.03] transition-all"
                      style={{ background: 'var(--orange)' }}
                    >
                      <Save className="w-4 h-4" />
                      Сохранить изменения
                    </button>
                    {saved && (
                      <motion.span
                        initial={{ opacity: 0, x: -6 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="inline-flex items-center gap-2 text-sm font-medium text-emerald-600"
                      >
                        <Check className="w-4 h-4" />
                        Сохранено
                      </motion.span>
                    )}
                  </div>
                </form>
              </motion.div>
            )}

            {tab === 'orders' && (
              <motion.div
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.25 }}
              >
                <AccountOrderList
                  myOrders={myOrders}
                  expandedId={expandedId}
                  setExpandedId={setExpandedId}
                  patchShopOrder={patchShopOrder}
                />
              </motion.div>
            )}
          </main>
        </motion.div>
      </div>
    </div>
  );
}
