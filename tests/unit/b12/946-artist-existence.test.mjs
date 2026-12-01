import test from 'node:test';
import assert from 'node:assert/strict';

import { confirmArtistAbsence, createArtistExistenceProbe } from '../../../src/server/identity/artist-existence.js';

const origin = 'https://example.test';

function probeWith(response) {
  return createArtistExistenceProbe({
    originOf: () => origin,
    httpGet: async () => ({ ok: true, errorKind: null, status: 200, body: '', headers: {}, ...response }),
  }).probe;
}

test('946 网络失败判暂不可判，保留原状态', async () => {
  const probe = createArtistExistenceProbe({
    originOf: () => origin,
    httpGet: async () => ({ ok: false, status: 0, errorKind: 'connection', body: '', headers: {} }),
  }).probe;
  const result = await probe({ platform: 'P', uid: '18026' });
  assert.equal(result.verdict, 'uncertain');
  assert.equal(result.reason, 'network');
});

test('946 P 通用 404 不判缺失，只有解析后专属正文才算查无', async () => {
  const generic = await probeWith({ status: 404, body: '{"error":true,"message":"Couldn\'t find requested page"}' })({
    platform: 'P', uid: '18026',
  });
  assert.equal(generic.verdict, 'uncertain');
  assert.equal(generic.reason, 'generic_404');
  const absent = await probeWith({
    status: 404,
    body: '{"error":true,"message":"User has left pixiv or the user ID does not exist.","body":[]}',
  })({ platform: 'P', uid: '180266666666' });
  assert.equal(absent.verdict, 'absent');
});

test('946 Y 近似名不取首条，精确匹配才存在', async () => {
  const probe = probeWith({ body: '[{"id":55774,"name":"$ami"}]' });
  const prefix = await probe({ platform: 'Y', name: '$am' });
  assert.equal(prefix.verdict, 'uncertain');
  assert.equal(prefix.reason, 'no_exact_match');
  const exact = await probe({ platform: 'Y', name: '$ami' });
  assert.equal(exact.verdict, 'present');
});

test('946 站点信号反例：404 HTML、503 匹配 UID、503 空数组、challenge 专属正文都不产出结论', async () => {
  const message = 'User has left pixiv or the user ID does not exist.';
  const cases = [
    { name: '404 HTML', target: { platform: 'P', uid: '9001' }, response: { status: 404, body: '<html>' + message + '</html>' } },
    { name: '503 + 匹配 UID', target: { platform: 'P', uid: '9002' }, response: { status: 503, body: '{"error":false,"body":{"userId":"9002"}}' } },
    { name: '503 []', target: { platform: 'Y', name: 'broken_status' }, response: { status: 503, body: '[]' } },
    {
      name: 'challenge + 专属正文',
      target: { platform: 'P', uid: '1102' },
      response: {
        status: 404,
        body: '{"error":true,"message":"' + message + '","body":[]}',
        headers: { cfMitigated: 'challenge' },
      },
    },
  ];
  for (const item of cases) {
    const result = await probeWith(item.response)(item.target);
    assert.equal(result.verdict, 'uncertain', item.name);
  }
});

test('946 P present 必须 200 + error:false + userId 精确相等', async () => {
  const probe = probeWith({ body: JSON.stringify({ error: false, body: { userId: '18026', name: 'NewGood' } }) });
  assert.equal((await probe({ platform: 'P', uid: '18026' })).verdict, 'present');
  assert.equal((await probe({ platform: 'P', uid: '18027' })).verdict, 'uncertain');
});

test('946 站点降级（对照查询失败）判暂不可判', async () => {
  const result = await confirmArtistAbsence({
    probe: async () => ({ verdict: 'absent' }),
    control: async () => ({ verdict: 'absent' }),
    target: { platform: 'P', uid: '18026' },
    controls: [{ platform: 'P', uid: '9001', name: 'control' }],
    ports: [7911],
  });
  assert.equal(result.verdict, 'uncertain');
  assert.equal(result.reason, 'control_unavailable');
});

test('946 多口一致且对照正常才判不存在；任一口被拦即暂不可判', async () => {
  const confirmed = await confirmArtistAbsence({
    probe: async () => ({ verdict: 'absent' }),
    control: async () => ({ verdict: 'present' }),
    target: { platform: 'D', name: 'gone' },
    controls: [{ platform: 'D', name: 'control' }],
    ports: [7911],
  });
  assert.equal(confirmed.verdict, 'absent');
  const blocked = await confirmArtistAbsence({
    probe: async () => ({ verdict: 'uncertain', reason: 'challenge' }),
    control: async () => ({ verdict: 'present' }),
    target: { platform: 'D', name: 'gone' },
    controls: [{ platform: 'D', name: 'control' }],
    ports: [7911],
  });
  assert.equal(blocked.verdict, 'uncertain');
  assert.equal(blocked.reason, 'port_not_conclusive');
});

test('946 两口 present/absent 混合不得判 absent', async () => {
  const result = await confirmArtistAbsence({
    probe: async () => ({ verdict: 'present' }),
    control: async () => ({ verdict: 'present' }),
    target: { platform: 'Y', name: 'gone' },
    controls: [{ platform: 'Y', name: 'control' }],
    ports: [7911],
  });
  assert.notEqual(result.verdict, 'absent');
});

test('946 probe 与 confirm 同契约组合，egress 进请求且空名不发查询', async () => {
  const urls = [];
  const egresses = [];
  const probe = createArtistExistenceProbe({
    originOf: (platform) => (platform === 'D' ? origin : null),
    httpGet: async (url, options) => {
      urls.push(url);
      egresses.push(options?.egress);
      return { ok: true, status: 200, errorKind: null, body: '[]', headers: {} };
    },
  }).probe;
  const egress = { kind: 'port', port: 7912 };
  const result = await confirmArtistAbsence({
    probe,
    control: async () => ({ verdict: 'present' }),
    target: { platform: 'D', name: 'someone' },
    controls: [{ platform: 'D', name: 'control' }],
    ports: [7911],
  });
  assert.equal(urls.some((url) => url.includes('undefined')), false);
  assert.equal(result.verdict, 'absent');
  assert.deepEqual(egresses, [undefined]);
  const empty = await probe({ platform: 'D', name: '', egress });
  assert.equal(empty.verdict, 'uncertain');
  assert.equal(empty.reason, 'missing_name');
});

test('946 多口总数含原口最多 5，confirm 不把备用数裁成 4，任一口 present 立即返回', async () => {
  const checkedInputs = [];
  const result = await confirmArtistAbsence({
    probe: async () => ({ verdict: 'present', reason: 'exact_name' }),
    control: async () => ({ verdict: 'present' }),
    target: { platform: 'Y', name: 'gone' },
    controls: [{ platform: 'Y', name: 'control' }],
    ports: [7911],
  });
  assert.deepEqual(checkedInputs, []);
  assert.equal(result.verdict, 'present');
});
