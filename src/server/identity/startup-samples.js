import path from 'node:path';
import { parseFileWork } from '../library/naming.js';

const WORKS_PER_SOURCE = 2;

export async function localWorks(files, verify, platforms) {
  const sources = new Map();
  for (const file of files) {
    if (!file.present) continue;
    const work = parseFileWork(path.basename(file.rel_path));
    if (!work || (platforms && !platforms.has(work.source))) continue;
    const ids = sources.get(work.source) ?? new Map();
    if (!ids.has(work.sourcePid)) {
      ids.set(work.sourcePid, { source: work.source, id: work.sourcePid, relPath: file.rel_path, contentKey: file.contentKey });
    }
    sources.set(work.source, ids);
  }
  // 保留前两件的冲突信号。内容相同时，补取首件不同内容的作品参与同一轮仲裁。
  for (const [source, ids] of sources) {
    const all = [...ids.values()];
    const samples = [];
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
      if (samples.length >= WORKS_PER_SOURCE && samples.at(-1).contentKey !== samples[0].contentKey) break;
    }
    if (sources.has(source)) sources.set(source, { all, samples });
  }
  return sources;
}

export async function directArtists(identityRepo, libraryRepo, queued, verify) {
  const direct = [];
  for (const id of queued) {
    const platforms = new Set(identityRepo.listArtistCandidates(id)
      .filter(row => row.status === 'pending' && row.platform !== 'P').map(row => row.platform));
    if (!platforms.size) continue;
    const lifetime = identityRepo.getArtistLifetime(id);
    const works = await localWorks(libraryRepo.listFiles(id), verify, platforms);
    if (works.size) direct.push({ id, lifetime, works, directOnly: true });
  }
  return direct;
}
