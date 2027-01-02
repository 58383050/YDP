-- 问题：瀑布流与相似度轮按画师构建作品集合（cardsOf -> artistInventory）原先调用无参 listReleased() 全量扫描 17 万+已发布作品并逐条解析标签与合作署名，单次同步阻塞主线程 18 秒以上；
-- 为 work_meta 的多人合作/社团标签行（占全表约 1.5%）建立部分索引，按画师范围查询时仅命中合作候选行，不再全表扫描 work_meta 或全量 listReleased()。
CREATE INDEX IF NOT EXISTS idx_work_meta_coop_tags
  ON work_meta (work_id)
  WHERE instr(tags_json, '"circle"') > 0
     OR (instr(tags_json, '"artist"') > 0 AND instr(substr(tags_json, instr(tags_json, '"artist"') + 8), '"artist"') > 0);
