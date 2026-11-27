// r13 一审增量探针 A：M2S8-01 / M2S8-02 / M2S8-03（node，真服务＋真库）
import assert from 'node:assert/strict';
import { startWaterfallEnv } from 'file:///D:/program%20files/tools/codeg-YDP/tests/e2e/fixtures/waterfall-env.js';
import { parseBlacklistPref } from 'file:///D:/program%20files/tools/codeg-YDP/src/server/waterfall/prefs.js';
import { createSnapshotStore } from 'file:///D:/program%20files/tools/codeg-YDP/src/server/waterfall/snapshot.js';
import { createWaterfallView } from 'file:///D:/program%20files/tools/codeg-YDP/src/server/waterfall/view.js';

const out = (k, v) => console.log(`${k}=${JSON.stringify(v)}`);
let failures = 0;
const check = (name, fn) => {
  try { fn(); console.log(`RESULT ${name}=PASS`); } catch (e) { failures += 1; console.log(`RESULT ${name}=FAIL ${e.message}`); }
};

const env = await startWaterfallEnv();
try {
  const a = env.seed.artist({});
  const r = env.seed.round();
  for (let i = 1; i <= 3; i += 1) {
    const w = env.seed.work({ source: 'Y', sourcePid: String(i), postedAt: i * 10, tags: ['t'] });
    env.seed.release({ roundId: r.id, artistId: a, source: 'Y', workId: w });
  }
  const call = async (method, url, body) => {
    const res = await fetch(env.baseUrl + url, body === undefined ? { method } : {
      method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    let json = null; try { json = await res.json(); } catch {}
    return { status: res.status, json };
  };

  // ---- P1 ----
  const first = await call('GET', '/api/waterfall');
  const withId = await call('GET', '/api/waterfall?viewId=' + encodeURIComponent(first.json.viewId));
  out('P1_GET_FIRST', { status: first.status, viewId: first.json.viewId, version: first.json.version, items: first.json.items.length });
  out('P1_GET_WITH_ID', { asked: first.json.viewId, status: withId.status, viewId: withId.json.viewId, version: withId.json.version, sameId: withId.json.viewId === first.json.viewId });
  const refresh = await call('POST', '/api/waterfall/refresh', { viewId: first.json.viewId });
  out('P1_REFRESH_WITH_ID', { status: refresh.status, viewId: refresh.json.viewId, version: refresh.json.version, sameId: refresh.json.viewId === first.json.viewId });
  const oldSeek = await call('GET', '/api/waterfall/page?viewId=' + encodeURIComponent(first.json.viewId) + '&version=1&page=1');
  const newSeek = await call('GET', '/api/waterfall/page?viewId=' + encodeURIComponent(withId.json.viewId) + '&version=1&page=1');
  out('P1_OLD_SEEK', { status: oldSeek.status, error: oldSeek.json.error });
  out('P1_NEW_DOC_SEEK', { status: newSeek.status, viewId: newSeek.json.viewId, version: newSeek.json.version });
  check('P1_GET_IGNORES_VIEWID', () => {
    assert.equal(withId.status, 200);
    assert.notEqual(withId.json.viewId, first.json.viewId);
    assert.equal(withId.json.version, 1);
  });
  check('P1_REFRESH_SAME_DOC', () => {
    assert.equal(refresh.status, 200);
    assert.equal(refresh.json.viewId, first.json.viewId);
    assert.equal(refresh.json.version, 2);
  });
  check('P1_OLD_VERSION_409', () => { assert.equal(oldSeek.status, 409); assert.equal(oldSeek.json.error, 'stale_view'); });
  check('P1_NEW_DOC_USABLE', () => { assert.equal(newSeek.status, 200); assert.equal(newSeek.json.viewId, withId.json.viewId); });

  // ---- P2 ----
  const put = (value) => call('PUT', '/api/ui-prefs/waterfall_blacklist', { value });
  const getPref = async () => (await call('GET', '/api/ui-prefs/waterfall_blacklist')).json.value;
  const w1 = await put('[bad-json');
  const v1 = await getPref();
  const w2 = await put(['touhou', '[bad-json']);
  const v2 = await getPref();
  out('P2_PUT_STRING_BADJSON', { status: w1.status, stored: v1 });
  out('P2_PUT_ARRAY_BADJSON', { status: w2.status, stored: v2 });
  let threw = null;
  try { parseBlacklistPref('[bad-json'); } catch (e) { threw = e.constructor.name; }
  out('P2_PARSE_BAD_JSON', { threw, missingNull: parseBlacklistPref(null), missingUndefined: parseBlacklistPref(undefined) });
  check('P2_ROUNDTRIP_BADJSON_AS_TAG', () => {
    assert.equal(w1.status, 200); assert.equal(v1, '["[bad-json"]');
    assert.equal(w2.status, 200); assert.equal(v2, '["touhou","[bad-json"]');
  });
  check('P2_BAD_JSON_THROWS', () => { assert.equal(threw, 'SyntaxError'); assert.deepEqual(parseBlacklistPref(null), []); });

  await put([]); // 清空名单，否则新作品的标签会被过滤掉（黑名单按标签命中）
  const a2 = env.seed.artist({});
  const r2 = env.seed.round();
  const wt = env.seed.work({ source: 'Y', sourcePid: '777', postedAt: 999, tags: ['[bad-json', 'touhou'] });
  env.seed.release({ roundId: r2.id, artistId: a2, source: 'Y', workId: wt });
  const list = await call('GET', '/api/waterfall');
  const card = list.json.items.find((c) => String(c.workId) === String(wt));
  out('P2_TAGS_FROM_WRITER', { status: list.status, items: list.json.items.length, workIds: list.json.items.map((c) => c.workId), tags: card && card.tags });
  check('P2_TAGS_ROUNDTRIP', () => { assert.deepEqual(card.tags, ['[bad-json', 'touhou']); });

  env.db.prepare("UPDATE work_meta SET tags_json = '[bad-json' WHERE work_id = ?").run(wt);
  const bad = await call('GET', '/api/waterfall');
  out('P2_TAGS_BAD_DB', { status: bad.status, body: bad.json });
  check('P2_BAD_DB_500', () => { assert.equal(bad.status, 500); });
} finally {
  await env.close();
}

// ---- P3 ----
const store = createSnapshotStore({ clock: () => 1700000000000 });
const view = createWaterfallView({ repository: {}, prefs: { get: () => null }, priority: { orderFor: () => [] } });
out('P3_STORE_KEYS', Object.keys(store));
out('P3_VIEW_KEYS', Object.keys(view));
out('P3_TYPEOF', { currentSnapshot: typeof store.currentSnapshot, currentHead: typeof view.currentHead });
check('P3_ACCESSORS_GONE', () => {
  assert.deepEqual(Object.keys(store), ['freeze', 'seek', 'anchorByCurrent']);
  assert.deepEqual(Object.keys(view), ['buildView', 'seekPage', 'locateRevealTarget']);
  assert.equal(store.currentSnapshot, undefined);
  assert.equal(view.currentHead, undefined);
});
const cards = [{ workId: 1 }, { workId: 2 }];
const v1 = store.freeze(cards, { strict: null }, 1, {});
out('P3_FREEZE_V1', { viewId: v1.viewId, version: v1.version, items: v1.items.length });
const v2 = store.freeze(cards.concat([{ workId: 3 }]), { strict: null }, 1, { viewId: v1.viewId });
const kept = store.seek({ viewId: v2.viewId, version: v2.version, page: 1 });
out('P3_SEEK_AFTER_REFRESH', { ok: kept.ok, workIds: kept.items.map((c) => c.workId) });
check('P3_SEEK_BY_DOC_ID', () => { assert.equal(kept.ok, true); assert.deepEqual(kept.items.map((c) => c.workId), [1, 2, 3]); });

console.log('\nR13A_FAILURES=' + failures);
process.exit(failures === 0 ? 0 : 1);
