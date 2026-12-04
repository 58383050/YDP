-- 身份域基线（B03 / M1）：一次建全，不再由后续迁移补列。
CREATE TABLE artist (
  id INTEGER PRIMARY KEY,
  source_names TEXT NOT NULL DEFAULT '{}',                           -- R2C-01：各来源当前名的唯一权威事实（指向 artist_name.id 的 JSON）
  status TEXT NOT NULL DEFAULT 'pending_identity'
    CHECK (status IN ('pending_identity','confirmed'))            -- 547/554/裁定六
);
CREATE TABLE artist_name (
  id INTEGER PRIMARY KEY,
  artist_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'alias'
    CHECK (kind IN ('current','former','alias')),                  -- 541/562/563/564
  source TEXT NOT NULL DEFAULT 'manual',                           -- 72
  is_falsified INTEGER NOT NULL DEFAULT 0
    CHECK (is_falsified IN (0,1)),                                 -- 72
  UNIQUE (artist_id, name)
);
CREATE UNIQUE INDEX artist_name_one_current ON artist_name(artist_id) WHERE kind = 'current';  -- R2C-01：至多一个当前标准名
CREATE TABLE account (
  id INTEGER PRIMARY KEY,
  artist_id INTEGER NOT NULL,
  platform TEXT NOT NULL,
  account_uid TEXT NOT NULL,                                       -- 556
  display_name TEXT NOT NULL DEFAULT '',                           -- 556
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active','pending_archive','archived')),     -- 557/558/559
  binding_origin TEXT NOT NULL DEFAULT 'manual'
    CHECK (binding_origin IN ('manual','auto')),                   -- 537/538
  first_full_done INTEGER NOT NULL DEFAULT 0
    CHECK (first_full_done IN (0,1)),                              -- 544/553/561
  binding_evidence TEXT NOT NULL DEFAULT '[]',                     -- 58/539
  UNIQUE (artist_id, platform, account_uid)                        -- 551
);
CREATE INDEX account_platform_uid ON account (platform, account_uid);   -- 66/58 的按键读
CREATE TABLE binding_candidate (
  id INTEGER PRIMARY KEY,
  artist_id INTEGER NOT NULL,                                      -- 548（NOT NULL 恢复）
  platform TEXT NOT NULL,                                          -- 548
  account_uid TEXT NOT NULL,                                       -- 548
  display_name TEXT NOT NULL DEFAULT '',
  evidence TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','confirmed','denied'))             -- 548/549
);
CREATE UNIQUE INDEX binding_candidate_pending_unique
  ON binding_candidate (artist_id, platform, account_uid) WHERE status = 'pending';  -- 540/548
CREATE TABLE artist_selection  (artist_id INTEGER PRIMARY KEY);    -- 12/568
CREATE TABLE artist_fetch_scope (artist_id INTEGER PRIMARY KEY);   -- 543/547/568（无 first_full_done）
CREATE TABLE society          (id INTEGER PRIMARY KEY);            -- 472/474/476/477
CREATE TABLE society_relation (id INTEGER PRIMARY KEY);            -- 476—478
CREATE TABLE identity_event (
  id INTEGER PRIMARY KEY,
  kind TEXT NOT NULL,
  subject TEXT NOT NULL,
  detail TEXT NOT NULL DEFAULT '',
  at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
