import type {
  Product,
  ShopOrder,
  User,
  CreateOrderBody,
  CreateOrderResponse,
  OrderClientPatch,
} from '../types/shop';
import { INITIAL_PRODUCTS, withLocalCatalogImages } from '../data/catalog';
import { getStoredToken } from './api';

const PRODUCTS_KEY = 'tm_static_products';
const USERS_KEY = 'tm_static_users';
const ORDERS_KEY = 'tm_static_orders';

export function isStaticHost(): boolean {
  return import.meta.env.VITE_GH_PAGES === 'true';
}

type StoredUser = User & { password: string };

const DEMO_USERS: StoredUser[] = [
  {
    email: 'admin@shop.ru',
    password: 'admin123',
    firstName: 'Администратор',
    lastName: '',
    phone: '',
    isAdmin: true,
    newsletter: false,
    createdAt: '2020-01-01T00:00:00.000Z',
  },
  {
    email: 'client@shop.ru',
    password: 'client2026',
    firstName: 'Анна',
    lastName: 'Клиентова',
    phone: '+7 (900) 555-12-34',
    isAdmin: false,
    newsletter: true,
    createdAt: '2024-06-01T00:00:00.000Z',
  },
];

type StoredOrder = ShopOrder & { clientUpdateToken?: string | null };

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function saveJson(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value));
}

function toPublicUser(u: StoredUser): User {
  const { password: _p, ...rest } = u;
  return rest;
}

function staticToken(email: string) {
  return `static:${normalizeEmail(email)}`;
}

function parseStaticToken(token: string | null): string | null {
  if (!token?.startsWith('static:')) return null;
  return token.slice(7);
}

function getProductsRaw(): Product[] {
  const stored = loadJson<Product[] | null>(PRODUCTS_KEY, null);
  return stored?.length ? stored : structuredClone(INITIAL_PRODUCTS);
}

function saveProducts(list: Product[]) {
  saveJson(PRODUCTS_KEY, list);
}

function getRegisteredUsers(): StoredUser[] {
  return loadJson<StoredUser[]>(USERS_KEY, []);
}

function saveRegisteredUsers(users: StoredUser[]) {
  saveJson(USERS_KEY, users);
}

function findUser(email: string): StoredUser | undefined {
  const em = normalizeEmail(email);
  return DEMO_USERS.find((u) => normalizeEmail(u.email) === em) ?? getRegisteredUsers().find((u) => normalizeEmail(u.email) === em);
}

function currentUser(): StoredUser | null {
  const em = parseStaticToken(getStoredToken());
  if (!em) return null;
  return findUser(em) ?? null;
}

function getOrders(): StoredOrder[] {
  return loadJson<StoredOrder[]>(ORDERS_KEY, []);
}

function saveOrders(orders: StoredOrder[]) {
  saveJson(ORDERS_KEY, orders);
}

export const staticShop = {
  health: async () => ({ ok: true as const }),

  listProducts: async () => withLocalCatalogImages(getProductsRaw()),

  register: async (body: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phone: string;
    newsletter: boolean;
    agreeTerms: boolean;
  }) => {
    const em = normalizeEmail(body.email);
    if (findUser(em)) throw new Error('Пользователь с таким email уже зарегистрирован');
    const user: StoredUser = {
      email: em,
      password: body.password.trim(),
      firstName: body.firstName.trim(),
      lastName: body.lastName.trim(),
      phone: body.phone.trim().replace(/\s+/g, ' '),
      isAdmin: false,
      newsletter: body.newsletter,
      createdAt: new Date().toISOString(),
    };
    const users = getRegisteredUsers();
    users.push(user);
    saveRegisteredUsers(users);
    return { token: staticToken(em), user: toPublicUser(user) };
  },

  login: async (body: { email: string; password: string }) => {
    const u = findUser(normalizeEmail(body.email));
    if (!u || u.password !== body.password.trim()) {
      throw new Error('Неверный email или пароль');
    }
    return { token: staticToken(u.email), user: toPublicUser(u) };
  },

  me: async () => {
    const u = currentUser();
    if (!u) throw new Error('Требуется авторизация');
    return { user: toPublicUser(u) };
  },

  patchProfile: async (body: Partial<Pick<User, 'firstName' | 'lastName' | 'phone' | 'newsletter'>>) => {
    const cur = currentUser();
    if (!cur) throw new Error('Требуется авторизация');
    const em = normalizeEmail(cur.email);
    if (DEMO_USERS.some((d) => normalizeEmail(d.email) === em)) {
      throw new Error('Демо-аккаунт нельзя изменить на GitHub Pages');
    }
    const users = getRegisteredUsers();
    const idx = users.findIndex((u) => normalizeEmail(u.email) === em);
    if (idx < 0) throw new Error('Сессия недействительна');
    const updated: StoredUser = {
      ...users[idx],
      ...(body.firstName !== undefined && { firstName: body.firstName.trim() }),
      ...(body.lastName !== undefined && { lastName: body.lastName.trim() }),
      ...(body.phone !== undefined && { phone: body.phone.trim() }),
      ...(body.newsletter !== undefined && { newsletter: body.newsletter }),
    };
    users[idx] = updated;
    saveRegisteredUsers(users);
    return { user: toPublicUser(updated) };
  },

  createOrder: async (body: CreateOrderBody): Promise<CreateOrderResponse> => {
    const products = getProductsRaw();
    let computed = 0;
    const lineRows: ShopOrder['lines'] = [];

    for (const line of body.lines) {
      const p = products.find((x) => x.id === line.productId);
      if (!p) throw new Error('Товар в заказе не найден');
      if (p.price !== line.unitPrice) throw new Error('Состав заказа устарел — обновите страницу');
      if (p.stock < line.quantity) throw new Error('Недостаточно товара на складе');
      computed += line.quantity * p.price;
      lineRows.push({
        productId: p.id,
        name: p.name,
        quantity: line.quantity,
        unitPrice: p.price,
      });
      p.stock -= line.quantity;
    }

    if (computed !== body.total) throw new Error('Состав заказа устарел — обновите страницу');

    saveProducts(products);

    const auth = currentUser();
    const notifyToken = crypto.randomUUID();
    const order: StoredOrder = {
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      customerName: body.customerName.trim(),
      customerEmail: normalizeEmail(body.customerEmail),
      phone: body.phone.trim(),
      address: body.address.trim(),
      comment: body.comment?.trim() || undefined,
      lines: lineRows,
      total: computed,
      emailNotificationSent: Boolean(body.emailNotificationSent),
      accountEmail: auth && !auth.isAdmin ? normalizeEmail(auth.email) : undefined,
      clientUpdateToken: notifyToken,
    };

    const orders = getOrders();
    orders.unshift(order);
    saveOrders(orders);

    const { clientUpdateToken, ...publicOrder } = order;
    return {
      order: publicOrder,
      notificationUpdateToken: clientUpdateToken ?? null,
    };
  },

  patchOrderNotification: async (orderId: string, token: string, emailNotificationSent: boolean) => {
    const orders = getOrders();
    const idx = orders.findIndex((o) => o.id === orderId);
    if (idx < 0 || orders[idx].clientUpdateToken !== token) {
      throw new Error('Недопустимый запрос');
    }
    orders[idx] = {
      ...orders[idx],
      emailNotificationSent,
      clientUpdateToken: null,
    };
    saveOrders(orders);
    const { clientUpdateToken: _t, ...publicOrder } = orders[idx];
    return publicOrder;
  },

  patchOrder: async (orderId: string, body: OrderClientPatch) => {
    const cur = currentUser();
    if (!cur) throw new Error('Требуется авторизация');
    const orders = getOrders();
    const idx = orders.findIndex((o) => o.id === orderId);
    if (idx < 0) throw new Error('Заказ не найден');
    const order = orders[idx];
    const em = normalizeEmail(cur.email);
    const owner =
      cur.isAdmin ||
      (order.accountEmail && normalizeEmail(order.accountEmail) === em) ||
      normalizeEmail(order.customerEmail) === em;
    if (!owner) throw new Error('Недостаточно прав');

    let products = getProductsRaw();
    let total = order.total;

    if (body.lines) {
      for (const ol of order.lines) {
        if (ol.productId) {
          const p = products.find((x) => x.id === ol.productId);
          if (p) p.stock += ol.quantity;
        }
      }

      let computed = 0;
      const rows: ShopOrder['lines'] = [];
      for (const l of body.lines) {
        const pid = typeof l.productId === 'string' && l.productId.length > 0 ? l.productId : null;
        if (pid) {
          const p = products.find((x) => x.id === pid);
          if (!p) throw new Error('Товар в заказе не найден');
          if (p.price !== l.unitPrice) throw new Error('Цена не совпадает с каталогом — обновите страницу');
          if (p.stock < l.quantity) throw new Error('Недостаточно товара на складе');
          computed += l.quantity * p.price;
          p.stock -= l.quantity;
          rows.push({ productId: pid, name: l.name.trim(), quantity: l.quantity, unitPrice: p.price });
        } else {
          computed += l.quantity * l.unitPrice;
          rows.push({ productId: null, name: l.name.trim(), quantity: l.quantity, unitPrice: l.unitPrice });
        }
      }
      order.lines = rows;
      total = computed;
      saveProducts(products);
    }

    orders[idx] = {
      ...order,
      ...(body.customerName !== undefined && { customerName: body.customerName.trim() }),
      ...(body.customerEmail !== undefined && { customerEmail: normalizeEmail(body.customerEmail) }),
      ...(body.phone !== undefined && { phone: body.phone.trim() }),
      ...(body.address !== undefined && { address: body.address.trim() }),
      ...(body.comment !== undefined && {
        comment: body.comment === null || body.comment === '' ? undefined : body.comment.trim(),
      }),
      ...(body.lines !== undefined && { total }),
    };
    saveOrders(orders);
    const { clientUpdateToken: _t, ...publicOrder } = orders[idx];
    return publicOrder;
  },

  listOrdersAdmin: async () => {
    const cur = currentUser();
    if (!cur?.isAdmin) throw new Error('Недостаточно прав');
    return getOrders().map(({ clientUpdateToken: _t, ...o }) => o);
  },

  listOrdersMine: async () => {
    const cur = currentUser();
    if (!cur) throw new Error('Требуется авторизация');
    const em = normalizeEmail(cur.email);
    return getOrders()
      .filter(
        (o) =>
          (o.accountEmail && normalizeEmail(o.accountEmail) === em) ||
          normalizeEmail(o.customerEmail) === em
      )
      .map(({ clientUpdateToken: _t, ...o }) => o);
  },

  createProduct: async (body: Omit<Product, 'id'>) => {
    const cur = currentUser();
    if (!cur?.isAdmin) throw new Error('Недостаточно прав');
    const products = getProductsRaw();
    const p: Product = { id: crypto.randomUUID(), ...body };
    products.push(p);
    saveProducts(products);
    return p;
  },

  updateProduct: async (id: string, body: Partial<Omit<Product, 'id'>>) => {
    const cur = currentUser();
    if (!cur?.isAdmin) throw new Error('Недостаточно прав');
    const products = getProductsRaw();
    const idx = products.findIndex((p) => p.id === id);
    if (idx < 0) throw new Error('Товар не найден');
    products[idx] = { ...products[idx], ...body };
    saveProducts(products);
    return products[idx];
  },

  deleteProduct: async (id: string) => {
    const cur = currentUser();
    if (!cur?.isAdmin) throw new Error('Недостаточно прав');
    const products = getProductsRaw().filter((p) => p.id !== id);
    if (products.length === getProductsRaw().length) throw new Error('Товар не найден');
    saveProducts(products);
  },

  deleteOrder: async (id: string) => {
    const cur = currentUser();
    if (!cur?.isAdmin) throw new Error('Недостаточно прав');
    saveOrders(getOrders().filter((o) => o.id !== id));
  },
};
