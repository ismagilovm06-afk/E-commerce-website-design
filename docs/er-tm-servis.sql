-- =============================================================================
-- ER-схема БД интернет-магазина «ТМ-сервис» (по образцу 6 связанных таблиц).
-- Соответствие фронтенду: Product, User/RegisterData, ShopOrder (+ строки заказа).
-- Кодировка для русских названий категорий и описаний.
-- =============================================================================

SET NAMES utf8mb4;

--1) Категории товаров (аналог pero travel tour_types: «Холодильники», «Плиты газовые»…)
CREATE TABLE tm_service_categories (
  id            INT(11) NOT NULL AUTO_INCREMENT,
  name          VARCHAR(100) NOT NULL,
  description   TEXT,
  PRIMARY KEY (id),
  UNIQUE KEY uq_tm_service_categories_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2) Поставщики / регионы поставки (аналог destinations: откуда везём технику)
CREATE TABLE tm_service_suppliers (
  id INT(11) NOT NULL AUTO_INCREMENT,
  country         VARCHAR(255) NOT NULL DEFAULT 'Россия',
  city            VARCHAR(255),
  region          VARCHAR(100),
  company_name    VARCHAR(255),
  contact_notes   TEXT,
  local_notes     TEXT,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3) Товары (аналог tours: основная сущность каталога)
CREATE TABLE tm_service_products (
  id                 INT(11) NOT NULL AUTO_INCREMENT,
  category_id        INT(11) NOT NULL,
  supplier_id        INT(11) NOT NULL,
  product_name       VARCHAR(255) NOT NULL,
  stock              INT(11) NOT NULL DEFAULT 0,
  price              DECIMAL(12, 2) NOT NULL,
  description        TEXT,
  image_url          VARCHAR(500),
  rating_avg         DECIMAL(3, 2) DEFAULT NULL,
  highlights TEXT,
  created_at         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_tm_service_products_category (category_id),
  KEY idx_tm_service_products_supplier (supplier_id),
  CONSTRAINT fk_tm_products_category
    FOREIGN KEY (category_id) REFERENCES tm_service_categories (id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_tm_products_supplier
    FOREIGN KEY (supplier_id) REFERENCES tm_service_suppliers (id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4) Пользователи (аналог travelers; в приложении — клиент / администратор)
CREATE TABLE tm_service_users (
  id            INT(11) NOT NULL AUTO_INCREMENT,
  first_name    VARCHAR(255) NOT NULL,
  last_name     VARCHAR(255) NOT NULL,
  email         VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  phone         VARCHAR(20),
  role          ENUM('client', 'admin') NOT NULL DEFAULT 'client',
  newsletter    TINYINT(1) NOT NULL DEFAULT 0,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_tm_service_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5) Заказы (аналог tour_bookings; в демо-приложении — ShopOrder)
-- Позиции заказа в текущем прототипе хранятся массивом — здесь поле JSON для совместимости с 6 таблицами.
CREATE TABLE tm_service_orders (
  id                      INT(11) NOT NULL AUTO_INCREMENT,
  user_id                 INT(11) DEFAULT NULL,
  customer_name           VARCHAR(255) NOT NULL,
  customer_email          VARCHAR(255) NOT NULL,
  phone                   VARCHAR(20) NOT NULL,
  address                 VARCHAR(500) NOT NULL,
  comment                 TEXT,
  order_lines_json        TEXT NOT NULL,
  total_cost              DECIMAL(12, 2) NOT NULL,
  status                  ENUM('pending', 'confirmed', 'cancelled', 'shipped') NOT NULL DEFAULT 'pending',
  email_notification_sent TINYINT(1) NOT NULL DEFAULT 0,
  order_date              TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at              TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_tm_service_orders_user (user_id),
  CONSTRAINT fk_tm_orders_user
    FOREIGN KEY (user_id) REFERENCES tm_service_users (id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6) Отзывы о товаре (аналог tour_reviews)
CREATE TABLE tm_service_product_reviews (
  id INT(11) NOT NULL AUTO_INCREMENT,
  order_id         INT(11) DEFAULT NULL,
  user_id          INT(11) NOT NULL,
  product_id       INT(11) NOT NULL,
  overall_rating   INT(11) NOT NULL,
  comment          TEXT,
  photos_count     INT(5) NOT NULL DEFAULT 0,
  created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_tm_reviews_order (order_id),
  KEY idx_tm_reviews_user (user_id),
  KEY idx_tm_reviews_product (product_id),
  CONSTRAINT fk_tm_reviews_order
    FOREIGN KEY (order_id) REFERENCES tm_service_orders (id)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_tm_reviews_user
    FOREIGN KEY (user_id) REFERENCES tm_service_users (id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_tm_reviews_product
    FOREIGN KEY (product_id) REFERENCES tm_service_products (id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- Связи (как на ER-диаграмме):
-- categories1 — * products
--   suppliers1 — * products
--   users1 — * orders
--   users      1 — * reviews
--   products   1 — * reviews
--   orders     1 — * reviews (опционально, order_id может быть NULL)
-- -----------------------------------------------------------------------------
