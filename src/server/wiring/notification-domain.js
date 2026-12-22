// 通知域组合装配：把各域只读面接成聚合器的提供方；通知域本身不 import 任何提供方。
import { artistDisplayName } from '../identity/names.js';
import { createLibraryRepository } from '../library/repository.js';
import { createNotificationRoutes } from '../notifications/routes.js';
import { createSnoozeRepository } from '../notifications/repository.js';
import { buildCards, crawlFailureCards } from '../notifications/cards.js';
import { MAIN_SOURCE_KEYS } from '../crawl/source-order.js';
import { createCandidateReads } from '../identity/candidate-reads.js';
import { createLoginLapses, platformFactsFile } from './login-facts.js';

export function createNotificationWiring({
  db,
  repo,
  review,
  crawlRepo, readFailures,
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
  const pendingArchiveNameOf = (id) => repo.listNames(id).findLast((row) => row.source === 'manual')?.name ?? artistNameOf(id);
  const pendingArchives = () => repo.listAllAccounts('pending_archive');
  const candidates = createCandidateReads(db);
  // 账号解绑不清故障记录：账号已不存在的故障没有可处理对象。
  const accountFaults = () =>
    faultNotices().filter((fault) => repo.getAccount(fault.accountId));
  const loginLapses = dataDir
    ? createLoginLapses({ file: platformFactsFile(dataDir), activeAccounts: () => platformRepo.listAccounts() })
    : undefined;
  const cards = crawlCards => {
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
      crawlCards,
      downloadRows: download?.panel().running,
      // 画师移除不清 DPY 记录：已不存在的画师没有可处理的失败。
      dpyFailures: dpyRepository?.listUnresolvedTargets().filter((target) => repo.getArtist(target.artistId)),
    }).map((card) => card.artistId === undefined ? card : { ...card, artistName: nameOf(card.artistId) });
  };
  return createNotificationRoutes({
    cards: readFailures ? async () => cards(await readFailures()) : () => cards(crawlFailureCards(crawlRepo.listFailureChains())),
    pendingArchives,
    snoozeRepo: createSnoozeRepository(db),
    platforms: MAIN_SOURCE_KEYS,
    artistOf: (artistId) => repo.getArtist(artistId),
    artistNameOf,
    pendingArchiveNameOf,
    accountsOf: (artistId) => repo.listAccounts(artistId),
    candidateOf: (candidateId) => repo.getCandidate(candidateId),
    sourceHref: review.sourceHref,
    clock,
    publish,
  });
}
