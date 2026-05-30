#!/usr/bin/env bash
# Проверка .env.prod перед публикацией. Вызов: bash scripts/validate-prod-env.sh

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

ENV_FILE="${1:-.env.prod}"

if [[ ! -f "$ENV_FILE" ]]; then
  echo "Нет файла $ENV_FILE. Скопируйте: cp .env.prod.example .env.prod"
  exit 1
fi

# shellcheck disable=SC1090
source "$ENV_FILE"

errors=0

check_empty() {
  local name="$1" val="$2" placeholder="$3"
  if [[ -z "${val:-}" || "$val" == "$placeholder" ]]; then
    echo "  ✗ $name — укажите значение в $ENV_FILE"
    errors=$((errors + 1))
  else
    echo "  ✓ $name"
  fi
}

echo "Проверка $ENV_FILE:"
check_empty "DOMAIN" "${DOMAIN:-}" "ваш-домен.ru"
check_empty "ACME_EMAIL" "${ACME_EMAIL:-}" "admin@ваш-домен.ru"
check_empty "JWT_SECRET" "${JWT_SECRET:-}" "замените-на-длинную-случайную-строку"

if [[ -n "${JWT_SECRET:-}" && ${#JWT_SECRET} -lt 32 ]]; then
  echo "  ⚠ JWT_SECRET короче 32 символов — лучше: openssl rand -hex 32"
fi

if [[ -n "${DOMAIN:-}" && ! "$DOMAIN" =~ ^[a-zA-Z0-9]([a-zA-Z0-9.-]*[a-zA-Z0-9])?\.[a-zA-Z]{2,}$ ]]; then
  echo "  ⚠ DOMAIN выглядит необычно: $DOMAIN (ожидается вид tm-servis.ru)"
fi

if [[ $errors -gt 0 ]]; then
  echo ""
  echo "Исправьте $ENV_FILE и запустите снова."
  exit 1
fi

echo ""
echo "Окружение готово к docker compose -f docker-compose.prod.yml"
