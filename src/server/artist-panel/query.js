import { createRequire } from 'node:module';
const native = createRequire(import.meta.url)('../native/kernel.node');
// 画师侧栏读模型：跨域只读组装，不写表（方案 §3.3）。
// 身份域可读部分：画师行、名称、账号、勾选与待确认状态（M1/M2 既有消费面，形状不变）。
// 账号健康域可读部分（M3 新增消费面 = 前端 GET /api/artist-panel，§5.1 / SR-M3-B06）：调用方传入
// health = 账号健康域仓储（只读函数，经注入、本文件不 import 上层域）时，各账号记录并入 health
// （状态 / 最近判定 / open 故障含共享标识 issue 与最近事件 detail）。
// 144/25：优先用已核实主页。Y/D 的数字画师 ID 可直达适配器使用的档案页。
import { basename } from 'node:path';
import { hoverNames, artistDisplayName, folderChoice } from '../identity/names.js';
import { galleryBooruOrigin, galleryBooruUrl } from '../../shared/gallery-booru.js';
import { artistSites, bindingSources } from '../platform/artist-sites.js';
import { artistUrl, firstPartyOrigin } from '../platform/firstparty.js';
import { verifiedHomepageUrl } from '../identity/account-homepage.js';
import { booruArtistUrl, homepageUrl } from '../platform/profile.js';
import { isMainSource } from '../crawl/source-order.js';
import { pinyinMatches } from '../search-match.js';
import { parseIdentifyId } from '../../shared/identify-id.js';

// 已由作品作者核实的 P UID 可用于导航。派生地址不回写绑定证据或健康记录。
function accountLink(account, platformBaseUrl, originOf) {
  const verified = verifiedHomepageUrl(account, platformBaseUrl);
  if (verified) return verified;
  if (firstPartyOrigin(account.platform)) return artistUrl(account.platform, account.account_uid);
  if (galleryBooruOrigin(account.platform)) return galleryBooruUrl(account.platform, account.catalogTag ?? account.account_uid);
  if (!isMainSource(account.platform)) {
    const origin = originOf(account.platform);
    if (!origin) return null;
    return /^\d+$/.test(account.account_uid) ? booruArtistUrl('Y', account.account_uid, origin)
      : `${origin}/post?tags=${encodeURIComponent(account.account_uid)}`;
  }
  if (!/^[1-9]\d*$/.test(account.account_uid)) return null;
  if (account.platform === 'P' && platformBaseUrl && account.binding_origin === 'auto') {
    return homepageUrl('P', account.account_uid, platformBaseUrl);
  }
  return booruArtistUrl(account.platform, account.account_uid);
}

export function listArtistPanel(repo, options) {
  return captureArtistPanel(repo, options)();
}

// 同一快照取齐事实，释放读事务后再组装画师行和匹配拼音。
export function captureArtistPanel(repo, { q = '', health = null, societies = null, crawlOf, newSiteOf, otherSourceKeys, originOf, folders, artistIdsForWork, platformBaseUrl = null } = {}) {
  const needle = q.trim();
  // 健康域一次读出：open 故障按账号归组；事件 detail 经 faultId → issue 归到共享故障
  // （fault_event 读回携带 faultId；voided 审计无归属故障行，不参与 detail），末条最新。
  const faultState = health === null ? null : health.getFaultState();
  const archiveConfirmedSubjects = new Set(repo.listEvents('archive_confirmed').map((event) => event.subject));
  const enabledOtherSources = otherSourceKeys?.().filter((key) => !isMainSource(key));
  const records = health?.readRecords();
  const selected = new Set(repo.listSelection());
  const nameReads = repo.readArtistNames();
  const nameOrder = nameReads.nameSourceOrder();
  const classified = repo.classifiedSources?.();
  const accounts = repo.listAllAccounts();
  const artists = repo.listArtists();
  const origins = new Map();
  for (const platform of new Set(accounts.map(account => account.platform))) {
    if (!isMainSource(platform) && !firstPartyOrigin(platform) && !galleryBooruOrigin(platform)) {
      origins.set(platform, originOf?.(platform));
    }
  }
  const id = parseIdentifyId(needle);
  const workSearch = id?.kind === 'work' && !id.bare;
  const hits = workSearch ? artistIdsForWork(id)
    : needle ? new Set(repo.searchArtists(needle).map(hit => hit.id)) : null;
  const groups = societies ? societies.listForPanel() : [];
  return () => projectPanel({
    faultState, archiveConfirmedSubjects, enabledOtherSources, records, selected, nameReads,
    nameOrder, classified, accounts, artists, origins, needle, workSearch, hits, groups,
    folders, platformBaseUrl, crawlOf, newSiteOf,
  });
}

function projectPanel({
  faultState, archiveConfirmedSubjects, enabledOtherSources, records, selected, nameReads,
  nameOrder, classified, accounts: allAccounts, artists: allArtists, origins, needle, workSearch,
  hits, groups, folders, platformBaseUrl, crawlOf, newSiteOf,
}) {
  const resolvedByAccount = new Map();
  const openFaultsByAccount = new Map();
  if (faultState !== null) {
    const detailByIssue = new Map();
    const issueByFaultId = new Map(faultState.faults.map((f) => [f.id, f.issue]));
    for (const e of faultState.events) {
      const issue = issueByFaultId.get(e.faultId);
      if (issue !== undefined) detailByIssue.set(issue, e.detail);
    }
    for (const f of faultState.faults) {
      if (f.state === 'resolved') {
        const issues = resolvedByAccount.get(f.accountId) ?? [];
        issues.push(f.issue);
        resolvedByAccount.set(f.accountId, issues);
        continue;
      }
      if (f.state !== 'open') continue;
      const list = openFaultsByAccount.get(f.accountId) ?? [];
      // 172（B14 批内移交 M4）：open 故障携带共享标识 issue，右键入口经同一 sharedIssueId
      // 指向同一处理对象；M3 不自建第二套处理区，F13 宿主随 M4 建面即接。
      list.push({ issue: f.issue, kind: f.kind, detail: detailByIssue.get(f.issue) ?? '' });
      openFaultsByAccount.set(f.accountId, list);
    }
  }
  const accountsByArtist = native.group(allAccounts, new Map());
  const artistsWithBindings = allArtists.map(artist => ({
    artist, bindings: accountsByArtist.get(artist.id) ?? [],
  }));
  const sites = bindingSources([...(enabledOtherSources ?? []),
    ...artistsWithBindings.flatMap(({ bindings }) => bindings.map(account => account.platform))]);
  const byPlatform = new Map(sites.map(site => [site.platform, site]));
  const sortedOthers = enabledOtherSources && sites.filter(site => enabledOtherSources.includes(site.platform));
  const badges = new Map(sites.map(site => [site.platform.toLowerCase(), site.badge]));
  const platformOrigin = platform => origins.get(platform);
  const rows = artistsWithBindings.map(({ artist, bindings }) => {
    const names = hoverNames(nameReads, artist.id, bindings);
    const choice = folderChoice(nameReads.currentSourceNames(artist.id), {
      order: nameOrder,
      classified,
    });
    const source = choice.source === 'ywiki' ? 'y' : choice.source;
    const folder = folders?.get(artist.id);
    let accounts = bindings.map((account) => ({
      id: account.id,
      ...byPlatform.get(account.platform),
      accountUid: account.account_uid,
      displayName: account.display_name,
      status: account.status,
      homepageUrl: accountLink(account, platformBaseUrl, platformOrigin),
    }));
    if (records) {
      accounts = accounts.map((account) => {
        const rec = records(account.id);
        return {
          ...account,
          archiveConfirmed: archiveConfirmedSubjects.has(`account:${account.id}`),
          health: {
            state: rec.state,
            resolvedIssues: rec.plan.lastVerdict === 'success' ? resolvedByAccount.get(account.id) ?? [] : [],
            faults: openFaultsByAccount.get(account.id) ?? [],
          },
        };
      });
    }
    return {
      artistId: artist.id,
      name: artistDisplayName(nameReads, artist.id, bindings) ?? (folder ? basename(folder) : null),
      folderSource: badges.get(source) ?? null,
      status: artist.status,
      selected: selected.has(artist.id),
      formerNames: names.formerNames,
      aliases: names.aliases,
      platformNames: names.platformNames,
      accounts,
      ...crawlOf?.(artist.id),
      ...newSiteOf?.(artist.id),
      ...(enabledOtherSources && {
        // G152/F-11：停用账号在界面隐藏；一个来源组内没有可用账号时整组不出现，
        // 否则入口与浮层会保留无按钮的空壳（可见性事实只由 health.state 判定）。
        otherSources: sortedOthers
          .map(({platform}) => ({ platform, accounts: accounts.filter((account) => account.platform === platform) }))
          .filter((group) => group.accounts.some((account) => account.health?.state !== 'disabled')),
      }),
      // 558：账号待确认状态随画师行显示，不落独立页面。
      pendingArchive: accounts.some((account) => account.status === 'pending_archive'),
    };
  });
  // R17：匹配语义只有一份（names.js → repository.searchArtists 的单条 SQL）；
  // 侧栏只消费命中 id 集合，不再自行按名称字段过滤。
  let artists = rows;
  if (workSearch) {
    artists = rows.filter((row) => hits.has(row.artistId));
  } else if (needle) {
    // 354/355 列表面：拼音派生只对真实中文显示名称（row.name）生效；有效别名/平台名
    // 已在 searchArtists 的普通文本包含里命中，不再派生拼音（授权边界，不扩大语义）。
    // 派生表示不落库、不改身份数据。多词 AND 不引入画师列表（361 仅成果页）。
    for (const row of rows) {
      if (hits.has(row.artistId)) continue;
      if (pinyinMatches(row.name, needle)) hits.add(row.artistId);
    }
    artists = rows.filter((row) => hits.has(row.artistId));
  }
  return {
    artists,
    bindingSources: artistSites(enabledOtherSources ?? []),
    counts: { total: rows.length },
    // 474 plan(1) 混排读面（M4）：confirmed 且有证据的社团条目与个人画师同 payload 返回；
    // societies 读面经组合根注入（identity/societies.js#listForPanel，本文件不 import identity/societies）。
    societies: groups,
  };
}
