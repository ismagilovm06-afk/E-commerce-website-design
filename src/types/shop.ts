import type { OrderPayload, OrderLine } from '../lib/orderEmail';

export interface Product {
  id: string;
  name: string;
  price: number;
  category: string;
  description: string;
  imageUrl: string;
  stock: number;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface User {
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  isAdmin: boolean;
  newsletter: boolean;
  createdAt: string;
}

export interface RegisterData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone: string;
  newsletter: boolean;
  agreeTerms: boolean;
}

export interface ShopOrderLine {
  /** Привязка к каталогу; если нет — строка заказа без списания со склада при правках */
  productId?: string | null;
  name: string;
  quantity: number;
  unitPrice: number;
}

/** Тело PATCH /api/orders/:id для правок клиентом */
export type OrderClientPatch = {
  customerName?: string;
  customerEmail?: string;
  phone?: string;
  address?: string;
  comment?: string | null;
  lines?: Array<{
    productId?: string | null;
    name: string;
    quantity: number;
    unitPrice: number;
  }>;
};

export interface ShopOrder {
  id: string;
  createdAt: string;
  customerName: string;
  customerEmail: string;
  phone: string;
  address: string;
  comment?: string;
  lines: ShopOrderLine[];
  total: number;
  emailNotificationSent: boolean;
  accountEmail?: string;
}

export type OrderLineWithProduct = OrderLine & { productId: string };

export type CreateOrderBody = Omit<OrderPayload, 'lines'> & {
  lines: OrderLineWithProduct[];
  emailNotificationSent?: boolean;
};

export type CreateOrderResponse = {
  order: ShopOrder;
  notificationUpdateToken: string | null;
};
