-- 492/493/F-06：备注的权威版本号。任何一次真实写入备注（受控编辑、审核备注结论、撤销）都自增，
-- 撤销只允许作用在「写入后没有被后续写入覆盖」的那一次编辑上（同一权威版本界定可撤销写入）。
ALTER TABLE review_item ADD COLUMN note_version INTEGER NOT NULL DEFAULT 0;
