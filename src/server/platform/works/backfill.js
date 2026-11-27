// 账号绑定触发的历史作品回捞（GM-012 seq 594 作业面；方案卷一 §1.1）。
// 准入与去重调用 works/admission.js 同一权威实现（594 (1)，无第二套）；
// 触发＝账号绑定完成回调（组合根 main.js 注入，§1.3）；无独立「手工导入历史」通道（594 (5)）。
// 历史记录的获取（fetchRecords）由来源适配层提供（M3 接线）；本文件只负责作业循环：
// 逐条经 admission 准入、汇总结果。门控（GM-324/325）将来在 admission 上游拦截（B04），本批不建钩子。

import { createAdmission } from './admission.js';

export function createBackfill(db, { now = Date.now, recordPageFacts } = {}) {
  const admission = createAdmission(db);

  // runBackfill(platform, fetchRecords)：fetchRecords() 返回来源记录数组（响应自带字段）。
  // 返回逐条准入结果；任何一条失败即上抛（不静默丢弃，不产生部分不可见状态——准入逐条事务）。
  // recordPageFacts：组合根注入的可选回调（construction-plan.md:132/:775 同型接缝），实现在
  // crawl 侧；本文件不 import crawl、不改准入判定分支，只在成功取得 P 页全集后登记既成事实。
  async function runBackfill(platform, fetchRecords) {
    const records = await fetchRecords(platform);
    const results = records.map((record) => admission.admitSourceRecord(record, { now: now() }));
    // 259/E02：成功取得 P 页全集（record.pages 为数组，与 engine.processRecord 的 known 判定
    // 同一条件；versioned／revisited／independent 都算，pagesPending／pages=null 不算）→ 经回调
    // 落 page_facts_known 事实。真实页事实已由 admission 落库，回调只收 { workId, source }。
    for (let i = 0; i < records.length; i += 1) {
      const record = records[i];
      if (record.source === 'P' && Array.isArray(record.pages)) {
        recordPageFacts?.({ workId: results[i].workId, source: record.source });
      }
    }
    return {
      platform,
      total: results.length,
      revisited: results.filter((r) => r.result === 'revisited').length,
      versioned: results.filter((r) => r.result === 'versioned').length,
      independent: results.filter((r) => r.result === 'independent').length,
      mergedPage: results.filter((r) => r.result === 'merged_page').length,
      pagePending: results.filter((r) => r.result === 'work_linked_page_pending').length,
      results,
    };
  }

  return { runBackfill };
}

// 记录获取面（594：fetchRecords 由来源适配层提供；90 查新发现共用同一构建，无第二套记录构造）。
// 平台客户端由组合根按 source_adapter.target_domain 组装后注入（clients(source)）；
// P 经端口池完整请求链（R09-PORT-01：目录/详情 Ajax 属池内流量），Y/D 直连（端口池为 Pixiv 专属）。
// P 页列表取数失败→页事实待定（pagesPending，r6 R3-B03）：不冒充「成功空页」——下游准入
// 能区分「取到 0 页」与「没取到」；命名随既有 work_linked_page_pending 待定语义，不中断整批。
export function createRecordFetcher({ login, clients, pool, observe = null }) {
  // observe：可选观测回调（B04 §3.3 接缝：crawl/port-observer.js#taskRecorder）；
  // 只记录逐次尝试的观测事实，不改取数行为与失败语义（§14.1）。
  // 页记录构造：pagesPending（r6 R3-B03）＝取页失败，页事实待定（pages=null）；仅此时携带标记
  //（同一事实单一表示）；成功且响应确为空数组才 pages=[]。
  function pRecord(illustId, pages, origin, pagesPending = false) {
    const record = {
      source: 'P',
      sourcePid: String(illustId),
      // work_source.origin_url＝作品链接（P 权威页号由 pages 响应逐页建行承载，§2.2(b)）。
      originUrl: `${origin}/artworks/${illustId}`,
      pages: pagesPending ? null : pages.map((p) => ({
        resolution: p.width != null && p.height != null ? `${p.width}x${p.height}` : null,
      })),
    };
    if (pagesPending) record.pagesPending = true;
    return record;
  }

  // 池链单次尝试（观测回调接缝的唯一封装点；两取数路径共用，不复制）。
  function runObserved(task, fn) {
    const rec = observe?.taskRecorder?.(task) ?? null;
    return pool.run(task, async (egress) => {
      const token = rec != null ? rec.attempt(egress.port) : null;
      const res = await fn(egress);
      if (rec != null) rec.done(token, res);
      return res;
    });
  }

  // P 取数双身份（二审 r4 D4）：targetUid＝画师目标（profile/pages 的请求对象，来自 account 表
  // 管理记录）；authUid＝授权身份（platform_account，凭据仅用于授权与池账号隔离）。二者由
  // 调用方显式给出，不互推、不默认相等——授权身份≠画师目标是常态（登录账号≠被管理的画师）。
  async function fetchIllustRecords(platform, targetUid, illustIds, authUid) {
    if (platform !== 'P') throw new Error(`illust_records_only_for_P:${platform}`);
    const origin = clients('P').origin;
    const cookies = login.cookiesFor('P', authUid);
    if (!cookies) throw new Error('no_credential');
    const records = [];
    for (const id of illustIds) {
      const r = await runObserved(
        { kind: 'ajax', category: 'detail', tier: 'background', accountUid: authUid, batchCount: 0 },
        (egress) => clients('P').fetchIllustPages(id, { cookies, egress }),
      );
      // 页列表取数失败→页事实待定（pagesPending，r6 R3-B03）：不冒充「成功空页」，不中断整批；
      // 准入侧据此区分「取到 0 页」与「没取到」（待定不参与版本比较、不插版本行）。
      records.push(pRecord(id, r.ok ? r.result.pages : null, origin, !r.ok));
    }
    return records;
  }

  // 绑定完成/启动查新的整账号目录回捞：P＝profile/all 全量 id → 逐 id 页记录
  //（目录目标＝targetUid 画师账号，Cookie＝authUid 授权身份，二审 r4 D4）；
  // D/Y＝posts 列表直连取数（原生字段直转记录，无池、无登录凭据）。
  async function fetchAccountRecords(platform, targetUid, authUid) {
    if (platform === 'P') {
      const cookies = login.cookiesFor('P', authUid);
      if (!cookies) throw new Error('no_credential');
      const r = await runObserved(
        { kind: 'ajax', category: 'catalog', tier: 'background', accountUid: authUid, batchCount: 0 },
        (egress) => clients('P').fetchProfileAll(targetUid, { cookies, egress }),
      );
      if (!r.ok) throw Object.assign(new Error(`profile_all_failed:${r.outcome}`), { outcome: r.outcome });
      return fetchIllustRecords('P', targetUid, r.result.illustIds, authUid);
    }
    const client = clients(platform);
    if (!client) throw new Error(`no_client_for_platform:${platform}`);
    const res = await client.fetchPosts({});
    if (!res.ok) throw Object.assign(new Error(`posts_failed:${res.outcome}`), { outcome: res.outcome });
    return res.works.map((w) => ({
      source: platform,
      sourcePid: w.sourcePid,
      contentKey: w.contentKey ?? null,
      originUrl: w.originUrl ?? null,
      resolution: w.width != null && w.height != null ? `${w.width}x${w.height}` : null,
      // 原站上传日期透传（B05 §2.4 完整增量链：适配器输出 → recordFetcher → admission 唯一写库点）；
      // 缺失为 null，不用 created_at 替代（GM-018/020）。
      postedAt: w.postedAt ?? null,
    }));
  }

  return { fetchAccountRecords, fetchIllustRecords };
}

