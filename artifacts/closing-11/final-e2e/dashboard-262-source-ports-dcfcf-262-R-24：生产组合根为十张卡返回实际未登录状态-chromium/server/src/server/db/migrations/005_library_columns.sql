-- 本地图库域非键列（§4：只追加新编号文件、不改旧文件；004 只建表与键）。
-- 每列只由一个 seq 组指得到，不预置没有本批 seq 支撑的列。
-- library_config：578（关联路径、暂存档、迁移未完成标记）、579（默认管理备份目录、既有备份记录可查）、580（切换闸门态）
ALTER TABLE library_config ADD COLUMN library_root TEXT NOT NULL DEFAULT '';
ALTER TABLE library_config ADD COLUMN backup_dir TEXT NOT NULL DEFAULT '';
ALTER TABLE library_config ADD COLUMN pending_root TEXT NOT NULL DEFAULT '';
ALTER TABLE library_config ADD COLUMN migration_state TEXT NOT NULL DEFAULT 'idle';
ALTER TABLE library_config ADD COLUMN backup_history TEXT NOT NULL DEFAULT '[]';
-- artist_folder：571/565/567/589/592/593（本地目录名与记录路径）、578/570（路径同步与移除判定）
ALTER TABLE artist_folder ADD COLUMN rel_path TEXT NOT NULL DEFAULT '';
-- local_file：569/585/586/587/588（正式原图缺失只标状态）、572（文件名可靠匹配后标记已拥有）
ALTER TABLE local_file ADD COLUMN present INTEGER NOT NULL DEFAULT 1;
ALTER TABLE local_file ADD COLUMN owned INTEGER NOT NULL DEFAULT 0;
