import { publicUrl } from '../lib/publicUrl';
import type { Product } from '../types/shop';

const LOCAL_TOVAR_BY_ID: Record<string, string> = Object.fromEntries(
  Array.from({ length: 12 }, (_, i) => {
    const id = String(i + 1);
    return [id, publicUrl(`/images/tovary/tovar-${id}.jpg`)];
  })
) as Record<string, string>;

export function withLocalCatalogImages(products: Product[]): Product[] {
  return products.map((p) => {
    const local = LOCAL_TOVAR_BY_ID[p.id];
    if (local) return { ...p, imageUrl: local };
    if (p.imageUrl.startsWith('/')) return { ...p, imageUrl: publicUrl(p.imageUrl) };
    return p;
  });
}

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: '1',
    name: 'Холодильник Samsung RF28',
    price: 89990,
    category: 'Холодильники',
    description: 'Двухкамерный холодильник с системой No Frost, объем 350л',
    imageUrl: LOCAL_TOVAR_BY_ID['1'],
    stock: 15,
  },
  {
    id: '2',
    name: 'Холодильник LG GR-B489',
    price: 79990,
    category: 'Холодильники',
    description: 'Инверторный компрессор, класс энергопотребления A++',
    imageUrl: LOCAL_TOVAR_BY_ID['2'],
    stock: 12,
  },
  {
    id: '3',
    name: 'Газовая плита Bosch HGV745',
    price: 45990,
    category: 'Плиты газовые',
    description: 'Газовая плита с электрической духовкой, 4 конфорки',
    imageUrl: LOCAL_TOVAR_BY_ID['3'],
    stock: 8,
  },
  {
    id: '4',
    name: 'Плита Gorenje GI633',
    price: 38990,
    category: 'Плиты газовые',
    description: 'Классическая газовая плита, эмалированное покрытие',
    imageUrl: LOCAL_TOVAR_BY_ID['4'],
    stock: 10,
  },
  {
    id: '5',
    name: 'Кондиционер Daikin FTXS35',
    price: 54990,
    category: 'Кондиционеры',
    description: 'Инверторный кондиционер, площадь охлаждения до 35м²',
    imageUrl: LOCAL_TOVAR_BY_ID['5'],
    stock: 20,
  },
  {
    id: '6',
    name: 'Кондиционер Mitsubishi MSZ-EF25',
    price: 62990,
    category: 'Кондиционеры',
    description: 'Энергоэффективная система, низкий уровень шума',
    imageUrl: LOCAL_TOVAR_BY_ID['6'],
    stock: 18,
  },
  {
    id: '7',
    name: 'Пылесос Dyson V11',
    price: 49990,
    category: 'Пылесосы',
    description: 'Беспроводной пылесос с циклонной технологией',
    imageUrl: LOCAL_TOVAR_BY_ID['7'],
    stock: 25,
  },
  {
    id: '8',
    name: 'Пылесос Xiaomi Mi Robot',
    price: 24990,
    category: 'Пылесосы',
    description: 'Робот-пылесос с влажной уборкой и картографией',
    imageUrl: LOCAL_TOVAR_BY_ID['8'],
    stock: 30,
  },
  {
    id: '9',
    name: 'Холодильник Haier HRF-521',
    price: 95990,
    category: 'Холодильники',
    description: 'Side-by-side холодильник с зоной свежести',
    imageUrl: LOCAL_TOVAR_BY_ID['9'],
    stock: 7,
  },
  {
    id: '10',
    name: 'Кондиционер LG Dual',
    price: 69990,
    category: 'Кондиционеры',
    description: 'Dual инверторная технология для максимальной эффективности',
    imageUrl: LOCAL_TOVAR_BY_ID['10'],
    stock: 14,
  },
  {
    id: '11',
    name: 'Плита Electrolux EKG951',
    price: 52990,
    category: 'Плиты газовые',
    description: 'Комбинированная плита с газовыми горелками и электродуховкой',
    imageUrl: LOCAL_TOVAR_BY_ID['11'],
    stock: 6,
  },
  {
    id: '12',
    name: 'Пылесос Philips FC9733',
    price: 18990,
    category: 'Пылесосы',
    description: 'Мешковой пылесос с высокой мощностью всасывания',
    imageUrl: LOCAL_TOVAR_BY_ID['12'],
    stock: 22,
  },
  {
    id: '13',
    name: 'Фильтр для холодильника (угольный)',
    price: 1290,
    category: 'Запчасти',
    description: 'Сменный угольный фильтр для холодильников Side-by-side, срок службы до 6 мес.',
    imageUrl: LOCAL_TOVAR_BY_ID['1'],
    stock: 40,
  },
  {
    id: '14',
    name: 'Уплотнитель двери холодильника универсальный',
    price: 1890,
    category: 'Запчасти',
    description: 'Гибкий магнитный уплотнитель, подрезается под габариты двери',
    imageUrl: LOCAL_TOVAR_BY_ID['2'],
    stock: 25,
  },
  {
    id: '15',
    name: 'ТЭН для духовки 2000 Вт',
    price: 3490,
    category: 'Запчасти',
    description: 'Нижний нагревательный элемент, тип подключения — клеммы',
    imageUrl: LOCAL_TOVAR_BY_ID['3'],
    stock: 18,
  },
  {
    id: '16',
    name: 'HEPA-фильтр для пылесоса',
    price: 990,
    category: 'Запчасти',
    description: 'Моющийся HEPA H13, совместим с популярными моделями вертикальных пылесосов',
    imageUrl: LOCAL_TOVAR_BY_ID['7'],
    stock: 55,
  },
  {
    id: '17',
    name: 'Пульт ДУ для кондиционера универсальный',
    price: 790,
    category: 'Запчасти',
    description: 'Обучаемый пульт с ЖК-дисплеем для основных брендов сплит-систем',
    imageUrl: LOCAL_TOVAR_BY_ID['5'],
    stock: 60,
  },
  {
    id: '18',
    name: 'Конфорка для газовой плиты (алюминий)',
    price: 2190,
    category: 'Запчасти',
    description: 'Алюминиевый рассекатель Ø75 мм, крепёж в комплекте',
    imageUrl: LOCAL_TOVAR_BY_ID['4'],
    stock: 32,
  },
];
