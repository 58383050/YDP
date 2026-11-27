// B06 下载域组合装配：组合根只经本模块接线，不把站点取件头写进传输层。
// 1066/P：Pixiv 原图必须带 Referer（与 preview/hd.js 的既有取值同源：clients('P').origin）。
// 待确认（798—803）与下载域互为注入：domain 只认 pending 的 intake/discardForArtist/onTaskSettled/bindMemberTask，
// restore 经内部闭包装配受理、空闲命名、在途判定与确认完成回调，不把内部回调暴露到组合根返回面。
import path from 'node:path';
import { createDownloadDomain } from '../download/domain.js';
import { downloadHeadersOf } from '../download/headers.js';
import { createRestoreWiring } from './restore-domain.js';

export function createDownloadWiring({
  db,
  dataDir,
  library,
  identityRepo,
  waterfallOf,
  clients,
  clock,
  concurrency,
  publish = () => {},
  isImportPending,
  registerImportActivity,
}) {
  let domain = null;
  const restore = createRestoreWiring({
    db,
    library,
    identityRepo,
    waterfallOf,
    clock,
    publish,
    pendingDir: path.join(dataDir, 'restore-pending'),
    requestCard: (card) => domain.requestCard(card),
    freeNameFor: (relPath) => domain.freeNameFor(relPath),
    isMemberInFlight: (member) => domain.isMemberInFlight(member),
    completeTask: (taskId, meta) => domain.completeTask(taskId, meta),
  });
  domain = createDownloadDomain({
    db,
    library,
    identityRepo,
    waterfallOf,
    clients,
    clock,
    concurrency,
    publish,
    pending: restore.pending,
    onDeferredAdmitted: (member) => restore.pending.bindMemberTask(member),
    headersOf: downloadHeadersOf({ clients }),
    isImportPending,
    registerImportActivity,
  });
  return {
    requestCard: domain.requestCard,
    start: domain.start,
    abortForArtist: domain.abortForArtist,
    panel: domain.panel,
    history: domain.history,
    redownload: domain.redownload,
    restore,
  };
}
