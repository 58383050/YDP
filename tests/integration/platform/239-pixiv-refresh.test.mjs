import assert from 'node:assert/strict';
import { createAuthorization } from '../../../src/server/platform/authorization.js';
import { preferPixivNodes } from '../../../src/server/platform/pixiv-node-ranking.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createPortObserver } from '../../../src/server/crawl/port-observer.js';
import { nodeAlias } from '../../../src/server/platform/clash-node.js';
﻿import test from 'node:test';

test('239 启动与定时重排共用资格链，前轮未结束不重入，关闭后停止', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const calls = [];
  const auth = createAuthorization({
    login: { portCredentials: port => port === 7913 ? { accountUid: 'p', cookies: 'c' } : null },
    ports: { qualifyPort: async ({ port }) => calls.push(port) },
  });
  const stop = new AbortController();
  const blocked = Promise.withResolvers();
  let rounds = 0;
  const observe = async () => {
    rounds++;
    if (rounds === 2) await blocked.promise;
  };
  await auth.prepareStartupPorts(observe, stop.signal);
  assert.equal(calls.length, 8);
  t.mock.timers.tick(600000);
  assert.equal(rounds, 2);
  t.mock.timers.tick(600000);
  assert.equal(rounds, 2);
  blocked.resolve();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(calls.length, 16);
  stop.abort();
  t.mock.timers.tick(600000);
  assert.equal(rounds, 2);
});

test('239 startup observation failure cannot poison later catalog authorization', async () => {
  const stop = new AbortController();
  const auth = createAuthorization({
    db: { prepare: () => ({ all: () => [{ account_uid: 'p' }] }) },
    login: { portCredentials: () => ({ accountUid: 'p' }), cookiesFor: () => 'c' },
    ports: { hasQualifiedPort: () => true },
  });
  try {
    await assert.rejects(auth.prepareStartupPorts(async () => { throw Error('offline'); }, stop.signal), /offline/);
    assert.equal((await auth.readyPixivAuthorization()).accountUid, 'p');
  } finally {
    stop.abort();
  }
});

test('239 正式口漂移时从同轮剩余代表补位，7913 与 7914 不回到同一节点', async () => {
  const all = ['a', 'b', 'c', 'd', 'slow'];
  const groups = new Map([7912, 7913, 7914].map(port => [port, { now: 'a', all, type: 'Selector' }]));
  const controller = {
    groups: async () => structuredClone(groups),
    select: async (port, name) => { groups.get(port).now = name; },
  };
  const plan = await preferPixivNodes({
    controller, reservedIp: '1.1.1.1',
    scan: async names => names.map((name, i) => ({ name, ip: '8.8.8.' + (i === 4 ? 1 : i), delay: i + 1 })),
    verify: async (port, item) => item.ip !== '8.8.8.1',
  });
  assert.deepEqual([...groups.values()].map(g => g.now), ['a', 'c', 'd']);
  assert.equal(new Set([...plan.values()].map(x => x.ip)).size, 3);
});

test('239 切换前等待在途请求释放槽位', async () => {
  const pool = createPortPool();
  pool.setQualification(7913, { listener: true, cookieAccountUid: 'p', cookies: 'c',
    resourceAccess: true, exitHealth: true, isolation: true, nodeIsolation: true });
  const grant = await pool.acquire({ kind: 'ajax', tier: 'preview', category: 'detail' }).wait;
  pool.setExitMapping(7913, null);
  assert.equal(pool.hasInFlight(7913), true);
  grant.release();
  assert.equal(pool.hasInFlight(7913), false);
});

test('239 定时轮重测全池，重新选同 IP 最快代表，七口顺序与实际登记一致', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const db = openDatabase(':memory:');
  migrate(db);
  const stop = new AbortController();
  t.after(() => { stop.abort(); db.close(); });
  const pool = createPortPool();
  const all = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'alias', 'fixed'];
  const ip = name => '8.8.8.' + (name === 'alias' ? 2 : all.indexOf(name) + 1);
  const groups = new Map(Array.from({ length: 8 }, (_, i) =>
    [7911 + i, { now: i ? 'a' : 'fixed', all, type: 'Selector' }]));
  const controller = {
    groups: async () => structuredClone(groups),
    select: async (port, name) => { groups.get(port).now = name; },
  };
  let round = 0;
  const observer = createPortObserver({
    repository: createCrawlRepository(db), pool,
    readNode: async port => nodeAlias(groups.get(port).now),
    probe: async (_, { egress }) => ({ ok: true, status: 200, body: ip(groups.get(egress.port).now) }),
    preferNodes: options => preferPixivNodes({
      ...options, controller,
      scan: async names => {
        assert.deepEqual(names, all);
        round++;
        return names.map((name, i) => ({ name, ip: ip(name), delay: (round === 1 ? i : 10 - i) * 150 }));
      },
    }),
  });
  const auth = createAuthorization({
    login: { portCredentials: () => ({ accountUid: 'p', cookies: 'c' }) },
    ports: { qualifyPort: async () => {} },
  });
  const selected = () => [...groups.values()].map(g => g.now);
  await auth.prepareStartupPorts(observer.observeExits, stop.signal);
  assert.deepEqual(selected(), ['fixed', 'a', 'b', 'c', 'd', 'e', 'f', 'g']);
  groups.get(7914).now = groups.get(7913).now;
  t.mock.timers.tick(600000);
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(selected(), ['fixed', 'alias', 'g', 'f', 'e', 'd', 'c', 'a']);
  assert.equal(new Set(selected().map(ip)).size, 8);
  for (const [port, { now }] of groups) assert.equal(pool.exitOwner(ip(now)), port);
});

test('239 后续口复验期间控制器被外部改选，不登记先前出口也不覆盖外部选择', async t => {
  const db = openDatabase(':memory:');
  migrate(db);
  t.after(() => db.close());
  const pool = createPortPool();
  const all = ['a', 'b', 'external'];
  const groups = new Map([7912, 7913].map(port => [port, { now: 'a', all, type: 'Selector' }]));
  const controller = {
    groups: async () => structuredClone(groups),
    select: async (port, name) => { groups.get(port).now = name; },
  };
  const observer = createPortObserver({
    repository: createCrawlRepository(db), pool, candidates: [7911, 7912, 7913],
    readNode: async port => nodeAlias(groups.get(port)?.now ?? 'fixed'),
    probe: async (_, { egress }) => {
      if (egress.port === 7913) groups.get(7912).now = 'external';
      return { ok: true, status: 200, body: '8.8.8.' + (egress.port - 7910) };
    },
    preferNodes: options => preferPixivNodes({
      ...options, controller,
      scan: async () => [{ name: 'a', ip: '8.8.8.2', delay: 1 }, { name: 'b', ip: '8.8.8.3', delay: 2 }],
    }),
  });
  assert.deepEqual((await observer.observeExits()).map(x => x.registered), [true, false, true]);
  assert.equal(groups.get(7912).now, 'external');
});

test('239 定时重排清空资格后目录等待本轮核验，随后选择新合格账号', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const stop = new AbortController();
  t.after(() => stop.abort());
  const gate = Promise.withResolvers();
  let qualified = 'a';
  const auth = createAuthorization({
    db: { prepare: () => ({ all: () => ['a', 'b'].map(account_uid => ({ account_uid })) }) },
    login: { portCredentials: () => ({ accountUid: 'b' }), cookiesFor: () => 'test' },
    ports: {
      hasQualifiedPort: uid => uid === qualified,
      async qualifyPort() {
        if (!qualified) {
          await gate.promise;
          qualified = 'b';
        }
      },
    },
  });
  let round = 0;
  await auth.prepareStartupPorts(async () => { if (++round === 2) qualified = null; }, stop.signal);
  t.mock.timers.tick(600000);
  const catalog = auth.readyPixivAuthorization();
  await new Promise(resolve => setImmediate(resolve));
  gate.resolve();
  assert.equal((await catalog).accountUid, 'b');
});

test('239 固定口首次回显超时后先复核再排选，仍失败或 429 不切换', async t => {
  for (const mode of ['recover', 'timeout', '429']) {
    const db = openDatabase(':memory:');
    t.after(() => db.close());
    migrate(db);
    let calls = 0;
    const reservations = [];
    const observer = createPortObserver({
      repository: createCrawlRepository(db), pool: createPortPool(), candidates: [7911, 7912],
      readNode: async port => nodeAlias(String(port)),
      probe: async () => {
        calls++;
        if (mode === '429') return { ok: true, status: 429, body: '' };
        if (mode === 'timeout' || calls === 1) return { ok: false, errorKind: 'timeout' };
        return { ok: true, status: 200, body: '8.8.8.8' };
      },
      preferNodes: async ({ reservedIp }) => { reservations.push(reservedIp); return new Map(); },
    });
    await observer.observeExits();
    assert.deepEqual(reservations, [mode === 'recover' ? '8.8.8.8' : null]);
    assert.equal(calls, mode === '429' ? 2 : 3);
  }
});
