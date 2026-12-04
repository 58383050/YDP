-- 账号健康域表（§4：只建表、主键/唯一键；非键列由具体 seq 的后续迁移追加）
CREATE TABLE account_fault (
  id INTEGER PRIMARY KEY
);
CREATE TABLE fault_event (
  id INTEGER PRIMARY KEY
);
CREATE TABLE account_check (
  account_id INTEGER NOT NULL,
  kind TEXT NOT NULL,
  PRIMARY KEY (account_id, kind)
);
CREATE TABLE account_action (
  id INTEGER PRIMARY KEY
);
