// 归属判定唯一定义点（方案 §3.1/§3.2）：生效归属派生（542/484/552）、552 两判定、
// 归档目标解析与参与画师视图包含（479）、冲突闸门（495）。
// 生效归属的写入只经本文件 applyOwnerDecision / restoreOwnershipSnapshot，调用方仅 review.js
// 结论应用一处（HTTP 层无第二写入口）；绑定事实唯一出处＝identity account 表（[选择] S4）。
// 主进程注入仓储。只读线程注入本线程的快照连接，仓储不跨线程、不向外暴露。
import { createAttributionRepository } from './repository.js';
import { conflict } from '../errors.js';
import { toFolderName } from '../library/naming.js';

// 生效归属唯一写入口（473/479/482/483/486/496）。undefined＝该列本次不动，null＝清除；
// 参与行只增删、不作其他语义（参与事实即行存在，证据存 review 侧）。
export function applyOwnerDecision(attributionRepo, { pid, setMainArtist, addParticipants = [], removeParticipants = [], setYid, setArchiveSociety, setPLinkState }) {
  if (!Number.isInteger(pid)) throw conflict('invalid_pid');
  return attributionRepo.transaction(() => {
    const patch = {};
    if (setMainArtist !== undefined) patch.mainArtistId = setMainArtist;
    if (setYid !== undefined) patch.yid = setYid;
    if (setArchiveSociety !== undefined) patch.archiveSocietyId = setArchiveSociety;
    if (setPLinkState !== undefined) patch.pLinkState = setPLinkState;
    if (Object.keys(patch).length) attributionRepo.upsertAttribution(pid, patch);
    for (const artistId of addParticipants) attributionRepo.addParticipant(pid, artistId);
    for (const artistId of removeParticipants) attributionRepo.removeParticipant(pid, artistId);
    return {
      attribution: attributionRepo.getAttribution(pid),
      participants: attributionRepo.listParticipants(pid).map((p) => p.artist_id),
    };
  });
}

// 撤销恢复的快照与还原（492：真实恢复作用范围内原状态，不只改前端显示）。
// 快照＝pid 行级原值；还原＝按原值整体写回（原无行则删行）。
export function captureOwnershipSnapshot(attributionRepo, pid) {
  return {
    pid,
    attribution: attributionRepo.getAttribution(pid),
    participants: attributionRepo.listParticipants(pid).map((p) => p.artist_id),
  };
}

export function restoreOwnershipSnapshot(attributionRepo, snapshot) {
  return attributionRepo.transaction(() => {
    const prev = snapshot.attribution;
    if (prev) {
      attributionRepo.upsertAttribution(snapshot.pid, {
        yid: prev.yid,
        mainArtistId: prev.mainArtistId,
        archiveSocietyId: prev.archiveSocietyId,
        pLinkState: prev.pLinkState,
      });
    } else {
      attributionRepo.deleteAttribution(snapshot.pid);
    }
    for (const artistId of attributionRepo.listParticipants(snapshot.pid).map((p) => p.artist_id)) {
      attributionRepo.removeParticipant(snapshot.pid, artistId);
    }
    for (const artistId of snapshot.participants) {
      attributionRepo.addParticipant(snapshot.pid, artistId);
    }
    return attributionRepo.getAttribution(snapshot.pid);
  });
}

// 495 冲突闸门（唯一判定点）：存在 open 的 source_conflict 事项即拒绝新归属结论；
// open 事项经端点 #2 受理建立（kind='source_conflict'、subjectKey=pid）；人工裁决后恢复。
// 无冲突事项不受累（调用方只在归属类结论路径上调用本函数）。
export function assertNotConflictPaused(attributionRepo, pid) {
  if (attributionRepo.hasOpenConflict(pid)) throw conflict('conflict_paused');
}

// 542/484/552 生效归属派生（[选择] S4：读时按现行 account 绑定计算，解除绑定无需回写即恢复正确）。
// 输入＝attribution 持久投影＋identity 仓储现行绑定；输出＝该作品的生效归属视图。
// 返回视图带主作者/参与画师的现行画师状态与绑定账号（解除绑定后 status 即反映恢复，不回写任何行）。
export function effectiveOwnership(attributionRepo, identityRepo, pid) {
  const attribution = attributionRepo.getAttribution(pid);
  const participants = attributionRepo.listParticipants(pid).map((p) => {
    const artist = identityRepo.getArtist(p.artist_id);
    return {
      artistId: p.artist_id,
      status: artist ? artist.status : null,
      boundAccounts: identityRepo.listAccounts(p.artist_id).length,
    };
  });
  const mainArtist = attribution && attribution.mainArtistId !== null
    ? (() => {
        const artist = identityRepo.getArtist(attribution.mainArtistId);
        return {
          artistId: attribution.mainArtistId,
          status: artist ? artist.status : null,
          boundAccounts: identityRepo.listAccounts(attribution.mainArtistId).length,
        };
      })()
    : null;
  return {
    pid,
    yid: attribution ? attribution.yid : null,
    mainArtist,
    participants,
    pLinkState: attribution ? attribution.pLinkState : 'none',
    archiveSocietyId: attribution ? attribution.archiveSocietyId : null,
  };
}

// 479/495 可信社团归属唯一谓词：有社团归属且证据无矛盾（无 open source_conflict）。
// 输入＝repository 归属行（getAttribution 产物，含 pid）；归档目标、画师视图、受理边界三处共用，
// 同一持久事实不得得出两个相反可信性结论（不重复实现冲突判定）。
export function trustedSocietyAttribution(attributionRepo, attribution) {
  if (!attribution || attribution.archiveSocietyId === null) return false;
  return !attributionRepo.hasOpenConflict(attribution.pid);
}

// 479 归档目标解析：可信社团归属→唯一社团文件夹名（naming.js 派生，沿用非法字符替换约束）；
// 否则 undecided，不猜测（标签未知/同名冲突/证据矛盾时归 B06 的下载执行不会拿到目标）。
export function resolveArchiveTarget(attributionRepo, identityRepo, pid) {
  const attribution = attributionRepo.getAttribution(pid);
  if (!trustedSocietyAttribution(attributionRepo, attribution)) {
    return { target: 'undecided', societyId: attribution ? attribution.archiveSocietyId : null };
  }
  const societyId = attribution.archiveSocietyId;
  const society = identityRepo.getSociety(societyId);
  if (!society || !society.name) return { target: 'undecided', societyId };
  const { localName } = toFolderName(society.name);
  return { target: localName, societyId };
}

// 479 参与画师视图包含判定（与 resolveArchiveTarget 同一可信社团归属谓词）：
// 输入＝repository 持久投影（work_participant＋work_attribution.archive_society_id，唯一写入＝结论应用，
// 原始证据 review_item.evidence 可回查）；查询期不推断、不联网；普通合作（无可信社团归属）不纳入。
// 输出＝应包含的社团合作作品条目（同一 pid＋societyId，不携带第二落盘目标）。
export function societyWorksForArtist(attributionRepo, artistId) {
  const pids = attributionRepo.listParticipantWorks(artistId).map((p) => p.pid);
  const entries = [];
  for (const pid of pids) {
    const attribution = attributionRepo.getAttribution(pid);
    if (!trustedSocietyAttribution(attributionRepo, attribution)) continue;
    entries.push({ pid, societyId: attribution.archiveSocietyId });
  }
  return entries;
}

// 552 来源事实持久读回投影：只从原库（review_item.evidence 的结构化 source 条目）与现行绑定读回，
// 不重放夹具、不再传 uploadedAt/platform（§6.1 持久读回协议）。上传者引用键经现行 account 绑定解析。
export function sourceProjection(attributionRepo, identityRepo, pid) {
  const items = attributionRepo.listItems({ kind: 'source_link', subject: String(pid) });
  const facts = [];
  for (const item of items) {
    for (const entry of item.evidence) {
      if (entry.type !== 'source') continue;
      const bound = identityRepo.listAccountsByPlatformUid(entry.uploaderPlatform, entry.uploaderUid);
      facts.push({
        sourceWorkId: entry.sourceWorkId,
        platform: entry.platform,
        uploadedAt: entry.uploadedAt,
        uploaderArtistId: bound.length ? bound[0].artist_id : null,
      });
    }
  }
  return facts;
}

// 473/479/486 瀑布流只读投影：归属事实按作品身份读回，供瀑布流域经组合根注入消费。
// 一个作品可有多条同平台来源行（display-source.js:17）：归属行以 pid 为键，Y 独立入库时以 yid 定位。
// 代表该作品的归属行＝第一条未被判争议/未失效的 P 行；否则第一条有归属的 Y 行。争议 P 行不得
// 代表作品归属（486），也不得因它改变画师归属或归档目标（F-03）。
// 只读、无状态；可信社团谓词与归档目标复用本文件唯一实现，不另判一份。
// 消费方＝waterfall/released-facts（逐行争议位）、waterfall/repository（473/479 视图与社团视图）、
// download/domain（479 归档目标）。
export function createAttributionFacts({ db, attributionRepo = createAttributionRepository(db), identityRepo }) {
  function authoritativeRowOf(sources) {
    const rows = Array.isArray(sources) ? sources : [];
    for (const row of rows) {
      if (row.source !== 'P' || row.status === 'unavailable_confirmed') continue;
      const attribution = attributionRepo.getAttribution(Number(row.sourcePid));
      if (attribution && attribution.pLinkState !== 'disputed') return attribution;
    }
    for (const row of rows) {
      if (row.source !== 'Y') continue;
      const attribution = attributionRepo.getAttributionByYid(String(row.sourcePid));
      if (attribution && attribution.pLinkState !== 'disputed') return attribution;
    }
    return null;
  }
  function factsOfAttribution(attribution) {
    return {
      pid: attribution.pid,
      mainArtistId: attribution.mainArtistId,
      participants: attributionRepo.listParticipants(attribution.pid).map((p) => p.artist_id),
    };
  }
  // 486：逐 P 行的争议位（展示/取件/预览共用 display-source#isUsableSource）。
  function pLinkStateOf(pid) {
    return attributionRepo.getAttribution(pid)?.pLinkState ?? null;
  }
  function factsOfCard(card) {
    const attribution = authoritativeRowOf(card?.sources);
    return attribution ? factsOfAttribution(attribution) : null;
  }
  // 479①：按作品身份解析唯一下载归档目标；无可信社团归属→null（沿用画师目录）。
  function archiveFolderOfCard(card) {
    const attribution = authoritativeRowOf(card?.sources);
    if (!attribution) return null;
    const target = resolveArchiveTarget(attributionRepo, identityRepo, attribution.pid);
    return target.target === 'undecided' ? null : target.target;
  }
  // 479 独立社团视图：该社团名下的全部可信作品 pid（同一可信社团谓词，不另判一份）。
  function societyPidsOf(societyId) {
    return attributionRepo.listAttributionsBySociety(societyId)
      .filter((attribution) => trustedSocietyAttribution(attributionRepo, attribution))
      .map((attribution) => attribution.pid);
  }
  const societyWorksOfArtist = artistId => societyWorksForArtist(attributionRepo, artistId).map(entry => entry.pid);
  return { pLinkStateOf, factsOfCard, societyPidsOf, societyWorksOfArtist, archiveFolderOfCard };
}

const DEFAULT_PLATFORM_ORDER = Object.freeze([
  'p', 'y', 'd',
  'twitter', 'bluesky', 'skeb', 'misskey', 'pawoo', 'artstation',
  'deviantart', 'tumblr', 'newgrounds', 'bilibili', 'weibo', 'lofter',
  'g', 'r34',
]);

// 552 主来源判定（判定①+②唯一实现）：输入＝repository 读回的持久来源事实投影
//（sourceWorkId/platform/uploadedAt，uploadedAt＝来源侧原始上传时间，不以本地入库时间代替）。
// ①同平台重复相同原图→主来源＝uploadedAt 较早者（只认来源侧 uploadedAt，写入顺序不作依据）；
// ②跨平台按通用来源顺序（默认 P>Y>D→一手站→图站，也可传入外部优先序）排序；
// ③返回＝主来源标识＋保留关联标识集合（其余来源保留，选择非删除）。
// 同平台组内有条目缺 uploadedAt 且不止一条时主来源不判定（不猜测），全部关联保留。
export function resolveMainSource(facts, order = null) {
  if (facts.length === 0) return { main: null, mainPlatform: null, associated: [] };
  const effectiveOrder = (order ?? DEFAULT_PLATFORM_ORDER).map((source) => String(source).toLowerCase());
  const priorityOf = (platform) => effectiveOrder.indexOf(String(platform ?? '').toLowerCase());
  const ranked = [...facts].sort((a, b) => {
    const pa = priorityOf(a.platform);
    const pb = priorityOf(b.platform);
    if (pa !== pb) {
      if (pa === -1) return 1;
      if (pb === -1) return -1;
      return pa - pb;
    }
    return 0;
  });
  const mainPlatform = ranked[0].platform;
  const topGroup = ranked.filter((f) => f.platform === mainPlatform);
  let main = null;
  if (topGroup.length === 1) {
    main = topGroup[0].sourceWorkId;
  } else {
    const withTime = topGroup.every((f) => typeof f.uploadedAt === 'string' && f.uploadedAt !== '');
    if (withTime) {
      const earliest = topGroup.reduce((acc, f) => (f.uploadedAt < acc.uploadedAt ? f : acc));
      main = earliest.sourceWorkId;
    }
  }
  const associated = facts.filter((f) => f.sourceWorkId !== main).map((f) => f.sourceWorkId);
  return { main, mainPlatform, associated };
}
