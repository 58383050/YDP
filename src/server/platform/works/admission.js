// 作品候选准入、work 身份创建、去重与跨源两级（work／页）归同的唯一权威
// （GM-012 seq 594 准入/去重面、GM-087 seq 602、GM-086 seq 601 载体；方案卷一 §2.2(b)）。
//
//   (1) 作品按明确的 Pixiv 身份或跨源内容命中。P、Y、D 任一来源均可先到。
//   (2) 页级（P 多页源定权威页号，GM-028 seq 711 每页独立单位）：
//       a. 原生 source 为 pximg img-original/…/<pid>_p<N> 形态（冻结原件 L6368—6374：artworks 转写仅展示层）
//          → page_key=p<N>、basis=pximg_p_url → 'merged_page'；
//       b. content_key 与他源行相等 → 同页，basis=md5_equal、page_key 取对碰行页号 → 'merged_page'；
//       皆无（如 source 仅 artworks 链接）→ 不并入不猜：行仍入 work（(1) 已核事实），
//       page_key=NULL → 'work_linked_page_pending'（PF-119：B02 只遵守禁止性约束；
//       seq 947 正向核对机制属 B12；残余 U-B02-1 见方案卷三 §9.4）。
// 均为来源响应自带字段精确比对，非相似度（[选择]7，方案卷三 §9.1）。
// work 行只由本文件创建，与准入同一事务；work_source/work_version 写入只经本文件与
// versions/metadata（§2.2 生成与所有权）。与 B03 关联域边界：work_attribution 以来源侧 pid 做
// 画师归属，本批 work.id 做作品聚合，两键并存互不引用改写。

import { withTransaction } from '../../db.js';
import { firstPartySources } from '../firstparty.js';
import { pixivBacklinkOf, firstPartyBacklinkOf } from './pixiv-backlink.js';
import { createBacklinkIndex } from './backlink-index.js';
import { createVersions, latestVersionRows, versionFacts } from './versions.js';
import { createAvailability } from './availability.js';

const FIRST_PARTY_SET = new Set(firstPartySources);

export function createAdmission(db) {
  const versions = createVersions(db);
  const availability = createAvailability(db);
  const updateFamily = db.prepare(`UPDATE work_source SET parent_id = ?, has_children = ?, image_count = ? WHERE id = ?`);
  const links = createBacklinkIndex(db);

  // R-05 第 6 点／R-06 第 5 步：正常抓取再次完整识别同一来源行（revisited／versioned）即恢复可用。
  // 写侧仍只经 availability.markRecovered，不在本文件直接改 work_source.status。
  function recoverIfNeeded(row) {
    if (row?.status !== 'available') availability.markRecovered(row.id);
  }

  function findFirstPartyPostRows(source, postId) {
    return db
      .prepare('SELECT work_id, source_pid, image_count FROM work_source WHERE source = ? AND source_pid >= ? AND source_pid < ?')
      .all(source, `${postId}!0`, `${postId}!:`);
  }

  function hasSourceInWork(workId, source) {
    return db
      .prepare('SELECT 1 FROM work_source WHERE work_id = ? AND source = ? LIMIT 1')
      .get(workId, source) != null;
  }

  function matchLinkedWork(record, pid, fpLink) {
    if (pid) {
      const hit = findWorkSource('P', pid) ?? links.lookup(pid);
      return hit ? { work_id: hit.work_id, pageMatched: false } : null;
    }
    if (fpLink) {
      if (fpLink.exactPid != null) {
        const hit = findWorkSource(fpLink.source, fpLink.exactPid) ?? links.lookupOrigin(fpLink.exactKey);
        return hit ? { work_id: hit.work_id, pageMatched: true } : null;
      }
      const fpRows = findFirstPartyPostRows(fpLink.source, fpLink.sourcePid);
      if (fpRows.length === 1 && (fpRows[0].image_count == null || fpRows[0].image_count === 1)) {
        return { work_id: fpRows[0].work_id, pageMatched: true };
      }
      return null;
    }
    if (FIRST_PARTY_SET.has(record.source) && record.sourcePid.includes('!')) {
      const exact = links.lookupOrigin(`${record.source}:${record.sourcePid}`);
      if (exact && !hasSourceInWork(exact.work_id, record.source)) {
        return { work_id: exact.work_id, pageMatched: true };
      }
      if (record.imageCount === 1) {
        const postId = record.sourcePid.split('!')[0];
        const single = links.lookupOrigin(`${record.source}:${postId}`);
        if (single && !hasSourceInWork(single.work_id, record.source)) {
          return { work_id: single.work_id, pageMatched: true };
        }
      }
    }
    return null;
  }

  function register(record, pid, fpLink, now) {
    const { source, sourcePid, originUrl, postedAt, contentKey } = record;
    const linked = matchLinkedWork(record, pid, fpLink);
    const match = linked ?? findWorkByContentKey(contentKey, source);
    const workId = match?.work_id ?? db.prepare('INSERT INTO work (created_at) VALUES (?)').run(now).lastInsertRowid;
    const workSourceId = db.prepare(`INSERT INTO work_source
      (work_id, source, source_pid, status, origin_url, posted_at)
      VALUES (?, ?, ?, 'available', ?, ?)`).run(
      workId, source, sourcePid, originUrl ?? null, postedAt ?? null,
    ).lastInsertRowid;
    if (pid && source !== 'P') links.remember(pid, workId);
    if (fpLink) links.rememberOrigin(fpLink.exactKey ?? fpLink.postKey, workId);
    return { workId, workSourceId, independent: !match, pageMatched: linked?.pageMatched === true };
  }

  function findWorkSource(source, sourcePid) {
    return db
      .prepare('SELECT * FROM work_source WHERE source = ? AND source_pid = ?')
      .get(source, sourcePid);
  }

  // (1)① content_key 与他源行相等（不与同源行对碰——md5 是 Y/D 原生事实，跨源才构成归同证据）。
  function findWorkByContentKey(contentKey, excludeSource) {
    if (!contentKey) return null;
    return db
      .prepare(
        `SELECT work_id FROM work_version
          WHERE content_key = ? AND source != ? ORDER BY work_id LIMIT 1`,
      )
      .get(contentKey, excludeSource);
  }

  function pageFacts(workId, record, page) {
    if (page) return { pageKey: page, pageBasis: 'pximg_p_url' };
    if (record.contentKey) {
      const match = db.prepare(`SELECT page_key FROM work_version WHERE work_id = ? AND content_key = ?
        AND source != ? ORDER BY page_key IS NULL, id LIMIT 1`).get(workId, record.contentKey, record.source);
      if (match) return { pageKey: match.page_key, pageBasis: 'md5_equal' };
    }
    return { pageKey: null, pageBasis: null };
  }

  function resolvePending(workId, contentKey, pageKey) {
    if (!contentKey || !pageKey) return;
    db.prepare(`UPDATE work_version SET page_key = ?, page_basis = 'md5_equal'
      WHERE work_id = ? AND content_key = ? AND page_key IS NULL`).run(pageKey, workId, contentKey);
  }

  const provenByFacts = (row, facts) => {
    if (facts.contentKey != null && row?.contentKey !== facts.contentKey) return false;
    if (facts.resolution != null && row?.resolution !== facts.resolution) return false;
    return facts.contentKey != null || facts.resolution != null; // 至少一项实际事实参与比对
  };
  // 对应页的最新版本行（r5 B5）：同 page_key（p0…pN-1）的历史版本行可能累计，取最新一行
  // 参与比较与插行判定——不得用全表行数/按序号直取；「最新」只认 versions.js 单一实现。
  const latestPageRow = (prior, index) =>
    latestVersionRows(prior.map(versionFacts)).find((row) => row.pageKey === `p${index}`) ?? null;

  function admitSourceRecord(record, { now } = {}) {
    return withTransaction(db, () => {
      const existing = findWorkSource(record.source, record.sourcePid);
      // 真实上传日期回填（R01，GM-018/642）：既有行可能成立于无日期响应（016 加列后的存量
      // 行同型 posted_at=null）——本响应实际取得且非 null 的 postedAt 在同一事务内回填同一行，
      // 覆盖 revisited／versioned／pagesPending 全部共同入口；无日期的响应保留既有值
      // （缺失是事实不是清空指令），不另开写者、不用默认日期、不做后置迁移。
      if (existing && record.postedAt != null) {
        db.prepare('UPDATE work_source SET posted_at = ? WHERE id = ?').run(record.postedAt, existing.id);
      }

      const link = record.source !== 'P' ? pixivBacklinkOf(record) : null;
      const fpLink = !link && record.source !== 'P' ? firstPartyBacklinkOf(record) : null;
      const pid = record.source === 'P' ? record.sourcePid : link?.sourcePid ?? null;
      const entry = existing ? { workId: existing.work_id, workSourceId: existing.id, pageMatched: false } : register(record, pid, fpLink, now);
      const { workId, workSourceId } = entry;
      const { parent_id: oldParent = null, has_children: oldChildren = null, image_count: oldCount = null } = existing ?? {};
      const { parentId: parent = oldParent, imageCount: count = oldCount } = record;
      const children = record.hasChildren === undefined ? oldChildren : Number(record.hasChildren);
      if (parent !== oldParent || children !== oldChildren || count !== oldCount) {
        updateFamily.run(parent, children, count, workSourceId);
      }
      if (record.pagesPending) {
        return { result: 'work_linked_page_pending', workId, workSourceId, versionIds: [] };
      }

      const facts = pageFacts(workId, record, link?.page);
      if (existing) {
        if (link && existing.origin_url !== record.originUrl) {
          const priorLink = pixivBacklinkOf({ originUrl: existing.origin_url });
          if (!priorLink || (priorLink.sourcePid === pid && !priorLink.page && link.page)) {
            db.prepare('UPDATE work_source SET origin_url = ? WHERE id = ?').run(record.originUrl, existing.id);
            links.remember(pid, workId);
          }
        }
        if (link?.page) {
          db.prepare(`UPDATE work_version SET page_key = ?, page_basis = 'pximg_p_url'
            WHERE source = ? AND source_pid = ? AND page_key IS NULL`).run(link.page, record.source, record.sourcePid);
          resolvePending(workId, record.contentKey, link.page);
        }
        const prior = versions.listBySource(record.source, record.sourcePid);
        // 多页源（二审 r5 B5）：按「对应页的版本事实」比较。页集合规模一致且每页都被其
        // 对应行的实际事实证明未变，才是「未变化」；任一页有实际差异 → 整条按 602 新版本处理。
        const unchanged = record.pages
          ? new Set(prior.map((row) => row.page_key)).size === record.pages.length &&
            record.pages.every((p, i) => provenByFacts(latestPageRow(prior, i), p))
          : prior.map(versionFacts).some((row) => provenByFacts(row, record));
        if (unchanged) {
          recoverIfNeeded(existing);
          return { result: 'revisited', workId: existing.work_id, workSourceId: existing.id };
        }
        // 旧 PID 新内容（602）：同一 work 下新版本行，各自保留分辨率与来源关联，不吞并、不改旧行。
        // r6 R3-B03：versioned ⟺ 实际新增了版本事实（versionIds 非空）——零插行不得虚报 versioned
        //（如提交页均为已证未变页），此时按再发现未变化处理（不触旧行）。
        const versionIds = insertVersionRows(workId, record, now, prior, facts);
        if (versionIds.length === 0) {
          recoverIfNeeded(existing);
          return { result: 'revisited', workId: existing.work_id, workSourceId: existing.id };
        }
        recoverIfNeeded(existing);
        return { result: 'versioned', workId: existing.work_id, workSourceId: existing.id, versionIds };
      }

      const versionIds = insertVersionRows(workId, record, now, [], facts);
      const pending = record.source !== 'P' && !facts.pageBasis && !entry.pageMatched;
      const result = entry.independent ? 'independent' : pending ? 'work_linked_page_pending' : 'merged_page';
      return { result, workId, workSourceId, versionIds };
    });
  }

  // 版本行插入：P 多页源逐页建行（page_key=p0…pN-1，basis=pages_response）；Y/D 单图帖单行。
  // r5 B5：再发现（602）路径只对「有新版本事实的页」插行——对应页最新行与本次事实一致
  // （provenByFacts 成立）的页不重现（GM-028 seq 711 每页独立单位；同版本重复入库即本阻断）。
  // 新建路径（independent）prior 为空 → 全部页均无对应行 → 逐页全建，语义不变。
  function insertVersionRows(workId, record, now, prior, facts) {
    if (record.source === 'P' && record.pages) {
      for (const [index, page] of record.pages.entries()) resolvePending(workId, page.contentKey, `p${index}`);
      return record.pages
        .map((page, index) => ({ page, index, latest: latestPageRow(prior, index) }))
        .filter(({ page, latest }) => latest == null || !provenByFacts(latest, page))
        .map(({ page, index }) =>
          versions.insertVersion({
            workId,
            source: record.source,
            sourcePid: record.sourcePid,
            resolution: page.resolution ?? record.resolution,
            contentKey: page.contentKey ?? null,
            sourceWorkId: record.sourceWorkId,
            pageKey: `p${index}`,
            pageBasis: 'pages_response',
            now,
          }),
        );
    }
    resolvePending(workId, record.contentKey, facts.pageKey);
    return [
      versions.insertVersion({
        workId,
        source: record.source,
        sourcePid: record.sourcePid,
        resolution: record.resolution,
        contentKey: record.contentKey,
        sourceWorkId: record.sourceWorkId,
        ...facts,
        now,
      }),
    ];
  }

  return { admitSourceRecord };
}
