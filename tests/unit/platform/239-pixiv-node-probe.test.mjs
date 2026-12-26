import test from 'node:test';
import assert from 'node:assert/strict';
import { createPixivPreference, scanPixivPool, measureActiveNodes } from '../../../src/server/platform/pixiv-node-probe.js';

test('239 私有口遍历全池，丢弃切换失败、错误回显、限流与挑战，不带账号且不用旧隧道', async () => {
  const names = ['slow', 'gone', 'limited', 'challenge', 'broken', 'unconfirmed', 'private', 'timeout', 'ok'];
  const attempted = [];
  const selected = new Map();
  const lanes = [{ port: 7912, listener: 41001 }, { port: 7913, listener: 41002 }];
  const calls = [];
  const controller = {
    async select(port, name) {
      attempted.push(name);
      if (name === 'gone') throw new Error();
      selected.set(port, name === 'unconfirmed' ? 'other' : name);
    },
    async groups() {
      return new Map([...selected].map(([port, now]) => [port, { now }]));
    },
  };
  const probe = async (url, options) => {
    const lane = lanes.find(item => item.listener === options.egress.port);
    const name = selected.get(lane.port);
    calls.push({ name, url, options });
    if (name === 'timeout') return { ok: false, status: 0 };
    if (name === 'slow') await new Promise(resolve => setTimeout(resolve, 10));
    return {
      ok: true, status: name === 'limited' ? 429 : 200,
      headers: { cfMitigated: name === 'challenge' ? 'challenge' : '' },
      wrongEndpoint: name === 'broken' && url === 'echo',
      body: url === 'echo' ? (name === 'private' ? '127.0.0.1' : '008.008.008.008') : 'pixiv',
    };
  };
  const samples = await scanPixivPool(names, { controller, lanes, probe, echoUrl: 'echo', targetUrl: 'P' });
  assert.deepEqual(attempted, names);
  assert.deepEqual(samples.map(s => s.name), ['slow', 'ok']);
  assert.equal(samples[0].ip, '8.8.8.8');
  assert.ok(calls.every(({ options }) => options.freshProxy && !options.headers));
  assert.ok(!calls.some(({ name }) => name === 'other'));
});

test('239 在用节点按名称只测一次，观测中外部换线的结果丢弃', async () => {
  const active = new Map([[7911, { now: 'fixed' }], [7912, { now: 'a' }], [7913, { now: 'a' }], [7914, { now: 'b' }]]);
  const calls = [];
  const controller = { groups: async () => new Map([...active, [7914, { now: 'c' }]]) };
  const probe = async (_, { egress }) => {
    calls.push(egress.port);
    return { ok: true, status: 200, headers: {}, body: '8.8.8.8' };
  };
  const samples = await measureActiveNodes(active, { controller, probe, echoUrl: 'echo', targetUrl: 'P' });
  assert.deepEqual(samples.map(s => s.name), ['a']);
  assert.deepEqual(calls.sort(), [7912, 7912, 7914, 7914]);
});

test('239 隔离探测内核失败仍对实测在用节点排重和正式复验，未测节点不入池', async () => {
  const groups = new Map([[7912, { now: 'active', type: 'Selector', all: ['active', 'unseen'] }]]);
  const controller = { groups: async () => groups };
  const prefer = createPixivPreference('https://www.pixiv.net', {
    runtimeOf: async () => ({ controller }),
    runKernel: async () => { throw new Error('Probe core unavailable'); },
  });
  const checks = [];
  const plan = await prefer({
    reservedIp: '1.1.1.1', echoUrl: 'echo',
    probe: async url => ({ ok: true, status: 200, headers: {}, body: url === 'echo' ? '8.8.8.8' : 'ok' }),
    verify: async (port, item) => { checks.push([port, item.ip]); return true; },
  });
  assert.deepEqual(checks, [[7912, '8.8.8.8']]);
  assert.deepEqual([...plan.keys()], [7912]);
});
