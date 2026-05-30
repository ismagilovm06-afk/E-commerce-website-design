#!/usr/bin/env bash
# Подготовка архива проекта для загрузки на VPS (запуск на Mac/локально).
# Использование: bash scripts/prepare-publish.sh

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

ARCHIVE="tm-shop-deploy.tar.gz"

echo "=== Подготовка к публикации «ТМ-сервис» ==="
echo ""

if [[ ! -f .env.prod ]]; then
  echo "1. Создайте .env.prod на сервере (или локально для проверки):"
  echo "   cp .env.prod.example .env.prod"
  echo "   nano .env.prod   # DOMAIN, ACME_EMAIL, JWT_SECRET"
else
  echo "1. Проверка .env.prod:"
  bash scripts/validate-prod-env.sh .env.prod || true
fi

echo ""
echo "2. Сборка Docker-образов (проверка, что проект собирается)..."
if command -v docker >/dev/null 2>&1 && docker info >/dev/null 2>&1; then
  docker compose -f docker-compose.prod.yml build
  echo "   Сборка прошла успешно."
else
  echo "   Docker не запущен — пропуск локальной сборки."
  echo "   На VPS выполните: docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build"
fi

echo ""
echo "3. Архив для загрузки на сервер:"
tar czf "$ARCHIVE" \
  --exclude=node_modules \
  --exclude=server/node_modules \
  --exclude=dist \
  --exclude=server/dist \
  --exclude=.git \
  --exclude='*.tar.gz' \
  --exclude=.env.prod \
  .
echo "   Создан: $ROOT/$ARCHIVE"
echo "   (файл .env.prod в архив не входит — создайте его на сервере)"
echo ""
echo "4. Загрузка на VPS:"
echo "   scp $ARCHIVE user@IP_СЕРВЕРА:~/"
echo "   ssh user@IP_СЕРВЕРА"
echo "   mkdir -p tm-shop && tar xzf $ARCHIVE -C tm-shop && cd tm-shop"
echo "   cp .env.prod.example .env.prod && nano .env.prod"
echo "   bash scripts/deploy-on-vps.sh"
echo ""
echo "Подробно: DEPLOY.md"
