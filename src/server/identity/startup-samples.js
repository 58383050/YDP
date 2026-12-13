import path from 'node:path';
import { parseFileWork } from '../library/naming.js';

const WORKS_PER_SOURCE = 2;

export async function localWorks(files, { verify, platforms, pending }) {
  const sources = new Map();
  for (const file of files) {
    if (!file.present) continue;
    const work = parseFileWork(path.basename(file.rel_path));
    if (!work) continue;
    const ids = sources.get(work.source) ?? new Map();
    if (!ids.has(work.sourcePid)) {
      ids.set(work.sourcePid, { source: work.source, id: work.sourcePid, relPath: file.rel_path, contentKey: file.contentKey });
    }
    sources.set(work.source, ids);
  }
  const backlinks = sources.size === 1 && sources.has('P') && pending.some(row => row.platform === 'Y');
  if (platforms && !backlinks) {
    for (const source of sources.keys()) if (!platforms.has(source)) sources.delete(source);
  }
  // 跨站待办或同站多候选多取一件，给缺回链或合绘留出两件独立作品的核对空间。
  for (const [source, ids] of sources) {
    const extra = backlinks || (source !== 'P' && pending.filter(row => row.platform === source).length > 1);
    const limit = WORKS_PER_SOURCE + Number(extra);
    const all = [...ids.values()];
    const samples = [];
    let directCount;
    for (const work of all) {
      if (verify) {
        work.contentKey = await verify(work.relPath, work.contentKey);
        if (work.contentKey === undefined) {
          // 样本刚消失或被替换，留到全库核查后重新取样。
          sources.delete(source);
          break;
        }
      }
      if (samples.length < WORKS_PER_SOURCE || (work.contentKey && work.contentKey !== samples[0].contentKey)) {
        samples.push(work);
      }
      if (samples.length >= WORKS_PER_SOURCE && samples.at(-1).contentKey !== samples[0].contentKey) {
        directCount ??= samples.length;
        if (samples.length >= limit) break;
      }
    }
    if (sources.has(source)) {
      // 补取的 Y 回链样本不改变 P 本站取样。
      sources.set(source, backlinks
        ? { all, samples: samples.slice(0, directCount), backlinkSamples: samples }
        : { all, samples });
    }
  }
  return sources;
}

export async function directArtists(identityRepo, libraryRepo, queued, verify) {
  const direct = [];
  const backlinks = [];
  for (const id of queued) {
    const pending = identityRepo.listArtistCandidates(id).filter(row => row.status === 'pending' && row.platform !== 'P');
    const platforms = new Set(pending.map(row => row.platform));
    if (!platforms.size) continue;
    const lifetime = identityRepo.getArtistLifetime(id);
    const works = await localWorks(libraryRepo.listFiles(id), { verify, platforms, pending });
    if (works.size) (works.has('P') ? backlinks : direct).push({ id, lifetime, works, directOnly: true });
  }
  return direct.concat(backlinks);
}
