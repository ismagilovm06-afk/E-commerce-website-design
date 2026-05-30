import { motion } from 'motion/react';
import { Mail, Phone, MapPin, Clock } from 'lucide-react';
import { publicUrl } from '../../lib/publicUrl';

export default function About() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.h1
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-5xl text-center mb-4"
          >
            О нашей компании
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-xl text-gray-600 text-center"
          >
            Лучшая бытовая техника с 2010 года
          </motion.p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center mb-16">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-3xl mb-6">Наша история</h2>
            <div className="space-y-4 text-gray-600">
              <p>
                ТМ-сервис — это современный интернет-магазин бытовой техники, который работает на рынке с 2010 года.
                Мы предлагаем широкий ассортимент качественной техники от ведущих мировых производителей.
              </p>
              <p>
                Наша цель — сделать покупку бытовой техники максимально удобной и выгодной для каждого клиента.
                Мы работаем только с официальными поставщиками и предоставляем полный пакет гарантийных обязательств.
              </p>
              <p>
                За годы работы мы обслужили более 50 000 довольных клиентов по всей России.
                Наша команда профессионалов всегда готова помочь вам с выбором и ответить на все вопросы.
              </p>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="rounded-2xl overflow-hidden shadow-xl"
          >
            <img
              src={publicUrl('/images/o-nas-istoriya.png')}
              alt="Руководство компании в офисе"
              className="w-full h-[400px] object-cover object-[center_25%]"
            />
          </motion.div>
        </div>

        <div className="bg-white rounded-2xl p-8 md:p-12 mb-16">
          <h2 className="text-3xl text-center mb-12">Наши преимущества</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { title: '50,000+', subtitle: 'Довольных клиентов' },
              { title: '15+', subtitle: 'Лет на рынке' },
              { title: '1000+', subtitle: 'Товаров в наличии' }
            ].map((stat, index) => (
              <motion.div
                key={stat.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="text-center"
              >
                <div className="text-5xl mb-2" style={{ color: 'var(--orange)' }}>
                  {stat.title}
                </div>
                <div className="text-gray-600">{stat.subtitle}</div>
              </motion.div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="bg-white rounded-2xl p-8"
          >
            <h2 className="text-3xl mb-6">Контактная информация</h2>
            <div className="space-y-4">
              <div className="flex items-start gap-4">
                <div
                  className="w-12 h-12 rounded-lg flex items-center justify-center flex-shrink-0"
                  style={{ background: 'var(--orange)' }}
                >
                  <Phone className="w-6 h-6 text-white" />
                </div>
                <div>
                  <div className="text-sm text-gray-500 mb-1">Телефон</div>
                  <a href="tel:+78001234567" className="text-lg hover:text-[var(--orange)] transition-colors">
                    8 (800) 123-45-67
                  </a>
                  <div className="text-sm text-gray-500">Бесплатно по России</div>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div
                  className="w-12 h-12 rounded-lg flex items-center justify-center flex-shrink-0"
                  style={{ background: 'var(--orange)' }}
                >
                  <Mail className="w-6 h-6 text-white" />
                </div>
                <div>
                  <div className="text-sm text-gray-500 mb-1">Email</div>
                  <a href="mailto:info@technomag.ru" className="text-lg hover:text-[var(--orange)] transition-colors">
                    info@technomag.ru
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div
                  className="w-12 h-12 rounded-lg flex items-center justify-center flex-shrink-0"
                  style={{ background: 'var(--orange)' }}
                >
                  <MapPin className="w-6 h-6 text-white" />
                </div>
                <div>
                  <div className="text-sm text-gray-500 mb-1">Адрес</div>
                  <div className="text-lg">г. Оренбург, ул. Богдана Хмельницкого, 2</div>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div
                  className="w-12 h-12 rounded-lg flex items-center justify-center flex-shrink-0"
                  style={{ background: 'var(--orange)' }}
                >
                  <Clock className="w-6 h-6 text-white" />
                </div>
                <div>
                  <div className="text-sm text-gray-500 mb-1">Режим работы</div>
                  <div className="text-lg">Пн-Вс: 9:00 - 21:00</div>
                </div>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="bg-white rounded-2xl overflow-hidden"
          >
            <div className="h-full min-h-[400px] bg-gray-100 flex items-center justify-center relative">
              <iframe
                src="https://www.google.com/maps?q=%D1%83%D0%BB.%20%D0%91%D0%BE%D0%B3%D0%B4%D0%B0%D0%BD%D0%B0%20%D0%A5%D0%BC%D0%B5%D0%BB%D1%8C%D0%BD%D0%B8%D1%86%D0%BA%D0%BE%D0%B3%D0%BE%2C%202%2C%20%D0%9E%D1%80%D0%B5%D0%BD%D0%B1%D1%83%D1%80%D0%B3&output=embed"
                width="100%"
                height="100%"
                style={{ border: 0, minHeight: 400 }}
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title="Карта офиса"
              />
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
