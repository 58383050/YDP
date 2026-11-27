import assert from 'node:assert/strict';
import { startWaterfallEnv, seedWaterfall } from 'file:///D:/program%20files/tools/codeg-YDP/tests/e2e/fixtures/waterfall-env.js';
const env = await startWaterfallEnv();
try {
  await seedWaterfall(env, { count: 45 });
  const post = async (body) => {
    const r = await fetch(env.baseUrl + '/api/waterfall/refresh', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    let json = null; try { json = await r.json(); } catch {}
    return { status: r.status, viewId: json?.viewId, version: json?.version, error: json?.error };
  };
  const get = async (qs) => {
    const r = await fetch(env.baseUrl + '/api/waterfall' + (qs ? '?' + qs : ''));
    let json = null; try { json = await r.json(); } catch {}
    return { status: r.status, viewId: json?.viewId, version: json?.version, error: json?.error };
  };
  const first = await get('');
  console.log('A_FIRST_GET=' + JSON.stringify(first));
  const e1 = await post({});
  const e2 = await post({ strict: null });
  console.log('A_REFRESH_EMPTY=' + JSON.stringify(e1));
  console.log('A_REFRESH_NULL_STRICT=' + JSON.stringify(e2));
  assert.equal(e1.status, 409); assert.equal(e1.error, 'stale_view'); assert.equal(e1.viewId, undefined);
  assert.equal(e2.status, 409); assert.equal(e2.error, 'stale_view'); assert.equal(e2.viewId, undefined);
  const next = await get('');
  console.log('A_NEXT_GET=' + JSON.stringify(next));
  assert.equal(next.viewId, 'wf-2-1700000000000'); // 两次被拒没有消耗 id 计数器
  const ok = await post({ viewId: first.viewId });
  console.log('A_REFRESH_OK=' + JSON.stringify(ok));
  assert.equal(ok.status, 200); assert.equal(ok.viewId, first.viewId); assert.equal(ok.version, first.version + 1);
  // 非字符串真值：数字/对象/布尔 → 与 Map 键（字符串）不匹配，一律 409 而非 200/500
  const odd = [];
  for (const viewId of [123, { a: 1 }, true]) odd.push({ viewId: JSON.stringify(viewId), ...(await post({ viewId })) });
  console.log('A_NON_STRING_VIEWID=' + JSON.stringify(odd));
  for (const o of odd) assert.equal(o.status, 409);
  // 配额：两次被拒不占名额 → 再建 7 份仍不挤出 wf-1（上限 8）
  for (let i = 0; i < 7; i += 1) await get('');
  const alive = await fetch(env.baseUrl + '/api/waterfall/page?viewId=' + encodeURIComponent(ok.viewId) + '&version=' + ok.version + '&page=1');
  console.log('A_QUOTA_SEEK=' + JSON.stringify({ status: alive.status }));
  assert.equal(alive.status, 200);
} finally { await env.close(); }
