// 记录获取面（594：fetchRecords 由来源适配层提供；90 查新发现共用同一构建，无第二套记录构造）。
// 平台客户端由组合根按 source_adapter.target_domain 组装后注入（clients(source)）；
// P 经端口池，D/Y 按组合根注入的专用出口抓取目录。
// P 页列表取数失败→页事实待定（pagesPending，r6 R3-B03）：不冒充「成功空页」——下游准入
// 能区分「取到 0 页」与「没取到」；命名随既有 work_linked_page_pending 待定语义，不中断整批。
import { runObserved } from '../request-chain.js';
import { danbooruByPixiv, pixivBacklinkOf } from './pixiv-backlink.js';

export function createRecordFetcher({ clients, pool, observe = null, auxiliaryEgressOf, sitePorts }) {
  // observe：可选观测回调（B04 §3.3 接缝：crawl/port-observer.js#taskRecorder）；
  // 只记录逐次尝试的观测事实，不改取数行为与失败语义（§14.1）。
  // 页记录构造：pagesPending（r6 R3-B03）＝取页失败，页事实待定（pages=null）；仅此时携带标记
  //（同一事实单一表示）；成功且响应确为空数组才 pages=[]。
  // 203：逐页「必要信息」＝原图地址 + 真实宽高（与 onlineValidDetail 同一判据，单处定义）。
  const pageComplete = (page) => typeof page.originUrl === 'string' && page.originUrl.length > 0
    && Number.isInteger(page.width) && page.width > 0
    && Number.isInteger(page.height) && page.height > 0;

  function pRecord(illustId, pages, origin, pagesPending, detail) {
    let complete = 0;
    const record = {
      source: 'P',
      sourcePid: String(illustId),
      postedAt: detail?.postedAt ?? null,
      // work_source.origin_url＝作品链接（P 权威页号由 pages 响应逐页建行承载，§2.2(b)）。
      originUrl: `${origin}/artworks/${illustId}`,
      pages: pagesPending ? null : pages.map((p) => {
        if (pageComplete(p)) complete++;
        return { resolution: p.width != null && p.height != null ? `${p.width}x${p.height}` : null };
      }),
    };
    if (pagesPending) record.pagesPending = true;
    // 203（MP03=C）：基本详情与逐页必要信息分开计数——基本详情成立不等于图片页完整，
    // 例如 5 页中 4 页有信息时必须能表达 4/5，不能写成 5/5。
    // 页总数只认基本详情给出的真实页数（detail.pageCount）；本次响应返回的页条数只是分母的
    // 下界，不得充作「已知页总数」（4 条响应 + pageCount 5 必须显示 4/5，不是 4/4）。
    // 203：基本详情未给页数＝总页数未知，不得用本次响应条数补成已知（4 条响应 ≠ 4 页总数）。
    const declaredPages = Number.isInteger(detail?.pageCount) && detail.pageCount > 0
      ? detail.pageCount
      : null;
    record.basicDetail = detail != null;
    record.pagesComplete = pagesPending ? null : complete;
    record.pagesTotal = pagesPending ? null : declaredPages;
    record.onlineValidDetail = record.basicDetail && !pagesPending
      && declaredPages != null && declaredPages === pages.length && pages.length > 0
      && record.pagesComplete === pages.length;
    if (detail?.tags !== undefined) record.tags = detail.tags;
    if (detail?.tagTypes !== undefined) record.tagTypes = detail.tagTypes;
    return record;
  }

  // P 取数双身份（二审 r4 D4）：targetUid＝画师目标（profile/pages 的请求对象，来自 account 表
  // 管理记录）；authUid＝授权身份（platform_account，凭据仅用于授权与池账号隔离）。二者由
  // 调用方显式给出，不互推、不默认相等——授权身份≠画师目标是常态（登录账号≠被管理的画师）。
  function pixivTask(category, accountUid, accountUids, batchCount) {
    return { kind: 'ajax', category, tier: 'background', batchCount,
      ...(accountUids ? { accountUids } : { accountUid }) };
  }

  async function fetchIllustRecords(platform, targetUid, illustIds, authUid, detailAccountUids, galleryWorks, onProgress) {
    if (platform !== 'P') throw new Error(`illust_records_only_for_P:${platform}`);
    const client = clients('P');
    const { origin } = client;
    const unique = new Map();
    for (const id of illustIds) {
      const key = String(id);
      if (!unique.has(key)) unique.set(key, id);
    }
    async function fetchOne(id, started) {
      const captured = galleryWorks?.get(String(id));
      if (captured?.pageCount === 1) return pRecord(id, captured.pages, origin, false, captured);
      const request = pixivTask('detail', authUid, detailAccountUids, unique.size);
      const r = await runObserved(pool, observe, request, options => {
        started();
        return client.fetchIllustPages(id, options);
      });
      const detail = !captured && r.ok && client.fetchIllust
        ? await runObserved(pool, observe, pixivTask('detail', r.accountUid ?? authUid, null, unique.size),
          (options) => client.fetchIllust(id, options))
        : null;
      // 页列表取数失败→页事实待定（pagesPending，r6 R3-B03）：不冒充「成功空页」，不中断整批；
      // 准入侧据此区分「取到 0 页」与「没取到」（待定不参与版本比较、不插版本行）。
      const illust = captured ?? (detail?.ok ? detail.result.illust : null);
      const record = pRecord(id, r.ok ? r.result.pages : null, origin, !r.ok, illust);
      if (record.tags === undefined && r.ok && r.result.tags !== undefined) record.tags = r.result.tags;
      onProgress?.();
      return record;
    }

    const ids = [...unique.values()];
    const pending = [];
    for (const id of ids) {
      const started = Promise.withResolvers();
      const result = fetchOne(id, started.resolve);
      pending.push(result);
      await Promise.race([started.promise, result]);
    }
    return supplement(await Promise.all(pending));
  }

  function onPort(platform, request, options) {
    if (sitePorts) return sitePorts.run(platform, request, { category: 'catalog', ...options });
    return request(auxiliaryEgressOf?.(platform));
  }

  function catalogEgress(route, source, onProgress) {
    if (!route) return route;
    const recorder = observe?.taskRecorder({ kind: 'ajax', category: 'catalog', source, batchCount: 0 });
    if (!recorder && !onProgress) return route;
    return { ...route, ...(recorder && { recorder }), ...(onProgress && { onProgress }) };
  }

  async function findDanbooru(pid, signal) {
    if (signal?.aborted) return { ok: false, outcome: 'aborted' };
    if (sitePorts?.capacity('D') === 0) return { ok: false, outcome: 'unavailable' };
    try {
      return await onPort('D', async route => {
        const client = clients('D');
        if (!client?.fetchPosts || clients.isActive?.('D') === false) return { ok: false, outcome: 'unavailable' };
        try {
          return await danbooruByPixiv(client, pid, catalogEgress(route, 'D'));
        } catch (error) {
          if (error?.name === 'AbortError' || error?.code === 'ABORT_ERR') return { ok: false, outcome: 'aborted' };
          console.warn('Danbooru Pixiv lookup failed', pid, error.message);
          return { ok: false, outcome: 'connection' };
        }
      }, { signal });
    } catch (error) {
      if (error?.name === 'AbortError' || error?.code === 'ABORT_ERR') return { ok: false, outcome: 'aborted' };
      throw error;
    }
  }

  async function supplement(records, signal) {
    const visited = new Set();
    for (const record of records) {
      if (signal?.aborted) break;
      const pid = record.source === 'P' ? record.sourcePid : pixivBacklinkOf(record)?.sourcePid;
      if (!pid || visited.has(pid)) continue;
      visited.add(pid);
      const found = await findDanbooru(pid, signal);
      if (!found.ok) {
        if (found.outcome === 'read_failed' || found.outcome === 'http_404') continue;
        break;
      }
      if (found.works.length) record.linkedPosts = found.works.map(post => postRecord('D', post));
    }
    return records;
  }

  // 绑定完成/启动查新的整账号目录回捞：P＝profile/all 全量 id → 逐 id 页记录
  //（目录目标＝targetUid 画师账号，Cookie＝authUid 授权身份，二审 r4 D4）；
  // D/Y 使用平台专用出口，posts 原生字段直接转为记录。
  async function fetchAccountRecords(platform, targetUid, authUid, { catalogTag, onCatalog, onCatalogFetched, detailAccountUids, onStart, onProgress, signal } = {}) {
    if (platform === 'P') {
      const r = await runObserved(
        pool, observe,
        pixivTask('catalog', authUid, detailAccountUids, 0),
        options => {
          onStart?.();
          return clients('P').fetchProfileAll(targetUid, options);
        },
      );
      // 137：listReached 只由本次真实尝试的出口记录得出——端口分配失败（tried 为空）未发请求，
      // 不是列表接口观测；取数事实据此决定证据，不按 outcome 字符串推断。
      if (!r.ok) throw Object.assign(new Error(`profile_all_failed:${r.outcome}`), {
        outcome: r.outcome,
        listReached: Array.isArray(r.tried) && r.tried.length > 0,
      });
      // 137：候选 ID 列表取得即上报（候选总数是真实事实），不等逐作品详情全部返回。
      if (onCatalog) await onCatalog(r.result.illustIds);
      return fetchIllustRecords('P', targetUid, r.result.illustIds, authUid, detailAccountUids, r.result.galleryWorks, onProgress);
    }
    const client = clients(platform);
    if (!client) throw new Error(`no_client_for_platform:${platform}`);
    // Manually bound Danbooru UIDs need a catalog tag from the site's artist record.
    const catalog = platform === 'D' && catalogTag == null && /^\d+$/.test(targetUid)
      ? { artistUid: String(targetUid) }
      : { tags: catalogTag ?? targetUid };
    // 135：D/Y 的整账号目录必须取全（分页直到短页），「遍历结束」才有真实依据。
    const res = await onPort(platform, route => {
      onStart?.();
      return client.fetchPosts({ ...catalog, egress: catalogEgress(route, platform, onProgress), fullCatalog: true });
    }, { signal });
    if (!res.ok) throw Object.assign(new Error(`posts_failed:${res.outcome}`), { outcome: res.outcome });
    const records = res.works.map(post => postRecord(platform, post));
    if (platform === 'Y') {
      // Y 站目录拉取完成后即刻释放 Y 站并发槽位，保留后续 Y→D supplement 补查不阻塞其他画师拉取 Y。
      onCatalogFetched?.();
      return supplement(records, signal);
    }
    return records;
  }

  function postRecord(platform, post) {
    return {
      source: platform,
      sourcePid: post.sourcePid,
      ...(post.parentId !== undefined && { parentId: post.parentId }),
      ...(post.hasChildren !== undefined && { hasChildren: post.hasChildren }),
      ...(post.imageCount !== undefined && { imageCount: post.imageCount }),
      contentKey: post.contentKey ?? null,
      ...(post.tags === undefined ? {} : { tags: post.tags }),
      ...(post.tagTypes === undefined ? {} : { tagTypes: post.tagTypes }),
      originUrl: post.originUrl ?? null,
      resolution: post.width != null && post.height != null ? `${post.width}x${post.height}` : null,
      // 原站上传日期透传（B05 §2.4 完整增量链：适配器输出 → recordFetcher → admission 唯一写库点）；
      // 缺失为 null，不用 created_at 替代（GM-018/020）。
      postedAt: post.postedAt ?? null,
    };
  }

  return { fetchAccountRecords, fetchIllustRecords, findDanbooru };
}

