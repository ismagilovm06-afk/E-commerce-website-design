import { useApp } from '../context/AppContext';
import { motion, AnimatePresence } from 'motion/react';
import {
  Plus,
  Pencil,
  Trash2,
  X,
  LogOut,
  LayoutDashboard,
  Package,
  Search,
  ChevronUp,
  ChevronDown,
  ExternalLink,
  AlertTriangle,
  Warehouse,
  Banknote,
  PanelLeftClose,
  ClipboardList,
  Receipt,
  Mail,
  MailX,
  Upload,
} from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { adminProductFormSchema } from '../../lib/validation/schemas';
import { fieldErrorsFromZod } from '../../lib/validation/helpers';

const CATEGORIES = ['Холодильники', 'Плиты газовые', 'Кондиционеры', 'Пылесосы', 'Запчасти'] as const;

type Section = 'dashboard' | 'products' | 'orders';
type SortField = 'name' | 'price' | 'stock' | 'category';

const LOW_STOCK_THRESHOLD = 5;
/** Лимит размера файла до кодирования в base64 (хранение в localStorage). */
const MAX_PRODUCT_IMAGE_BYTES = 2 * 1024 * 1024;

export default function Admin() {
  const { products, addProduct, updateProduct, deleteProduct, user, logout, shopOrders, deleteShopOrder } = useApp();
  const navigate = useNavigate();

  const [section, setSection] = useState<Section>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortAsc, setSortAsc] = useState(true);
  const [orderSearch, setOrderSearch] = useState('');
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const imageFileInputId = useId();
  const [imageUploadError, setImageUploadError] = useState('');
  const [productFieldErrors, setProductFieldErrors] = useState<Record<string, string>>({});

  const [formData, setFormData] = useState({
    name: '',
    price: 0,
    category: CATEGORIES[0],
    description: '',
    imageUrl: '',
    stock: 0,
  });

  const stats = useMemo(() => {
    const totalUnits = products.reduce((s, p) => s + p.stock, 0);
    const catalogValue = products.reduce((s, p) => s + p.price * p.stock, 0);
    const lowStock = products.filter((p) => p.stock > 0 && p.stock <= LOW_STOCK_THRESHOLD);
    const outOfStock = products.filter((p) => p.stock === 0);
    const byCategory = CATEGORIES.map((cat) => ({
      cat,
      count: products.filter((p) => p.category === cat).length,
    }));
    const ordersCount = shopOrders.length;
    const ordersRevenue = shopOrders.reduce((s, o) => s + o.total, 0);
    return {
      productCount: products.length,
      totalUnits,
      catalogValue,
      lowStock,
      outOfStock,
      byCategory,
      ordersCount,
      ordersRevenue,
    };
  }, [products, shopOrders]);

  const filteredProducts = useMemo(() => {
    let list = [...products];
    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
      );
    }
    if (categoryFilter) {
      list = list.filter((p) => p.category === categoryFilter);
    }
    list.sort((a, b) => {
      let cmp = 0;
      if (sortField === 'name') cmp = a.name.localeCompare(b.name, 'ru');
      else if (sortField === 'category') cmp = a.category.localeCompare(b.category, 'ru');
      else if (sortField === 'price') cmp = a.price - b.price;
      else cmp = a.stock - b.stock;
      return sortAsc ? cmp : -cmp;
    });
    return list;
  }, [products, search, categoryFilter, sortField, sortAsc]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    if (!q) return shopOrders;
    return shopOrders.filter((o) => {
      const hay = [
        o.customerName,
        o.customerEmail,
        o.phone,
        o.address,
        o.id,
        o.comment ?? '',
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [shopOrders, orderSearch]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) setSortAsc((v) => !v);
    else {
      setSortField(field);
      setSortAsc(field === 'name' || field === 'category');
    }
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <ChevronUp className="w-4 h-4 opacity-25" aria-hidden />;
    return sortAsc ? (
      <ChevronUp className="w-4 h-4 text-[var(--orange)]" aria-hidden />
    ) : (
      <ChevronDown className="w-4 h-4 text-[var(--orange)]" aria-hidden />
    );
  };

  if (!user?.isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="text-center max-w-md">
          <div
            className="w-16 h-16 rounded-2xl mx-auto mb-6 flex items-center justify-center text-white text-2xl font-bold"
            style={{ background: 'var(--orange)' }}
          >
            !
          </div>
          <h2 className="text-2xl font-semibold mb-2">Доступ запрещён</h2>
          <p className="text-gray-600 mb-8">Войдите как администратор, чтобы открыть панель управления.</p>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="px-6 py-3 rounded-xl text-white font-medium"
            style={{ background: 'var(--orange)' }}
          >
            На главную
          </button>
        </div>
      </div>
    );
  }

  const openModal = (productId?: string) => {
    setImageUploadError('');
    setProductFieldErrors({});
    if (productId) {
      const product = products.find((p) => p.id === productId);
      if (product) {
        setFormData({
          name: product.name,
          price: product.price,
          category: product.category as (typeof CATEGORIES)[number],
          description: product.description,
          imageUrl: product.imageUrl,
          stock: product.stock,
        });
        setEditingProduct(productId);
      }
    } else {
      setFormData({
        name: '',
        price: 0,
        category: CATEGORIES[0],
        description: '',
        imageUrl: '',
        stock: 0,
      });
      setEditingProduct(null);
    }
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingProduct(null);
    setImageUploadError('');
    setProductFieldErrors({});
  };

  const handleProductImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setImageUploadError('Выберите файл изображения (JPG, PNG, WebP…)');
      return;
    }
    if (file.size > MAX_PRODUCT_IMAGE_BYTES) {
      setImageUploadError(`Файл слишком большой (макс. ${MAX_PRODUCT_IMAGE_BYTES / (1024 * 1024)} МБ). Укажите ссылку или уменьшите изображение.`);
      return;
    }
    setImageUploadError('');
    const reader = new FileReader();
    reader.onload = () => {
      setProductFieldErrors((f) => {
        const n = { ...f };
        delete n.imageUrl;
        return n;
      });
      setFormData((prev) => ({ ...prev, imageUrl: String(reader.result) }));
    };
    reader.onerror = () => setImageUploadError('Не удалось прочитать файл');
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setImageUploadError('');
    const parsed = adminProductFormSchema.safeParse(formData);
    if (!parsed.success) {
      setProductFieldErrors(fieldErrorsFromZod(parsed.error));
      return;
    }
    setProductFieldErrors({});
    try {
      if (editingProduct) {
        await updateProduct(editingProduct, parsed.data);
      } else {
        await addProduct(parsed.data);
      }
      closeModal();
    } catch (err) {
      alert((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Удалить этот товар из каталога?')) {
      try {
        await deleteProduct(id);
      } catch (err) {
        alert((err as Error).message);
      }
    }
  };

  const handleDeleteOrder = async (id: string) => {
    if (confirm('Удалить этот заказ из базы? Действие необратимо.')) {
      try {
        await deleteShopOrder(id);
        if (expandedOrderId === id) setExpandedOrderId(null);
      } catch (err) {
        alert((err as Error).message);
      }
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const navItems: { id: Section; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'dashboard', label: 'Обзор', icon: LayoutDashboard },
    { id: 'products', label: 'Товары', icon: Package },
    { id: 'orders', label: 'Заказы', icon: ClipboardList },
  ];

  return (
    <div className="min-h-screen bg-gray-100 flex">
      {/* Sidebar — desktop */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 border-r border-gray-800 bg-[#0f1419] text-gray-300 transition-all duration-200 ${
          sidebarOpen ? 'w-60' : 'w-[72px]'
        }`}
      >
        <div className="h-16 flex items-center justify-between px-4 border-b border-gray-800/80">
          {sidebarOpen ? (
            <span className="font-semibold text-white tracking-tight">ТМ-сервис</span>
          ) : (
            <span className="text-[var(--orange)] font-bold mx-auto">Т</span>
          )}
          <button
            type="button"
            onClick={() => setSidebarOpen((o) => !o)}
            className="p-1.5 rounded-lg hover:bg-gray-800 text-gray-400 hover:text-white"
            title={sidebarOpen ? 'Свернуть' : 'Развернуть'}
          >
            <PanelLeftClose className={`w-5 h-5 transition-transform ${sidebarOpen ? '' : 'rotate-180'}`} />
          </button>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[var(--orange)] text-white shadow-lg shadow-orange-900/20'
                    : 'hover:bg-gray-800/80 hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                {sidebarOpen && <span>{item.label}</span>}
              </button>
            );
          })}
        </nav>
        <div className="p-3 border-t border-gray-800/80 space-y-1">
          <Link
            to="/"
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm hover:bg-gray-800/80 hover:text-white ${
              sidebarOpen ? '' : 'justify-center'
            }`}
          >
            <ExternalLink className="w-5 h-5 shrink-0" />
            {sidebarOpen && <span>Сайт</span>}
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-red-400 hover:bg-red-950/50 hover:text-red-300 ${
              sidebarOpen ? '' : 'justify-center'
            }`}
          >
            <LogOut className="w-5 h-5 shrink-0" />
            {sidebarOpen && <span>Выйти</span>}
          </button>
        </div>
      </aside>

      {/* Mobile: под шапкой сайта (sticky h-16) */}
      <div className="lg:hidden fixed top-16 left-0 right-0 z-40 bg-[#0f1419] border-b border-gray-800 shadow-lg">
        <div className="flex items-center justify-between px-3 h-12">
          <span className="font-semibold text-white text-sm">ТМ-сервис · админ</span>
          <div className="flex items-center gap-1">
            <Link
              to="/"
              className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800"
              title="Сайт"
            >
              <ExternalLink className="w-4 h-4" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="p-2 rounded-lg text-red-400 hover:bg-gray-800"
              title="Выйти"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="flex px-2 pb-2 gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium ${
                  active ? 'bg-[var(--orange)] text-white' : 'bg-gray-800 text-gray-300'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <main className="flex-1 min-w-0 pt-[148px] lg:pt-0">
        <header className="bg-white border-b border-gray-200 px-4 sm:px-8 py-4 lg:py-5 lg:sticky lg:top-0 lg:z-20 lg:shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 max-w-6xl mx-auto lg:max-w-none">
            <div>
              <h1 className="text-2xl font-semibold text-gray-900">
                {section === 'dashboard'
                  ? 'Обзор магазина'
                  : section === 'products'
                    ? 'Каталог товаров'
                    : 'Заказы клиентов'}
              </h1>
              <p className="text-sm text-gray-500 mt-0.5">
                {[user.firstName, user.lastName].filter(Boolean).join(' ') || user.email}
                {section === 'products' && (
                  <span className="text-gray-400"> · {filteredProducts.length} из {products.length}</span>
                )}
                {section === 'orders' && (
                  <span className="text-gray-400">
                    {' '}
                    · {filteredOrders.length} из {shopOrders.length}
                  </span>
                )}
              </p>
            </div>
            {section === 'products' && (
              <button
                type="button"
                onClick={() => openModal()}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-white font-medium shadow-md hover:shadow-lg transition-shadow shrink-0"
                style={{ background: 'var(--orange)' }}
              >
                <Plus className="w-5 h-5" />
                Добавить товар
              </button>
            )}
          </div>
        </header>

        <div className="p-4 sm:p-8 max-w-6xl mx-auto lg:max-w-[1200px] lg:mx-auto">
          {section === 'dashboard' && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                <StatCard
                  title="Товаров в каталоге"
                  value={String(stats.productCount)}
                  hint="позиций"
                  icon={Package}
                  tone="default"
                />
                <StatCard
                  title="Единиц на складе"
                  value={stats.totalUnits.toLocaleString('ru-RU')}
                  hint="суммарно"
                  icon={Warehouse}
                  tone="default"
                />
                <StatCard
                  title="Оценка стока"
                  value={`${(stats.catalogValue / 1_000_000).toFixed(2)} млн ₽`}
                  hint="Σ цена × остаток"
                  icon={Banknote}
                  tone="default"
                />
                <StatCard
                  title="Внимание"
                  value={String(stats.lowStock.length + stats.outOfStock.length)}
                  hint="мало или нет"
                  icon={AlertTriangle}
                  tone={stats.lowStock.length + stats.outOfStock.length > 0 ? 'warn' : 'default'}
                />
                <StatCard
                  title="Оформленных заказов"
                  value={String(stats.ordersCount)}
                  hint="в этой сессии браузера"
                  icon={ClipboardList}
                  tone="default"
                />
                <StatCard
                  title="Сумма заказов"
                  value={`${stats.ordersRevenue.toLocaleString('ru-RU')} ₽`}
                  hint="итого по сохранённым"
                  icon={Receipt}
                  tone="default"
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
                  <h2 className="text-lg font-semibold text-gray-900 mb-4">По категориям</h2>
                  <ul className="space-y-3">
                    {stats.byCategory.map(({ cat, count }) => (
                      <li key={cat} className="flex items-center gap-3">
                        <div className="flex-1 h-2 rounded-full bg-gray-100 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${stats.productCount ? (count / stats.productCount) * 100 : 0}%`,
                              background: 'var(--orange)',
                            }}
                          />
                        </div>
                        <span className="text-sm text-gray-600 w-36 shrink-0">{cat}</span>
                        <span className="text-sm font-medium tabular-nums w-8 text-right">{count}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-semibold text-gray-900">Низкий остаток</h2>
                    <button
                      type="button"
                      onClick={() => setSection('products')}
                      className="text-sm font-medium text-[var(--orange)] hover:underline"
                    >
                      К товарам
                    </button>
                  </div>
                  {stats.lowStock.length === 0 && stats.outOfStock.length === 0 ? (
                    <p className="text-sm text-gray-500">Все позиции в норме.</p>
                  ) : (
                    <ul className="space-y-2 max-h-56 overflow-y-auto">
                      {[...stats.outOfStock, ...stats.lowStock]
                        .slice(0, 12)
                        .map((p) => (
                          <li
                            key={p.id}
                            className="flex items-center justify-between gap-2 text-sm py-2 border-b border-gray-100 last:border-0"
                          >
                            <span className="truncate text-gray-800">{p.name}</span>
                            <span className={p.stock === 0 ? 'text-red-600 shrink-0' : 'text-amber-600 shrink-0'}>
                              {p.stock === 0 ? 'нет' : `${p.stock} шт.`}
                            </span>
                          </li>
                        ))}
                    </ul>
                  )}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={() => setSection('products')}
                  className="w-full sm:w-auto px-6 py-3 rounded-xl text-white font-medium"
                  style={{ background: 'var(--orange)' }}
                >
                  Управление товарами
                </button>
                <button
                  type="button"
                  onClick={() => setSection('orders')}
                  className="w-full sm:w-auto px-6 py-3 rounded-xl border border-gray-300 bg-white font-medium text-gray-800 hover:bg-gray-50"
                >
                  Заказы клиентов
                </button>
              </div>
            </motion.div>
          )}

          {section === 'products' && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Поиск по названию, описанию, категории…"
                    className="w-full pl-11 pr-4 py-3 rounded-xl border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-[var(--orange)]/40 focus:border-[var(--orange)]"
                  />
                </div>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="px-4 py-3 rounded-xl border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-[var(--orange)]/40 sm:min-w-[200px]"
                >
                  <option value="">Все категории</option>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-200 text-left text-gray-600">
                        <th className="px-4 py-3 w-20">Фото</th>
                        <th className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => toggleSort('name')}
                            className="inline-flex items-center gap-1 font-medium hover:text-[var(--orange)]"
                          >
                            Название
                            <SortIcon field="name" />
                          </button>
                        </th>
                        <th className="px-4 py-3 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => toggleSort('price')}
                            className="inline-flex items-center gap-1 font-medium hover:text-[var(--orange)]"
                          >
                            Цена
                            <SortIcon field="price" />
                          </button>
                        </th>
                        <th className="px-4 py-3 hidden md:table-cell">
                          <button
                            type="button"
                            onClick={() => toggleSort('category')}
                            className="inline-flex items-center gap-1 font-medium hover:text-[var(--orange)]"
                          >
                            Категория
                            <SortIcon field="category" />
                          </button>
                        </th>
                        <th className="px-4 py-3 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => toggleSort('stock')}
                            className="inline-flex items-center gap-1 font-medium hover:text-[var(--orange)]"
                          >
                            Склад
                            <SortIcon field="stock" />
                          </button>
                        </th>
                        <th className="px-4 py-3 text-center w-28">Действия</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {filteredProducts.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-4 py-12 text-center text-gray-500">
                            Ничего не найдено. Измените фильтры или поиск.
                          </td>
                        </tr>
                      ) : (
                        filteredProducts.map((product, index) => (
                          <motion.tr
                            key={product.id}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: Math.min(index * 0.02, 0.3) }}
                            className="hover:bg-gray-50/80"
                          >
                            <td className="px-4 py-3">
                              <img
                                src={product.imageUrl}
                                alt=""
                                className="w-14 h-14 object-cover rounded-lg border border-gray-100"
                              />
                            </td>
                            <td className="px-4 py-3 max-w-[220px]">
                              <div className="font-medium text-gray-900 line-clamp-1">{product.name}</div>
                              <div className="text-gray-500 line-clamp-1 text-xs mt-0.5">{product.description}</div>
                              <Link
                                to={`/product/${product.id}`}
                                className="text-xs text-[var(--orange)] hover:underline mt-1 inline-flex items-center gap-0.5"
                              >
                                На сайте <ExternalLink className="w-3 h-3" />
                              </Link>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap font-medium tabular-nums">
                              {product.price.toLocaleString('ru-RU')} ₽
                            </td>
                            <td className="px-4 py-3 hidden md:table-cell text-gray-600">{product.category}</td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              {product.stock === 0 ? (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-red-50 text-red-700">
                                  нет
                                </span>
                              ) : product.stock <= LOW_STOCK_THRESHOLD ? (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-amber-50 text-amber-800">
                                  {product.stock} шт.
                                </span>
                              ) : (
                                <span className="text-green-700 tabular-nums">{product.stock} шт.</span>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => openModal(product.id)}
                                  className="p-2 rounded-lg hover:bg-blue-50 text-blue-600 transition-colors"
                                  title="Изменить"
                                >
                                  <Pencil className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDelete(product.id)}
                                  className="p-2 rounded-lg hover:bg-red-50 text-red-600 transition-colors"
                                  title="Удалить"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </motion.tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          )}

          {section === 'orders' && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="search"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Поиск по имени, email, телефону, адресу…"
                  className="w-full pl-11 pr-4 py-3 rounded-xl border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-[var(--orange)]/40 focus:border-[var(--orange)]"
                />
              </div>

              {filteredOrders.length === 0 ? (
                <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center text-gray-500 shadow-sm">
                  {shopOrders.length === 0
                    ? 'Пока нет сохранённых заказов. Они появятся после оформления заказа в корзине на сайте.'
                    : 'Ничего не найдено. Измените поиск.'}
                </div>
              ) : (
                <ul className="space-y-3">
                  {filteredOrders.map((order, index) => {
                    const expanded = expandedOrderId === order.id;
                    const when = new Date(order.createdAt).toLocaleString('ru-RU', {
                      dateStyle: 'short',
                      timeStyle: 'short',
                    });
                    return (
                      <motion.li
                        key={order.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: Math.min(index * 0.03, 0.25) }}
                        className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() => setExpandedOrderId((id) => (id === order.id ? null : order.id))}
                          className="w-full flex flex-col sm:flex-row sm:items-center gap-3 text-left px-4 py-4 hover:bg-gray-50/80 transition-colors"
                        >
                          <div className="flex-1 min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-gray-900 truncate">{order.customerName || '—'}</span>
                              {order.emailNotificationSent ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-green-50 text-green-800">
                                  <Mail className="w-3.5 h-3.5" />
                                  Письмо отправлено
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-amber-50 text-amber-900">
                                  <MailX className="w-3.5 h-3.5" />
                                  Без email (демо)
                                </span>
                              )}
                            </div>
                            <div className="text-sm text-gray-600 truncate">
                              {order.customerEmail} · {order.phone}
                            </div>
                            <div className="text-xs text-gray-400">{when}</div>
                          </div>
                          <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                            <span className="text-lg font-semibold tabular-nums text-gray-900">
                              {order.total.toLocaleString('ru-RU')} ₽
                            </span>
                            <ChevronDown
                              className={`w-5 h-5 text-gray-400 transition-transform shrink-0 ${expanded ? 'rotate-180' : ''}`}
                              aria-hidden
                            />
                          </div>
                        </button>
                        <AnimatePresence initial={false}>
                          {expanded && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.2 }}
                              className="overflow-hidden border-t border-gray-100"
                            >
                              <div className="px-4 py-4 space-y-4 bg-gray-50/60">
                                {order.accountEmail ? (
                                  <div className="rounded-xl border border-blue-100 bg-blue-50/60 px-3 py-2 text-sm text-blue-950">
                                    <span className="text-xs font-medium uppercase tracking-wide text-blue-800/90">
                                      Оформлен в аккаунте
                                    </span>
                                    <p className="font-medium mt-0.5">{order.accountEmail}</p>
                                  </div>
                                ) : null}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                                  <div>
                                    <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">
                                      Адрес доставки
                                    </p>
                                    <p className="text-gray-800 whitespace-pre-wrap">{order.address || '—'}</p>
                                  </div>
                                  {order.comment ? (
                                    <div>
                                      <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">
                                        Комментарий
                                      </p>
                                      <p className="text-gray-800 whitespace-pre-wrap">{order.comment}</p>
                                    </div>
                                  ) : null}
                                </div>
                                <div>
                                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">
                                    Состав заказа
                                  </p>
                                  <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
                                    <table className="w-full text-sm">
                                      <thead>
                                        <tr className="bg-gray-50 text-left text-gray-600 border-b border-gray-200">
                                          <th className="px-3 py-2 font-medium">Товар</th>
                                          <th className="px-3 py-2 font-medium whitespace-nowrap w-24">Кол-во</th>
                                          <th className="px-3 py-2 font-medium whitespace-nowrap text-right w-32">
                                            Сумма
                                          </th>
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-gray-100">
                                        {order.lines.map((line, i) => (
                                          <tr key={`${order.id}-line-${i}`}>
                                            <td className="px-3 py-2 text-gray-900">{line.name}</td>
                                            <td className="px-3 py-2 tabular-nums text-gray-600">{line.quantity}</td>
                                            <td className="px-3 py-2 text-right tabular-nums font-medium text-gray-900">
                                              {(line.quantity * line.unitPrice).toLocaleString('ru-RU')} ₽
                                            </td>
                                          </tr>
                                        ))}
                                      </tbody>
                                      <tfoot>
                                        <tr className="bg-gray-50 border-t border-gray-200">
                                          <td colSpan={2} className="px-3 py-2 font-medium text-gray-700">
                                            Итого
                                          </td>
                                          <td className="px-3 py-2 text-right font-semibold tabular-nums">
                                            {order.total.toLocaleString('ru-RU')} ₽
                                          </td>
                                        </tr>
                                      </tfoot>
                                    </table>
                                  </div>
                                </div>
                                <div className="flex justify-end">
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteOrder(order.id)}
                                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50 border border-red-100"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                    Удалить из списка
                                  </button>
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </motion.li>
                    );
                  })}
                </ul>
              )}
            </motion.div>
          )}
        </div>
      </main>

      <AnimatePresence>
        {modalOpen && (
          <>
            <motion.button
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              aria-label="Закрыть"
              className="fixed inset-0 bg-black/50 z-40 cursor-default"
              onClick={closeModal}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none"
            >
              <div
                role="dialog"
                aria-modal="true"
                className="bg-white rounded-2xl w-full max-w-lg max-h-[min(90vh,720px)] overflow-y-auto pointer-events-auto shadow-2xl border border-gray-100"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between z-10">
                  <h2 className="text-xl font-semibold">
                    {editingProduct ? 'Редактировать товар' : 'Новый товар'}
                  </h2>
                  <button
                    type="button"
                    onClick={closeModal}
                    className="p-2 rounded-xl hover:bg-gray-100 text-gray-500"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                  {imageUploadError && (
                    <div className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2">
                      {imageUploadError}
                    </div>
                  )}
                  <div className="flex gap-4 flex-col sm:flex-row">
                    <div className="shrink-0 mx-auto sm:mx-0">
                      <div className="w-28 h-28 rounded-xl border border-gray-200 overflow-hidden bg-gray-50">
                        {formData.imageUrl ? (
                          <img
                            src={formData.imageUrl}
                            alt=""
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.target as HTMLImageElement).style.opacity = '0.3';
                            }}
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-xs text-gray-400 p-2 text-center">
                            Превью
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex-1 space-y-4">
                      <div>
                        <label className="block text-xs font-medium text-gray-500 mb-1">Название</label>
                        <input
                          type="text"
                          value={formData.name}
                          onChange={(e) => {
                            setFormData({ ...formData, name: e.target.value });
                            setProductFieldErrors((f) => {
                              const n = { ...f };
                              delete n.name;
                              return n;
                            });
                          }}
                          aria-invalid={Boolean(productFieldErrors.name)}
                          className={`w-full px-3 py-2.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[var(--orange)]/30 ${
                            productFieldErrors.name ? 'border-red-300' : 'border-gray-200'
                          }`}
                          placeholder="Модель товара"
                        />
                        {productFieldErrors.name && (
                          <p className="mt-1 text-xs text-red-600">{productFieldErrors.name}</p>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-gray-500 mb-1">Цена, ₽</label>
                          <input
                            type="number"
                            min={0}
                            value={formData.price || ''}
                            onChange={(e) => {
                              setFormData({ ...formData, price: Number(e.target.value) });
                              setProductFieldErrors((f) => {
                                const n = { ...f };
                                delete n.price;
                                return n;
                              });
                            }}
                            aria-invalid={Boolean(productFieldErrors.price)}
                            className={`w-full px-3 py-2.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[var(--orange)]/30 tabular-nums ${
                              productFieldErrors.price ? 'border-red-300' : 'border-gray-200'
                            }`}
                          />
                          {productFieldErrors.price && (
                            <p className="mt-1 text-xs text-red-600">{productFieldErrors.price}</p>
                          )}
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-500 mb-1">Остаток</label>
                          <input
                            type="number"
                            min={0}
                            value={formData.stock || ''}
                            onChange={(e) => {
                              setFormData({ ...formData, stock: Number(e.target.value) });
                              setProductFieldErrors((f) => {
                                const n = { ...f };
                                delete n.stock;
                                return n;
                              });
                            }}
                            aria-invalid={Boolean(productFieldErrors.stock)}
                            className={`w-full px-3 py-2.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[var(--orange)]/30 tabular-nums ${
                              productFieldErrors.stock ? 'border-red-300' : 'border-gray-200'
                            }`}
                          />
                          {productFieldErrors.stock && (
                            <p className="mt-1 text-xs text-red-600">{productFieldErrors.stock}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Категория</label>
                    <select
                      value={formData.category}
                      onChange={(e) => {
                        setFormData({
                          ...formData,
                          category: e.target.value as (typeof CATEGORIES)[number],
                        });
                        setProductFieldErrors((f) => {
                          const n = { ...f };
                          delete n.category;
                          return n;
                        });
                      }}
                      aria-invalid={Boolean(productFieldErrors.category)}
                      className={`w-full px-3 py-2.5 rounded-xl border bg-white focus:outline-none focus:ring-2 focus:ring-[var(--orange)]/30 ${
                        productFieldErrors.category ? 'border-red-300' : 'border-gray-200'
                      }`}
                    >
                      {CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                    {productFieldErrors.category && (
                      <p className="mt-1 text-xs text-red-600">{productFieldErrors.category}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label htmlFor={imageFileInputId} className="block text-xs font-medium text-gray-500 mb-1">
                      Фото с устройства
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      <label
                        htmlFor={imageFileInputId}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 border-dashed border-gray-200 hover:border-[var(--orange)]/50 cursor-pointer text-sm text-gray-700 bg-gray-50/80"
                      >
                        <Upload className="w-4 h-4" style={{ color: 'var(--orange)' }} />
                        Выбрать файл…
                      </label>
                      <input
                        id={imageFileInputId}
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={handleProductImageFile}
                      />
                      <span className="text-xs text-gray-400">до {MAX_PRODUCT_IMAGE_BYTES / (1024 * 1024)} МБ</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">
                      Или URL изображения
                    </label>
                    <input
                      type="text"
                      value={formData.imageUrl.startsWith('data:') ? '' : formData.imageUrl}
                      onChange={(e) => {
                        setImageUploadError('');
                        setFormData({ ...formData, imageUrl: e.target.value });
                        setProductFieldErrors((f) => {
                          const n = { ...f };
                          delete n.imageUrl;
                          return n;
                        });
                      }}
                      aria-invalid={Boolean(productFieldErrors.imageUrl)}
                      className={`w-full px-3 py-2.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[var(--orange)]/30 font-mono text-sm ${
                        productFieldErrors.imageUrl ? 'border-red-300' : 'border-gray-200'
                      }`}
                      placeholder="/images/tovary/tovar-1.jpg или https://…"
                    />
                    {productFieldErrors.imageUrl && (
                      <p className="mt-1 text-xs text-red-600">{productFieldErrors.imageUrl}</p>
                    )}
                    {formData.imageUrl.startsWith('data:') && (
                      <p className="mt-1 text-xs text-gray-500">Сейчас используется загруженный файл (превью слева).</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Описание</label>
                    <textarea
                      value={formData.description}
                      onChange={(e) => {
                        setFormData({ ...formData, description: e.target.value });
                        setProductFieldErrors((f) => {
                          const n = { ...f };
                          delete n.description;
                          return n;
                        });
                      }}
                      aria-invalid={Boolean(productFieldErrors.description)}
                      className={`w-full px-3 py-2.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[var(--orange)]/30 min-h-[100px] resize-y ${
                        productFieldErrors.description ? 'border-red-300' : 'border-gray-200'
                      }`}
                    />
                    {productFieldErrors.description && (
                      <p className="mt-1 text-xs text-red-600">{productFieldErrors.description}</p>
                    )}
                  </div>

                  <div className="flex gap-3 pt-2 sticky bottom-0 bg-white pb-1">
                    <button
                      type="submit"
                      className="flex-1 py-3 rounded-xl text-white font-medium"
                      style={{ background: 'var(--orange)' }}
                    >
                      {editingProduct ? 'Сохранить' : 'Добавить'}
                    </button>
                    <button
                      type="button"
                      onClick={closeModal}
                      className="px-5 py-3 rounded-xl border border-gray-200 hover:bg-gray-50 font-medium"
                    >
                      Отмена
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

function StatCard({
  title,
  value,
  hint,
  icon: Icon,
  tone,
}: {
  title: string;
  value: string;
  hint: string;
  icon: typeof Package;
  tone: 'default' | 'warn';
}) {
  return (
    <div
      className={`rounded-2xl border p-5 shadow-sm ${
        tone === 'warn' ? 'border-amber-200 bg-amber-50/50' : 'border-gray-200 bg-white'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">{title}</p>
          <p className="text-2xl font-semibold text-gray-900 mt-2 tabular-nums">{value}</p>
          <p className="text-xs text-gray-500 mt-1">{hint}</p>
        </div>
        <div
          className={`p-2.5 rounded-xl ${tone === 'warn' ? 'bg-amber-100 text-amber-800' : 'bg-gray-100 text-gray-600'}`}
        >
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
}
