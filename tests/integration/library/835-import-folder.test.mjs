// seq 835：链接导入成功后立即创建/复用画师文件夹；同名占用先暂停并弹确认。
// 用户裁定（补充裁决 1）：链接导入成功即创建/复用对应文件夹；同名占用暂停该项并弹确认；
// 同一画师可关联复用，不同人另设目录名或取消。
// 现状核对：identifyWithFiles 只在有本地匹配时建目录；纯链接导入走
// createArtistFromIdentification/registerArtist，从不调用 withSplitFolder/assign，
// 也不检查同名文件夹归属，因此既不建目录，也不会在占用时暂停确认。
import test from 'node:test';
import assert from 'node:assert/strict';
import { libraryFixture, makeFolder } from '../library/_fixture.js';
import { fakePlatform835, pointAdaptersAt } from '../../unit/b12/_835-platform.js';
import { createIdentifyRoutes } from '../../../src/server/identity/identify.js';
import { createPlatformClientFactory } from '../../../src/server/wiring/platform-clients.js';

const Y_WORK = 'https://yande.re/post/show/777';

async function identifyRoute(t, { yTag = 'solo_artist', uid = 501 } = {}) {
  const fixture = libraryFixture(t);
  const platform = await fakePlatform835(t, {
    data: {
      yTags: { 777: { [yTag]: 'artist' } },
      yArtists: { [yTag]: { id: uid, name: yTag } },
    },
  });
  pointAdaptersAt(fixture.db, platform.origin);
  const route = createIdentifyRoutes({
    repo: fixture.identityRepo,
    db: fixture.db,
    library: fixture.services,
    baseUrl: platform.origin,
    clientFor: createPlatformClientFactory(fixture.db),
  }).find(({ path }) => path === '/api/identify');
  return { ...fixture, route, platform };
}

test('835 链接导入成功后立即创建同名画师文件夹', async (t) => {
  const { route, services, identityRepo } = await identifyRoute(t);
  const result = await route.handler({ body: { url: Y_WORK, createArtist: true } });
  assert.equal(result.outcome, 'ok');
  const [account] = identityRepo.listAllAccounts();
  assert.ok(account, '链接导入须落库账号');
  const folder = services.repo.getFolder(account.artist_id);
  assert.ok(folder, '导入成功后必须立即创建对应画师文件夹，当前未创建');
  assert.equal(folder.rel_path, 'solo_artist');
});

test('835 同名文件夹已存在时复用该画师，不重复建档', async (t) => {
  const { route, services, identityRepo, libraryRoot } = await identifyRoute(t);
  makeFolder(libraryRoot, 'solo_artist', {});
  await services.verifyAtStartup();
  const owner = services.repo.findFolderByRelPath('solo_artist').artist_id;

  const paused = await route.handler({ body: { url: Y_WORK, createArtist: true } }).catch((error) => error);
  assert.equal(paused.status, 409, '同名目录先暂停确认');
  assert.equal(paused.payload?.ownerArtistId, owner);

  const result = await route.handler({ body: { url: Y_WORK, createArtist: false, artistId: owner } });
  assert.equal(result.outcome, 'ok');
  const [account] = identityRepo.listAllAccounts();
  assert.equal(account.artist_id, owner, '同名文件夹已存在时须关联复用原画师');
  assert.equal(services.repo.getFolder(owner).rel_path, 'solo_artist');
  assert.equal(identityRepo.listArtists().length, 1, '不得为同名文件夹另建第二个画师');
});

test('835 同名文件夹归属他人时暂停导入并返回确认信息', async (t) => {
  const { route, services, libraryRoot } = await identifyRoute(t);
  makeFolder(libraryRoot, 'solo_artist', {});
  await services.verifyAtStartup();
  const owner = services.repo.findFolderByRelPath('solo_artist').artist_id;

  let err;
  try {
    await route.handler({ body: { url: Y_WORK, createArtist: true } });
  } catch (error) {
    err = error;
  }
  assert.ok(err, '同名文件夹被他人占用时必须暂停导入，等待确认');
  assert.equal(err.status, 409, '占用须以 409 暂停并请求确认');
  assert.match(err.message, /[\u4e00-\u9fa5]/, `确认提示必须为中文，当前：${err.message}`);
  assert.notEqual(err.message, 'artist_folder_conflict', '不得把英文内部码原样抛给用户');
  assert.equal(err.payload?.folder, 'solo_artist', '确认响应须携带冲突文件夹');
  assert.equal(err.payload?.ownerArtistId, owner, '确认响应须携带当前占用画师');
});
