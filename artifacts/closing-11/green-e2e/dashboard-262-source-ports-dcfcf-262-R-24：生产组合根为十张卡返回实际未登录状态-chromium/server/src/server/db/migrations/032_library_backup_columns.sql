-- B07 M1（seq 769 / 519）：图库备份目录来源（default|custom）与可选包根路径。
-- 迁移后 default 随新图库根派生，custom 保留；package_root 供 M3 迁移使用，只落列不预建命名域。
ALTER TABLE library_config ADD COLUMN backup_dir_source TEXT NOT NULL DEFAULT 'default'
  CHECK (backup_dir_source IN ('default', 'custom'));
ALTER TABLE library_config ADD COLUMN package_root TEXT NOT NULL DEFAULT '';
