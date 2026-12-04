// 补回域组合装配（seq 795—809）：待确认登记、无本地文件清单与手动补回服务只在这里接线；
// 下载域经注入的 pending 面（intake/discardForArtist/onTaskSettled）与本域对话，互不 import 对方内部。
import path from 'node:path';
import { createPendingRestore } from '../restore/pending.js';
import { createMissingList } from '../restore/missing.js';
import { createRestoreService } from '../restore/service.js';
import { readRotationAngle } from '../library/rotations.js';

export function createRestoreWiring({
  db,
  library,
  identityRepo,
  waterfallOf,
  clock,
  publish,
  pendingDir,
  requestCard,
  freeNameFor,
  isMemberInFlight,
  completeTask,
}) {
  const pending = createPendingRestore({
    db,
    libraryRepo: library.repo,
    rootOf: () => library.pathConfig.root(),
    pendingDir,
    clock,
    freeNameFor,
    requestCard,
    isMemberInFlight,
    completeTask,
    publish,
  });
  const missing = createMissingList({
    artistIdsOf: () => identityRepo.listArtists().map((artist) => artist.id),
    cardsOf: (artistId) => waterfallOf().cardsOf(artistId),
  });
  const service = createRestoreService({
    missingCards: missing.cards,
    requestCard,
    rotationAngleOf: (relPath) => readRotationAngle(path.join(library.pathConfig.root(), relPath)),
    batchTracker: pending,
  });
  return { pending, missing, service };
}
