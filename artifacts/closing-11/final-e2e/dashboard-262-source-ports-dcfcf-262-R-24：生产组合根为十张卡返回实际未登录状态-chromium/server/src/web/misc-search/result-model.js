// B09 第三段 seq 524（G-CAND-545）：把 GET /api/misc-search/batches/:id 的载荷整理成
// 四区渲染数据。纯函数：不碰 DOM、不碰网络、不重排组序（组序由服务端分组给出）。
// 数量只取载荷：组内＝images.length，区总数＝counts 原值，不在前端另算一份。
import {
  ATTEMPT_STATUS_LABELS,
  CANDIDATE_KIND_LABELS,
  IMAGE_STATUS_LABELS,
  NOT_QUERIED_REASONS,
  REASON_LABELS,
  VERIFY_ENTRY_LABEL,
  VERDICT_LABELS,
  VIEW_ARTIST_HINTS,
  labelOf,
} from './misc-search-labels.js';
import { SOURCE_IDS, SOURCE_LABELS } from '../../shared/misc-search-sources.js';
import { viewArtistAction } from './view-artist.js';

// 候选逐条摊平：来源站、候选链接、作者候选/ID、是否冲突。冲突只认服务端 judgeSourceResult
// 写在 attempt.verdict 上的判定（G545 第 2 段），前端不按候选作者数重算——两处判级会得出
// 与核实级候选规则不一致的结论（转载候选带作者会被误算成冲突）。
function candidatesOf(image) {
  const rowsBySource = new Map();
  const rows = [];
  for (const attempt of image.attempts ?? []) {
    const candidates = attempt.candidates ?? [];
    const sourceConflict = attempt.verdict === 'conflict';
    const sourceRows = [];
    for (const candidate of candidates) {
      const row = {
        sourceId: attempt.sourceId,
        sourceLabel: labelOf(SOURCE_LABELS, attempt.sourceId),
        workUrl: candidate.workUrl ?? null,
        originalUrl: candidate.originalUrl ?? null,
        kindLabel: labelOf(CANDIDATE_KIND_LABELS, candidate.kind),
        artistId: candidate.artist?.id ?? null,
        artistName: candidate.artist?.name ?? null,
        conflict: sourceConflict,
      };
      sourceRows.push(row);
      rows.push(row);
    }
    rowsBySource.set(attempt.sourceId, sourceRows);
  }
  return { rows, rowsBySource };
}

// 未核实区的人工出口：复用既有单画师检索（@B03 seq 505 的确认与添加），不新建第二套注册。
// 检索词只取本次真实候选里的作者名，取不到就开空检索——不预设、不猜身份。
function verifyEntryOf(candidates) {
  const term = candidates.find((candidate) => candidate.artistName)?.artistName ?? '';
  return { label: VERIFY_ENTRY_LABEL, hint: VIEW_ARTIST_HINTS.unregistered, target: { kind: 'artist-search', term } };
}

// 每张图固定三行来源状态（顺序取自共享目录）：已查询的取 attempts，未查询的取 notQueried，
// 两者都没有就如实留空——不补一条「已查询」冒充。
function sourceRowsOf(image, rowsBySource) {
  const queried = new Map((image.attempts ?? []).map((attempt) => [attempt.sourceId, attempt]));
  const skipped = new Map((image.notQueried ?? []).map((entry) => [entry.sourceId, entry]));
  return SOURCE_IDS.map((sourceId) => {
    const attempt = queried.get(sourceId);
    if (attempt !== undefined) {
      return {
        sourceId,
        label: labelOf(SOURCE_LABELS, sourceId),
        state: 'queried',
        statusLabel: labelOf(ATTEMPT_STATUS_LABELS, attempt.status),
        verdictLabel: labelOf(VERDICT_LABELS, attempt.verdict),
        reasonLabel: attempt.reason === null || attempt.reason === undefined
          ? ''
          : labelOf(REASON_LABELS, attempt.reason),
        candidates: rowsBySource.get(sourceId) ?? [],
      };
    }
    const entry = skipped.get(sourceId);
    return {
      sourceId,
      label: labelOf(SOURCE_LABELS, sourceId),
      state: entry === undefined ? 'absent' : 'not_queried',
      statusLabel: '',
      verdictLabel: '',
      reasonLabel: entry === undefined ? '' : labelOf(NOT_QUERIED_REASONS, entry.reason),
      candidates: [],
    };
  });
}

export function imageRowOf(image) {
  const { rows, rowsBySource } = candidatesOf(image);
  return {
    imageId: image.imageId,
    relPath: image.relPath,
    sha256: image.sha256,
    status: image.status,
    statusLabel: labelOf(IMAGE_STATUS_LABELS, image.status),
    trustedUrl: image.originalUrl,
    failureLabel: labelOf(REASON_LABELS, image.failureReason),
    sources: sourceRowsOf(image, rowsBySource),
    candidates: rows,
  };
}

// 未核实区每行都要能人工处理：证据不足、冲突、失败都进同一条既有单画师核实流程。
function undecidedRowOf(image) {
  const row = imageRowOf(image);
  return { ...row, verifyAction: verifyEntryOf(row.candidates) };
}

export function resultZones(data) {
  return {
    groups: (data.groups ?? []).map((group) => ({
      // 来源限定标识贯穿：rowKey 是渲染 key 与展开状态的唯一依据，页面不再降为裸 ID。
      rowKey: group.key,
      artist: group.artist,
      name: group.artist.name === '' ? `ID ${group.artist.id}` : group.artist.name,
      count: group.images.length,
      images: group.images.map(imageRowOf),
      action: viewArtistAction(group.viewArtist),
      viewArtist: group.viewArtist,
    })),
    pending: (data.pending ?? []).map(imageRowOf),
    unknown: (data.unknown ?? []).map(undecidedRowOf),
    conflict: (data.conflict ?? []).map(undecidedRowOf),
    failed: (data.failed ?? []).map(undecidedRowOf),
  };
}

export function zoneTotals(data) {
  const counts = data.counts ?? {};
  return {
    verified: counts.verified ?? 0,
    pending: counts.pending ?? 0,
    unknown: counts.no_match ?? 0,
    conflict: counts.conflict ?? 0,
    failed: counts.failed ?? 0,
  };
}
