import { Link, useNavigate, useParams } from 'react-router';
import { useApp } from '../context/AppContext';
import { motion } from 'motion/react';
import { ArrowLeft, ShoppingCart } from 'lucide-react';
import { useMemo, useState } from 'react';

export default function ProductPage() {
  const { productId } = useParams();
  const { products, addToCart } = useApp();
  const navigate = useNavigate();
  const [added, setAdded] = useState(false);

  const product = useMemo(
    () => products.find((p) => p.id === productId),
    [products, productId]
  );

  if (!productId || !product) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="text-center max-w-md">
          <h1 className="text-2xl mb-4">Товар не найден</h1>
          <p className="text-gray-600 mb-8">Возможно, он был удалён или ссылка указана неверно.</p>
          <Link
            to="/"
            className="inline-flex items-center justify-center px-6 py-3 rounded-xl text-white"
            style={{ background: 'var(--orange)' }}
          >
            На главную
          </Link>
        </div>
      </div>
    );
  }

  const catalogHref = `/catalog/${product.category}`;

  const handleAdd = () => {
    if (product.stock <= 0) return;
    addToCart(product, 1);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 2000);
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-16">
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-[var(--orange)] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Назад
          </button>
          <nav className="mt-3 text-sm text-gray-500 flex flex-wrap items-center gap-2">
            <Link to="/" className="hover:text-[var(--orange)]">
              Главная
            </Link>
            <span aria-hidden="true">/</span>
            <Link to={catalogHref} className="hover:text-[var(--orange)]">
              {product.category}
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-gray-900 line-clamp-1">{product.name}</span>
          </nav>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14 items-start">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl overflow-hidden bg-white border border-gray-100 shadow-sm aspect-square lg:aspect-auto lg:max-h-[560px]"
          >
            <img
              src={product.imageUrl}
              alt={product.name}
              className="w-full h-full object-contain bg-gray-50"
            />
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
            <div className="text-sm text-gray-500">{product.category}</div>
            <h1 className="text-3xl sm:text-4xl mt-2 font-semibold text-gray-900">{product.name}</h1>
            <div className="mt-6 flex flex-wrap items-baseline gap-4">
              <span className="text-4xl" style={{ color: 'var(--orange)' }}>
                {product.price.toLocaleString('ru-RU')} ₽
              </span>
              <span
                className={
                  product.stock > 0 ? 'text-green-600 text-sm font-medium' : 'text-red-600 text-sm font-medium'
                }
              >
                {product.stock > 0 ? `В наличии: ${product.stock} шт.` : 'Нет в наличии'}
              </span>
            </div>

            <p className="mt-8 text-gray-600 leading-relaxed text-lg">{product.description}</p>

            <div className="mt-10 flex flex-col sm:flex-row gap-4">
              <button
                type="button"
                onClick={handleAdd}
                disabled={product.stock === 0}
                className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl text-white font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-lg"
                style={{ background: 'var(--orange)' }}
              >
                <ShoppingCart className="w-5 h-5" />
                {product.stock > 0 ? 'В корзину' : 'Нет в наличии'}
              </button>
              <Link
                to="/cart"
                className="inline-flex items-center justify-center px-8 py-4 rounded-xl border-2 border-gray-200 text-gray-800 hover:border-[var(--orange)] hover:text-[var(--orange)] transition-colors font-medium"
              >
                Перейти в корзину
              </Link>
            </div>
            {added && (
              <motion.p
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-4 text-sm text-green-600"
              >
                Товар добавлен в корзину
              </motion.p>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
}
