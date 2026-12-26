// 通用契约测试：设置项「导入时仅勾选新画师」持久化、偏好包迁移、关闭保持现选、开启独占新画师。
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { startMockHttp } from '../../helpers/server-contract.mjs';
import { createSharedApp, seedArtist, startApp } from './_app-process.mjs';

const PREF_KEY = 'import_select_only_new_artist';
const TINY_BYTES = Buffer.from([1, 2, 3, 4, 5]);
const getApp = createSharedApp(before, after, { prefix: 'r275-import-sel-' });

function makeFolder(root, folderName, files) {
  const dir = path.join(root, folderName);
  fs.mkdirSync(dir, { recursive: true });
  for (const [name, content] of Object.entries(files)) {
    fs.writeFileSync(path.join(dir, name), content);
  }
  return dir;
}

function seedCandidate(db, { artistId, platform, accountUid, displayName, evidence = [] }) {
  return Number(db.prepare(
    `INSERT INTO binding_candidate (artist_id, platform, account_uid, display_name, evidence, status)
     VALUES (?, ?, ?, ?, ?, 'pending')`,
  ).run(artistId, platform, String(accountUid), displayName, JSON.stringify(evidence)).lastInsertRowid);
}

async function selectedIdsOf(request) {
  const panel = await request('GET', '/api/artist-panel');
  assert.equal(panel.status, 200);
  return panel.body.artists.filter((a) => a.selected === true).map((a) => a.artistId).sort((a, b) => a - b);
}

async function startMockPixiv(t) {
  const mock = await startMockHttp(t, (req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    const match = /^\/ajax\/user\/(\d+)$/.exec(url.pathname);
    if (match) {
      const uid = match[1];
      res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({
        error: false,
        message: '',
        body: { userId: uid, name: `p_user_${uid}`, webpage: null, social: {}, comment: '', commentHtml: '' },
      }));
      return;
    }
    res.writeHead(404).end();
  });
  return mock.baseUrl;
}

test('偏好键校验与偏好设置包导出/导入往返', async (t) => {
  const source = getApp();
  const target = await startApp(t, { prefix: 'r275-import-sel-dst-' });

  const def = await source.request('GET', `/api/ui-prefs/${PREF_KEY}`);
  assert.equal(def.status, 200);
  assert.equal(def.body.value, false);

  for (const invalid of ['true', 1, null, {}]) {
    assert.equal((await source.request('PUT', `/api/ui-prefs/${PREF_KEY}`, { value: invalid })).status, 400);
  }

  const saved = await source.request('PUT', `/api/ui-prefs/${PREF_KEY}`, { value: true });
  assert.equal(saved.status, 200);
  assert.equal(saved.body.value, true);

  const exported = await source.request('GET', '/api/settings/preference-package');
  assert.equal(exported.status, 200);
  assert.equal(exported.body.preferences[PREF_KEY], true);

  const applied = await target.request('POST', '/api/settings/preference-package/apply', {
    package: exported.body,
  });
  assert.equal(applied.status, 200);
  assert.ok(applied.body.applied.includes(PREF_KEY));
  assert.equal((await target.request('GET', `/api/ui-prefs/${PREF_KEY}`)).body.value, true);
});

test('关闭开关（默认）: 各类导入/建档/拆分/确认入口均保持当前勾选不变，不再自动叠加勾选', async (t) => {
  const mockOrigin = await startMockPixiv(t);
  const { db, libraryRoot, request } = await startApp(t, { prefix: 'r275-import-sel-off-' });
  db.prepare("UPDATE source_adapter SET target_domain = ? WHERE source = 'P'").run(mockOrigin);
  assert.equal((await request('GET', `/api/ui-prefs/${PREF_KEY}`)).body.value, false);

  const keepA = seedArtist(db, { status: 'confirmed', selected: true, currentName: 'keepA' });
  assert.deepEqual(await selectedIdsOf(request), [keepA]);

  // 1) 本地目录扫描新增文件夹
  makeFolder(libraryRoot, 'folder_new', { '101 p0 folder_new.jpg': TINY_BYTES });
  assert.equal((await request('POST', '/api/library/rescan')).status, 200);
  assert.deepEqual(await selectedIdsOf(request), [keepA], '扫描新增文件夹不得叠加勾选');

  // 2) 链接/UID 识别导入新建画师
  const imported = await request('POST', '/api/identify', { uid: '9001', createArtist: true });
  assert.equal(imported.status, 200);
  assert.deepEqual(await selectedIdsOf(request), [keepA], '链接导入新建画师不得叠加勾选');

  // 3) 否认候选并独立建档
  const candId = seedCandidate(db, {
    artistId: keepA, platform: 'Y', accountUid: '888', displayName: 'split_indep',
    evidence: [{ kind: 'catalog_tag', tag: 'split_indep' }],
  });
  const denied = await request('POST', `/api/binding-candidates/${candId}/deny`, {
    createIndependentArtist: true,
  });
  assert.equal(denied.status, 200);
  assert.ok(denied.body.artistId > 0);
  assert.deepEqual(await selectedIdsOf(request), [keepA], '拆分独立建档不得叠加勾选');

  // 4) 待识别画师完成首次绑定（经真实识别入口创建弱证据待识别画师）
  const pendingRes = await request('POST', '/api/identify', {
    platform: 'Y', accountUid: '777', displayName: 'pending_artist', createArtist: true,
  });
  assert.equal(pendingRes.status, 200);
  const pendingCandId = pendingRes.body.candidates[0].candidateId;
  const pendingId = db.prepare('SELECT artist_id FROM binding_candidate WHERE id = ?').get(pendingCandId).artist_id;
  const bound = await request('POST', '/api/accounts', {
    artistId: pendingId, platform: 'Y', accountUid: '777', displayName: 'pending_artist',
  });
  assert.equal(bound.status, 200);
  assert.deepEqual(await selectedIdsOf(request), [keepA], '待识别完成确认不得叠加勾选');
});

test('开启开关: 各类导入/建档/拆分/确认入口均独占勾选新画师并取消旧勾选', async (t) => {
  const mockOrigin = await startMockPixiv(t);
  const { db, libraryRoot, request } = await startApp(t, { prefix: 'r275-import-sel-on-' });
  db.prepare("UPDATE source_adapter SET target_domain = ? WHERE source = 'P'").run(mockOrigin);
  assert.equal((await request('PUT', `/api/ui-prefs/${PREF_KEY}`, { value: true })).status, 200);

  const oldA = seedArtist(db, { status: 'confirmed', selected: true });
  const oldB = seedArtist(db, { status: 'confirmed', selected: true });
  assert.deepEqual(await selectedIdsOf(request), [oldA, oldB]);

  // 1) 本地目录扫描新增文件夹 → 独占勾选新文件夹画师
  makeFolder(libraryRoot, 'folder_solo', { '102 p0 folder_solo.jpg': TINY_BYTES });
  assert.equal((await request('POST', '/api/library/rescan')).status, 200);
  const afterFolder = await selectedIdsOf(request);
  assert.equal(afterFolder.length, 1);
  assert.ok(!afterFolder.includes(oldA) && !afterFolder.includes(oldB));

  // 2) 链接/UID 识别导入新建画师 → 独占勾选该新画师
  const imported = await request('POST', '/api/identify', { uid: '9002', createArtist: true });
  assert.equal(imported.status, 200);
  const importedId = imported.body.candidates[0].account.artist_id;
  assert.deepEqual(await selectedIdsOf(request), [importedId]);

  // 3) 否认候选并独立建档 → 独占勾选该新画师
  const candId = seedCandidate(db, {
    artistId: oldA, platform: 'Y', accountUid: '889', displayName: 'split_solo',
    evidence: [{ kind: 'catalog_tag', tag: 'split_solo' }],
  });
  const denied = await request('POST', `/api/binding-candidates/${candId}/deny`, {
    createIndependentArtist: true,
  });
  assert.equal(denied.status, 200);
  assert.deepEqual(await selectedIdsOf(request), [denied.body.artistId]);

  // 4) 待识别画师完成首次绑定（经真实识别入口创建弱证据待识别画师）→ 独占勾选该画师
  const pendingRes = await request('POST', '/api/identify', {
    platform: 'Y', accountUid: '778', displayName: 'pending_solo', createArtist: true,
  });
  assert.equal(pendingRes.status, 200);
  const pendingCandId = pendingRes.body.candidates[0].candidateId;
  const pendingId = db.prepare('SELECT artist_id FROM binding_candidate WHERE id = ?').get(pendingCandId).artist_id;
  assert.equal((await request('POST', '/api/accounts', {
    artistId: pendingId, platform: 'Y', accountUid: '778', displayName: 'pending_solo',
  })).status, 200);
  assert.deepEqual(await selectedIdsOf(request), [pendingId]);
});
