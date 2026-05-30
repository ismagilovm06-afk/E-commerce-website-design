import type {
  Product,
  ShopOrder,
  User,
  CreateOrderBody,
  CreateOrderResponse,
  OrderClientPatch,
} from '../types/shop';
import { isStaticHost, staticShop } from './staticShop';

const API_BASE = import.meta.env.VITE_API_URL ?? '';

export const AUTH_TOKEN_KEY = 'tm_auth_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(AUTH_TOKEN_KEY);
}

export function setStoredToken(token: string | null) {
  if (token) localStorage.setItem(AUTH_TOKEN_KEY, token);
  else localStorage.removeItem(AUTH_TOKEN_KEY);
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (
    init.body &&
    !(init.body instanceof FormData) &&
    !headers.has('Content-Type')
  ) {
    headers.set('Content-Type', 'application/json');
  }
  const token = getStoredToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const res = await fetch(`${API_BASE}${path}`, { ...init, headers });
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  if (!res.ok) {
    let msg = res.statusText || 'Ошибка запроса';
    try {
      const err = JSON.parse(text) as { error?: string };
      if (err?.error) msg = err.error;
    } catch {
      /* use msg */
    }
    throw new Error(msg);
  }
  return (text ? JSON.parse(text) : null) as T;
}

export const shopApi = {
  health: () => (isStaticHost() ? staticShop.health() : request<{ ok: boolean }>('/api/health')),

  listProducts: () =>
    isStaticHost() ? staticShop.listProducts() : request<Product[]>('/api/products'),

  register: (body: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phone: string;
    newsletter: boolean;
    agreeTerms: boolean;
  }) =>
    isStaticHost()
      ? staticShop.register(body)
      : request<{ token: string; user: User }>('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify(body),
        }),

  login: (body: { email: string; password: string }) =>
    isStaticHost()
      ? staticShop.login(body)
      : request<{ token: string; user: User }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify(body),
        }),

  me: () => (isStaticHost() ? staticShop.me() : request<{ user: User }>('/api/auth/me')),

  patchProfile: (body: Partial<Pick<User, 'firstName' | 'lastName' | 'phone' | 'newsletter'>>) =>
    isStaticHost()
      ? staticShop.patchProfile(body)
      : request<{ user: User }>('/api/auth/me', { method: 'PATCH', body: JSON.stringify(body) }),

  createOrder: (body: CreateOrderBody) =>
    isStaticHost()
      ? staticShop.createOrder(body)
      : request<CreateOrderResponse>('/api/orders', { method: 'POST', body: JSON.stringify(body) }),

  patchOrderNotification: (orderId: string, token: string, emailNotificationSent: boolean) =>
    isStaticHost()
      ? staticShop.patchOrderNotification(orderId, token, emailNotificationSent)
      : request<ShopOrder>(`/api/orders/${encodeURIComponent(orderId)}/notification`, {
          method: 'PATCH',
          body: JSON.stringify({ token, emailNotificationSent }),
        }),

  patchOrder: (orderId: string, body: OrderClientPatch) =>
    isStaticHost()
      ? staticShop.patchOrder(orderId, body)
      : request<ShopOrder>(`/api/orders/${encodeURIComponent(orderId)}`, {
          method: 'PATCH',
          body: JSON.stringify(body),
        }),

  listOrdersAdmin: () =>
    isStaticHost() ? staticShop.listOrdersAdmin() : request<ShopOrder[]>('/api/orders'),

  listOrdersMine: () =>
    isStaticHost() ? staticShop.listOrdersMine() : request<ShopOrder[]>('/api/orders/my'),

  createProduct: (body: Omit<Product, 'id'>) =>
    isStaticHost()
      ? staticShop.createProduct(body)
      : request<Product>('/api/products', { method: 'POST', body: JSON.stringify(body) }),

  updateProduct: (id: string, body: Partial<Omit<Product, 'id'>>) =>
    isStaticHost()
      ? staticShop.updateProduct(id, body)
      : request<Product>(`/api/products/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          body: JSON.stringify(body),
        }),

  deleteProduct: (id: string) =>
    isStaticHost()
      ? staticShop.deleteProduct(id)
      : request<void>(`/api/products/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  deleteOrder: (id: string) =>
    isStaticHost()
      ? staticShop.deleteOrder(id)
      : request<void>(`/api/orders/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};
