const WEB3FORMS_URL = 'https://api.web3forms.com/submit';

export type OrderLine = {
  /** Для сохранения заказа на сервере */
  productId?: string;
  name: string;
  quantity: number;
  unitPrice: number;
};

export type OrderPayload = {
  customerName: string;
  customerEmail: string;
  phone: string;
  address: string;
  comment?: string;
  lines: OrderLine[];
  total: number;
};

function buildMessage(p: OrderPayload): string {
  const lines = p.lines
    .map(
      (l) =>
        `• ${l.name}\n  ${l.quantity} × ${l.unitPrice.toLocaleString('ru-RU')} ₽ = ${(l.quantity * l.unitPrice).toLocaleString('ru-RU')} ₽`
    )
    .join('\n\n');

  return [
    'Новый заказ — интернет-магазин ТМ-сервис',
    '══════════════════════════════════════',
    '',
    `Клиент: ${p.customerName}`,
    `Email: ${p.customerEmail}`,
    `Телефон: ${p.phone}`,
    `Адрес доставки: ${p.address}`,
    p.comment ? `Комментарий: ${p.comment}` : '',
    '',
    'Состав заказа:',
    '────────────────',
    lines,
    '',
    `ИТОГО: ${p.total.toLocaleString('ru-RU')} ₽`,
    '',
    `Время заявки: ${new Date().toLocaleString('ru-RU', { dateStyle: 'long', timeStyle: 'short' })}`,
  ]
    .filter(Boolean)
    .join('\n');
}

/**
 * Отправка заказа на email, привязанный к ключу Web3Forms (https://web3forms.com).
 * Ключ задаётся в .env: VITE_WEB3FORMS_ACCESS_KEY
 */
export async function sendOrderToEmail(
  accessKey: string,
  payload: OrderPayload
): Promise<{ ok: true } | { ok: false; message: string }> {
  const key = accessKey.trim();
  if (!key) {
    return { ok: false, message: 'Ключ Web3Forms не настроен' };
  }

  const message = buildMessage(payload);
  const email = payload.customerEmail.trim() || 'noreply@web3forms.com';

  try {
    const res = await fetch(WEB3FORMS_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        access_key: key,
        subject: `Заказ ТМ-сервис — ${payload.total.toLocaleString('ru-RU')} ₽ — ${payload.customerName}`,
        from_name: 'Корзина ТМ-сервис',
        name: payload.customerName,
        email,
        phone: payload.phone,
        message,
      }),
    });

    const data = (await res.json()) as { success?: boolean; message?: string };

    if (data.success) {
      return { ok: true };
    }
    return {
      ok: false,
      message: typeof data.message === 'string' ? data.message : 'Сервис отклонил запрос',
    };
  } catch (e) {
    return { ok: false, message: (e as Error).message || 'Сеть недоступна' };
  }
}

export function buildMailtoOrderUrl(toEmail: string, payload: OrderPayload): string {
  const subject = encodeURIComponent(`Заказ ТМ-сервис — ${payload.total.toLocaleString('ru-RU')} ₽`);
  const body = encodeURIComponent(buildMessage(payload));
  return `mailto:${encodeURIComponent(toEmail)}?subject=${subject}&body=${body}`;
}
