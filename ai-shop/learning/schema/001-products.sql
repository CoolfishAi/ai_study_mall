-- 全新练习库的v1结构；已有真实数据先备份，不要直接执行DROP TABLE。
CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY);
CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  draft_id TEXT,
  schema_version INTEGER NOT NULL DEFAULT 1,
  title TEXT NOT NULL,
  brand TEXT,
  model TEXT,
  condition TEXT NOT NULL CHECK(condition IN ('new','used','unknown')),
  description TEXT NOT NULL DEFAULT '',
  flaws_json TEXT NOT NULL DEFAULT '[]',
  accessories_json TEXT NOT NULL DEFAULT '[]',
  tags_json TEXT NOT NULL DEFAULT '[]',
  images_json TEXT NOT NULL DEFAULT '[]',
  price_cents INTEGER NOT NULL CHECK(typeof(price_cents)='integer' AND price_cents>=0),
  currency TEXT NOT NULL DEFAULT 'CNY' CHECK(currency='CNY'),
  status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published')),
  facts_confirmed INTEGER NOT NULL CHECK(facts_confirmed IN (0,1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
INSERT OR IGNORE INTO schema_migrations(version) VALUES (1);
