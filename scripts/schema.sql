-- Property.ly D1 schema (canonical reference)
-- Apply on a fresh DB via: npx wrangler d1 execute property-ly-db --file=scripts/schema.sql --remote
-- Existing databases: use ALTER TABLE / CREATE TABLE IF NOT EXISTS statements as needed.

CREATE TABLE IF NOT EXISTS listings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  external_id TEXT UNIQUE,          -- source post id (nullable for user listings)
  slug TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'user',      -- 'user' | 'opensooq'
  user_id INTEGER,                          -- owner when source = 'user'
  source_name TEXT,                          -- e.g. 'السوق المفتوح' / 'OpenSooq'
  source_url TEXT,                           -- link to the original ad
  purpose TEXT NOT NULL,                     -- 'sale' | 'rent'
  property_type TEXT,                        -- apartment|villa|land|office|shop|building|farm|chalet|other
  type_ar TEXT,
  type_en TEXT,
  title_ar TEXT NOT NULL,
  title_en TEXT,
  description_ar TEXT,
  description_en TEXT,
  price REAL,
  currency TEXT,
  usd_price REAL,
  area_sqm REAL,
  bedrooms INTEGER,
  bathrooms INTEGER,
  city_key TEXT,
  city_ar TEXT,
  city_en TEXT,
  neighborhood_ar TEXT,
  neighborhood_en TEXT,
  country_ar TEXT,
  country_en TEXT,
  phone TEXT,
  scraped_at TEXT,                          -- original relative date string (e.g. 'قبل 3 أيام')
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  status TEXT NOT NULL DEFAULT 'active'     -- active | pending | removed
);

CREATE INDEX IF NOT EXISTS idx_listings_purpose ON listings (purpose);
CREATE INDEX IF NOT EXISTS idx_listings_city ON listings (city_key);
CREATE INDEX IF NOT EXISTS idx_listings_status ON listings (status);
CREATE INDEX IF NOT EXISTS idx_listings_created ON listings (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_listings_external ON listings (external_id);
CREATE INDEX IF NOT EXISTS idx_listings_user ON listings (user_id);

CREATE TABLE IF NOT EXISTS images (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  listing_id INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  position INTEGER NOT NULL DEFAULT 0,
  url TEXT,                -- original source url (for attribution)
  content_type TEXT,
  data BLOB
);
CREATE INDEX IF NOT EXISTS idx_images_listing ON images (listing_id);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user',        -- 'user' | 'admin'
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_users_role ON users (role);

CREATE TABLE IF NOT EXISTS favorites (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  listing_id INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (user_id, listing_id)
);
CREATE INDEX IF NOT EXISTS idx_fav_user ON favorites (user_id);

CREATE TABLE IF NOT EXISTS rate_limits (
  key TEXT PRIMARY KEY,
  window_start INTEGER NOT NULL,
  count INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_rate_limits_window ON rate_limits (window_start);

CREATE TABLE IF NOT EXISTS view_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  listing_id INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  viewed_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (user_id, listing_id)
);
CREATE INDEX IF NOT EXISTS idx_hist_user ON view_history (user_id, viewed_at DESC);
