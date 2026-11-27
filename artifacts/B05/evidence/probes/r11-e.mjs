import { startWaterfallEnv, seedWaterfall } from 'file:///D:/program%20files/tools/codeg-YDP/tests/e2e/fixtures/waterfall-env.js';
const env = await startWaterfallEnv();
try {
  await seedWaterfall(env, { count: 45 });
  const post = async (body) => {
    const r = await fetch(env.baseUrl + '/api/waterfall/refresh', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    let json = null;
    try { json = await r.json(); } catch {}
    return { status: r.status, viewId: json?.viewId ?? null, version: json?.version ?? null, items: json?.items?.length ?? null, error: json?.error ?? null };
  };
  const get = async (qs) => {
    const r = await fetch(env.baseUrl + '/api/waterfall' + (qs ? '?' + qs : ''));
    let json = null;
    try { json = await r.json(); } catch {}
    return { status: r.status, viewId: json?.viewId ?? null, version: json?.version ?? null, error: json?.error ?? null };
  };
  const first = await get('');
  console.log('E_FIRST_GET=' + JSON.stringify(first));
  console.log('E_REFRESH_EMPTY_BODY=' + JSON.stringify(await post({})));
  console.log('E_REFRESH_NO_VIEWID=' + JSON.stringify(await post({ strict: null })));
  console.log('E_REFRESH_GHOST=' + JSON.stringify(await post({ viewId: 'wf-ghost' })));
  console.log('E_REFRESH_OK=' + JSON.stringify(await post({ viewId: first.viewId })));
  console.log('E_GET_GHOST=' + JSON.stringify(await get('viewId=wf-ghost')));
  // 连续两次「无 viewId 刷新」是否各自新建文档（version 恒 1、viewId 递增）
  const a = await post({});
  const b = await post({});
  console.log('E_REFRESH_TWICE_NO_ID=' + JSON.stringify({ a, b, distinct: a.viewId !== b.viewId }));
} finally { await env.close(); }
