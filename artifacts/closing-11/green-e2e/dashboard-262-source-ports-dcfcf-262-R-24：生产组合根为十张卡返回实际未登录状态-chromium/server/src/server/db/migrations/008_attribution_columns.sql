-- 归属与审核域非键列（§4：只追加新编号文件、不改 002；每列只由一个 seq 组指得到）。
-- CHECK 只随本迁移新增的列走；review_item.kind 是 002 既有列（TEXT NOT NULL），其枚举唯一权威
-- ＝attribution/review.js 的 KINDS 常量（全部写入口经同一受理函数判定），不在迁移补 CHECK。
-- work_attribution：482/486（yid、p_link_state）；473/475（main_artist_id）；479/496（archive_society_id）
ALTER TABLE work_attribution ADD COLUMN yid TEXT;
ALTER TABLE work_attribution ADD COLUMN main_artist_id INTEGER;
ALTER TABLE work_attribution ADD COLUMN archive_society_id INTEGER;
ALTER TABLE work_attribution ADD COLUMN p_link_state TEXT NOT NULL DEFAULT 'none'
  CHECK (p_link_state IN ('none','linked','disputed'));
-- review_item：494/475（status）；495/498/499（evidence 结构化条目，append-only）；492/485（note）
ALTER TABLE review_item ADD COLUMN status TEXT NOT NULL DEFAULT 'open'
  CHECK (status IN ('open','resolved'));
ALTER TABLE review_item ADD COLUMN evidence TEXT NOT NULL DEFAULT '[]';
ALTER TABLE review_item ADD COLUMN note TEXT NOT NULL DEFAULT '';
-- review_decision：492（撤销链与审计）
ALTER TABLE review_decision ADD COLUMN item_id INTEGER NOT NULL DEFAULT 0;
ALTER TABLE review_decision ADD COLUMN verdict TEXT NOT NULL DEFAULT '';
ALTER TABLE review_decision ADD COLUMN payload TEXT NOT NULL DEFAULT '{}';
ALTER TABLE review_decision ADD COLUMN "before" TEXT NOT NULL DEFAULT '{}';
ALTER TABLE review_decision ADD COLUMN supersedes INTEGER;
ALTER TABLE review_decision ADD COLUMN status TEXT NOT NULL DEFAULT 'applied'
  CHECK (status IN ('applied','undone'));
ALTER TABLE review_decision ADD COLUMN at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'));
-- ai_proposal：490（任务）；491（建议/证据）；491（闸门状态机）
ALTER TABLE ai_proposal ADD COLUMN item_id INTEGER NOT NULL DEFAULT 0;
ALTER TABLE ai_proposal ADD COLUMN task_text TEXT NOT NULL DEFAULT '';
ALTER TABLE ai_proposal ADD COLUMN proposal TEXT;
ALTER TABLE ai_proposal ADD COLUMN evidence TEXT NOT NULL DEFAULT '[]';
ALTER TABLE ai_proposal ADD COLUMN status TEXT NOT NULL DEFAULT 'pending_ai'
  CHECK (status IN ('pending_ai','proposed','approved','rejected'));
ALTER TABLE ai_proposal ADD COLUMN at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'));
