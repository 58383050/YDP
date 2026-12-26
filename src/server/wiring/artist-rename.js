import { createSiteQueue } from '../platform/site-queue.js';
import { selectedFirst } from '../platform/artist-priority.js';
import { setImmediate as yieldTurn } from 'node:timers/promises';
// R-08 启动后台自动改名编排：逐画师独立作业，复用 832 的 renameArtistFolder 事务。
// 失败只跳过当前画师；成功后经已注入的 publish 发 panel-changed，前端 refreshed GET /artist-panel。
// 存在性闸按来源判定：每个来源的样本各自解析、各自过闸；跨来源混合不是冲突，同站多 UID／多名才不确定。
import { parseFileIdentity } from '../library/naming.js';
import { folderChoice } from '../identity/names.js';
import { firstPartyOrigin } from '../platform/firstparty.js';

const WORKS_PER_SOURCE = 2;

function representativeWorks(library, artistId) {
  const perSource = new Map();
  for (const file of library.repo.listFiles(artistId)) {
    // 只有盘上实际存在的文件可作改名样本；已移走的历史行不驱动反查与改名。
    if (!file.present) continue;
    const identity = file.versionId != null ? library.repo.versionIdentity(file.versionId)
      : parseFileIdentity(file.rel_path.split('/').pop());
    if (!identity || !identity.sourcePid) continue;
    const list = perSource.get(identity.source) ?? [];
    if (list.length >= WORKS_PER_SOURCE) continue;
    if (list.some((item) => item.sourcePid === identity.sourcePid)) continue;
    list.push(identity);
    perSource.set(identity.source, list);
  }
  return [...perSource.values()].flat();
}

async function collectSamples({ artistId, folder, works, resolveNames, exists, accounts }) {
  const samples = new Map();
  const groups = Map.groupBy(works, work => work.source);
  await Promise.all([...groups.values()].map(async group => {
    for (const work of group) {
      const resolved = await resolveNames({ artistId, source: work.source, workId: work.sourcePid });
      const names = (resolved?.names ?? []).map((item) => item?.name);
      if (work.source === 'P') names.push(resolved?.observation?.name);
      const sample = {
        source: work.source,
        names: new Set(names.filter(Boolean).map(String)),
        uid: resolved?.ok && (work.source === 'P' || firstPartyOrigin(work.source)) ? String(resolved.uid ?? '') : null,
        // Y/D 记录的 UID 只来自本画师已绑定账号；存在性闸返回的记录 id 必须落在其中。
        uids: work.source === 'P' ? [] : boundUids(accounts, work.source),
        observation: resolved?.observation ?? null,
        port: resolved?.port ?? null,
        error: resolved?.ok ? null : resolved?.reason ?? 'temporary',
      };
      if (sample.uid === '') sample.error = 'artist_uncertain';
      // A verified name equal to the folder settles this artist's current name: stop
      // resolving further works, keeping the confirmed source for the name election.
      if (!sample.error && sample.names.size === 1 && sample.names.has(folder)) {
        const verdict = await judgeSample({ sample, artistId, exists });
        if (verdict?.verdict === 'present' && verdict.name === folder) {
          samples.set(work.source, { ...sample, names: new Set([folder]) });
          break;
        }
      }
      const previous = samples.get(work.source);
      if (!previous) {
        samples.set(work.source, sample);
        continue;
      }
      previous.error ??= sample.error;
      if (!resolved?.ok) continue;
      previous.port ??= sample.port;
      for (const name of sample.names) previous.names.add(name);
      if (sample.uid != null) {
        if (previous.uid != null && previous.uid !== sample.uid) previous.error ??= 'artist_uncertain';
        previous.uid = sample.uid;
        previous.observation ??= sample.observation;
      }
    }
  }));
  // A bound Y/D account names the artist even when this round has no local sample of
  // that source. The stored name only enters the snapshot after passing the same gate.
  for (const source of ['Y', 'D']) {
    if (samples.has(source)) continue;
    const names = new Set(accounts
      .filter((account) => account.platform === source)
      .map((account) => String(account.display_name ?? ''))
      .filter(Boolean));
    if (names.size === 0) continue;
    samples.set(source, {
      source, names, uid: null, uids: boundUids(accounts, source),
      observation: null, port: null, error: null,
    });
  }
  return [...new Set([...groups.keys(), ...samples.keys()])].map(site => samples.get(site));
}

function boundUids(accounts, source) {
  return accounts
    .filter((account) => account.platform === source)
    .map((account) => String(account.account_uid ?? ''))
    .filter(Boolean);
}

// R-07：P 的缺失结论只认本画师已绑定账号的 UID；外来 UID 返回 null。
function boundPixivUid(identityRepo, artistId, uid) {
  const value = String(uid ?? '');
  if (!value) return null;
  const bound = (identityRepo.listAccounts?.(artistId) ?? [])
    .some((account) => account.platform === 'P' && String(account.accountUid) === value);
  return bound ? value : null;
}

// R-07：Y/D 的缺失结论只认本画师已绑定的同名来源。
function isBoundName(identityRepo, artistId, source, name) {
  if (!name) return false;
  return identityRepo.currentSourceNames?.(artistId)?.[source.toLowerCase()] === name;
}

async function judgeSample({ sample, artistId, exists }) {
  // 闸是改名前置条件：未注入时任何平台都不得以样本自带信息放行。
  if (!exists) return { verdict: 'uncertain', reason: 'no_gate' };
  if (sample.names.size > 1) return { verdict: 'uncertain', reason: 'conflicting_names' };
  const name = [...sample.names][0] ?? '';
  if (sample.source === 'P') {
    const observation = sample.observation;
    if (observation?.verdict === 'present') {
      return { verdict: 'present', name: observation.name || name };
    }
    if (observation?.verdict === 'absent') {
      return exists({
        artistId,
        platform: 'P',
        uid: sample.uid,
        name,
        port: sample.port,
        initialObservation: observation,
      });
    }
    return { verdict: 'uncertain', reason: observation?.reason ?? 'strict_check_unavailable' };
  }
  if (!name) return { verdict: 'uncertain', reason: 'missing_name' };
  if (firstPartyOrigin(sample.source)) {
    return sample.uids.includes(sample.uid) ? { verdict: 'present', name }
      : { verdict: 'uncertain', reason: 'record_uid_mismatch' };
  }
  const verdict = await exists({ artistId, platform: sample.source, name, port: sample.port });
  // 名字命中不等于本画师的记录：同名的另一 UID 不得进入改名快照。
  if (verdict?.verdict === 'present' && sample.uids?.length > 0
    && !sample.uids.includes(String(verdict.id ?? ''))) {
    return { verdict: 'uncertain', reason: 'record_uid_mismatch' };
  }
  return verdict;
}

function standardName(verdicts, identityRepo, artistId) {
  // R-08「取站点当前名」：选名快照只放本轮通过闸的来源名；未在本轮采样、未过闸的库存名
  // 可能是改名前的旧值，不参与选名。ywiki 是身份库既有事实，在同一轮有来源通过闸时参与
  //（能到本函数即已至少一个来源 present，不另设重复判定）。
  const snapshot = {};
  for (const item of verdicts) {
    if (item.name) snapshot[item.source.toLowerCase()] = item.name;
  }
  const wiki = identityRepo.currentSourceNames?.(artistId)?.ywiki;
  if (wiki) snapshot.ywiki = wiki;
  return folderChoice(snapshot, {
    order: identityRepo.nameSourceOrder?.(),
    classified: identityRepo.classifiedSources?.(),
  });
}

export const RENAME_CHECK_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function createStartupArtistRename({
  db,
  now = Date.now,
  renameCheckTtlMs = RENAME_CHECK_TTL_MS,
  identityRepo,
  library,
  resolveNames,
  publish,
  exists,
  markUnavailable,
  logger = () => {},
}) {
  const readCheck = db?.prepare('SELECT checked_at FROM artist_rename_check WHERE artist_id = ?');
  const writeCheck = db?.prepare(
    'INSERT INTO artist_rename_check (artist_id, checked_at) VALUES (?, ?) '
    + 'ON CONFLICT(artist_id) DO UPDATE SET checked_at = excluded.checked_at',
  );
  const enqueue = createSiteQueue(1, identityRepo.listSelection);
  const lookup = input => enqueue(input.source, () => resolveNames(input), input.artistId);
  const check = exists && (input => enqueue(input.platform, () => exists(input), input.artistId));

  async function renameOne(artistId, folder) {
    const works = representativeWorks(library, artistId);
    if (works.length === 0) return { artistId, from: folder, reason: 'no_local_sample' };
    const accounts = identityRepo.listAccounts?.(artistId) ?? [];
    const samples = await collectSamples({ artistId, folder, works, resolveNames: lookup, exists: check, accounts });
    const verdicts = [];
    let absent = false;
    let resolveFailure = null;
    let uncertain = false;
    const judgments = await Promise.all(samples.map(sample =>
      sample.error ? null : judgeSample({ sample, artistId, exists: check })));
    for (const [index, sample] of samples.entries()) {
      if (sample.error) {
        resolveFailure ??= sample.error;
        continue;
      }
      const verdict = judgments[index];
      if (verdict?.verdict === 'absent') {
        // R-07 二态落地：确认缺失 → 与本轮判定同一来源身份的作品行置 unavailable_confirmed。
        // 身份不是本画师已绑定来源时不落写：别人的缺失结论不改本画师的行。
        absent = true;
        const name = [...sample.names][0] ?? '';
        const uid = sample.source === 'P' ? boundPixivUid(identityRepo, artistId, sample.uid) : null;
        const own = sample.source === 'P' ? uid != null : isBoundName(identityRepo, artistId, sample.source, name);
        if (own) await markUnavailable({ artistId, platform: sample.source, uid });
        continue;
      }
      if (verdict?.verdict !== 'present') {
        uncertain = true;
        continue;
      }
      verdicts.push({ source: sample.source, name: verdict.name || [...sample.names][0] || '' });
    }
    if (resolveFailure) return { artistId, from: folder, reason: resolveFailure };
    if (uncertain) {
      const mismatch = samples.some((sample, index) => sample.source === 'Y'
        && judgments[index]?.reason === 'record_uid_mismatch' && sample.names.has(identityRepo.currentName(artistId)));
      if (mismatch) {
        const verified = verdicts.find(item => item.name === folder);
        if (verified) identityRepo.setCurrentName(artistId, folder, verified.source.toLowerCase());
      }
      return { artistId, from: folder, reason: 'artist_uncertain' };
    }
    if (absent) return { artistId, from: folder, reason: 'artist_absent' };
    const chosen = standardName(verdicts, identityRepo, artistId);
    if (!chosen.name) return { artistId, from: folder, reason: 'no_standard_name' };
    const previous = identityRepo.currentName(artistId) ?? folder;
    const applyIdentity = () => {
      identityRepo.setSourceName(artistId, chosen.source.toLowerCase(), chosen.name);
      identityRepo.setCurrentName(artistId, chosen.name, chosen.source.toLowerCase());
    };
    const result = library.renamer.renameArtistFolderWithIdentity({
      artistId,
      standardName: chosen.name,
      oldNames: [folder, previous],
      applyIdentity,
    });
    if (!result?.ok) return { artistId, from: folder, reason: result?.error ?? 'rename_failed' };
    if (result.renamed === false) return { artistId, from: folder, reason: 'unchanged' };
    publish?.({ kind: 'artist-rename', artistId, from: folder, to: chosen.name });
    return { artistId, from: folder, to: chosen.name, renamed: true };
  }

  async function run() {
    const summary = { renamed: 0, skipped: [] };
    async function processFolder(folder) {
      const artistId = folder.artist_id;
      const checkedAt = readCheck?.get(artistId)?.checked_at;
      if (checkedAt != null && now() - checkedAt < renameCheckTtlMs) {
        return { artistId, from: folder.rel_path, reason: 'cached' };
      }
      try {
        const outcome = await renameOne(artistId, folder.rel_path);
        if (outcome.renamed || outcome.reason === 'unchanged') writeCheck?.run(artistId, now());
        return outcome;
      } catch (err) {
        return { artistId, from: folder.rel_path, reason: err?.message ?? 'rename_failed' };
      }
    }
    const jobs = [];
    for (const folder of selectedFirst(library.repo.listFolders(), row => row.artist_id, identityRepo.listSelection?.())) {
      if (jobs.length && jobs.length % 8 === 0) await yieldTurn();
      jobs.push(processFolder(folder));
    }
    for (const outcome of await Promise.all(jobs)) {
      if (outcome.renamed) summary.renamed += 1;
      else if (outcome.reason !== 'unchanged' && outcome.reason !== 'cached') summary.skipped.push(outcome);
    }
    for (const skip of summary.skipped) logger(`artist rename skipped: ${skip.artistId} ${skip.reason}`);
    return summary;
  }

  return { run };
}
