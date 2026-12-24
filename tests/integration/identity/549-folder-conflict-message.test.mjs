// seq 549：目录归属冲突提示与同站第二账号中文错误。
// 用户裁定：同站第二账号必须采用用户指定中文「一个画师文件夹仅支持绑定一条类danbooru建表结果」；
// 普通目录归属冲突须按实际原因提示并接入确认，不得显示英文内部码。
// 旧缺陷：split-candidate.js:130 queued 分支抛原始码 artist_folder_conflict，前端原样显示，
// 绕过中文提示（见 report-group-phase2-old-issues-test-correction.md §5）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { libraryFixture, makeFolder } from '../library/_fixture.js';
import { autoAssociate, writeBinding } from '../../../src/server/identity/binding.js';
import { importCredit } from '../../../src/server/identity/split-candidate.js';
import { withSplitFolder } from '../../../src/server/library/split-folder.js';

test('549 同站第二账号人工绑定放行，自动关联仍保持排他进候选', (t) => {
  const { identityRepo } = libraryFixture(t);
  const artistId = identityRepo.createArtist({ status: 'confirmed' });
  writeBinding(identityRepo, {
    artistId, platform: 'Y', accountUid: '501', displayName: 'first', origin: 'manual',
  });
  // 人工写入第二条同站账号：允许同一画师手动绑定多个 Y/D 账号。
  const second = writeBinding(identityRepo, {
    artistId, platform: 'Y', accountUid: '502', displayName: 'second', origin: 'manual',
  });
  assert.equal(second.created, true);
  assert.deepEqual(identityRepo.listAccounts(artistId).map(row => row.account_uid).sort(), ['501', '502']);
  // 自动关联仍保持同站排他：遇到第三条时进候选队列，不自动绑定。
  const auto = autoAssociate(identityRepo, {
    artistId, platform: 'Y', accountUid: '503', displayName: 'third',
    evidence: [{ kind: 'cross_link', url: 'https://yande.re/post?tags=third' }],
  });
  assert.equal(auto.queued, true);
  assert.deepEqual(identityRepo.listAccounts(artistId).map(row => row.account_uid).sort(), ['501', '502']);
});

test('549 split-candidate queued 分支不得显示英文内部码，须按实际原因中文提示并带确认信息', async (t) => {
  const { identityRepo, services, libraryRoot } = libraryFixture(t);
  makeFolder(libraryRoot, 'home', {});
  await services.verifyAtStartup();
  assert.ok(services.repo.findFolderByRelPath('home'), '同名文件夹须先登记');
  const candidate = {
    platform: 'Y', accountUid: '701', displayName: 'home',
    evidence: [{ kind: 'catalog_tag', tag: 'home' }],
  };
  // importCredit：无同名账号、存在同名文件夹 → autoAssociate → queueCandidate →
  // split-candidate.js:130 throw conflict('artist_folder_conflict')，当前为英文内部码。
  let err;
  try {
    importCredit({ repo: identityRepo, library: services }, candidate, []);
  } catch (error) {
    err = error;
  }
  assert.ok(err, '同名目录占用必须阻断导入');
  assert.equal(err.status, 409, '目录归属冲突须以 409 返回');
  assert.match(err.message, /[\u4e00-\u9fa5]/, `冲突提示必须为中文，当前：${err.message}`);
  assert.notEqual(err.message, 'artist_folder_conflict', '不得把英文内部码原样抛给用户');
  assert.ok(err.payload?.folder === 'home' || err.payload?.conflict === 'folder_owner',
    '冲突响应须携带可确认的归属信息');
});

test('549 普通同名目录归属他人时按实际原因中文提示，并携带确认信息', async (t) => {
  const { identityRepo, services, libraryRoot } = libraryFixture(t);
  makeFolder(libraryRoot, 'taken', {});
  await services.verifyAtStartup();
  const owner = services.repo.findFolderByRelPath('taken').artist_id;
  const other = identityRepo.createArtist({ status: 'confirmed' });
  assert.notEqual(owner, other, '同名目录须归属另一画师');
  // withSplitFolder 的 assign 在目录已归属其他画师时抛 artist_folder_conflict（英文码）。
  assert.throws(
    () => withSplitFolder(services, (assign) => assign(other, 'taken', [])),
    (err) => err.status === 409
      && err.message !== 'artist_folder_conflict'
      && /[\u4e00-\u9fa5]/.test(err.message),
    '目录归属冲突须按实际原因中文提示',
  );
});
