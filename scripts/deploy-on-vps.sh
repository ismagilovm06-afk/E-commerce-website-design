#!/usr/bin/env bash
# Развёртывание «ТМ-сервис» на VPS (Ubuntu/Debian).
# Запуск на сервере из каталога проекта: bash scripts/deploy-on-vps.sh

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if [[ ! -f .env.prod ]]; then
  echo "Создайте .env.prod из .env.prod.example и укажите DOMAIN, ACME_EMAIL, JWT_SECRET."
  cp -n .env.prod.example .env.prod 2>/dev/null || true
  echo "Файл .env.prod.example скопирован в .env.prod — отредактируйте его и запустите скрипт снова."
  exit 1
fi

# shellcheck disable=SC1091
source .env.prod

if [[ -z "${DOMAIN:-}" || "${DOMAIN}" == "ваш-домен.ru" ]]; then
  echo "Укажите реальный DOMAIN в .env.prod"
  exit 1
fi

bash "$ROOT/scripts/validate-prod-env.sh" .env.prod

echo "Сборка и запуск для домена: $DOMAIN"
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build

echo ""
echo "Готово. Откройте: https://$DOMAIN"
echo "Первый запуск HTTPS может занять 1–2 минуты (сертификат Let's Encrypt)."
