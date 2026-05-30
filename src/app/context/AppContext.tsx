import { createContext, useContext, useState, ReactNode, useEffect, useCallback } from 'react';
import type { OrderPayload } from '../../lib/orderEmail';
import type { Product, CartItem, User, RegisterData, ShopOrder, OrderClientPatch } from '../../types/shop';
import { shopApi, setStoredToken, getStoredToken } from '../../lib/api';
import { INITIAL_PRODUCTS, withLocalCatalogImages } from '../../data/catalog';
import { isStaticHost } from '../../lib/staticShop';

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
      setCatalogFallbackMessage(
        isStaticHost()
          ? null
          : 'Сервер недоступен — показан локальный каталог.'
      );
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
          setCatalogFallbackMessage(
            isStaticHost() ? 'Демо на GitHub Pages — каталог и заказы сохраняются в браузере.' : null
          );
        }
      } catch {
        if (!cancelled) {
          setProducts(withLocalCatalogImages(INITIAL_PRODUCTS));
          setCatalogFallbackMessage(
            isStaticHost()
              ? 'Демо на GitHub Pages — каталог и заказы сохраняются в браузере.'
              : 'Сервер недоступен — показан локальный каталог. Запустите API (порт 4000).'
          );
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
