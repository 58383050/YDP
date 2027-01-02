import path from 'node:path';
import { setImmediate as yieldTurn } from 'node:timers/promises';
import { parseFileWork } from '../library/naming.js';
import { LOCAL_WORK_EVIDENCE } from './binding.js';

export const WORKS_PER_SOURCE = 2;

export async function localWorks(files, { verify, platforms, pending, yieldBackground = yieldTurn }) {
  const sources = new Map();
  let count = 0;
  for (const file of files) {
    if (++count % 128 === 0) await yieldBackground();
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

// 旧线索只排队，不替代当轮任一作品、作者或冲突核验。
function hasMultipleLeads(pending, samples) {
  return pending.some(row => {
    if (row.platform !== 'Y') return false;
    const ids = new Set(row.evidence.filter(e => e.kind === LOCAL_WORK_EVIDENCE.candidate && e.source === 'P')
      .map(e => e.workId));
    return samples.filter(work => ids.has(work.id)).length >= 2;
  });
}

export async function directArtists(identityRepo, libraryRepo, queued, verify, yieldBackground = yieldTurn) {
  const direct = [];
  const multiple = [];
  const backlinks = [];
  for (const id of queued) {
    await yieldBackground();
    const pending = identityRepo.listArtistCandidates(id).filter(row => row.status === 'pending' && row.platform !== 'P');
    const platforms = new Set(pending.map(row => row.platform));
    if (!platforms.size) continue;
    const lifetime = identityRepo.getArtistLifetime(id);
    const files = await libraryRepo.sampleFiles(id, yieldBackground);
    const works = await localWorks(files, { verify, platforms, pending, yieldBackground });
    if (!works.size) continue;
    const artist = { id, lifetime, works, directOnly: true };
    const samples = works.get('P')?.backlinkSamples;
    if (!samples) direct.push(artist);
    else if (hasMultipleLeads(pending, samples)) multiple.push(artist);
    else backlinks.push(artist);
  }
  return direct.concat(multiple, backlinks);
}

function collectAuthors(results, authors = new Set()) {
  for (const { candidates } of results) {
    if (candidates.length === 1) authors.add(candidates[0].accountUid);
  }
  return authors;
}

// 等画师页和跨站回链都到齐，再决定哪些平台需要突破两件初样。已读作品由同轮缓存复用。
export async function completeLocalSamples(batch, local, pending, links, lookup, isCurrent) {
  let position = batch.samples.length - (batch.targets?.length ?? 0);
  const authors = collectAuthors(batch.results, new Set(links?.candidates.keys()));
  const exhaustive = () => pending || authors.size > 1;
  // 初次发现时，无法核实作者的 PID 不占有效样本名额。只补本站作品，回链仍在批次末尾。
  const verified = new Set();
  function record(work, result) {
    if (!result.retry && result.outcome === 'ok' && result.candidates.length === 1) {
      verified.add(work.contentKey ?? work.id);
    }
  }
  if (!exhaustive()) {
    for (let i = 0; i < position; i++) record(batch.samples[i], batch.results[i]);
  }
  const sampled = new Set(batch.samples);
  for (const work of local.all) {
    if (!exhaustive() && verified.size >= WORKS_PER_SOURCE) break;
    if (sampled.has(work)) continue;
    if (!isCurrent()) return;
    const result = await lookup(work);
    batch.samples.splice(position, 0, work);
    batch.results.splice(position++, 0, result);
    if (result.retry) batch.retry = true;
    if (!exhaustive()) {
      record(work, result);
      collectAuthors([result], authors);
    }
  }
}
