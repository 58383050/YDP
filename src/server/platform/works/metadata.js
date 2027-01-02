// 元数据域：变则更新、当前值覆盖、无历史表、无定期回访、只落最高优先源标签
// （GM-209 seq 604 / GM-210 seq 605 / GM-309 seq 609 / G-CAND-71 seq 65 / GM-311 seq 611 /
//   GM-329 seq 613 标签侧；方案卷一 §1.1、§2.1）。
// work_meta 是当前值容器（PRIMARY KEY work_id），无历史表（65）；写入只在正常抓取再次访问时机
// （604 (5)/609 (1)），无批量回访入口（605 (1)——调度任务类型负向断言见 refresh 用例）。
// 标签只落最高优先源（611）：写入前经 priority.pick 校验来源有效性（610），非最高源写入不生效；
// 永久失效后的标签保留与再访问整体替换（613）由「既有值不动 + 写入时按当时有效最高源」自然成立。

import { withTransaction } from '../../db.js';
import { createAdmission } from './admission.js';
import { createVersions } from './versions.js';
import { createPriorityResolver } from '../priority.js';

// 与新访问使用同一证据入口。仅检查本地已有分类，不发起站点回访。
export function storedCircleRows(db) {
  return db.prepare(`SELECT m.work_id, s.source, s.source_pid AS sourcePid
    FROM work_meta m JOIN work_source s ON s.work_id=m.work_id AND s.source=m.meta_source
    WHERE instr(m.tags_json, '"circle"') > 0`).all();
}

// 问题：indexStoredCircles 原先对每行单独开启 withTransaction，全量重建时产生数万次零碎 BEGIN/COMMIT；
// 按 128 行分块合入同一事务，显著减少 WAL 提交与锁开销同时控制单批事务耗时。
const CIRCLE_INDEX_BATCH_SIZE = 128;

export function indexStoredCircles(db, onTags, rows = storedCircleRows(db)) {
  const metadata = createMetadata(db);
  for (let offset = 0; offset < rows.length; offset += CIRCLE_INDEX_BATCH_SIZE) {
    const chunk = rows.slice(offset, offset + CIRCLE_INDEX_BATCH_SIZE);
    withTransaction(db, () => {
      for (const row of chunk) {
        const { tags, types, source } = metadata.tagFactsOf(row.work_id, { withSource: true });
        if (source !== row.source) continue;
        onTags({ ...row, tags, tagTypes: types });
      }
    });
  }
}

export function createVisitAdmission(db, { now, onTags } = {}) {
  const versions = createVersions(db);
  const { admitSourceRecord } = createAdmission(db);
  const { applyTagsFromVisit } = createMetadata(db, { priority: createPriorityResolver(db), now });

  function visit(record, options) {
    const result = admitSourceRecord(record, options);
    if (record.tags !== undefined) {
      onTags?.(record);
      applyTagsFromVisit({ workId: result.workId, source: record.source, tags: record.tags, tagTypes: record.tagTypes });
    }
    return result;
  }

  return {
    admitSourceRecord(record, options) {
      return withTransaction(db, () => {
        const result = visit(record, options);
        if (record.source !== 'P') {
          const current = versions.versionRows(result.workId).findLast(row =>
            row.source === record.source && row.sourcePid === record.sourcePid);
          if (current?.pageKey != null) result.pageKey = current.pageKey;
        }
        return result;
      });
    },
  };
}

// 分档时按本站作品号读本站标签，连同原始回链供本地异站文件核对。
export function taggedSources(db, source, tag) {
  const metadata = createMetadata(db);
  const rows = db.prepare(`SELECT s.source_pid, s.origin_url, s.work_id
    FROM work_meta m JOIN work_source s USING(work_id)
    WHERE m.meta_source = ? AND s.source = m.meta_source AND instr(m.tags_json, json_quote(?)) > 0`);
  return rows.all(source, tag).map(row => ({
    id: row.source_pid, origin: row.origin_url, ...metadata.tagFactsOf(row.work_id),
  }));
}

export function createMetadata(db, { priority, now = Date.now } = {}) {
  const byWork = db.prepare('SELECT meta_source, tags_json FROM work_meta WHERE work_id = ?');
  function getMeta(workId) {
    return byWork.get(workId);
  }

  // tags_json 是单一存储列（611：无辅助表/字段）。新写入为 {tags,types}；存量行是字符串数组，
  // 读取时统一投影为名字数组——表示差异只在本域内消化，消费方始终拿到同一形状。
  function parseTags(json) {
    if (!json) return { tags: [], types: {} };
    const parsed = JSON.parse(json);
    if (Array.isArray(parsed)) return { tags: parsed, types: {} };
    if (parsed && Array.isArray(parsed.tags)) {
      return {
        tags: parsed.tags,
        types: parsed.types && typeof parsed.types === 'object' ? parsed.types : {},
      };
    }
    return { tags: [], types: {} };
  }

  // 标签与分类同源（work_meta 单一列），一次读取同时投影名字数组与名字→类型。
  function tagFactsOf(workId, { withSource = false } = {}) {
    const meta = getMeta(workId);
    const facts = parseTags(meta?.tags_json);
    return withSource ? { source: meta?.meta_source, ...facts } : facts;
  }

  function tagFactsForSource(source, sourcePid) {
    const row = db.prepare(
      `SELECT work_id FROM work_source WHERE source = ? AND source_pid = ? ORDER BY id DESC LIMIT 1`,
    ).get(String(source).toUpperCase(), String(sourcePid));
    return row ? tagFactsOf(row.work_id) : null;
  }

  // 对外投影：标签只以数组出料，存储列名与序列化方式留在本域内。
  // 再访问覆盖（604 (1)）：标签或其它真实存在的元数据与库内不同 → 库内值更新为新值。
  // 604 (3)：平台未提供的字段不得被清空或凭空补齐——缺 tags 的访问不写 tags_json；
  // 缺 resolution 侧字段本表不承载（分辨率在 work_version，601）。
  // 604 (2)/609 (2)：更新不触发原图重下、不新增重复作品行——本函数只写 work_meta 一张表。
  function applyVisit({ workId, source, tags, tagTypes, now: at }) {
    return withTransaction(db, () => {
      const existing = getMeta(workId);
      const types = {};
      const classes = tagTypes ?? (existing?.meta_source === source ? parseTags(existing.tags_json).types : null);
      if (tags !== undefined && classes) {
        for (const tag of tags) {
          if (typeof classes[tag] === 'string' && classes[tag] !== '') types[tag] = classes[tag];
        }
      }
      const next = {
        tags_json: tags === undefined
          ? existing?.tags_json ?? null
          : JSON.stringify({ tags, types }),
        meta_source: tags === undefined ? existing?.meta_source ?? null : source,
        updated_at: at ?? now(),
      };
      db.prepare(
        `INSERT INTO work_meta (work_id, tags_json, meta_source, updated_at) VALUES (?, ?, ?, ?)
         ON CONFLICT (work_id) DO UPDATE SET
           tags_json = excluded.tags_json, meta_source = excluded.meta_source, updated_at = excluded.updated_at`,
      ).run(workId, next.tags_json, next.meta_source, next.updated_at);
      return { changed: true };
    });
  }

  // 611 (1)(2)：只落当前最高优先级可用来源那一套标签（分类站优先，组内按图源序）。
  // 非最高优先源（或该源 work 级已永久失效）的标签写入不生效；不产生跨源合并。
  // isValid(source)：标签维来源有效性＝该 work 下该 source 的 work_source.status 未永久失效（613 (3)）。
  function applyTagsFromVisit({ workId, source, tags, tagTypes }) {
    const isValid = (candidate) => {
      const row = db
        .prepare(
          `SELECT status FROM work_source WHERE work_id = ? AND source = ? ORDER BY id DESC LIMIT 1`,
        )
        .get(workId, candidate);
      return row != null && row.status !== 'unavailable_confirmed';
    };
    const top = priority.pick('tag', isValid);
    if (top !== source) {
      return { applied: false, topSource: top }; // 611：低优先来源标签不另存、不合并
    }
    applyVisit({ workId, source, tags, tagTypes });
    return { applied: true, topSource: top };
  }

  return { tagFactsOf, tagFactsForSource, applyVisit, applyTagsFromVisit };
}
