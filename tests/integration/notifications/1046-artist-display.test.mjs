import { finishCandidateReview } from '../../../src/server/identity/candidate-review.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerArtist, autoAssociate } from '../../../src/server/identity/binding.js';
import { createLibraryRepository } from '../../../src/server/library/repository.js';
import { entryActionOf } from '../../../src/web/shell/notification-targets.js';
import { detailOf, subjectOf } from '../../../src/web/shell/notification-text.js';
import { loadSfc, renderSfc, textOf } from '../../unit/web/_notification-sfc.js';
import { notificationEnv } from './_fixture.js';

test('1046 A04 卡片、弹窗预览和详情共用实时画师名，候选账号不能冒充目标', async (t) => {
  const { db, repo, get } = await notificationEnv(t).boot();
  const artistId = registerArtist(repo);
  const library = createLibraryRepository(db);
  const { candidateId } = autoAssociate(repo, { artistId, platform: 'P', accountUid: '42', displayName: '待确认' });
  assert.equal(finishCandidateReview(repo, artistId), true);
  const preview = async () => (await get('/api/notifications')).cards[0];
  const detail = () => get('/api/notifications/binding-candidates/' + candidateId);
  assert.equal((await detail()).artistName, null);
  library.upsertFolder({ artistId, relPath: '本地目录' });
  const card = await preview();
  assert.equal(card.target.preview.artistName, '本地目录');
  assert.equal(subjectOf(card), '本地目录 · 候选 #' + candidateId);
  const unit = { entries: [card, { ...card, key: 'A04:2' }], open: true };
  const list = loadSfc('shell/NotificationUnit.vue', { subjectOf, detailOf, entryActionOf });
  assert.match(textOf(renderSfc(list, { unit }).tree), /本地目录 · 候选 #1.*本地目录 · 候选 #2/s);
  const request = Promise.withResolvers();
  const options = loadSfc('shell/BindingCandidateDialog.vue', {
    NotificationDialog: { render: (h) => h('div') },
    fetchBindingCandidate: () => request.promise,
  });
  const { vm, tree } = renderSfc(options, { candidateId, preview: card.target.preview });
  assert.match(textOf(tree), /目标画师：本地目录/);
  library.setFolderRelPath(artistId, '改名目录');
  request.resolve(await detail());
  await request.promise;
  assert.match(textOf(vm._render()), /目标画师：改名目录/);
  assert.equal((await preview()).target.preview.artistName, '改名目录');
  repo.addAccount({ artistId, platform: 'D', accountUid: '12', displayName: 'D名' });
  repo.setSourceName(artistId, 'P', 'P名');
  assert.equal((await detail()).artistName, 'D名');
  repo.setSourceName(artistId, 'Y', 'Y名');
  assert.equal((await detail()).artistName, 'Y名');
  repo.setSourceName(artistId, 'ywiki', '维基名');
  assert.equal((await detail()).artistName, '维基名');
  assert.equal(repo.currentName(artistId), null);
  repo.setCurrentName(artistId, '现用名', 'manual');
  assert.equal(subjectOf(await preview()), '现用名 · 候选 #' + candidateId);
  assert.equal((await detail()).artistName, '现用名');
});
