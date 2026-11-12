-- 调用方先查schema_migrations；仅尚未应用v2时，在同一事务执行整个文件。
BEGIN TRANSACTION;
-- 老数据的库存未知，不能自动当作0件触发缺货提醒；先补录确认。
ALTER TABLE products ADD COLUMN stock INTEGER DEFAULT NULL CHECK(stock IS NULL OR (typeof(stock)='integer' AND stock>=0));
UPDATE products SET schema_version=2;
INSERT INTO schema_migrations(version) VALUES (2);
COMMIT;
