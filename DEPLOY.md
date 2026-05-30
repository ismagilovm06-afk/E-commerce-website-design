# Публикация интернет-магазина «ТМ-сервис» в интернет (свой домен)

Сайт подготовлен к развёртыванию через **Docker**: фронтенд (React + Nginx), API (Node.js + SQLite), **HTTPS** (Caddy + Let's Encrypt), редирект `www` → основной домен.

## Быстрый старт

| Шаг | Действие |
|-----|----------|
| 1 | Купить домен и VPS, открыть порты **80** и **443** |
| 2 | DNS: **A** `@` и **www** → IP сервера |
| 3 | На Mac: `bash scripts/prepare-publish.sh` → архив `tm-shop-deploy.tar.gz` |
| 4 | На сервере: распаковать, `cp .env.prod.example .env.prod`, заполнить переменные |
| 5 | `bash scripts/deploy-on-vps.sh` → **https://ваш-домен.ru** |

После первого запуска смените пароль демо-админа (`admin@shop.ru` / `admin123`) в личном кабинете или создайте нового администратора.

## Что нужно заранее

1. **Домен** (например `tm-servis.ru`) — у регистратора: REG.RU, Timeweb, Namecheap и т.д.
2. **VPS-сервер** с публичным IP (Linux, от 1 ГБ RAM, 10 ГБ диска):
   - Timeweb Cloud, Selectel, REG.RU VPS, DigitalOcean, Hetzner и др.
3. Открытые порты на сервере: **80** и **443** (в файрволе и панели хостинга).

## Шаг 1. DNS

В панели регистратора домена создайте **A-запись**:

| Тип | Имя | Значение |
|-----|-----|----------|
| A | @ | IP вашего VPS |
| A | www | IP вашего VPS (для редиректа www → основной домен) |

Подождите 5–30 минут, пока DNS обновится.

Проверка переменных перед запуском:

```bash
bash scripts/validate-prod-env.sh .env.prod
```

## Шаг 2. Установка Docker на сервере (Ubuntu)

```bash
sudo apt update
sudo apt install -y git docker.io docker-compose-v2
sudo systemctl enable docker
sudo usermod -aG docker $USER
# Перелогиньтесь по SSH, чтобы группа docker применилась
```

## Шаг 3. Загрузка проекта на сервер

**Вариант А — Git:**

```bash
git clone <URL-вашего-репозитория> tm-shop
cd tm-shop
```

**Вариант Б — архив с вашего Mac:**

```bash
cd "/Users/mac/Desktop/E-commerce website design"
bash scripts/prepare-publish.sh
scp tm-shop-deploy.tar.gz user@IP_СЕРВЕРА:~/
```

На сервере:

```bash
mkdir -p tm-shop && tar xzf tm-shop-deploy.tar.gz -C tm-shop
cd tm-shop
```

## Шаг 4. Настройка окружения

```bash
cp .env.prod.example .env.prod
nano .env.prod
```

Заполните:

```env
DOMAIN=ваш-реальный-домен.ru
ACME_EMAIL=admin@ваш-реальный-домен.ru
JWT_SECRET=<случайная строка, см. ниже>
```

Сгенерировать `JWT_SECRET`:

```bash
openssl rand -hex 32
```

## Шаг 5. Запуск

```bash
bash scripts/deploy-on-vps.sh
```

или вручную:

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build
```

Сайт будет доступен по адресу: **https://ваш-домен.ru**

## Проверка на Mac (без домена, только локально)

```bash
docker compose up -d --build
```

Откройте: http://localhost:8080

## Обновление после изменений в коде

```bash
git pull   # или загрузите новый архив
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build
```

## Частые проблемы

| Проблема | Решение |
|----------|---------|
| HTTPS не открывается | Проверьте A-запись DNS и порты 80/443 |
| «Certificate» ошибка | Подождите 2 мин; домен должен указывать на этот сервер |
| Пустой каталог | Пересоберите: `docker compose ... up -d --build` |
| API 502 | `docker compose -f docker-compose.prod.yml logs api` |

## GitHub Pages (бесплатный хостинг)

Репозиторий: [ismagilovm06-afk/E-commerce-website-design](https://github.com/ismagilovm06-afk/E-commerce-website-design)  
Сайт: **https://ismagilovm06-afk.github.io/E-commerce-website-design/**

1. В GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. Запушьте изменения в ветку `main` — сработает workflow `.github/workflows/deploy-pages.yml`.
3. Локальная сборка: `npm run build:pages`.

На GitHub Pages **нет Node.js API** — включён демо-режим: каталог, вход, заказы и админка работают через **localStorage** в браузере.

Демо-вход:
- Админ: `admin@shop.ru` / `admin123`
- Клиент: `client@shop.ru` / `client2026`

## Важно

Публикацию на **свой домен** с полноценным API — через VPS и Docker (разделы выше).  
GitHub Pages подходит для демонстрации дипломного проекта без сервера.
