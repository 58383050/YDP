import sharp from 'sharp';
import { isAnimatable } from '../image/format.js';
import { pixivShortLinkOf, workLinkOf } from '../platform/source-url.js';

async function readPixivBacklink(originUrl, readPixivLink) {
  const direct = workLinkOf(originUrl);
  if (direct?.source === 'P') return { id: direct.workId, retry: false };
  const lead = pixivShortLinkOf(originUrl);
  if (!lead) return { id: null, retry: false };
  const { finalUrl, ok, retry } = await readPixivLink(lead.url);
  const work = workLinkOf(finalUrl);
  // 404/挑战/登录受限等非成功终点不是可信证据；与手动识别路径一致，保留未确认（F-04）。
  const matches = ok && work?.source === 'P' && work.workId === lead.workId;
  return { id: matches ? work.workId : null, retry };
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

export async function yandeBacklinks({ samples, lookup, findYande, searchYandeImages, readPixivLink, readLocalImage, readYandeImage, isCurrent }) {
  const pairs = [];
  let retry = false;
  async function verify(anchor, ids, linked) {
    for (const id of ids) {
      if (!isCurrent()) break;
      const target = { source: 'Y', id };
      const result = await lookup(target);
      if (!isCurrent()) break;
      retry ||= result.retry;
      const link = await readPixivBacklink(result.work?.originUrl, readPixivLink);
      retry ||= link.retry;
      if (link.retry || (link.id && link.id !== anchor.id)) continue;
      if (!linked) {
        if (!isCurrent()) break;
        const image = await verifyYandeImage(anchor, result.work, readLocalImage, readYandeImage);
        retry ||= image.retry;
        if (!image.same) continue;
      }
      pairs.push({ anchor, target, result });
    }
  }

  // IQDB 独立于 Y 出口。搜图期间，Y 串行核验上一件、预读下一件的来源。
  let previous;
  async function advanceY(next) {
    if (previous) {
      await verify(previous.anchor, previous.ids, false);
      previous = null;
    }
    if (next && isCurrent()) return findYande(next.id, isCurrent);
  }
  let prefetched;
  for (const [index, anchor] of samples.entries()) {
    if (!isCurrent()) break;
    const found = prefetched ?? await findYande(anchor.id, isCurrent);
    prefetched = null;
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
    if (linkedIds.size) {
      await advanceY();
      await verify(anchor, linkedIds, true);
    } else {
      const [ids, next] = await Promise.all([
        searchYandeImages(anchor),
        advanceY(samples[index + 1]),
      ]);
      prefetched = next;
      previous = { anchor, ids: new Set(ids) };
    }
  }
  await advanceY();
  return crossSourceBatch('Y', pairs, retry);
}

// A shared source work, identical local bytes or a shared target PID joins evidence into one group.
function independentWorkCount(pairs) {
  const parents = new Map();
  function root(key) {
    while (parents.has(key)) key = parents.get(key);
    return key;
  }
  for (const { anchor, target } of pairs) {
    const sourceRoot = root(anchor.contentKey ? `hash:${anchor.contentKey}` : `work:${anchor.source}:${anchor.id}`);
    const targetRoot = root(`target:${target.id}`);
    if (sourceRoot !== targetRoot) parents.set(targetRoot, sourceRoot);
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
