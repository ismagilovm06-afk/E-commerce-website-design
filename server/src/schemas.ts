import { z } from 'zod';

/** Первое сообщение об ошибке Zod для ответа API */
export function zodErrorMessage(err: z.ZodError): string {
  const m = err.issues[0]?.message;
  return typeof m === 'string' && m.length > 0 ? m : 'Некорректные данные';
}

const phoneDigitsOk = (s: string) => s.replace(/\D/g, '').length >= 10;

export const FIELD_MAX = {
  email: 254,
  password: 35,
  firstName: 25,
  lastName: 25,
  phone: 16,
} as const;

export const loginSchema = z.object({
  email: z.string().email('Некорректный email').max(FIELD_MAX.email, `Email не длиннее ${FIELD_MAX.email} символов`),
  password: z.string().min(1, 'Введите пароль').max(FIELD_MAX.password, `Пароль не длиннее ${FIELD_MAX.password} символов`),
});

export const registerSchema = z.object({
  email: z.string().email('Некорректный email').max(FIELD_MAX.email, `Email не длиннее ${FIELD_MAX.email} символов`),
  password: z
    .string()
    .min(8, 'Пароль не короче 8 символов')
    .max(FIELD_MAX.password, `Пароль не длиннее ${FIELD_MAX.password} символов`)
    .refine((p) => /[A-Za-z\u0400-\u04FF]/.test(p) && /[0-9]/.test(p), {
      message: 'Пароль должен содержать букву и цифру',
    }),
  firstName: z.string().trim().min(1, 'Укажите имя').max(FIELD_MAX.firstName, `Имя не длиннее ${FIELD_MAX.firstName} символов`),
  lastName: z.string().trim().min(1, 'Укажите фамилию').max(FIELD_MAX.lastName, `Фамилия не длиннее ${FIELD_MAX.lastName} символов`),
  phone: z
    .string()
    .trim()
    .min(1, 'Укажите телефон')
    .max(FIELD_MAX.phone, `Телефон не длиннее ${FIELD_MAX.phone} символов`)
    .refine(phoneDigitsOk, 'Телефон: не менее 10 цифр'),
  newsletter: z.boolean(),
  agreeTerms: z.boolean().refine((v) => v === true, {
    message: 'Нужно принять условия использования',
  }),
});

export const profilePatchSchema = z
  .object({
    firstName: z
      .string()
      .trim()
      .min(1, 'Имя не может быть пустым')
      .max(FIELD_MAX.firstName, `Имя не длиннее ${FIELD_MAX.firstName} символов`)
      .optional(),
    lastName: z
      .string()
      .trim()
      .min(1, 'Фамилия не может быть пустой')
      .max(FIELD_MAX.lastName, `Фамилия не длиннее ${FIELD_MAX.lastName} символов`)
      .optional(),
    phone: z
      .string()
      .trim()
      .max(FIELD_MAX.phone, `Телефон не длиннее ${FIELD_MAX.phone} символов`)
      .optional()
      .refine((p) => p === undefined || phoneDigitsOk(p), {
        message: 'Телефон: не менее 10 цифр',
      }),
    newsletter: z.boolean().optional(),
  })
  .strict();

export const orderLineSchema = z.object({
  productId: z.string().min(1, 'Не указан товар'),
  name: z.string().min(1).max(500),
  quantity: z.number().int().positive('Количество должно быть больше 0').max(9999),
  unitPrice: z.number().int().nonnegative().max(100_000_000),
});

export const orderCreateSchema = z.object({
  customerName: z.string().trim().min(2, 'Укажите имя (не менее 2 символов)').max(51, 'Имя и фамилия не длиннее 51 символа'),
  customerEmail: z.string().trim().email('Некорректный email').max(FIELD_MAX.email, `Email не длиннее ${FIELD_MAX.email} символов`),
  phone: z
    .string()
    .trim()
    .min(1, 'Укажите телефон')
    .max(FIELD_MAX.phone, `Телефон не длиннее ${FIELD_MAX.phone} символов`)
    .refine(phoneDigitsOk, 'Телефон: не менее 10 цифр'),
  address: z.string().trim().min(5, 'Укажите адрес доставки (не менее 5 символов)').max(500),
  comment: z.string().trim().max(2000, 'Комментарий слишком длинный').optional().nullable(),
  lines: z.array(orderLineSchema).min(1, 'Добавьте хотя бы одну позицию'),
  total: z.number().int().nonnegative().max(1_000_000_000),
  emailNotificationSent: z.boolean().optional(),
});

export const productCreateSchema = z.object({
  name: z.string().trim().min(1, 'Укажите название').max(300),
  price: z.number().int().min(0, 'Цена не может быть отрицательной').max(100_000_000),
  category: z.string().trim().min(1, 'Укажите категорию').max(100),
  description: z.string().trim().min(1, 'Укажите описание').max(8000),
  imageUrl: z.string().min(1, 'Нужно изображение или URL').max(2_500_000),
  stock: z.number().int().min(0, 'Остаток не может быть отрицательным').max(1_000_000),
});

export const productPatchSchema = productCreateSchema.partial();

export const notificationPatchSchema = z.object({
  token: z.string().min(10, 'Некорректный токен'),
  emailNotificationSent: z.boolean(),
});

export const adminEmailSentPatchSchema = z.object({
  emailNotificationSent: z.boolean(),
});

/** Позиция заказа при правке клиентом: productId опционален — без привязки к каталогу (ручная строка). */
export const orderLineClientUpdateSchema = z.object({
  productId: z.string().trim().min(1).max(64).optional().nullable(),
  name: z.string().trim().min(1, 'Укажите название').max(500),
  quantity: z.number().int().positive('Количество должно быть больше 0').max(9999),
  unitPrice: z.number().int().nonnegative().max(100_000_000),
});

/** Частичное обновление заказа владельцем (или админом). */
export const orderClientPatchSchema = z
  .object({
    customerName: z.string().trim().min(2, 'Укажите имя (не менее 2 символов)').max(51, 'Имя и фамилия не длиннее 51 символа').optional(),
    customerEmail: z.string().trim().email('Некорректный email').max(FIELD_MAX.email, `Email не длиннее ${FIELD_MAX.email} символов`).optional(),
    phone: z
      .string()
      .trim()
      .min(1, 'Укажите телефон')
      .max(FIELD_MAX.phone, `Телефон не длиннее ${FIELD_MAX.phone} символов`)
      .refine(phoneDigitsOk, 'Телефон: не менее 10 цифр')
      .optional(),
    address: z.string().trim().min(5, 'Адрес не короче 5 символов').max(500).optional(),
    comment: z.string().trim().max(2000, 'Комментарий слишком длинный').nullable().optional(),
    lines: z.array(orderLineClientUpdateSchema).min(1, 'Добавьте хотя бы одну позицию').optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, { message: 'Нет данных для обновления' });
