import { Link } from 'react-router';
import { Mail, Phone, MapPin } from 'lucide-react';
import Logo from './Logo';

export default function Footer() {
  return (
    <footer className="bg-gray-900 text-white mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div>
            <Link to="/" className="inline-flex items-center gap-2 mb-4 hover:opacity-90 transition-opacity">
              <Logo size={32} className="shrink-0" />
              <span className="font-semibold text-lg">ТМ-сервис</span>
            </Link>
            <p className="text-gray-400 text-sm">
              Магазин бытовой техники с доставкой по всей России
            </p>
          </div>

          <div>
            <h3 className="font-semibold mb-4">Категории</h3>
            <ul className="space-y-2 text-sm text-gray-400">
              <li>
                <Link to="/catalog/Холодильники" className="hover:text-[var(--orange)] transition-colors">
                  Холодильники
                </Link>
              </li>
              <li>
                <Link to="/catalog/Плиты газовые" className="hover:text-[var(--orange)] transition-colors">
                  Плиты газовые
                </Link>
              </li>
              <li>
                <Link to="/catalog/Кондиционеры" className="hover:text-[var(--orange)] transition-colors">
                  Кондиционеры
                </Link>
              </li>
              <li>
                <Link to="/catalog/Пылесосы" className="hover:text-[var(--orange)] transition-colors">
                  Пылесосы
                </Link>
              </li>
              <li>
                <Link to="/catalog/Запчасти" className="hover:text-[var(--orange)] transition-colors">
                  Запчасти
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold mb-4">Информация</h3>
            <ul className="space-y-2 text-sm text-gray-400">
              <li>
                <Link to="/about" className="hover:text-[var(--orange)] transition-colors">
                  О компании
                </Link>
              </li>
              <li>
                <a href="#" className="hover:text-[var(--orange)] transition-colors">
                  Доставка и оплата
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-[var(--orange)] transition-colors">
                  Гарантия
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-[var(--orange)] transition-colors">
                  Возврат товара
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold mb-4">Контакты</h3>
            <ul className="space-y-3 text-sm text-gray-400">
              <li className="flex items-center gap-2">
                <Phone className="w-4 h-4" style={{ color: 'var(--orange)' }} />
                <a href="tel:+78001234567" className="hover:text-[var(--orange)] transition-colors">
                  8 (800) 123-45-67
                </a>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4" style={{ color: 'var(--orange)' }} />
                <a href="mailto:info@technomag.ru" className="hover:text-[var(--orange)] transition-colors">
                  info@technomag.ru
                </a>
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="w-4 h-4 mt-0.5" style={{ color: 'var(--orange)' }} />
                <span>г. Оренбург, ул. Богдана Хмельницкого, 2</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-gray-800 mt-8 pt-8 text-center text-sm text-gray-400">
          <p>&copy; 2026 ТМ-сервис. Все права защищены.</p>
        </div>
      </div>
    </footer>
  );
}
