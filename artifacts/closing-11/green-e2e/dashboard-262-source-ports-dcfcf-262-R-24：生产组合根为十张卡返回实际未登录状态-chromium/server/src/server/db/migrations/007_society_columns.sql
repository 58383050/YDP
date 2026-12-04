-- 身份域社团非键列与账号表（§4：只追加新编号文件、不改 001；每列只由一个 seq 组指得到）。
-- 本文件只补非键列/新表；键（society/society_relation 的 id）已在 001 建好。
-- CHECK 只随本迁移新增的列走（与列同生，不属后置修缮）；society_relation.kind 等 001 既有列
-- 无法追加 CHECK（整表重建＝后置迁移修缮基线，禁止），其枚举判定由 identity/societies.js 唯一受理层承担。
-- society：472（独立身份、证据不足保留未确认）
ALTER TABLE society ADD COLUMN name TEXT;
ALTER TABLE society ADD COLUMN source_url TEXT;
ALTER TABLE society ADD COLUMN status TEXT NOT NULL DEFAULT 'pending_evidence'
  CHECK (status IN ('pending_evidence','confirmed'));
-- society_relation：476/477（多对多、历史、两类顶层、退出事实与时间未知独立表达）
ALTER TABLE society_relation ADD COLUMN society_id INTEGER NOT NULL DEFAULT 0;
ALTER TABLE society_relation ADD COLUMN artist_id INTEGER NOT NULL DEFAULT 0;
ALTER TABLE society_relation ADD COLUMN kind TEXT NOT NULL DEFAULT 'collaboration'
  CHECK (kind IN ('verified_member','collaboration'));
ALTER TABLE society_relation ADD COLUMN status TEXT NOT NULL DEFAULT 'active'
  CHECK (status IN ('active','ended'));
ALTER TABLE society_relation ADD COLUMN started_at TEXT;
ALTER TABLE society_relation ADD COLUMN ended_at TEXT;
ALTER TABLE society_relation ADD COLUMN evidence TEXT NOT NULL DEFAULT '[]';
-- society_account：472 plan(1)（社团合法账号；新表与列同生）
CREATE TABLE society_account (
  id INTEGER PRIMARY KEY,
  society_id INTEGER NOT NULL,
  platform TEXT NOT NULL,
  account_uid TEXT NOT NULL,
  UNIQUE (society_id, platform, account_uid)
);
