-- B02 平台域全部新表（方案卷一 §2.1，一次建全）。
-- 编号说明：方案原文写 007_platform.sql，但 007/008 已被 B03 迁移占用（007_society_columns / 008_attribution_columns），
-- 迁移必须按序递增（db.js 按 user_version 顺序执行），故顺延为 009；属方案 §9.2 工程实现细节，不涉裁定。
-- 外键目标全在本批表内（work.id），不引用 B03 的 work_attribution/work_participant（§2.1 末段）。

-- 594/601 存储面：作品身份最小容器（SR-B02）。行只由 works/admission.js 创建。
CREATE TABLE work (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at INTEGER NOT NULL
);

-- 595/598/603/604/608 状态载体：作品来源侧身份；origin_url 为 Y/D 原生 source 原文（含 _pN 页形态，不转写）。
CREATE TABLE work_source (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  work_id INTEGER NOT NULL REFERENCES work(id),
  source TEXT NOT NULL,
  source_pid TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'available'
    CHECK (status IN ('available', 'failed_temporary', 'unavailable_confirmed')),
  origin_url TEXT,
  UNIQUE (source, source_pid)
);

-- 601/602：作品—版本／图片页一对多。page_key：P=p0…pN-1 / pximg _pN 页形态 / Y·D 单图帖 NULL；
-- page_basis ∈ {pages_response, pximg_p_url, md5_equal}；同页多版本行并存，唯一性由 admission 单写者保证。
CREATE TABLE work_version (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  work_id INTEGER NOT NULL REFERENCES work(id),
  source TEXT NOT NULL,
  source_pid TEXT NOT NULL,
  resolution TEXT,
  content_key TEXT,
  source_work_id TEXT,
  page_key TEXT,
  page_basis TEXT CHECK (page_basis IS NULL OR page_basis IN ('pages_response', 'pximg_p_url', 'md5_equal')),
  created_at INTEGER NOT NULL
);

-- 604/605/609/65/611：当前值覆盖，无历史表（65）、只落单源标签（611）。
CREATE TABLE work_meta (
  work_id INTEGER PRIMARY KEY REFERENCES work(id),
  tags_json TEXT,
  meta_source TEXT,
  updated_at INTEGER NOT NULL
);

-- 1036/1091/76：三序表来源优先级种子（image=P,Y,D；name=Y,D,P；tag=Y,D,P）。
CREATE TABLE source_priority (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  dimension TEXT NOT NULL CHECK (dimension IN ('image', 'name', 'tag')),
  source TEXT NOT NULL,
  position INTEGER NOT NULL,
  UNIQUE (dimension, source)
);
INSERT INTO source_priority (dimension, source, position) VALUES
  ('image', 'P', 0), ('image', 'Y', 1), ('image', 'D', 2),
  ('name', 'Y', 0), ('name', 'D', 1), ('name', 'P', 2),
  ('tag', 'Y', 0), ('tag', 'D', 1), ('tag', 'P', 2);

-- 60/88/1090：适配器注册表；target_domain 存完整 origin（含 scheme；登录/取数 URL 构造唯一事实源）；
-- K 种子为 pending_verification（1090 门控）。
CREATE TABLE source_adapter (
  source TEXT PRIMARY KEY,
  state TEXT NOT NULL DEFAULT 'active' CHECK (state IN ('active', 'pending_verification', 'disabled')),
  target_domain TEXT
);
INSERT INTO source_adapter (source, state, target_domain) VALUES
  ('P', 'active', 'https://www.pixiv.net'),
  ('Y', 'active', 'https://yande.re'),
  ('D', 'active', 'https://danbooru.donmai.us'),
  ('K', 'pending_verification', 'https://konachan.com');

-- 1096 存储面：恰为这些列（platform、account_uid 稳定标识、platform_username、status、created_at）；
-- 无备注/别名列（1096 禁止面）。
CREATE TABLE platform_account (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  platform TEXT NOT NULL,
  account_uid TEXT NOT NULL,
  platform_username TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disabled')),
  created_at INTEGER NOT NULL,
  UNIQUE (platform, account_uid)
);

-- 1097/1098：仅密文落盘（cipher/iv），无明文列。
CREATE TABLE platform_credential (
  account_id INTEGER PRIMARY KEY REFERENCES platform_account(id),
  cipher TEXT NOT NULL,
  iv TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
