import { Link } from 'react-router';
import { useApp } from '../context/AppContext';
import { motion } from 'motion/react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Flame,
  Headphones,
  Percent,
  Shield,
  Snowflake,
  Sparkles,
  Star,
  Truck,
  Wind,
  Wrench,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

const features = [
  {
    icon: Truck,
    title: 'Быстрая доставка',
    description: 'Доставим в течение 1-3 дней по всей России'
  },
  {
    icon: Shield,
    title: 'Гарантия качества',
    description: 'Официальная гарантия на всю технику до 3 лет'
  },
  {
    icon: Headphones,
    title: 'Сервис 24/7',
    description: 'Круглосуточная поддержка клиентов'
  },
  {
    icon: CreditCard,
    title: 'Рассрочка 0%',
    description: 'Оформите рассрочку без переплат'
  }
];

const categories = [
  { name: 'Холодильники', slug: 'Холодильники', Icon: Snowflake, description: 'No Frost, Side-by-side' },
  { name: 'Плиты газовые', slug: 'Плиты газовые', Icon: Flame, description: 'Надёжные и простые' },
  { name: 'Кондиционеры', slug: 'Кондиционеры', Icon: Wind, description: 'Инверторные системы' },
  { name: 'Пылесосы', slug: 'Пылесосы', Icon: Sparkles, description: 'Роботы и вертикальные' },
  { name: 'Запчасти', slug: 'Запчасти', Icon: Wrench, description: 'Фильтры, ТЭНы, расходники' },
];

function formatRub(price: number) {
  return `${price.toLocaleString('ru-RU')} ₽`;
}

export default function Home() {
  const { products, addToCart } = useApp();
  const sliderRef = useRef<HTMLDivElement | null>(null);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(true);

  const popularProducts = useMemo(() => products.slice(0, 10), [products]);
  const newArrivals = useMemo(() => [...products].slice(-6).reverse(), [products]);

  const updateScrollButtons = () => {
    const el = sliderRef.current;
    if (!el) return;
    const maxScrollLeft = el.scrollWidth - el.clientWidth;
    setCanScrollPrev(el.scrollLeft > 4);
    setCanScrollNext(el.scrollLeft < maxScrollLeft - 4);
  };

  useEffect(() => {
    updateScrollButtons();
    const el = sliderRef.current;
    if (!el) return;
    const onScroll = () => updateScrollButtons();
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, []);

  const scrollByCards = (direction: 'prev' | 'next') => {
    const el = sliderRef.current;
    if (!el) return;
    const delta =
      Math.max(280, Math.round(el.clientWidth * 0.85)) * (direction === 'next' ? 1 : -1);
    el.scrollBy({ left: delta, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-white">
      <motion.section
        initial={{ opacity: 1, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden"
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(900px 400px at 20% 15%, rgba(255,102,0,0.35) 0%, rgba(255,102,0,0) 55%), radial-gradient(800px 420px at 85% 35%, rgba(255,133,51,0.35) 0%, rgba(255,133,51,0) 60%), linear-gradient(135deg, #0b1220 0%, #111827 55%, #0b1220 100%)',
          }}
        />
        <div className="absolute inset-0 opacity-25 [mask-image:radial-gradient(60%_50%_at_50%_0%,black,transparent)]">
          <div className="h-full w-full bg-[linear-gradient(to_right,rgba(255,255,255,0.08)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.08)_1px,transparent_1px)] bg-[size:64px_64px]" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-14 sm:pt-16 sm:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            <div>
              <motion.div
                initial={{ y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.15 }}
                className="inline-flex items-center gap-2 rounded-full bg-white/10 text-white px-4 py-2 backdrop-blur-sm border border-white/10"
              >
                <Sparkles className="w-4 h-4" style={{ color: 'var(--orange)' }} />
                <span className="text-sm">Техника, которая упрощает жизнь</span>
                <span className="mx-2 h-4 w-px bg-white/20" />
                <span className="text-sm text-white/80 inline-flex items-center gap-1">
                  <Percent className="w-4 h-4" /> до 20% на хиты сезона
                </span>
              </motion.div>

              <motion.h1
                initial={{ y: 14, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.22 }}
                className="mt-6 text-4xl sm:text-5xl lg:text-6xl text-white leading-[1.05]"
              >
                ТМ-сервис — магазин бытовой техники с быстрой доставкой
              </motion.h1>

              <motion.p
                initial={{ y: 14, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="mt-5 text-lg text-white/80 max-w-xl"
              >
                Выбирайте технику для дома: холодильники, плиты, кондиционеры и пылесосы. Оплата удобным способом, гарантия и
                поддержка 24/7.
              </motion.p>

              <motion.div
                initial={{ y: 14, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.38 }}
                className="mt-8 flex flex-col sm:flex-row gap-3"
              >
                <Link
                  to="/catalog/Холодильники"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-white shadow-lg shadow-orange-500/20 transition-all hover:translate-y-[-1px]"
                  style={{ background: 'var(--orange)' }}
                >
                  Перейти в каталог
                  <ArrowRight className="w-5 h-5" />
                </Link>
                <Link
                  to="/about"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-white/10 text-white border border-white/10 hover:bg-white/15 transition-colors"
                >
                  О компании
                </Link>
              </motion.div>

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.46 }}
                className="mt-10 grid grid-cols-2 sm:grid-cols-4 gap-3"
              >
                {features.map((feature) => (
                  <div key={feature.title} className="rounded-xl bg-white/5 border border-white/10 p-4">
                    <div className="flex items-center gap-2 text-white">
                      <feature.icon className="w-5 h-5" style={{ color: 'var(--orange)' }} />
                      <span className="text-sm">{feature.title}</span>
                    </div>
                    <div className="mt-2 text-xs text-white/70 line-clamp-2">{feature.description}</div>
                  </div>
                ))}
              </motion.div>
            </div>

            <motion.div
              initial={{ y: 10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.25 }}
              className="relative"
            >
              <div className="relative rounded-3xl overflow-hidden border border-white/10 bg-white/5 backdrop-blur-sm">
                <div className="p-6 sm:p-8">
                  <div className="flex items-center justify-between">
                    <div className="text-white">
                      <div className="text-sm text-white/70">Хит недели</div>
                      {popularProducts[0] ? (
                        <Link
                          to={`/product/${popularProducts[0].id}`}
                          className="mt-1 text-2xl line-clamp-2 block text-white visited:text-white hover:underline decoration-white/50"
                        >
                          {popularProducts[0].name}
                        </Link>
                      ) : (
                        <div className="mt-1 text-2xl line-clamp-2">Популярный товар</div>
                      )}
                    </div>
                    <div className="hidden sm:flex items-center gap-1 text-white/80">
                      <Star className="w-4 h-4" style={{ color: 'var(--orange)' }} />
                      <span className="text-sm">4.8</span>
                    </div>
                  </div>

                  <div className="mt-6 grid grid-cols-2 gap-4 items-center">
                    <div className="rounded-2xl bg-white overflow-hidden aspect-square">
                      {popularProducts[0] ? (
                        <Link to={`/product/${popularProducts[0].id}`} className="block h-full">
                          <img
                            src={popularProducts[0].imageUrl}
                            alt={popularProducts[0].name}
                            className="w-full h-full object-cover hover:opacity-95 transition-opacity"
                          />
                        </Link>
                      ) : (
                        <div className="w-full h-full bg-gray-200" aria-hidden />
                      )}
                    </div>

                    <div className="text-white">
                      <div className="text-3xl" style={{ color: 'var(--orange)' }}>
                        {popularProducts[0] ? formatRub(popularProducts[0].price) : '—'}
                      </div>
                      <div className="mt-2 text-sm text-white/70">
                        {popularProducts[0]?.description ?? 'Лучшие модели — в наличии. Добавляйте в корзину за 1 клик.'}
                      </div>
                      {popularProducts[0] && (
                        <button
                          type="button"
                          onClick={() => addToCart(popularProducts[0], 1)}
                          className="mt-5 w-full px-5 py-3 rounded-xl bg-white text-gray-900 hover:bg-gray-50 transition-colors"
                        >
                          В корзину
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="pointer-events-none absolute -z-10 -inset-10 blur-3xl opacity-60">
                <div className="absolute left-0 top-0 h-64 w-64 rounded-full" style={{ background: 'var(--orange)' }} />
                <div className="absolute right-10 bottom-0 h-72 w-72 rounded-full bg-white/20" />
              </div>
            </motion.div>
          </div>
        </div>
      </motion.section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex items-end justify-between gap-6 mb-8">
          <div>
            <h2 className="text-3xl">Категории</h2>
            <p className="text-gray-600 mt-2">Собрали самые популярные направления — выбирайте и переходите в каталог.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {categories.map((cat, i) => (
            <motion.div
              key={cat.slug}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.06 }}
              className="group"
            >
              <Link
                to={`/catalog/${cat.slug}`}
                className="block rounded-2xl border border-gray-200 bg-white p-6 hover:shadow-lg transition-all duration-300"
              >
                <div className="flex items-center justify-between">
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center bg-gray-50 group-hover:bg-gray-100 transition-colors"
                    aria-hidden="true"
                    style={{ color: 'var(--orange)' }}
                  >
                    <cat.Icon className="w-6 h-6" />
                  </div>
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center text-white shadow-sm group-hover:scale-105 transition-transform"
                    style={{ background: 'var(--orange)' }}
                    aria-hidden="true"
                  >
                    <ArrowRight className="w-5 h-5" />
                  </div>
                </div>
                <div className="mt-4">
                  <div className="text-lg">{cat.name}</div>
                  <div className="mt-1 text-sm text-gray-600">{cat.description}</div>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex items-end justify-between gap-6 mb-8">
          <div>
            <h2 className="text-3xl">Популярные товары</h2>
            <p className="text-gray-600 mt-2">Добавляйте в корзину — количество ограничено остатками на складе.</p>
          </div>
          <div className="hidden sm:flex gap-2">
            <button
              onClick={() => scrollByCards('prev')}
              disabled={!canScrollPrev}
              className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              aria-label="Previous"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <button
              onClick={() => scrollByCards('next')}
              disabled={!canScrollNext}
              className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              aria-label="Next"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </div>
        </div>

        <div
          ref={sliderRef}
          className="flex gap-5 overflow-x-auto pb-2 -mx-4 px-4 scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden snap-x snap-mandatory"
        >
          {popularProducts.map((product, index) => (
            <motion.div
              key={product.id}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.03 }}
              className="snap-start flex-shrink-0 w-[260px] sm:w-[280px]"
            >
              <div className="h-full bg-white rounded-2xl overflow-hidden border border-gray-100 hover:shadow-lg transition-all duration-300 group">
                <Link to={`/product/${product.id}`} className="block aspect-square bg-gray-100 overflow-hidden">
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    loading="lazy"
                  />
                </Link>
                <div className="p-4">
                  <div className="text-xs text-gray-500 mb-1">{product.category}</div>
                  <Link to={`/product/${product.id}`} className="block hover:text-[var(--orange)] transition-colors">
                    <h3 className="mb-2 line-clamp-2 min-h-[3em]">{product.name}</h3>
                  </Link>
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <div className="text-2xl" style={{ color: 'var(--orange)' }}>
                      {formatRub(product.price)}
                    </div>
                    <div className="text-xs text-gray-500 whitespace-nowrap">
                      {product.stock > 0 ? `В наличии: ${product.stock}` : 'Нет в наличии'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => addToCart(product, 1)}
                    disabled={product.stock === 0}
                    className="w-full py-2.5 rounded-xl border-2 transition-all duration-200 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{
                      borderColor: 'var(--orange)',
                      color: 'var(--orange)',
                    }}
                    onMouseEnter={(e) => {
                      if (product.stock > 0) e.currentTarget.style.background = 'var(--orange)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'transparent';
                    }}
                  >
                    {product.stock > 0 ? 'В корзину' : 'Нет в наличии'}
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        <div className="mt-6 text-sm text-gray-500 sm:hidden">Листай вправо, чтобы посмотреть больше товаров.</div>
      </section>

      <section className="bg-gray-50 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5">
              <h2 className="text-3xl">Новинки и свежие поступления</h2>
              <p className="text-gray-600 mt-2">
                Обновляем ассортимент — добавляйте в избранное и следите за ценами (в демо — просто в корзину).
              </p>
              <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-6">
                <div className="flex items-center justify-between gap-6">
                  <div>
                    <div className="text-sm text-gray-500">Рассрочка</div>
                    <div className="mt-1 text-xl">0% без переплат</div>
                    <div className="mt-2 text-sm text-gray-600">Оформление займёт пару минут — онлайн.</div>
                  </div>
                  <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center text-white"
                    style={{ background: 'var(--orange)' }}
                  >
                    <CreditCard className="w-6 h-6" />
                  </div>
                </div>
                <Link to="/about" className="mt-5 inline-flex items-center gap-2 text-sm hover:text-[var(--orange)] transition-colors">
                  Узнать больше <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {newArrivals.map((product, index) => (
                <motion.div
                  key={product.id}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.04 }}
                  className="rounded-2xl border border-gray-200 bg-white overflow-hidden hover:shadow-lg transition-shadow"
                >
                  <Link to={`/product/${product.id}`} className="block aspect-[4/3] bg-gray-100 overflow-hidden">
                    <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover" loading="lazy" />
                  </Link>
                  <div className="p-4">
                    <div className="text-xs text-gray-500">{product.category}</div>
                    <Link to={`/product/${product.id}`} className="mt-1 line-clamp-2 block hover:text-[var(--orange)] transition-colors">
                      {product.name}
                    </Link>
                    <div className="mt-3 flex items-center justify-between gap-3">
                      <div className="text-lg" style={{ color: 'var(--orange)' }}>
                        {formatRub(product.price)}
                      </div>
                      <button
                        type="button"
                        onClick={() => addToCart(product, 1)}
                        className="px-3 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 transition-colors text-sm"
                      >
                        В корзину
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
