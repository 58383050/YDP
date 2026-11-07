// M3 E2E 夹具（SR-M3-B06）：进程内真实服务——真实 API（createHandler）+ 临时真库（migrate 含 006）
// + 本地假平台服务（真实 socket）+ dist/web 静态托管。与 tests/integration/account-health/_fixture.js
// 同一纪律：种子一律经真实路径建立（身份域仓储建档 → POST /api/accounts；健康状态经域内真实函数、
// 仓储边界或真实端点），无一处直写 SQL；浏览器页面走完整读取面/写端点（裁定三：只读本地 /api）。
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createIdentityRoutes } from '../../../src/server/identity/routes.js';
import {
  createAccountHealthServices,
  createAccountHealthRoutes,
} from '../../../src/server/account-health/routes.js';
import { createPanelRoutes } from '../../../src/server/artist-panel/routes.js';
import { createEventStream, PANEL_CHANGED } from '../../../src/server/artist-panel/stream.js';
import { createHandler } from '../../../src/server/http.js';
import { fakePlatform, profileReply, seedAccount, call } from '../../integration/account-health/_fixture.js';

export { profileReply, seedAccount };

const STATIC_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
  '..',
  'dist',
  'web',
);

export async function startM3Env() {
  const cleanups = [];
  const after = (fn) => cleanups.push(fn); // fakePlatform(t) 的 t.after 同形垫片
  const platform = await fakePlatform({ after });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-m3-e2e-'));
  const db = openDatabase(path.join(dir, 'e2e.db'));
  migrate(db);
  const identityRepo = createIdentityRepository(db);
  const stream = createEventStream();
  const services = createAccountHealthServices({
    db,
    clock: () => Date.now(), // K02=B：系统时间，不做额外校时
    publish: (detail) => stream.publish(PANEL_CHANGED, detail),
    baseUrl: platform.baseUrl,
  });
  const routes = [
    ...createIdentityRoutes({ repo: identityRepo }),
    // §5.1 画师侧栏只读取面（M3 首个消费面 = 前端来源按钮，SR-M3-B06）与 SSE 变更流（SR-M3-B13）
    // r6（B12 已登记移交）：读取面不再接收/拼装主页 URL，不传平台 origin。
    ...createPanelRoutes({ repo: identityRepo, health: services.repo, stream }),
    ...createAccountHealthRoutes({ services }),
  ];
  const server = http.createServer(createHandler({ routes, staticRoot: STATIC_ROOT }));
  const baseUrl = await new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve(`http://127.0.0.1:${server.address().port}`));
  });
  return {
    api: baseUrl, // seedAccount/call 消费的 api 基址（与集成夹具同形）
    baseUrl,
    db,
    identityRepo,
    services,
    platform,
    async close() {
      await new Promise((resolve) => server.close(resolve));
      db.close();
      fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
      for (const fn of cleanups) fn();
    },
  };
}

// 七态状态矩阵（G-CAND-182…192 的判定对象，原组件内 LOCAL_ACCOUNTS 夹具移入本文件）：
// 全部经真实健康域路径建立——可信 404 / 不确定结果走真实 runProbe，身份待确认走 deliverResult，
// 停用走真实写端点，「原因缺失」经仓储持久边界注入无事件 detail 的 open 故障。无一处直写 SQL。
export async function seedSevenStates(env) {
  const ids = {};
  const label = (uid, text) => seedAccount(env, { accountUid: `uid-${uid}`, displayName: text });
  // 故障：可信主页 404 → open 主页故障 + 事件 detail（tooltip 可核实原因）
  const fault = await label('fault', 'P · 主页故障');
  env.platform.set(fault.homepagePath, { status: 404, isHomepage: true });
  await env.services.runner.runProbe({ ...fault });
  ids.fault = fault.accountId;
  // 身份待确认：独立故障种类经 deliverResult 进入处理区
  const identity = await label('identity', 'Y · 身份待确认');
  env.services.runner.deliverResult({
    accountId: identity.accountId, version: 0, verdict: 'still_not_recovered',
    kind: 'identity_pending', at: Date.now(),
  });
  ids.identity = identity.accountId;
  // 正常：无任何健康域记录（active 缺省）
  ids.normal = (await label('normal', 'D · 正常')).accountId;
  // 双问题：主页故障 + 身份待确认并存
  const dual = await label('dual', 'P · 双问题');
  env.platform.set(dual.homepagePath, { status: 404, isHomepage: true });
  await env.services.runner.runProbe({ ...dual });
  env.services.runner.deliverResult({
    accountId: dual.accountId, version: 0, verdict: 'still_not_recovered',
    kind: 'identity_pending', at: Date.now(),
  });
  ids.dual = dual.accountId;
  // 暂态未核验：429 不确定结果，不建故障、不标色（G-CAND-181）
  const transient = await label('transient', 'D · 核验中');
  env.platform.set(transient.homepagePath, { status: 429 });
  await env.services.runner.runProbe({ ...transient });
  ids.transient = transient.accountId;
  // 原因缺失：open 主页故障、无事件 detail（tooltip 不编造原因）
  const noReason = await label('no-reason', 'P · 原因缺失');
  const prev = env.services.repo.getFaultState();
  env.services.repo.putFaultState(prev, {
    faults: [
      ...prev.faults,
      {
        issue: `acct:${noReason.accountId}:homepage_404`,
        accountId: noReason.accountId,
        kind: 'homepage_404',
        state: 'open',
      },
    ],
    events: prev.events,
  });
  ids.noReason = noReason.accountId;
  // 停用：真实写端点持久停用（G152 隐藏）
  const disabled = await label('disabled', 'X · 停用');
  const r = await call(env.baseUrl, `/api/accounts/${disabled.accountId}/action`, {
    method: 'POST',
    body: { action: 'disable' },
  });
  if (r.status !== 200 || r.body.applied !== true) {
    throw new Error(`seed disabled failed: ${JSON.stringify(r.body)}`);
  }
  ids.disabled = disabled.accountId;
  return ids;
}
