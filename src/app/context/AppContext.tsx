import { createContext, useContext, useState, ReactNode, useEffect, useCallback } from 'react';
import type { OrderPayload } from '../../lib/orderEmail';
import type { Product, CartItem, User, RegisterData, ShopOrder, OrderClientPatch } from '../../types/shop';
import { shopApi, setStoredToken, getStoredToken } from '../../lib/api';

export type { Product, CartItem, User, RegisterData, ShopOrder, OrderClientPatch } from '../../types/shop';
export type { ShopOrderLine } from '../../types/shop';

export type LoginResult = { ok: true; isAdmin: boolean } | { ok: false; message: string };
export type RegisterResult = { ok: true } | { ok: false; message: string };

interface AppContextType {
  /** Каталог загружен с сервера или из запасного набора */
  productsLoaded: boolean;
  /** Сообщение, если API каталога недоступен */
  catalogFallbackMessage: string | null;
  products: Product[];
  cart: CartItem[];
  shopOrders: ShopOrder[];
  user: User | null;
  addToCart: (product: Product, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  updateCartQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  login: (email: string, password: string) => Promise<LoginResult>;
  register: (data: RegisterData) => Promise<RegisterResult>;
  updateProfile: (data: Partial<Pick<User, 'firstName' | 'lastName' | 'phone' | 'newsletter'>>) => Promise<void>;
  logout: () => void;
  addProduct: (product: Omit<Product, 'id'>) => Promise<void>;
  updateProduct: (id: string, product: Partial<Product>) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  /** Сохранение заказа на сервере (остатки пересчитываются на API) */
  createShopOrderOnServer: (
    payload: OrderPayload & {
      lines: Array<{ productId: string; name: string; quantity: number; unitPrice: number }>;
    },
    emailNotificationSent: boolean
  ) => Promise<
    | { ok: true; order: ShopOrder; notificationUpdateToken: string | null }
    | { ok: false; message: string }
  >;
  patchOrderEmailNotification: (
    orderId: string,
    token: string,
    sent: boolean
  ) => Promise<ShopOrder | null>;
  /** Правка заказа владельцем (контакты, адрес, позиции); админ тоже может через API */
  patchShopOrder: (orderId: string, body: OrderClientPatch) => Promise<ShopOrder>;
  deleteShopOrder: (id: string) => Promise<void>;
  getMyOrders: () => ShopOrder[];
  refreshProducts: () => Promise<void>;
  refreshShopOrders: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const CART_KEY = 'cart';

/** Демо-клиент для входа (учётная запись создаётся сидом на сервере) */
export const DEMO_CLIENT_EMAIL = 'client@shop.ru';

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function loadStoredJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const LOCAL_TOVAR_BY_ID: Record<string, string> = Object.fromEntries(
  Array.from({ length: 12 }, (_, i) => {
    const id = String(i + 1);
    return [id, `/images/tovary/tovar-${id}.jpg`];
  })
) as Record<string, string>;

function withLocalCatalogImages(products: Product[]): Product[] {
  return products.map((p) => {
    const local = LOCAL_TOVAR_BY_ID[p.id];
    return local ? { ...p, imageUrl: local } : p;
  });
}

const INITIAL_PRODUCTS: Product[] = [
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

export function AppProvider({ children }: { children: ReactNode }) {
  const [productsLoaded, setProductsLoaded] = useState(false);
  const [catalogFallbackMessage, setCatalogFallbackMessage] = useState<string | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>(() => loadStoredJson(CART_KEY, []));
  const [user, setUser] = useState<User | null>(null);
  const [shopOrders, setShopOrders] = useState<ShopOrder[]>([]);

  const refreshProducts = useCallback(async () => {
    try {
      const list = await shopApi.listProducts();
      setProducts(withLocalCatalogImages(list));
      setCatalogFallbackMessage(null);
    } catch {
      setProducts(withLocalCatalogImages(INITIAL_PRODUCTS));
      setCatalogFallbackMessage('Сервер недоступен — показан локальный каталог.');
    }
  }, []);

  const refreshShopOrders = useCallback(async () => {
    if (!user) return;
    const token = getStoredToken();
    if (!token) {
      setShopOrders([]);
      return;
    }
    try {
      if (user.isAdmin) {
        setShopOrders(await shopApi.listOrdersAdmin());
      } else {
        setShopOrders(await shopApi.listOrdersMine());
      }
    } catch {
      setShopOrders([]);
    }
  }, [user]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const list = await shopApi.listProducts();
        if (!cancelled) {
          setProducts(withLocalCatalogImages(list));
          setCatalogFallbackMessage(null);
        }
      } catch {
        if (!cancelled) {
          setProducts(withLocalCatalogImages(INITIAL_PRODUCTS));
          setCatalogFallbackMessage('Сервер недоступен — показан локальный каталог. Запустите API (порт 4000).');
        }
      } finally {
        if (!cancelled) setProductsLoaded(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const token = getStoredToken();
      if (!token) {
        setUser(null);
        setShopOrders([]);
        return;
      }
      try {
        const { user: u } = await shopApi.me();
        if (cancelled) return;
        setUser(u);
        if (u.isAdmin) {
          setShopOrders(await shopApi.listOrdersAdmin());
        } else {
          setShopOrders(await shopApi.listOrdersMine());
        }
      } catch {
        if (!cancelled) {
          setStoredToken(null);
          setUser(null);
          setShopOrders([]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart]);

  const createShopOrderOnServer = useCallback(
    async (
      payload: OrderPayload & {
        lines: Array<{ productId: string; name: string; quantity: number; unitPrice: number }>;
      },
      emailNotificationSent: boolean
    ) => {
      try {
        const res = await shopApi.createOrder({
          ...payload,
          emailNotificationSent,
        });
        await refreshProducts();
        if (user) await refreshShopOrders();
        return {
          ok: true as const,
          order: res.order,
          notificationUpdateToken: res.notificationUpdateToken,
        };
      } catch (e) {
        return { ok: false as const, message: (e as Error).message };
      }
    },
    [refreshProducts, refreshShopOrders, user]
  );

  const patchOrderEmailNotification = useCallback(
    async (orderId: string, token: string, sent: boolean) => {
      try {
        const updated = await shopApi.patchOrderNotification(orderId, token, sent);
        if (user) await refreshShopOrders();
        return updated;
      } catch {
        return null;
      }
    },
    [refreshShopOrders, user]
  );

  const patchShopOrder = useCallback(
    async (orderId: string, body: OrderClientPatch) => {
      const updated = await shopApi.patchOrder(orderId, body);
      setShopOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      await refreshProducts();
      return updated;
    },
    [refreshProducts]
  );

  const getMyOrders = useCallback((): ShopOrder[] => {
    if (!user || user.isAdmin) return [];
    return shopOrders;
  }, [shopOrders, user]);

  const deleteShopOrder = useCallback(async (id: string) => {
    try {
      await shopApi.deleteOrder(id);
      setShopOrders((prev) => prev.filter((o) => o.id !== id));
    } catch {
      /* ignore */
    }
  }, []);

  const addToCart = (product: Product, quantity: number) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id ? { ...item, quantity: item.quantity + quantity } : item
        );
      }
      return [...prev, { product, quantity }];
    });
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const updateCartQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart((prev) =>
      prev.map((item) => (item.product.id === productId ? { ...item, quantity } : item))
    );
  };

  const clearCart = () => {
    setCart([]);
  };

  const login = useCallback(async (email: string, password: string): Promise<LoginResult> => {
    const em = normalizeEmail(email);
    const pwd = password.trim();
    if (!em || !pwd) {
      return { ok: false, message: 'Введите email и пароль' };
    }
    try {
      const { token, user: u } = await shopApi.login({ email: em, password: pwd });
      setStoredToken(token);
      setUser(u);
      if (u.isAdmin) {
        setShopOrders(await shopApi.listOrdersAdmin());
      } else {
        setShopOrders(await shopApi.listOrdersMine());
      }
      return { ok: true, isAdmin: u.isAdmin };
    } catch (e) {
      return { ok: false, message: (e as Error).message };
    }
  }, []);

  const register = useCallback(async (data: RegisterData): Promise<RegisterResult> => {
    const em = normalizeEmail(data.email);
    const pwd = data.password.trim();
    const firstName = data.firstName.trim();
    const lastName = data.lastName.trim();
    const phone = data.phone.trim().replace(/\s+/g, ' ');

    if (!data.agreeTerms) {
      return { ok: false, message: 'Нужно принять условия использования' };
    }
    if (!em) {
      return { ok: false, message: 'Укажите корректный email' };
    }
    if (em === normalizeEmail('admin@shop.ru') || em === normalizeEmail(DEMO_CLIENT_EMAIL)) {
      return { ok: false, message: 'Этот email зарезервирован для демо-входа. Укажите другой адрес.' };
    }
    if (!firstName || !lastName) {
      return { ok: false, message: 'Укажите имя и фамилию' };
    }
    if (pwd.length < 8) {
      return { ok: false, message: 'Пароль не короче 8 символов' };
    }
    if (!/[A-Za-z\u0400-\u04FF]/.test(pwd) || !/[0-9]/.test(pwd)) {
      return { ok: false, message: 'Пароль должен содержать букву и цифру' };
    }
    const phoneDigits = phone.replace(/\D/g, '');
    if (phoneDigits.length < 10) {
      return { ok: false, message: 'Укажите корректный телефон (не менее 10 цифр)' };
    }

    try {
      const { token, user: u } = await shopApi.register({
        email: em,
        password: pwd,
        firstName,
        lastName,
        phone,
        newsletter: data.newsletter,
        agreeTerms: data.agreeTerms,
      });
      setStoredToken(token);
      setUser(u);
      setShopOrders(await shopApi.listOrdersMine());
      return { ok: true };
    } catch (e) {
      return { ok: false, message: (e as Error).message };
    }
  }, []);

  const updateProfile = useCallback(
    async (data: Partial<Pick<User, 'firstName' | 'lastName' | 'phone' | 'newsletter'>>) => {
      if (!user) return;
      const patch: Partial<Pick<User, 'firstName' | 'lastName' | 'phone' | 'newsletter'>> = {};
      if (data.firstName !== undefined) patch.firstName = data.firstName.trim();
      if (data.lastName !== undefined) patch.lastName = data.lastName.trim();
      if (data.phone !== undefined) patch.phone = data.phone.trim();
      if (data.newsletter !== undefined) patch.newsletter = data.newsletter;
      const { user: u } = await shopApi.patchProfile(patch);
      setUser(u);
    },
    [user]
  );

  const logout = () => {
    setStoredToken(null);
    setUser(null);
    setShopOrders([]);
  };

  const addProduct = useCallback(
    async (product: Omit<Product, 'id'>) => {
      await shopApi.createProduct(product);
      await refreshProducts();
    },
    [refreshProducts]
  );

  const updateProduct = useCallback(
    async (id: string, updates: Partial<Product>) => {
      await shopApi.updateProduct(id, updates);
      await refreshProducts();
    },
    [refreshProducts]
  );

  const deleteProduct = useCallback(
    async (id: string) => {
      await shopApi.deleteProduct(id);
      await refreshProducts();
    },
    [refreshProducts]
  );

  return (
    <AppContext.Provider
      value={{
        productsLoaded,
        catalogFallbackMessage,
        products,
        cart,
        shopOrders,
        user,
        addToCart,
        removeFromCart,
        updateCartQuantity,
        clearCart,
        login,
        register,
        updateProfile,
        logout,
        addProduct,
        updateProduct,
        deleteProduct,
        createShopOrderOnServer,
        patchOrderEmailNotification,
        patchShopOrder,
        deleteShopOrder,
        getMyOrders,
        refreshProducts,
        refreshShopOrders,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
}
