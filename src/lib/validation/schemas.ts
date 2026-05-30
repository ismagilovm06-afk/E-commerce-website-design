import { z } from 'zod';

const phoneDigitsOk = (s: string) => s.replace(/\D/g, '').length >= 10;

export const FIELD_MAX = {
  email: 254,
  password: 35,
  firstName: 25,
  lastName: 25,
  phone: 16,
} as const;

export const loginFormSchema = z.object({
  email: z.string().trim().email('Некорректный email').max(FIELD_MAX.email, `Email не длиннее ${FIELD_MAX.email} символов`),
  password: z.string().min(1, 'Введите пароль').max(FIELD_MAX.password, `Пароль не длиннее ${FIELD_MAX.password} символов`),
});

export const registerStep1Schema = z.object({
  firstName: z.string().trim().min(1, 'Укажите имя').max(FIELD_MAX.firstName, `Имя не длиннее ${FIELD_MAX.firstName} символов`),
  lastName: z.string().trim().min(1, 'Укажите фамилию').max(FIELD_MAX.lastName, `Фамилия не длиннее ${FIELD_MAX.lastName} символов`),
  email: z.string().trim().email('Некорректный email').max(FIELD_MAX.email, `Email не длиннее ${FIELD_MAX.email} символов`),
  phone: z
    .string()
    .trim()
    .min(1, 'Укажите телефон')
    .max(FIELD_MAX.phone, `Телефон не длиннее ${FIELD_MAX.phone} символов`)
    .refine(phoneDigitsOk, 'Телефон: не менее 10 цифр'),
});

export const registerStep2Schema = z.object({
  password: z
    .string()
    .min(8, 'Пароль не короче 8 символов')
    .max(FIELD_MAX.password, `Пароль не длиннее ${FIELD_MAX.password} символов`)
    .refine((p) => /[A-Za-z\u0400-\u04FF]/.test(p) && /[0-9]/.test(p), {
      message: 'Пароль должен содержать букву и цифру',
    }),
  confirmPassword: z
    .string()
    .min(1, 'Повторите пароль')
    .max(FIELD_MAX.password, `Пароль не длиннее ${FIELD_MAX.password} символов`),
  agreeTerms: z.boolean().refine((v) => v === true, {
    message: 'Нужно принять условия использования',
  }),
}).refine((d) => d.password === d.confirmPassword, {
  message: 'Пароли не совпадают',
  path: ['confirmPassword'],
});

/** Полная проверка перед отправкой на API (шаг 1 + шаг 2 + рассылка) */
export const registerClientSchema = registerStep1Schema
  .merge(registerStep2Schema)
  .extend({
    newsletter: z.boolean(),
  });

export const checkoutFormSchema = z.object({
  name: z.string().trim().min(2, 'Укажите имя (не менее 2 символов)').max(51, 'Имя и фамилия не длиннее 51 символа'),
  email: z.string().trim().email('Некорректный email').max(FIELD_MAX.email, `Email не длиннее ${FIELD_MAX.email} символов`),
  phone: z
    .string()
    .trim()
    .min(1, 'Укажите телефон')
    .max(FIELD_MAX.phone, `Телефон не длиннее ${FIELD_MAX.phone} символов`)
    .refine(phoneDigitsOk, 'Телефон: не менее 10 цифр'),
  address: z.string().trim().min(5, 'Укажите адрес (не менее 5 символов)').max(500),
  comment: z.string().trim().max(2000, 'Комментарий слишком длинный').optional(),
});

export const profileFormSchema = z.object({
  firstName: z.string().trim().min(1, 'Укажите имя').max(FIELD_MAX.firstName, `Имя не длиннее ${FIELD_MAX.firstName} символов`),
  lastName: z.string().trim().min(1, 'Укажите фамилию').max(FIELD_MAX.lastName, `Фамилия не длиннее ${FIELD_MAX.lastName} символов`),
  phone: z
    .string()
    .trim()
    .min(1, 'Укажите телефон')
    .max(FIELD_MAX.phone, `Телефон не длиннее ${FIELD_MAX.phone} символов`)
    .refine(phoneDigitsOk, 'Телефон: не менее 10 цифр'),
  newsletter: z.boolean(),
});

export const adminProductFormSchema = z.object({
  name: z.string().trim().min(1, 'Укажите название').max(300),
  price: z.number().int().min(0, 'Цена не может быть отрицательной').max(100_000_000),
  category: z.string().trim().min(1, 'Укажите категорию').max(100),
  description: z.string().trim().min(1, 'Укажите описание').max(8000),
  imageUrl: z.string().min(1, 'Нужно изображение или URL').max(2_500_000),
  stock: z.number().int().min(0, 'Остаток не может быть отрицательным').max(1_000_000),
});
