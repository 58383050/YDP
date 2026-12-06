// 记录获取面（594：fetchRecords 由来源适配层提供；90 查新发现共用同一构建，无第二套记录构造）。
// 平台客户端由组合根按 source_adapter.target_domain 组装后注入（clients(source)）；
// P 经端口池，D/Y 按组合根注入的专用出口抓取目录。
// P 页列表取数失败→页事实待定（pagesPending，r6 R3-B03）：不冒充「成功空页」——下游准入
// 能区分「取到 0 页」与「没取到」；命名随既有 work_linked_page_pending 待定语义，不中断整批。
export function createRecordFetcher({ clients, pool, observe = null, auxiliaryEgressOf }) {
  // observe：可选观测回调（B04 §3.3 接缝：crawl/port-observer.js#taskRecorder）；
  // 只记录逐次尝试的观测事实，不改取数行为与失败语义（§14.1）。
  // 页记录构造：pagesPending（r6 R3-B03）＝取页失败，页事实待定（pages=null）；仅此时携带标记
  //（同一事实单一表示）；成功且响应确为空数组才 pages=[]。
  function pRecord(illustId, pages, origin, pagesPending, detail) {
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
    record.onlineValidDetail = !pagesPending && detail?.pageCount === pages.length && pages.length > 0 && pages.every((page) =>
      typeof page.originUrl === 'string' && page.originUrl.length > 0 &&
      Number.isInteger(page.width) && page.width > 0 &&
      Number.isInteger(page.height) && page.height > 0);
    if (detail?.tags !== undefined) record.tags = detail.tags;
    return record;
  }

  // 池链单次尝试（观测回调接缝的唯一封装点；两取数路径共用，不复制）。
  function runObserved(task, fn) {
    const rec = observe?.taskRecorder?.(task) ?? null;
    return pool.run(task, async (egress, _port, cookies) => {
      const token = rec != null ? rec.attempt(egress.port) : null;
      const res = await fn({ egress, cookies });
      if (rec != null) rec.done(token, res);
      return res;
    });
  }

  // P 取数双身份（二审 r4 D4）：targetUid＝画师目标（profile/pages 的请求对象，来自 account 表
  // 管理记录）；authUid＝授权身份（platform_account，凭据仅用于授权与池账号隔离）。二者由
  // 调用方显式给出，不互推、不默认相等——授权身份≠画师目标是常态（登录账号≠被管理的画师）。
  async function fetchIllustRecords(platform, targetUid, illustIds, authUid) {
    if (platform !== 'P') throw new Error(`illust_records_only_for_P:${platform}`);
    const client = clients('P');
    const { origin } = client;
    const records = [];
    for (const id of illustIds) {
      const request = { kind: 'ajax', category: 'detail', tier: 'background', accountUid: authUid, batchCount: 0 };
      const r = await runObserved(request, (options) => client.fetchIllustPages(id, options));
      const detail = r.ok && client.fetchIllust
        ? await runObserved(request, (options) => client.fetchIllust(id, options))
        : null;
      // 页列表取数失败→页事实待定（pagesPending，r6 R3-B03）：不冒充「成功空页」，不中断整批；
      // 准入侧据此区分「取到 0 页」与「没取到」（待定不参与版本比较、不插版本行）。
      const illust = detail?.ok ? detail.result.illust : null;
      const record = pRecord(id, r.ok ? r.result.pages : null, origin, !r.ok, illust);
      if (record.tags === undefined && r.ok && r.result.tags !== undefined) record.tags = r.result.tags;
      records.push(record);
    }
    return records;
  }

  // 绑定完成/启动查新的整账号目录回捞：P＝profile/all 全量 id → 逐 id 页记录
  //（目录目标＝targetUid 画师账号，Cookie＝authUid 授权身份，二审 r4 D4）；
  // D/Y 使用平台专用出口，posts 原生字段直接转为记录。
  async function fetchAccountRecords(platform, targetUid, authUid, { catalogTag } = {}) {
    if (platform === 'P') {
      const r = await runObserved(
        { kind: 'ajax', category: 'catalog', tier: 'background', accountUid: authUid, batchCount: 0 },
        (options) => clients('P').fetchProfileAll(targetUid, options),
      );
      if (!r.ok) throw Object.assign(new Error(`profile_all_failed:${r.outcome}`), { outcome: r.outcome });
      return fetchIllustRecords('P', targetUid, r.result.illustIds, authUid);
    }
    const client = clients(platform);
    if (!client) throw new Error(`no_client_for_platform:${platform}`);
    // Manually bound Danbooru UIDs need a catalog tag from the site's artist record.
    const catalog = platform === 'D' && catalogTag == null && /^\d+$/.test(targetUid)
      ? { artistUid: String(targetUid) }
      : { tags: catalogTag ?? targetUid };
    const options = { ...catalog, egress: auxiliaryEgressOf?.(platform) };
    if (platform === 'D') options.fullCatalog = true;
    const res = await client.fetchPosts(options);
    if (!res.ok) throw Object.assign(new Error(`posts_failed:${res.outcome}`), { outcome: res.outcome });
    return res.works.map((w) => ({
      source: platform,
      sourcePid: w.sourcePid,
      contentKey: w.contentKey ?? null,
      ...(w.tags === undefined ? {} : { tags: w.tags }),
      ...(w.tagTypes === undefined ? {} : { tagTypes: w.tagTypes }),
      originUrl: w.originUrl ?? null,
      resolution: w.width != null && w.height != null ? `${w.width}x${w.height}` : null,
      // 原站上传日期透传（B05 §2.4 完整增量链：适配器输出 → recordFetcher → admission 唯一写库点）；
      // 缺失为 null，不用 created_at 替代（GM-018/020）。
      postedAt: w.postedAt ?? null,
    }));
  }

  return { fetchAccountRecords, fetchIllustRecords };
}

