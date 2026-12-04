-- 账号健康域非键列（§4：只追加新编号文件、不改 003；每列只由一个 seq 组指得到）。
-- 本文件只补非键列；键（account_check 的 account_id+kind、各表 id）已在 003 建好。
-- account_check：145/149/150/151/153/154/156/159/160/164/167/168/169（探活状态、版本、计划）
ALTER TABLE account_check ADD COLUMN state TEXT NOT NULL DEFAULT 'active';       -- 154/161/170：active|disabled|normal
ALTER TABLE account_check ADD COLUMN version INTEGER NOT NULL DEFAULT 0;         -- 164/168：状态版本；旧轮次结果按此作废
ALTER TABLE account_check ADD COLUMN plan TEXT NOT NULL DEFAULT '{}';            -- 146/147/150/151/153：探活计划（stage/anchorAt/nextDueAt/lastVerdict/normalSince/pending）
-- account_fault：144/165/166/172（主待办；单账号粒度、故障类别、共享标识）
ALTER TABLE account_fault ADD COLUMN account_id INTEGER NOT NULL DEFAULT 0;      -- 144/166：具体账号，不染同画师其他账号
ALTER TABLE account_fault ADD COLUMN kind TEXT NOT NULL DEFAULT 'homepage_404';  -- 166/174：同一故障类型归并
ALTER TABLE account_fault ADD COLUMN state TEXT NOT NULL DEFAULT 'open';        -- 165/172：open|resolved
-- fault_event：160/166/168/172（逐次有效 404 与作废审计的事件历史）
ALTER TABLE fault_event ADD COLUMN account_fault_id INTEGER NOT NULL DEFAULT 0;  -- 166：附在主待办历史
ALTER TABLE fault_event ADD COLUMN event_type TEXT NOT NULL DEFAULT '404';       -- 160/166/168：404|voided_audit|resolved
ALTER TABLE fault_event ADD COLUMN at INTEGER NOT NULL DEFAULT 0;                -- 160/166：事件时间
ALTER TABLE fault_event ADD COLUMN voided INTEGER NOT NULL DEFAULT 0;            -- 160/168：结果已作废/因人工状态已改变而无效
ALTER TABLE fault_event ADD COLUMN detail TEXT NOT NULL DEFAULT '';              -- 160/168：账号关联与作废原因，可核查
-- account_action：154/161/162/163/170（人工处置日志、保存顺序、幂等）
ALTER TABLE account_action ADD COLUMN account_id INTEGER NOT NULL DEFAULT 0;     -- 154/161/170
ALTER TABLE account_action ADD COLUMN action TEXT NOT NULL DEFAULT '';          -- 154/161/170：disable|normal
ALTER TABLE account_action ADD COLUMN at INTEGER NOT NULL DEFAULT 0;            -- 154：右键确认停用瞬间
