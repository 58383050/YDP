import test from 'node:test';
import assert from 'node:assert/strict';
import { entryActionOf } from '../../../src/web/shell/notification-targets.js';
import { detailOf, subjectOf } from '../../../src/web/shell/notification-text.js';
import { loadSfc, renderSfc, textOf } from '../../unit/web/_notification-sfc.js';
import {
  startNotificationServer, insertArtist, insertAccount, insertCandidate,
  finishCandidateReview, insertFolder, setSourceName, setCurrentName, getNotifications,
} from './_blackbox.js';

test('1046 A04 卡片、弹窗预览和详情共用实时画师名，候选账号不能冒充目标', async (t) => {
  const srv = await startNotificationServer(t, { createLibraryRoot: false });
  const db = srv.openDb();
  const artistId = insertArtist(db);
  const candidateId = insertCandidate(db, { artistId, platform: 'P', accountUid: '42', displayName: '待确认' });
  finishCandidateReview(db, artistId);

  const preview = async () => (await getNotifications(srv)).cards[0];
  const detail = async () => (await srv.request('GET', `/api/notifications/binding-candidates/${candidateId}`)).body;
  assert.equal((await detail()).artistName, null);

  insertFolder(db, artistId, '本地目录');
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
  insertFolder(db, artistId, '改名目录');
  request.resolve(await detail());
  await request.promise;
  assert.match(textOf(vm._render()), /目标画师：改名目录/);
  assert.equal((await preview()).target.preview.artistName, '改名目录');

  insertAccount(db, { artistId, platform: 'D', accountUid: '12', displayName: 'D名' });
  setSourceName(db, artistId, 'P', 'P名');
  assert.equal((await detail()).artistName, 'D名');
  setSourceName(db, artistId, 'Y', 'Y名');
  assert.equal((await detail()).artistName, 'Y名');
  setSourceName(db, artistId, 'ywiki', '维基名');
  assert.equal((await detail()).artistName, '维基名');
  assert.equal(
    db.prepare("SELECT name FROM artist_name WHERE artist_id = ? AND kind = 'current' AND is_falsified = 0").get(artistId)?.name ?? null,
    null,
  );
  setCurrentName(db, artistId, '现用名', 'manual');
  assert.equal(subjectOf(await preview()), '现用名 · 候选 #' + candidateId);
  assert.equal((await detail()).artistName, '现用名');
});
