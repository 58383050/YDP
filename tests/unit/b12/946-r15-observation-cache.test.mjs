// B12 M3 r15 F-01：观测缓存按（来源, 查找键, 实际出口）去重；观测不得跨口挪用。
import test from 'node:test';
import assert from 'node:assert/strict';

import { createArtistRenameLookup } from '../../../src/server/identity/artist-rename-service.js';
import { createArtistExistenceWiring } from '../../../src/server/wiring/artist-existence-control.js';

function granted(port) {
  return { hasEligible: true, wait: Promise.resolve({ port, release() {} }), cancel: () => false };
}

test('946 r15 F-01 同一 UID 在不同出口的观测互不顶替', async () => {
  const requests = [];
  const client = {
    fetchIllust: async () => ({ ok: true, illust: { sourceWorkId: '88' } }),
    fetchUser: async (uid, options) => {
      const port = options?.egress?.port ?? null;
      requests.push({ uid, port });
      return port === 7912
        ? { ok: true, user: { uid, name: 'Alternate' } }
        : { ok: false, outcome: 'user_missing', user: null };
    },
  };
  const lookup = createArtistRenameLookup({ clientFor: () => client, observations: new Map() });

  const first = await lookup.resolveNames({ source: 'P', workId: '101', egress: { kind: 'port', port: 7911 } });
  const second = await lookup.resolveNames({ source: 'P', workId: '102', egress: { kind: 'port', port: 7912 } });
  const third = await lookup.resolveNames({ source: 'P', workId: '103', egress: { kind: 'port', port: 7912 } });

  assert.deepEqual(requests, [{ uid: '88', port: 7911 }, { uid: '88', port: 7912 }]);
  assert.equal(first.observation.verdict, 'absent');
  assert.equal(second.observation.verdict, 'present');
  assert.deepEqual(second.names, []);
  assert.equal(second.observation.name, 'Alternate');
  assert.equal(second.port, 7912);
  assert.equal(third.observation.verdict, 'present');
});

test('946 r15 F-01 同一（来源, 名字, 口）只请求一次，对照查询同样去重', async () => {
  const calls = [];
  const wiring = createArtistExistenceWiring({
    originOf: () => 'https://y.test',
    httpGet: async (url, options) => {
      calls.push({ url, port: options?.egress?.port ?? null });
      const name = new URL(url).searchParams.get('name');
      const rows = name === 'Control' ? [{ id: 1, name }] : [];
      return { ok: true, status: 200, errorKind: null, body: JSON.stringify(rows), headers: {} };
    },
    acquireExistencePort: (onlyPort) => granted(onlyPort ?? 7911),
    observations: new Map(),
  });

  await wiring.probe({ platform: 'Y', name: 'gone' });
  await wiring.probe({ platform: 'Y', name: 'gone' });
  await wiring.control({ platform: 'Y', name: 'Control' });
  await wiring.control({ platform: 'Y', name: 'Control' });

  assert.deepEqual(calls, [
    { url: 'https://y.test/artist.json?name=gone', port: 7911 },
    { url: 'https://y.test/artist.json?name=Control', port: 7911 },
  ]);
});

test('946 r15 F-01 不同出口各查一次，不因同名合并', async () => {
  const ports = [];
  const wiring = createArtistExistenceWiring({
    originOf: () => 'https://y.test',
    httpGet: async (url, options) => {
      ports.push(options?.egress?.port ?? null);
      return { ok: true, status: 200, errorKind: null, body: '[]', headers: {} };
    },
    acquireExistencePort: (onlyPort) => granted(onlyPort ?? 7911),
    observations: new Map(),
  });

  await wiring.probe({ platform: 'Y', name: 'gone', onlyPort: 7911 });
  await wiring.probe({ platform: 'Y', name: 'gone', onlyPort: 7912 });
  await wiring.probe({ platform: 'Y', name: 'gone', onlyPort: 7912 });

  assert.deepEqual(ports, [7911, 7912]);
});

test('946 r15 F-01 反查与存在性探针共用观测表：同一（来源, UID, 口）只发一次', async () => {
  const requests = [];
  const observations = new Map();
  const wiring = createArtistExistenceWiring({
    originOf: () => 'https://p.test',
    httpGet: async (url, options) => {
      requests.push({ url, port: options?.egress?.port ?? null });
      return {
        ok: true, status: 200, errorKind: null,
        body: JSON.stringify({ error: false, body: { userId: 88, name: 'Same' } }), headers: {},
      };
    },
    acquireExistencePort: () => granted(7911),
    observations,
  });
  const probed = await wiring.probe({ platform: 'P', uid: '88' });

  const client = {
    fetchIllust: async () => ({ ok: true, illust: { sourceWorkId: '88' } }),
    fetchUser: async () => {
      throw new Error('反查不得在已有观测的口上重复请求');
    },
  };
  const lookup = createArtistRenameLookup({ clientFor: () => client, observations });
  const resolved = await lookup.resolveNames({ source: 'P', workId: '102', egress: { kind: 'port', port: 7911 } });
  const again = await wiring.probe({ platform: 'P', uid: '88' });

  assert.deepEqual(requests, [{ url: 'https://p.test/ajax/user/88?full=1', port: 7911 }]);
  assert.equal(probed.verdict, 'present');
  assert.deepEqual(resolved.names, []);
  assert.equal(resolved.observation.verdict, 'present');
  assert.equal(resolved.observation.name, 'Same');
  assert.equal(again.verdict, 'present');
});
