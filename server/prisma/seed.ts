import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const LOCAL_TOVAR = Object.fromEntries(
  Array.from({ length: 12 }, (_, i) => {
    const id = String(i + 1);
    return [id, `/images/tovary/tovar-${id}.jpg`];
  })
) as Record<string, string>;

const PRODUCTS = [
  ['1', 'Холодильник Samsung RF28', 89990, 'Холодильники', 'Двухкамерный холодильник с системой No Frost, объем 350л', LOCAL_TOVAR['1'], 15],
  ['2', 'Холодильник LG GR-B489', 79990, 'Холодильники', 'Инверторный компрессор, класс энергопотребления A++', LOCAL_TOVAR['2'], 12],
  ['3', 'Газовая плита Bosch HGV745', 45990, 'Плиты газовые', 'Газовая плита с электрической духовкой, 4 конфорки', LOCAL_TOVAR['3'], 8],
  ['4', 'Плита Gorenje GI633', 38990, 'Плиты газовые', 'Классическая газовая плита, эмалированное покрытие', LOCAL_TOVAR['4'], 10],
  ['5', 'Кондиционер Daikin FTXS35', 54990, 'Кондиционеры', 'Инверторный кондиционер, площадь охлаждения до 35м²', LOCAL_TOVAR['5'], 20],
  ['6', 'Кондиционер Mitsubishi MSZ-EF25', 62990, 'Кондиционеры', 'Энергоэффективная система, низкий уровень шума', LOCAL_TOVAR['6'], 18],
  ['7', 'Пылесос Dyson V11', 49990, 'Пылесосы', 'Беспроводной пылесос с циклонной технологией', LOCAL_TOVAR['7'], 25],
  ['8', 'Пылесос Xiaomi Mi Robot', 24990, 'Пылесосы', 'Робот-пылесос с влажной уборкой и картографией', LOCAL_TOVAR['8'], 30],
  ['9', 'Холодильник Haier HRF-521', 95990, 'Холодильники', 'Side-by-side холодильник с зоной свежести', LOCAL_TOVAR['9'], 7],
  ['10', 'Кондиционер LG Dual', 69990, 'Кондиционеры', 'Dual инверторная технология для максимальной эффективности', LOCAL_TOVAR['10'], 14],
  ['11', 'Плита Electrolux EKG951', 52990, 'Плиты газовые', 'Комбинированная плита с газовыми горелками и электродуховкой', LOCAL_TOVAR['11'], 6],
  ['12', 'Пылесос Philips FC9733', 18990, 'Пылесосы', 'Мешковой пылесос с высокой мощностью всасывания', LOCAL_TOVAR['12'], 22],
  ['13', 'Фильтр для холодильника (угольный)', 1290, 'Запчасти', 'Сменный угольный фильтр для холодильников Side-by-side, срок службы до 6 мес.', LOCAL_TOVAR['1'], 40],
  ['14', 'Уплотнитель двери холодильника универсальный', 1890, 'Запчасти', 'Гибкий магнитный уплотнитель, подрезается под габариты двери', LOCAL_TOVAR['2'], 25],
  ['15', 'ТЭН для духовки 2000 Вт', 3490, 'Запчасти', 'Нижний нагревательный элемент, тип подключения — клеммы', LOCAL_TOVAR['3'], 18],
  ['16', 'HEPA-фильтр для пылесоса', 990, 'Запчасти', 'Моющийся HEPA H13, совместим с популярными моделями вертикальных пылесосов', LOCAL_TOVAR['7'], 55],
  ['17', 'Пульт ДУ для кондиционера универсальный', 790, 'Запчасти', 'Обучаемый пульт с ЖК-дисплеем для основных брендов сплит-систем', LOCAL_TOVAR['5'], 60],
  ['18', 'Конфорка для газовой плиты (алюминий)', 2190, 'Запчасти', 'Алюминиевый рассекатель Ø75 мм, крепёж в комплекте', LOCAL_TOVAR['4'], 32],
] as const;

async function main() {
  if ((await prisma.user.count()) > 0) {
    console.log('Seed: пропуск — в базе уже есть пользователи');
    await prisma.$disconnect();
    return;
  }

  await prisma.orderLine.deleteMany();
  await prisma.order.deleteMany();
  await prisma.product.deleteMany();
  await prisma.user.deleteMany();

  const hash = (pwd: string) => bcrypt.hashSync(pwd, 10);

  await prisma.user.createMany({
    data: [
      {
        email: 'admin@shop.ru',
        passwordHash: hash('admin123'),
        firstName: 'Администратор',
        lastName: '',
        phone: '',
        isAdmin: true,
        newsletter: false,
        agreedTerms: true,
      },
      {
        email: 'client@shop.ru',
        passwordHash: hash('client2026'),
        firstName: 'Анна',
        lastName: 'Клиентова',
        phone: '+7 (900) 555-12-34',
        isAdmin: false,
        newsletter: true,
        agreedTerms: true,
      },
    ],
  });

  for (const [id, name, price, category, description, imageUrl, stock] of PRODUCTS) {
    await prisma.product.create({
      data: { id, name, price, category, description, imageUrl, stock },
    });
  }

  console.log('Seed: пользователи +', PRODUCTS.length, 'товаров');
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });
