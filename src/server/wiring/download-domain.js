// B06 下载域组合装配：组合根只经本模块接线，不把站点取件头写进传输层。
// 1066/P：Pixiv 原图必须带 Referer（与 preview/hd.js 的既有取值同源：clients('P').origin）。
// 待确认（798—803）与下载域互为注入：domain 只认 pending 的 intake/discardForArtist/onTaskSettled/bindMemberTask，
// restore 经内部闭包装配受理、空闲命名、在途判定与确认完成回调，不把内部回调暴露到组合根返回面。
// 946：作品级状态机只在此装配——探测经端口池取健康口，origin 取自平台客户端工厂的同一事实源；
// 未注入池（纯下载单测）时不构造状态机，1066 的既有口径不变。
import path from 'node:path';
import { createDownloadDomain } from '../download/domain.js';
import { downloadHeadersOf } from '../download/headers.js';
import { createRestoreWiring } from './restore-domain.js';
import { httpGet } from '../platform/http-get.js';
import { orderExistencePorts } from '../platform/port-existence.js';
import { createAvailability } from '../platform/works/availability.js';
import {
  createWorkExistenceProbe,
  createWorkProbeWithPort,
  createWorkStatus,
} from '../platform/works/work-status.js';

export function createDownloadWiring({
  creditOwner,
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
  pool = null,
  attributionRepo = null,
}) {
  const startedAt = clock();
  // R-05 第 1 点／R-06 第 4 步：成功证据只认「同一批次／同时段」的真实成功请求，
  // 不是进程生命周期内的任意旧成功。原件未给秒数，[选择] 15 分钟窗口＝同时段抓取的保守上界；
  // 显式常数，不进 limits、不设配置项。
  const SUCCESS_WINDOW_MS = 15 * 60 * 1000;
  // F-02：确认口＝原口优先 + 同账号合格备用口，总数仍受 EXISTENCE_PORT_COUNT 限制。
  const existencePortsFor = (accountUid, originalPort) => {
    const list = pool.existencePorts({ accountUid });
    return orderExistencePorts(originalPort, list);
  };
  // F-02：初查按已核验身份（accountUid）取口；无可用口时退回直连，确认侧因无口/无成功证据不置失效。
  const withEgress = pool
    ? async (identity, fn) => {
        const handle = pool.acquire(
          {
            kind: 'ajax', category: 'catalog', tier: 'download', batchCount: 0,
            accountUid: identity.accountUid,
          },
          {},
        );
        handle.wait.catch(() => {});
        if (handle.hasEligible === false) {
          handle.cancel?.();
          return { result: await fn(null), port: null };
        }
        let slot;
        try {
          slot = await handle.wait;
        } catch {
          return { result: await fn(null), port: null };
        }
        try {
          return { result: await fn({ kind: 'port', port: slot.port, tier: 'download' }), port: slot.port };
        } finally {
          slot.release();
        }
      }
    : null;
  const workStatus = pool && typeof clients.originOf === 'function'
    ? createWorkStatus({
        availability: createAvailability(db),
        probe: createWorkProbeWithPort({
          // F-02：P 的探测携带与初查同一会话 Cookie；Y/D 无登录态，保持匿名探测。
          probeFor: (identity) => createWorkExistenceProbe({
            originOf: clients.originOf,
            httpGet,
            headers: identity?.cookies ? { cookie: identity.cookies } : undefined,
          }).probe,
          acquire: (onlyPort, accountUid) => pool.acquire(
            { kind: 'ajax', category: 'catalog', tier: 'background', batchCount: 0, accountUid },
            onlyPort != null ? { onlyPort } : {},
          ),
        }),
        ports: existencePortsFor,
        // F-01：同一批次／同时段（组合根创建起且不早于窗口下界）的真实成功请求事实。
        successEvidence: (accountUid) => pool.hasSuccessSince(
          Math.max(startedAt, clock() - SUCCESS_WINDOW_MS),
          { accountUid },
        ),
      })
    : null;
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
    creditOwner,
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
    workStatus,
    withEgress,
    pool,
    attributionRepo,
  });
  return {
    requestCard: domain.requestCard,
    start: domain.start,
    abortForArtist: domain.abortForArtist,
    panel: domain.panel,
    history: domain.history,
    cardStatesOf: domain.cardStatesOf,
    redownload: domain.redownload,
    restore,
  };
}
