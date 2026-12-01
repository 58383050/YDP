// 作品候选准入、work 身份创建、去重与跨源两级（work／页）归同的唯一权威
// （GM-012 seq 594 准入/去重面、GM-087 seq 602、GM-086 seq 601 载体；方案卷一 §2.2(b)）。
//
// 归同判据（准入函数 admitSourceRecord 事内判定顺序，返回枚举五值，无模糊分支）：
//   (0) 同 (source, source_pid) 再发现 → 内容不变 'revisited'／变则新版本行 'versioned'，不进跨源步。
//   (1) work 级：①content_key（Y/D 原生 md5）与他源行相等，或 ②Y/D 原生 source 指回 P
//       （illust_id＝P 记录 source_pid）→ 入该 work；无 → 新建独立 work＝'independent'，不猜（D015）。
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
import { sourceWorkOf } from '../source-url.js';
import { createVersions, latestVersionRows, versionFacts } from './versions.js';
import { createAvailability } from './availability.js';

// Y/D 原生 source 指回 Pixiv 作品（work 级依据 ②）：作品页/旧式 member_illust/旧图片域名/
// CDN 带哈希/缩略图与尺寸变体统一由 source-url.js 按 URL 结构解析（R-10 / R-10 补充）。
// 只有可信全路径（lead=false）是归同证据；/i/<PID> 短链与裸文件名只是待核线索（F-03），
// 工程内没有允许出网的短链解析入口，线索不参与归同——短链记录始终为独立 work。
function pixivBacklinkOf(record) {
  const work = sourceWorkOf(record.originUrl);
  if (work === null || work.lead === true) return null;
  return work.source === 'P' ? work : null;
}

export function createAdmission(db) {
  const versions = createVersions(db);
  const availability = createAvailability(db);

  // R-05 第 6 点／R-06 第 5 步：正常抓取再次完整识别同一来源行（revisited／versioned）即恢复可用。
  // 写侧仍只经 availability.markRecovered，不在本文件直接改 work_source.status。
  function recoverIfNeeded(row) {
    if (row?.status !== 'available') availability.markRecovered(row.id);
  }

  function insertWorkSource({ workId, source, sourcePid, originUrl, postedAt, now }) {
    const result = db
      .prepare(
        'INSERT INTO work_source (work_id, source, source_pid, status, origin_url, posted_at) VALUES (?, ?, ?, ?, ?, ?)',
      )
      .run(workId, source, sourcePid, 'available', originUrl ?? null, postedAt ?? null);
    return result.lastInsertRowid;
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

  // (1)② Y/D 原生 source 指回 P：illust_id 与某 P work_source.source_pid 相等。
  function findWorkByPixivBacklink(record) {
    const illustId = pixivBacklinkOf(record)?.sourcePid ?? null;
    if (!illustId) return null;
    return db
      .prepare('SELECT work_id FROM work_source WHERE source = ? AND source_pid = ? ORDER BY id LIMIT 1')
      .get('P', illustId);
  }

  // (2)b 页级 md5 对碰：在该 work 内找 content_key 相等的行（取其页号；行自身页号可能为 NULL）。
  function findSamePageRowByContentKey(workId, contentKey, excludeSource) {
    if (!contentKey) return null;
    return db
      .prepare(
        `SELECT * FROM work_version
          WHERE work_id = ? AND content_key = ? AND source != ? ORDER BY id LIMIT 1`,
      )
      .get(workId, contentKey, excludeSource);
  }

  // 准入单一入口（594 (1)：补扫与增量共用本判定，无第二套）。
  // record：来源响应自带字段——{ source, sourcePid, contentKey?, resolution?, sourceWorkId?,
  //          originUrl?, pages?: [{ contentKey?, resolution? }], pagesPending? }
  //          （pages 仅 P 多页源；originUrl 是来源原串，也是唯一的归同解析输入；
  //          pagesPending（r6 R3-B03）＝页取数失败待定，与「取到 0 页」（pages=[]）严格区分）。
  // 返回 { result, workId, workSourceId, versionIds }；result ∈ 五值枚举。
  // unchanged 必须由实际取得的版本事实证明（602；二审 r4 D6、r5 B5）：content_key 与/或
  // resolution 逐项比对；记录未提供任何区分事实（两者皆 null）时不得证明「未变化」，
  // contentKey == null 不自动成立 unchanged——按新版本处理（旧行不吞并、不改）。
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

      // 页事实待定（r6 R3-B03）：取页失败的记录不参与版本比较、不插版本行、不计 versioned——
      // 「没取到」不是「取到 0 页」，更不是「内容变化」。既有登记事实（work 在册）保留。
      if (record.pagesPending) {
        if (existing) {
          return { result: 'work_linked_page_pending', workId: existing.work_id, workSourceId: existing.id, versionIds: [] };
        }
        // 新发现：work 级事实为真（目录在册）→ 建 work 与 work_source 行；页事实待定 → 无版本行，
        // 待后续成功取页经再发现路径补齐（同一准入职责内，无去重旁路）。
        const pendingWorkId = db.prepare('INSERT INTO work (created_at) VALUES (?)').run(now).lastInsertRowid;
        const pendingSourceId = insertWorkSource({
          workId: pendingWorkId,
          source: record.source,
          sourcePid: record.sourcePid,
          originUrl: record.originUrl,
          postedAt: record.postedAt,
          now,
        });
        return { result: 'work_linked_page_pending', workId: pendingWorkId, workSourceId: pendingSourceId, versionIds: [] };
      }

      // (0) 同 (source, source_pid) 再发现：602 路径，不进跨源步。
      if (existing) {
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
        const versionIds = insertVersionRows(existing.work_id, existing.id, record, now, prior);
        if (versionIds.length === 0) {
          recoverIfNeeded(existing);
          return { result: 'revisited', workId: existing.work_id, workSourceId: existing.id };
        }
        recoverIfNeeded(existing);
        return { result: 'versioned', workId: existing.work_id, workSourceId: existing.id, versionIds };
      }

      // (1) work 级：①md5 对碰 ②P 反向指认。
      let workId = findWorkByContentKey(record.contentKey, record.source)?.work_id ?? null;
      if (workId == null && (record.source === 'Y' || record.source === 'D')) {
        workId = findWorkByPixivBacklink(record)?.work_id ?? null;
      }

      if (workId == null) {
        // 无 work 级证据：新建独立 work，不猜（D015）。work 行与首个 work_source 同事务创建。
        workId = db.prepare('INSERT INTO work (created_at) VALUES (?)').run(now).lastInsertRowid;
        const workSourceId = insertWorkSource({
          workId,
          source: record.source,
          sourcePid: record.sourcePid,
          originUrl: record.originUrl,
          postedAt: record.postedAt,
          now,
        });
        const versionIds = insertVersionRows(workId, workSourceId, record, now, []);
        return { result: 'independent', workId, workSourceId, versionIds };
      }

      // (2) 页级（仅对入已有 work 的行；P 多页源在新建分支已逐页建行）。
      const workSourceId = insertWorkSource({
        workId,
        source: record.source,
        sourcePid: record.sourcePid,
        originUrl: record.originUrl,
        postedAt: record.postedAt,
        now,
      });
      let pageKey = null;
      let pageBasis = null;
      if (record.source === 'Y' || record.source === 'D') {
        // a. pximg <pid>_p<N> 页形态 → 权威页号（P 多页源定页号，GM-028 seq 711）。
        const px = pixivBacklinkOf(record);
        if (px?.page) {
          pageKey = px.page;
          pageBasis = 'pximg_p_url';
        } else {
          // b. content_key 与他源行相等 → 同页（md5_equal），页号取对碰行。
          const same = findSamePageRowByContentKey(workId, record.contentKey, record.source);
          if (same) {
            pageKey = same.page_key;
            pageBasis = 'md5_equal';
          }
          // c. 皆无 → page_key=NULL，不并入不猜（待定行仍入 work——(1) 已核 work 级事实）。
        }
      }
      const versionId = versions.insertVersion({
        workId,
        source: record.source,
        sourcePid: record.sourcePid,
        resolution: record.resolution,
        contentKey: record.contentKey,
        sourceWorkId: record.sourceWorkId,
        pageKey,
        pageBasis,
        now,
      });
      const result = pageBasis == null ? 'work_linked_page_pending' : 'merged_page';
      return { result, workId, workSourceId, versionIds: [versionId] };
    });
  }

  // 版本行插入：P 多页源逐页建行（page_key=p0…pN-1，basis=pages_response）；Y/D 单图帖单行。
  // r5 B5：再发现（602）路径只对「有新版本事实的页」插行——对应页最新行与本次事实一致
  // （provenByFacts 成立）的页不重现（GM-028 seq 711 每页独立单位；同版本重复入库即本阻断）。
  // 新建路径（independent）prior 为空 → 全部页均无对应行 → 逐页全建，语义不变。
  function insertVersionRows(workId, workSourceId, record, now, prior = []) {
    if (record.source === 'P' && record.pages) {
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
    return [
      versions.insertVersion({
        workId,
        source: record.source,
        sourcePid: record.sourcePid,
        resolution: record.resolution,
        contentKey: record.contentKey,
        sourceWorkId: record.sourceWorkId,
        pageKey: null,
        pageBasis: null,
        now,
      }),
    ];
  }

  return { admitSourceRecord };
}
