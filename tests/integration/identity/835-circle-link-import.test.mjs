import test from 'node:test';
import assert from 'node:assert/strict';
import { fakePlatform835, pointAdaptersAt } from '../../unit/b12/_835-platform.js';
import { libraryFixture, call, startServer } from '../library/_fixture.js';
import { createIdentifyRoutes } from '../../../src/server/identity/identify.js';
import { createPlatformClientFactory } from '../../../src/server/wiring/platform-clients.js';

test('835 社团链接导入建立独立社团/目录而不是个人账号', async (t) => {
  const fixture = libraryFixture(t);
  const platform = await fakePlatform835(t, {
    data: { yTags: { 777: { circle: 'circle' } }, yArtists: {} },
  });
  pointAdaptersAt(fixture.db, platform.origin);
  const route = createIdentifyRoutes({
    repo: fixture.identityRepo,
    library: fixture.services,
    clientFor: createPlatformClientFactory(fixture.db),
  });
  const base = await startServer(t, route);

  const url = 'https://yande.re/post/show/777';
  const first = await call(base, '/api/identify', {
    method: 'POST',
    body: { url, createArtist: false },
  });
  assert.equal(first.status, 200, JSON.stringify(first.body));
  assert.deepEqual(first.body.candidates.map((row) => [row.platform, row.accountUid, row.displayName]),
    [['Y', 'circle', 'circle']]);

  const imported = await call(base, '/api/identify', {
    method: 'POST',
    body: {
      url,
      createArtist: true,
      selection: { platform: 'Y', tag: 'circle', uid: 'circle' },
    },
  });
  assert.equal(imported.status, 200, JSON.stringify(imported.body));

  const repeat = await call(base, '/api/identify', {
    method: 'POST',
    body: {
      url,
      createArtist: true,
      selection: { platform: 'Y', tag: 'circle', uid: 'circle' },
    },
  });
  assert.equal(repeat.status, 200, JSON.stringify(repeat.body));

  const societies = fixture.identityRepo.listSocieties().filter((row) => row.name === 'circle');
  const folders = fixture.services.repo.listFolders().filter((row) => row.rel_path === 'circle');
  const accounts = fixture.identityRepo.listAllAccounts()
    .filter((row) => row.platform === 'Y' && row.account_uid === 'circle');
  assert.equal(societies.length, 1, '社团必须恰好建立一次');
  assert.equal(folders.length, 1, '社团必须拥有独立本地目录');
  assert.deepEqual(accounts, [], '只有社团标签的链接不得伪装成个人账号');
  assert.equal(repeat.body.outcome, 'ok');
});
