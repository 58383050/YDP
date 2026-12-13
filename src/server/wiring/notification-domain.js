// 通知域组合装配：把各域只读面接成聚合器的提供方；通知域本身不 import 任何提供方。
import { artistDisplayName } from '../identity/names.js';
import { createLibraryRepository } from '../library/repository.js';
import { createNotificationRoutes } from '../notifications/routes.js';
import { createSnoozeRepository } from '../notifications/repository.js';
import { buildCards } from '../notifications/cards.js';
import { MAIN_SOURCE_KEYS } from '../crawl/source-order.js';
import { candidateView, createCandidateReads } from '../identity/candidate-reads.js';
import { createLoginLapses, platformFactsFile } from './login-facts.js';

export function createNotificationWiring({
  db,
  repo,
  review,
  crawlRepo,
  download,
  dpyRepository,
  platformRepo,
  dataDir,
  faultNotices,
  publish,
  clock,
}) {
  const library = createLibraryRepository(db);
  const artistNameOf = (id) => artistDisplayName(repo, id) ?? library.getFolder(id)?.rel_path ?? null;
  const pendingArchives = () => repo.listAllAccounts().filter((account) => account.status === 'pending_archive');
  const candidates = createCandidateReads(db);
  // 账号解绑不清故障记录：账号已不存在的故障没有可处理对象。
  const accountFaults = () =>
    faultNotices().filter((fault) => repo.getAccount(fault.accountId));
  const loginLapses = dataDir
    ? createLoginLapses({ file: platformFactsFile(dataDir), activeAccounts: () => platformRepo.listAccounts() })
    : undefined;
  // 故障链可能仍开放的任务＝全部未终结状态（自动重试会把失败任务回队）；
  // failed_terminal 是左侧行记录显示错误的终态，也必须出同源 B04 卡（F-01）。
  // 画师移除不清故障记录：已不存在的画师没有可处理的失败，历史失败不得继续出可点击卡
  //（与下方 dpyFailures 同一判定）。
  const crawlFailures = () =>
    crawlRepo
      .listTasksByStatus(['queued', 'running', 'yielding', 'failed_retryable', 'failed_terminal'])
      .filter((task) => repo.getArtist(task.artist_id))
      .map((task) => ({
        artistId: task.artist_id,
        taskId: task.id,
        status: task.status,
        events: crawlRepo.listTaskEvents(task.id),
      }));
  const cards = () => {
    // 同一次聚合内，同画师的多个候选或失败只查一次。下次刷新重读现名。
    const names = new Map();
    const nameOf = (id) => {
      if (!names.has(id)) names.set(id, artistNameOf(id));
      return names.get(id);
    };
    return buildCards({
      loginLapses: loginLapses?.(),
      pendingArchives: pendingArchives(),
      bindingCandidates: candidates.listPending().map(({ id, preview }) => ({
        id, preview: { ...preview, artistName: nameOf(preview.artistId) },
      })),
      reviewOpenItems: review.listView({ status: 'open' }).items.map((view) => view.item),
      restorePending: download?.restore.pending.list(),
      accountFaults: accountFaults(),
      crawlFailures: crawlFailures(),
      downloadRows: download?.panel().running,
      // 画师移除不清 DPY 记录：已不存在的画师没有可处理的失败。
      dpyFailures: dpyRepository?.listUnresolvedTargets().filter((target) => repo.getArtist(target.artistId)),
    }).map((card) => card.artistId === undefined ? card : { ...card, artistName: nameOf(card.artistId) });
  };
  return createNotificationRoutes({
    cards,
    pendingArchives,
    snoozeRepo: createSnoozeRepository(db),
    platforms: MAIN_SOURCE_KEYS,
    artistOf: (artistId) => repo.getArtist(artistId),
    artistNameOf,
    accountsOf: (artistId) => repo.listAccounts(artistId),
    candidateOf: (candidateId) => candidateView(repo.getCandidate(candidateId)),
    sourceHref: review.sourceHref,
    clock,
    publish,
  });
}
