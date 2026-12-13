import test from 'node:test';
import assert from 'node:assert/strict';
import { scanPixivPool, measureActiveNodes } from '../../../src/server/platform/pixiv-node-probe.js';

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
