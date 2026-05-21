import { Link, useParams } from 'react-router';
import { useApp } from '../context/AppContext';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';

export default function Catalog() {
  const { category } = useParams();
  const { products, addToCart } = useApp();
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 100000]);
  const [sortBy, setSortBy] = useState<'price-asc' | 'price-desc' | 'name'>('name');

  const categoryProducts = products.filter(p => p.category === category);

  useEffect(() => {
    const list = products.filter(p => p.category === category);
    const prices = list.map(p => p.price);
    if (prices.length === 0) {
      setPriceRange([0, 100000]);
      return;
    }
    setPriceRange([Math.min(...prices), Math.max(...prices)]);
  }, [category, products]);

  const prices = categoryProducts.map(p => p.price);
  const minPrice = Math.min(...prices, 0);
  const maxPrice = Math.max(...prices, 100000);

  const filteredProducts = categoryProducts
    .filter(p => p.price >= priceRange[0] && p.price <= priceRange[1])
    .sort((a, b) => {
      if (sortBy === 'price-asc') return a.price - b.price;
      if (sortBy === 'price-desc') return b.price - a.price;
      return a.name.localeCompare(b.name);
    });

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-200 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.h1
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl"
          >
            {category}
          </motion.h1>
          <p className="text-gray-600 mt-2">Найдено товаров: {filteredProducts.length}</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex gap-8">
          <aside className="w-64 flex-shrink-0 hidden lg:block">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-white rounded-xl p-6 sticky top-24"
            >
              <div className="flex items-center gap-2 mb-6">
                <SlidersHorizontal className="w-5 h-5" style={{ color: 'var(--orange)' }} />
                <h2>Фильтры</h2>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="block mb-3">Цена</label>
                  <div className="space-y-3">
                    <input
                      type="range"
                      min={minPrice}
                      max={maxPrice}
                      value={priceRange[0]}
                      onChange={(e) => setPriceRange([Number(e.target.value), priceRange[1]])}
                      className="w-full accent-[var(--orange)]"
                    />
                    <input
                      type="range"
                      min={minPrice}
                      max={maxPrice}
                      value={priceRange[1]}
                      onChange={(e) => setPriceRange([priceRange[0], Number(e.target.value)])}
                      className="w-full accent-[var(--orange)]"
                    />
                    <div className="flex gap-2 text-sm">
                      <input
                        type="number"
                        value={priceRange[0]}
                        onChange={(e) => setPriceRange([Number(e.target.value), priceRange[1]])}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg"
                      />
                      <span className="self-center">—</span>
                      <input
                        type="number"
                        value={priceRange[1]}
                        onChange={(e) => setPriceRange([priceRange[0], Number(e.target.value)])}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block mb-3">Сортировка</label>
                  <select
                    value={sortBy}
                    onChange={(e) =>
                      setSortBy(e.target.value as 'price-asc' | 'price-desc' | 'name')
                    }
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg bg-white"
                  >
                    <option value="name">По названию</option>
                    <option value="price-asc">Сначала дешевые</option>
                    <option value="price-desc">Сначала дорогие</option>
                  </select>
                </div>

                <button
                  onClick={() => {
                    setPriceRange([minPrice, maxPrice]);
                    setSortBy('name');
                  }}
                  className="w-full py-2 text-sm text-gray-600 hover:text-[var(--orange)] transition-colors"
                >
                  Сбросить фильтры
                </button>
              </div>
            </motion.div>
          </aside>

          <main className="flex-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {filteredProducts.map((product, index) => (
                <motion.div
                  key={product.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="bg-white rounded-xl overflow-hidden border border-gray-100 hover:shadow-lg transition-all duration-300 group"
                >
                  <Link
                    to={`/product/${product.id}`}
                    className="block aspect-square bg-gray-100 overflow-hidden"
                  >
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    />
                  </Link>
                  <div className="p-4">
                    <Link
                      to={`/product/${product.id}`}
                      className="block hover:text-[var(--orange)] transition-colors"
                    >
                      <h3 className="mb-2 line-clamp-2 min-h-[3em]">{product.name}</h3>
                    </Link>
                    <p className="text-sm text-gray-600 mb-3 line-clamp-2">{product.description}</p>
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-2xl" style={{ color: 'var(--orange)' }}>
                        {product.price.toLocaleString('ru-RU')} ₽
                      </span>
                      <span className="text-xs text-gray-500">
                        {product.stock > 0 ? `В наличии: ${product.stock}` : 'Нет в наличии'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => addToCart(product, 1)}
                      disabled={product.stock === 0}
                      className="w-full py-2 rounded-lg border-2 transition-all duration-200 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                      style={{
                        borderColor: 'var(--orange)',
                        color: 'var(--orange)'
                      }}
                      onMouseEnter={(e) => {
                        if (product.stock > 0) {
                          e.currentTarget.style.background = 'var(--orange)';
                        }
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'transparent';
                      }}
                    >
                      {product.stock > 0 ? 'В корзину' : 'Нет в наличии'}
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>

            {filteredProducts.length === 0 && (
              <div className="text-center py-16">
                <p className="text-gray-500 text-lg">Товары не найдены</p>
                <button
                  onClick={() => setPriceRange([minPrice, maxPrice])}
                  className="mt-4 px-6 py-2 rounded-lg text-white"
                  style={{ background: 'var(--orange)' }}
                >
                  Сбросить фильтры
                </button>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
