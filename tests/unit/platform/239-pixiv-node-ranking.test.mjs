import test from 'node:test';
import assert from 'node:assert/strict';
import { preferPixivNodes } from '../../../src/server/platform/pixiv-node-ranking.js';

test('239 GCP Tokyo precedes Seoul and fastest distinct exits even with shared IP', async () => {
  const { options, groups, writes } = fixture();
  const names = ['fast', 'GCP 东京', 'Seoul', 'GCP Tokyo 2', '首尔', 'other'];
  for (const group of groups.values()) group.all = names;
  options.scan = async () => names.map((name, index) => ({
    name, ip: '8.8.8.' + [1, 1, 2, 3, 4, 5][index], delay: [1, 500, 40, 350, 30, 2][index],
  }));
  await preferPixivNodes(options);
  assert.deepEqual(writes.map(([, name]) => name), ['GCP Tokyo 2', 'GCP 东京', '首尔', 'Seoul', 'other']);
});

test('239 unavailable Tokyo falls through to Seoul on the same unassigned IP', async () => {
  const { options, groups } = fixture();
  const names = ['slow', 'GCP Tokyo', 'Seoul', 'fast'];
  for (const group of groups.values()) group.all = names;
  options.scan = async () => [
    { name: 'GCP Tokyo', ip: '8.8.8.8', delay: 90 },
    { name: 'Seoul', ip: '8.8.8.8', delay: 80 },
    { name: 'fast', ip: '9.9.9.9', delay: 10 },
  ];
  const checked = [];
  options.verify = async port => {
    const name = groups.get(port).now;
    checked.push(name);
    return name !== 'GCP Tokyo';
  };
  const plan = await preferPixivNodes(options);
  assert.deepEqual(checked, ['GCP Tokyo', 'Seoul', 'fast']);
  assert.deepEqual([...plan.values()].map(item => item.ip), ['8.8.8.8', '9.9.9.9']);
});

function fixture() {
  const names = ['slow', 'fast', 'reserved', 'bad', 'private', 'timeout', 'a', 'b', 'c', 'd', 'e', 'f', 'g'];
  const groups = new Map(Array.from({ length: 7 }, (_, i) =>
    [7912 + i, { now: 'slow', all: names, type: 'Selector' }]));
  const writes = [];
  const controller = {
    groups: async () => structuredClone(groups),
    select: async (port, name) => {
      writes.push([port, name]);
      groups.get(port).now = name;
    },
  };
  const samples = names.map((name, i) => ({
    name, ip: ['8.8.8.8', '8.8.8.8', '1.1.1.1', '', '127.0.0.1', '4.4.4.4'][i] ?? '9.9.9.' + i,
    delay: [500, 30, 1, 2, 3, Infinity, 50, 20, 100, 40, 70, 60, 80][i],
  })).filter(({ name }) => !['bad', 'private', 'timeout'].includes(name));
  return { groups, writes, samples, options: {
    controller, reservedIp: '1.1.1.1', scan: async (pool) => {
      assert.deepEqual(pool, names);
      return samples;
    },
  } };
}

test('239 全池同出口取最快，排除 7911，七口按代表延迟分配', async () => {
  const { options, writes } = fixture();
  const plan = await preferPixivNodes(options);
  assert.deepEqual(writes, ['b', 'fast', 'd', 'a', 'f', 'e', 'g'].map((n, i) => [7912 + i, n]));
  assert.equal(plan.get(7913).ip, '8.8.8.8');
  assert.equal(new Set([...plan.values()].map(item => item.ip)).size, 7);
});

test('239 出口不足不复用，外部改选不覆盖，失败回滚只恢复自己的选择', async () => {
  const { options, writes, samples, groups } = fixture();
  options.scan = async () => {
    groups.get(7912).now = 'd';
    return samples.slice(0, 3);
  };
  const plan = await preferPixivNodes(options);
  assert.deepEqual([...plan.keys()], [7913]);
  await plan.get(7913).rollback();
  assert.deepEqual(writes, [[7913, 'fast'], [7913, 'slow']]);
});

test('239 已选最快不写入，未确认的 7911 不进行切换', async () => {
  const { options, writes, groups } = fixture();
  groups.get(7912).now = 'b';
  assert.equal((await preferPixivNodes({ ...options, reservedIp: null })).size, 0);
  assert.equal(writes.length, 0);
  assert.equal((await preferPixivNodes(options)).size, 7);
  assert.equal(writes.length, 6);
});

test('239 扫描时被新观测接管的口不再切换，代表留给下一口', async () => {
  const { options, writes } = fixture();
  await preferPixivNodes({ ...options, isCurrent: port => port !== 7912 });
  assert.deepEqual(writes[0], [7913, 'b']);
});
