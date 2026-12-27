import sharp from 'sharp';
import { contentKeyOfBytes } from '../library/content-key.js';
import { isAnimatable } from '../image/format.js';
import { confirmedPixivWork, pixivShortLinkOf } from '../platform/source-url.js';
import { pixivBacklinkOf } from '../platform/works/pixiv-backlink.js';

async function readPixivBacklink(originUrl, readPixivLink) {
  const direct = pixivBacklinkOf({ originUrl });
  if (direct) return { id: direct.sourcePid, page: direct.page, retry: false };
  const lead = pixivShortLinkOf(originUrl);
  if (!lead) return { id: null, retry: false };
  const { finalUrl, ok, retry } = await readPixivLink(lead.url);
  // 404/挑战/登录受限等非成功终点不是可信证据；与手动识别路径一致，保留未确认（F-04）。
  const work = ok ? confirmedPixivWork(lead, finalUrl) : null;
  return { id: work?.workId ?? null, retry };
}

export async function pixivBacklinks({ groups, lookup, readPixivLink, isCurrent }) {
  const pairs = [];
  let retry = false;
  for (const { samples, results } of groups) {
    for (const [index, anchor] of samples.entries()) {
      if (!isCurrent()) return null;
      const reading = results[index];
      retry ||= reading.retry;
      const link = await readPixivBacklink(reading.work?.originUrl, readPixivLink);
      retry ||= link.retry;
      if (!link.id || !isCurrent()) continue;
      const target = { source: 'P', id: link.id };
      const result = await lookup(target);
      if (!isCurrent()) return null;
      retry ||= result.retry;
      pairs.push({ anchor, target, result });
    }
  }
  return crossSourceBatch('P', pairs, retry);
}

async function renderedPixels(bytes) {
  return sharp(bytes).autoOrient().toColourspace('srgb').ensureAlpha().raw({ depth: 'ushort' })
    .toBuffer({ resolveWithObject: true });
}

async function verifyYandeImage(anchor, work, readLocalImage, readYandeImage) {
  if (anchor.contentKey && anchor.contentKey === work?.contentKey) return { same: true, retry: false };
  if (!work?.fileUrl) return { same: false, retry: false };
  const { bytes, retry } = await readYandeImage(work.fileUrl);
  if (!bytes) return { same: false, retry };
  try {
    const local = await readLocalImage(anchor.relPath);
    if (isAnimatable({ bytes: local }) || isAnimatable({ bytes })) return { same: false, retry: false };
    const [a, b] = await Promise.all([renderedPixels(local), renderedPixels(bytes)]);
    const same = a.info.width === b.info.width && a.info.height === b.info.height && a.data.equals(b.data);
    return { same, retry: false };
  } catch {
    return { same: false, retry: false };
  }
}

function enoughBacklinks(pairs) {
  const solo = pairs.filter(({ result }) => !result.retry && result.outcome === 'ok' && result.candidates.length === 1);
  const groups = Map.groupBy(solo, ({ result }) => result.candidates[0].accountUid);
  return groups.size > 0 && [...groups.values()].every(group => independentWorkCount(group) >= 2);
}

export async function yandeBacklinks({ pixiv, directOnly, lookup, findYande, searchYandeImages, readPixivLink, readLocalImage, readYandeImage, isCurrent }) {
  const pairs = [];
  let retry = false;
  const samples = pixiv.backlinkSamples ?? pixiv.samples;
  // Y 待办即使初样未命中也按 PID 补查。普通扫描仍需先有线索，额外作品不上传搜图。
  const sampled = new Set(samples);
  const remaining = pixiv.all.filter(work => !sampled.has(work));
  const unmatched = [];
  async function collect(anchor, linkedIds) {
    const ids = linkedIds.size ? linkedIds : new Set(await searchYandeImages(anchor));
    for (const id of ids) {
      if (!isCurrent()) break;
      const target = { source: 'Y', id };
      const result = await lookup(target);
      if (!isCurrent()) break;
      retry ||= result.retry;
      // 标签查询明确为空且没有任何账号，不能算第二件作品。部分解析和故障仍参与仲裁。
      if (result.missingTagsOnly && !result.candidates.length) continue;
      const link = await readPixivBacklink(result.work?.originUrl, readPixivLink);
      retry ||= link.retry;
      if (link.retry || (link.id && link.id !== anchor.id)) continue;
      if (!linkedIds.has(id)) {
        if (!isCurrent()) break;
        const image = await verifyYandeImage(anchor, result.work, readLocalImage, readYandeImage);
        retry ||= image.retry;
        if (!image.same) continue;
      }
      pairs.push({ anchor, target, result });
    }
  }
  for (const anchor of [...samples, ...remaining]) {
    const extra = !sampled.has(anchor);
    if (extra && ((!pairs.length && !pixiv.backlinkSamples) || enoughBacklinks(pairs))) break;
    if (!isCurrent()) break;
    const found = await findYande(anchor.id, isCurrent);
    retry ||= found.retry;
    if (!isCurrent() || !found.ok) continue;
    const linkedIds = new Set();
    for (const work of found.works) {
      if (!isCurrent()) break;
      const link = await readPixivBacklink(work.originUrl, readPixivLink);
      retry ||= link.retry;
      if (link.id === anchor.id) linkedIds.add(work.sourcePid);
    }
    if (!isCurrent()) break;
    // 优先阶段全库校验尚未完成。只对命中的额外作品核实在场字节，变更交给完整扫描。
    if (directOnly && extra && linkedIds.size) {
      try {
        if (contentKeyOfBytes(await readLocalImage(anchor.relPath)) !== anchor.contentKey) break;
      } catch {
        break;
      }
    }
    if (!linkedIds.size) {
      if (extra) continue;
      // 已有命中且还有 PID 可补查时先核来源。首条线索仍在当前样本内完成搜图。
      if (directOnly && pairs.length && remaining.length) {
        unmatched.push(anchor);
        continue;
      }
    }
    await collect(anchor, linkedIds);
  }
  if (unmatched.length && !retry && !enoughBacklinks(pairs)) {
    for (const anchor of unmatched) {
      if (!isCurrent()) break;
      await collect(anchor, new Set());
    }
  }
  return crossSourceBatch('Y', pairs, retry);
}

export async function danbooruBacklinks({ works, lookup, findDanbooru, readPixivLink, isCurrent }) {
  const anchors = new Map();
  let retry = false;
  for (const anchor of works.get('P')?.all ?? []) anchors.set(anchor.id, [anchor]);
  for (const anchor of works.get('Y')?.all ?? []) {
    if (!isCurrent()) break;
    const reading = await lookup(anchor);
    const originUrl = reading.work?.originUrl;
    const link = await readPixivBacklink(originUrl, readPixivLink);
    retry ||= reading.retry || link.retry;
    if (!link.id) continue;
    const group = anchors.get(link.id) ?? [];
    group.push({ ...anchor, page: link.page });
    anchors.set(link.id, group);
  }
  const pairs = [];
  const local = new Set(works.get('D')?.all.map(work => work.id));
  for (const [pid, group] of anchors) {
    if (!isCurrent()) break;
    const found = await findDanbooru(pid);
    retry ||= found.retry;
    for (const post of found.works ?? []) {
      if (!isCurrent()) break;
      if (local.has(post.sourcePid)) continue;
      const target = { source: 'D', id: post.sourcePid };
      const result = await lookup(target);
      retry ||= result.retry;
      const link = result.work && pixivBacklinkOf(result.work);
      if (link?.sourcePid !== pid) continue;
      const anchor = group.find(work => work.source === 'P' || (link.page && work.page === link.page))
        ?? group.find(work => (!work.page || !link.page) && work.contentKey && work.contentKey === result.work.contentKey)
        ?? group.find(work => !work.page || !link.page);
      if (anchor) pairs.push({ anchor, target, result });
    }
  }
  return crossSourceBatch('D', pairs, retry);
}

// A shared source work, identical local bytes or a shared target PID joins evidence into one group.
export function independentWorkCount(pairs) {
  const parents = new Map();
  function root(key) {
    while (parents.has(key)) {
      const parent = parents.get(key);
      if (parents.has(parent)) parents.set(key, parents.get(parent));
      key = parent;
    }
    return key;
  }
  for (const { anchor, target, result } of pairs) {
    if (!anchor) continue; // 画师页作品链接只有目标 PID，仍参与下方按目标去重。
    const sourceRoot = root(`work:${anchor.source}:${anchor.id}`);
    if (anchor.contentKey) {
      const hashRoot = root(`hash:${anchor.contentKey}`);
      if (hashRoot !== sourceRoot) parents.set(hashRoot, sourceRoot);
    }
    const targetRoot = root(`target:${target.id}`);
    if (sourceRoot !== targetRoot) parents.set(targetRoot, sourceRoot);
    const pid = target.source === 'D' && result?.work && pixivBacklinkOf(result.work)?.sourcePid;
    if (pid) {
      const pidRoot = root(`pixiv:${pid}`);
      if (pidRoot !== sourceRoot) parents.set(pidRoot, sourceRoot);
    }
  }
  return new Set(pairs.map(({ target }) => root(`target:${target.id}`))).size;
}

function crossSourceBatch(source, pairs, retry) {
  return {
    source,
    samples: pairs.map(({ anchor }) => anchor),
    targets: pairs.map(({ target }) => target),
    results: pairs.map(({ result }) => result),
    sufficient: !retry && independentWorkCount(pairs) >= 2,
    retry,
  };
}
