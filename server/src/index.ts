import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { PrismaClient, type User, type Order, type OrderLine, type Product } from '@prisma/client';
import {
  loginSchema,
  registerSchema,
  profilePatchSchema,
  orderCreateSchema,
  productCreateSchema,
  productPatchSchema,
  notificationPatchSchema,
  adminEmailSentPatchSchema,
  orderClientPatchSchema,
  zodErrorMessage,
} from './schemas.js';
import { randomUUID } from 'node:crypto';

const prisma = new PrismaClient();
const app = express();
const PORT = Number(process.env.PORT) || 4000;
const isProd = process.env.NODE_ENV === 'production';
const JWT_SECRET = process.env.JWT_SECRET || 'dev-only-secret-change-in-production';

if (
  isProd &&
  (!process.env.JWT_SECRET || process.env.JWT_SECRET === 'dev-only-secret-change-in-production')
) {
  console.error('В production задайте JWT_SECRET в .env.prod (openssl rand -hex 32)');
  process.exit(1);
}

app.set('trust proxy', 1);
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '12mb' }));

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function toPublicUser(u: User) {
  return {
    email: u.email,
    firstName: u.firstName,
    lastName: u.lastName,
    phone: u.phone,
    isAdmin: u.isAdmin,
    newsletter: u.newsletter,
    createdAt: u.createdAt.toISOString(),
  };
}

function toProduct(p: Product) {
  return {
    id: p.id,
    name: p.name,
    price: p.price,
    category: p.category,
    description: p.description,
    imageUrl: p.imageUrl,
    stock: p.stock,
  };
}

function toShopOrder(o: Order & { lines: OrderLine[] }) {
  return {
    id: o.id,
    createdAt: o.createdAt.toISOString(),
    customerName: o.customerName,
    customerEmail: o.customerEmail,
    phone: o.phone,
    address: o.address,
    comment: o.comment ?? undefined,
    lines: o.lines.map((l) => ({
      productId: l.productId ?? undefined,
      name: l.name,
      quantity: l.quantity,
      unitPrice: l.unitPrice,
    })),
    total: o.total,
    emailNotificationSent: o.emailNotificationSent,
    accountEmail: o.accountEmail ?? undefined,
  };
}

type JwtPayload = { sub: string; email: string; isAdmin: boolean };

function signToken(u: User) {
  const payload: JwtPayload = {
    sub: u.id,
    email: normalizeEmail(u.email),
    isAdmin: u.isAdmin,
  };
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '14d' });
}

function authOptional(req: express.Request): JwtPayload | null {
  const h = req.headers.authorization;
  if (!h?.startsWith('Bearer ')) return null;
  try {
    return jwt.verify(h.slice(7), JWT_SECRET) as JwtPayload;
  } catch {
    return null;
  }
}

function authRequired(req: express.Request, res: express.Response, next: express.NextFunction) {
  const p = authOptional(req);
  if (!p) {
    res.status(401).json({ error: 'Требуется авторизация' });
    return;
  }
  (req as express.Request & { auth: JwtPayload }).auth = p;
  next();
}

function adminRequired(req: express.Request, res: express.Response, next: express.NextFunction) {
  const p = authOptional(req);
  if (!p || !p.isAdmin) {
    res.status(403).json({ error: 'Недостаточно прав' });
    return;
  }
  (req as express.Request & { auth: JwtPayload }).auth = p;
  next();
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/products', async (_req, res) => {
  const list = await prisma.product.findMany({ orderBy: { id: 'asc' } });
  res.json(list.map(toProduct));
});

app.get('/api/products/:id', async (req, res) => {
  const p = await prisma.product.findUnique({ where: { id: req.params.id } });
  if (!p) {
    res.status(404).json({ error: 'Товар не найден' });
    return;
  }
  res.json(toProduct(p));
});

app.post('/api/auth/register', async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: zodErrorMessage(parsed.error) });
    return;
  }
  const { email, password, firstName, lastName, phone, newsletter, agreeTerms } = parsed.data;
  const em = normalizeEmail(email);
  if (em === normalizeEmail('admin@shop.ru') || em === normalizeEmail('client@shop.ru')) {
    res.status(400).json({ error: 'Этот email зарезервирован для демо-входа' });
    return;
  }
  const pwd = password.trim();
  const exists = await prisma.user.findUnique({ where: { email: em } });
  if (exists) {
    res.status(400).json({ error: 'Пользователь с таким email уже зарегистрирован' });
    return;
  }
  const user = await prisma.user.create({
    data: {
      email: em,
      passwordHash: bcrypt.hashSync(pwd, 10),
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      phone: phone.trim().replace(/\s+/g, ' '),
      isAdmin: false,
      newsletter,
      agreedTerms: agreeTerms,
    },
  });
  const token = signToken(user);
  res.status(201).json({ token, user: toPublicUser(user) });
});

app.post('/api/auth/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: zodErrorMessage(parsed.error) });
    return;
  }
  const em = normalizeEmail(parsed.data.email);
  const user = await prisma.user.findUnique({ where: { email: em } });
  if (!user || !bcrypt.compareSync(parsed.data.password.trim(), user.passwordHash)) {
    res.status(401).json({ error: 'Неверный email или пароль' });
    return;
  }
  res.json({ token: signToken(user), user: toPublicUser(user) });
});

app.get('/api/auth/me', authRequired, async (req, res) => {
  const { sub } = (req as express.Request & { auth: JwtPayload }).auth;
  const user = await prisma.user.findUnique({ where: { id: sub } });
  if (!user) {
    res.status(401).json({ error: 'Сессия недействительна' });
    return;
  }
  res.json({ user: toPublicUser(user) });
});

app.patch('/api/auth/me', authRequired, async (req, res) => {
  const parsed = profilePatchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: zodErrorMessage(parsed.error) });
    return;
  }
  const { sub } = (req as express.Request & { auth: JwtPayload }).auth;
  const data = parsed.data;
  const user = await prisma.user.update({
    where: { id: sub },
    data: {
      ...(data.firstName !== undefined ? { firstName: data.firstName.trim() } : {}),
      ...(data.lastName !== undefined ? { lastName: data.lastName.trim() } : {}),
      ...(data.phone !== undefined ? { phone: data.phone.trim() } : {}),
      ...(data.newsletter !== undefined ? { newsletter: data.newsletter } : {}),
    },
  });
  res.json({ user: toPublicUser(user) });
});

app.post('/api/products', adminRequired, async (req, res) => {
  const parsed = productCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: zodErrorMessage(parsed.error) });
    return;
  }
  const id = randomUUID();
  const p = await prisma.product.create({ data: { id, ...parsed.data } });
  res.status(201).json(toProduct(p));
});

app.patch('/api/products/:id', adminRequired, async (req, res) => {
  const parsed = productPatchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: zodErrorMessage(parsed.error) });
    return;
  }
  try {
    const p = await prisma.product.update({
      where: { id: req.params.id },
      data: parsed.data,
    });
    res.json(toProduct(p));
  } catch {
    res.status(404).json({ error: 'Товар не найден' });
  }
});

app.delete('/api/products/:id', adminRequired, async (req, res) => {
  try {
    await prisma.product.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch {
    res.status(404).json({ error: 'Товар не найден' });
  }
});

app.get('/api/orders', adminRequired, async (_req, res) => {
  const list = await prisma.order.findMany({
    orderBy: { createdAt: 'desc' },
    take: 200,
    include: { lines: true },
  });
  res.json(list.map(toShopOrder));
});

app.get('/api/orders/my', authRequired, async (req, res) => {
  const { email } = (req as express.Request & { auth: JwtPayload }).auth;
  const list = await prisma.order.findMany({
    where: {
      OR: [{ accountEmail: email }, { customerEmail: email }],
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
    include: { lines: true },
  });
  res.json(list.map(toShopOrder));
});

app.post('/api/orders', async (req, res) => {
  const parsed = orderCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: zodErrorMessage(parsed.error) });
    return;
  }
  const body = parsed.data;
  const auth = authOptional(req);
  const accountEmail =
    auth && !auth.isAdmin ? normalizeEmail(auth.email) : undefined;

  try {
    const result = await prisma.$transaction(async (tx) => {
      let computed = 0;
      const lineRows: { productId: string; name: string; quantity: number; unitPrice: number }[] = [];

      for (const line of body.lines) {
        const p = await tx.product.findUnique({ where: { id: line.productId } });
        if (!p) {
          throw new Error('UNKNOWN_PRODUCT');
        }
        if (p.price !== line.unitPrice) {
          throw new Error('PRICE_MISMATCH');
        }
        if (p.stock < line.quantity) {
          throw new Error('OUT_OF_STOCK');
        }
        computed += line.quantity * p.price;
        lineRows.push({
          productId: p.id,
          name: p.name,
          quantity: line.quantity,
          unitPrice: p.price,
        });
      }

      if (computed !== body.total) {
        throw new Error('TOTAL_MISMATCH');
      }

      const notifyToken = randomUUID();
      const order = await tx.order.create({
        data: {
          customerName: body.customerName.trim(),
          customerEmail: normalizeEmail(body.customerEmail),
          phone: body.phone.trim(),
          address: body.address.trim(),
          comment: body.comment?.trim() || null,
          total: computed,
          emailNotificationSent: Boolean(body.emailNotificationSent),
          accountEmail: accountEmail ?? null,
          clientUpdateToken: notifyToken,
          lines: {
            create: lineRows.map((l) => ({
              productId: l.productId,
              name: l.name,
              quantity: l.quantity,
              unitPrice: l.unitPrice,
            })),
          },
        },
        include: { lines: true },
      });

      for (const l of lineRows) {
        await tx.product.update({
          where: { id: l.productId },
          data: { stock: { decrement: l.quantity } },
        });
      }

      return order;
    });

    res.status(201).json({
      order: toShopOrder(result),
      notificationUpdateToken: result.clientUpdateToken,
    });
  } catch (e) {
    const msg = (e as Error).message;
    if (msg === 'UNKNOWN_PRODUCT') {
      res.status(400).json({ error: 'Товар в заказе не найден' });
      return;
    }
    if (msg === 'PRICE_MISMATCH' || msg === 'TOTAL_MISMATCH') {
      res.status(400).json({ error: 'Состав заказа устарел — обновите страницу' });
      return;
    }
    if (msg === 'OUT_OF_STOCK') {
      res.status(409).json({ error: 'Недостаточно товара на складе' });
      return;
    }
    throw e;
  }
});

app.patch('/api/orders/:id', authRequired, async (req, res) => {
  const parsed = orderClientPatchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: zodErrorMessage(parsed.error) });
    return;
  }
  const auth = (req as express.Request & { auth: JwtPayload }).auth;
  const em = normalizeEmail(auth.email);

  try {
    const result = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: req.params.id },
        include: { lines: true },
      });
      if (!order) {
        const e = new Error('NOT_FOUND');
        throw e;
      }
      const owner =
        auth.isAdmin ||
        (order.accountEmail && normalizeEmail(order.accountEmail) === em) ||
        normalizeEmail(order.customerEmail) === em;
      if (!owner) {
        throw new Error('FORBIDDEN');
      }

      const patch = parsed.data;
      let total = order.total;

      if (patch.lines) {
        for (const ol of order.lines) {
          if (ol.productId) {
            await tx.product.update({
              where: { id: ol.productId },
              data: { stock: { increment: ol.quantity } },
            });
          }
        }

        let computed = 0;
        const rows: { productId: string | null; name: string; quantity: number; unitPrice: number }[] = [];

        for (const l of patch.lines) {
          const pidRaw = l.productId;
          const pid = typeof pidRaw === 'string' && pidRaw.length > 0 ? pidRaw : null;
          if (pid) {
            const p = await tx.product.findUnique({ where: { id: pid } });
            if (!p) {
              throw new Error('UNKNOWN_PRODUCT');
            }
            if (p.price !== l.unitPrice) {
              throw new Error('PRICE_MISMATCH');
            }
            if (p.stock < l.quantity) {
              throw new Error('OUT_OF_STOCK');
            }
            computed += l.quantity * p.price;
            rows.push({
              productId: pid,
              name: l.name.trim(),
              quantity: l.quantity,
              unitPrice: p.price,
            });
          } else {
            computed += l.quantity * l.unitPrice;
            rows.push({
              productId: null,
              name: l.name.trim(),
              quantity: l.quantity,
              unitPrice: l.unitPrice,
            });
          }
        }

        await tx.orderLine.deleteMany({ where: { orderId: order.id } });

        for (const r of rows) {
          await tx.orderLine.create({
            data: {
              orderId: order.id,
              productId: r.productId,
              name: r.name,
              quantity: r.quantity,
              unitPrice: r.unitPrice,
            },
          });
          if (r.productId) {
            await tx.product.update({
              where: { id: r.productId },
              data: { stock: { decrement: r.quantity } },
            });
          }
        }

        total = computed;
      }

      const commentVal =
        patch.comment === undefined
          ? undefined
          : patch.comment === null || patch.comment === ''
            ? null
            : patch.comment.trim();

      return tx.order.update({
        where: { id: order.id },
        data: {
          ...(patch.customerName !== undefined && { customerName: patch.customerName.trim() }),
          ...(patch.customerEmail !== undefined && { customerEmail: normalizeEmail(patch.customerEmail) }),
          ...(patch.phone !== undefined && { phone: patch.phone.trim() }),
          ...(patch.address !== undefined && { address: patch.address.trim() }),
          ...(commentVal !== undefined && { comment: commentVal }),
          ...(patch.lines !== undefined && { total }),
        },
        include: { lines: true },
      });
    });

    res.json(toShopOrder(result));
  } catch (e) {
    const msg = (e as Error).message;
    if (msg === 'NOT_FOUND') {
      res.status(404).json({ error: 'Заказ не найден' });
      return;
    }
    if (msg === 'FORBIDDEN') {
      res.status(403).json({ error: 'Недостаточно прав' });
      return;
    }
    if (msg === 'UNKNOWN_PRODUCT') {
      res.status(400).json({ error: 'Товар в заказе не найден' });
      return;
    }
    if (msg === 'PRICE_MISMATCH') {
      res.status(400).json({ error: 'Цена не совпадает с каталогом — обновите страницу' });
      return;
    }
    if (msg === 'OUT_OF_STOCK') {
      res.status(409).json({ error: 'Недостаточно товара на складе' });
      return;
    }
    throw e;
  }
});

app.patch('/api/orders/:id/notification', async (req, res) => {
  const parsed = notificationPatchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: zodErrorMessage(parsed.error) });
    return;
  }
  const row = await prisma.order.findUnique({ where: { id: req.params.id } });
  if (!row || row.clientUpdateToken !== parsed.data.token) {
    res.status(403).json({ error: 'Недопустимый запрос' });
    return;
  }
  const o = await prisma.order.update({
    where: { id: row.id },
    data: {
      emailNotificationSent: parsed.data.emailNotificationSent,
      clientUpdateToken: null,
    },
    include: { lines: true },
  });
  res.json(toShopOrder(o));
});

app.patch('/api/orders/:id/email-sent', adminRequired, async (req, res) => {
  const sent = adminEmailSentPatchSchema.safeParse(req.body);
  if (!sent.success) {
    res.status(400).json({ error: zodErrorMessage(sent.error) });
    return;
  }
  try {
    const o = await prisma.order.update({
      where: { id: req.params.id },
      data: { emailNotificationSent: sent.data.emailNotificationSent },
      include: { lines: true },
    });
    res.json(toShopOrder(o));
  } catch {
    res.status(404).json({ error: 'Заказ не найден' });
  }
});

app.delete('/api/orders/:id', adminRequired, async (req, res) => {
  try {
    await prisma.order.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch {
    res.status(404).json({ error: 'Заказ не найден' });
  }
});

app.use(
  (
    err: Error,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    console.error(err);
    res.status(500).json({ error: 'Внутренняя ошибка сервера' });
  }
);

app.listen(PORT, () => {
  console.log(`API http://localhost:${PORT}`);
});
