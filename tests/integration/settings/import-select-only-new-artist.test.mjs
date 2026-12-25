// 通用契约测试：设置项「导入时仅勾选新画师」持久化、偏好包迁移、关闭保持现选、开启独占新画师。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { A, makeFolder, libraryFixture } from '../library/_fixture.js';
import { createHandler } from '../../../src/server/http.js';
import { createUiPrefRoutes } from '../../../src/server/crawl/ui-pref-routes.js';
import { createSettingsRoutes } from '../../../src/server/settings/routes.js';
import { createIdentityRoutes } from '../../../src/server/identity/routes.js';
import { createIdentifyRoutes } from '../../../src/server/identity/identify.js';
import { createLibraryRoutes } from '../../../src/server/library/routes.js';
import { createPanelRoutes } from '../../../src/server/artist-panel/routes.js';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';
import { createUiPrefs } from '../../../src/server/crawl/ui-prefs.js';
import { listenFree } from '../_listen.js';

const PREF_KEY = 'import_select_only_new_artist';

async function setupEnv(t) {
  const fix = libraryFixture(t);
  const { db, identityRepo: repo, services: library, review, libraryRoot } = fix;
  const priority = createPriorityResolver(db);
  const prefs = createUiPrefs(db);
  const platformClient = (source) => ({
    origin: source === 'Y' ? 'https://yande.re' : 'https://www.pixiv.net',
    async fetchUser(uid) {
      return { ok: true, user: { uid: String(uid), name: `p_user_${uid}` } };
    },
    async fetchArtist(name) {
      return { ok: true, artist: { id: `y_${name}`, name } };
    },
    async fetchPostTags() {
      return { ok: true, tags: {}, orderedTags: [], work: {} };
    },
  });
  const routes = [
    ...createUiPrefRoutes({ db, prefs }),
    ...createSettingsRoutes({ priority, db, prefs }),
    ...createIdentityRoutes({ repo, library, db, platformClient, assignOwner: review.assignSplitOwner }),
    ...createIdentifyRoutes({ repo, library, db, clientFor: platformClient, assignOwner: review.assignSplitOwner }),
    ...createLibraryRoutes({ services: library }),
    ...createPanelRoutes({ repo }),
  ];
  const server = createServer(createHandler({ routes }));
  const port = await listenFree(server);
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const request = async (method, urlPath, body) => {
    const res = await fetch(`http://127.0.0.1:${port}${urlPath}`, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: res.status, body: await res.json() };
  };
  const selectedIds = async () => {
    const panel = await request('GET', '/api/artist-panel');
    assert.equal(panel.status, 200);
    return panel.body.artists.filter((a) => a.selected === true).map((a) => a.artistId).sort((a, b) => a - b);
  };
  return { ...fix, request, selectedIds, libraryRoot };
}

test('偏好键校验与偏好设置包导出/导入往返', async (t) => {
  const source = await setupEnv(t);
  const target = await setupEnv(t);

  const def = await source.request('GET', `/api/ui-prefs/${PREF_KEY}`);
  assert.equal(def.status, 200);
  assert.equal(def.body.value, false);

  for (const invalid of ['true', 1, null, {}]) {
    const bad = await source.request('PUT', `/api/ui-prefs/${PREF_KEY}`, { value: invalid });
    assert.equal(bad.status, 400);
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
  const { identityRepo: repo, libraryRoot, request, selectedIds } = await setupEnv(t);

  const keepA = repo.createArtist({ status: 'confirmed', selected: true });
  repo.setCurrentName(keepA, 'keepA', 'manual');
  assert.deepEqual(await selectedIds(), [keepA]);

  // 1) 本地目录扫描新增文件夹
  makeFolder(libraryRoot, 'folder_new', { '101 p0 folder_new.jpg': A });
  assert.equal((await request('POST', '/api/library/rescan')).status, 200);
  assert.deepEqual(await selectedIds(), [keepA], '扫描新增文件夹不得叠加勾选');

  // 2) 链接/UID 识别导入新建画师
  const imported = await request('POST', '/api/identify', { uid: '9001', createArtist: true });
  assert.equal(imported.status, 200);
  assert.deepEqual(await selectedIds(), [keepA], '链接导入新建画师不得叠加勾选');

  // 3) 否认候选并独立建档
  const candId = repo.addCandidate({
    artistId: keepA, platform: 'Y', accountUid: '888', displayName: 'split_indep',
    evidence: [{ kind: 'catalog_tag', tag: 'split_indep' }],
  });
  const denied = await request('POST', `/api/binding-candidates/${candId}/deny`, {
    createIndependentArtist: true,
  });
  assert.equal(denied.status, 200);
  assert.ok(denied.body.artistId > 0);
  assert.deepEqual(await selectedIds(), [keepA], '拆分独立建档不得叠加勾选');

  // 4) 待识别画师完成首次绑定
  const pendingId = repo.startIdentification();
  repo.setCurrentName(pendingId, 'pending_artist', 'manual');
  const bound = await request('POST', '/api/accounts', {
    artistId: pendingId, platform: 'Y', accountUid: '777', displayName: 'pending_artist',
  });
  assert.equal(bound.status, 200);
  assert.deepEqual(await selectedIds(), [keepA], '待识别完成确认不得叠加勾选');
});

test('开启开关: 各类导入/建档/拆分/确认入口均独占勾选新画师并取消旧勾选', async (t) => {
  const { identityRepo: repo, libraryRoot, request, selectedIds } = await setupEnv(t);
  assert.equal((await request('PUT', `/api/ui-prefs/${PREF_KEY}`, { value: true })).status, 200);

  const oldA = repo.createArtist({ status: 'confirmed', selected: true });
  const oldB = repo.createArtist({ status: 'confirmed', selected: true });
  assert.deepEqual(await selectedIds(), [oldA, oldB]);

  // 1) 本地目录扫描新增文件夹 → 独占勾选新文件夹画师
  makeFolder(libraryRoot, 'folder_solo', { '102 p0 folder_solo.jpg': A });
  assert.equal((await request('POST', '/api/library/rescan')).status, 200);
  const afterFolder = await selectedIds();
  assert.equal(afterFolder.length, 1);
  assert.ok(!afterFolder.includes(oldA) && !afterFolder.includes(oldB));

  // 2) 链接/UID 识别导入新建画师 → 独占勾选该新画师
  const imported = await request('POST', '/api/identify', { uid: '9002', createArtist: true });
  assert.equal(imported.status, 200);
  const importedId = imported.body.candidates[0].account.artist_id;
  assert.deepEqual(await selectedIds(), [importedId]);

  // 3) 否认候选并独立建档 → 独占勾选该新画师
  const candId = repo.addCandidate({
    artistId: oldA, platform: 'Y', accountUid: '889', displayName: 'split_solo',
    evidence: [{ kind: 'catalog_tag', tag: 'split_solo' }],
  });
  const denied = await request('POST', `/api/binding-candidates/${candId}/deny`, {
    createIndependentArtist: true,
  });
  assert.equal(denied.status, 200);
  assert.deepEqual(await selectedIds(), [denied.body.artistId]);

  // 4) 待识别画师完成首次绑定 → 独占勾选该画师
  const pendingId = repo.startIdentification();
  repo.setCurrentName(pendingId, 'pending_solo', 'manual');
  assert.equal((await request('POST', '/api/accounts', {
    artistId: pendingId, platform: 'Y', accountUid: '778', displayName: 'pending_solo',
  })).status, 200);
  assert.deepEqual(await selectedIds(), [pendingId]);
});
