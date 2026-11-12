-- L30独立变化题参考：仅尚未应用v3时执行；操作前备份并验证旧记录。
BEGIN TRANSACTION;
ALTER TABLE products ADD COLUMN source TEXT NOT NULL DEFAULT 'manual';
UPDATE products SET schema_version=3;
INSERT INTO schema_migrations(version) VALUES (3);
COMMIT;
