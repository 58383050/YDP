import test from 'node:test';
import assert from 'node:assert/strict';
import { registerArtist, autoAssociate } from '../../../src/server/identity/binding.js';
import { notificationEnv } from './_fixture.js';
import { entryActionOf } from '../../../src/web/shell/notification-targets.js';
import { loadSfc, renderSfc, textOf, byTestId } from '../../unit/web/_notification-sfc.js';

test('25 A04 feed carries a compact candidate preview without the evidence payload', async (t) => {
  const { repo, get } = await notificationEnv(t).boot();
  const artistId = registerArtist(repo);
  repo.setCurrentName(artistId, '2sham', 'manual');
  const { candidateId } = autoAssociate(repo, { artistId, platform: 'Y', accountUid: '37633', displayName: '2sham' });
  const card = (await get('/api/notifications')).cards.find((c) => c.key === 'A04:' + candidateId);
  assert.deepEqual(entryActionOf(card).preview, { artistId, artistName: '2sham', platform: 'Y', accountUid: '37633', displayName: '2sham' });
});

test('25 A04 shows preview before one slow GET and waits for live status before decisions', async () => {
  const preview = { artistId: 7, artistName: '2sham', platform: 'Y', accountUid: '37633', displayName: '2sham' };
  const request = Promise.withResolvers();
  const reads = [];
  const options = loadSfc('shell/BindingCandidateDialog.vue', {
    NotificationDialog: { render: (h) => h('div') },
    fetchBindingCandidate(id) { reads.push(id); return request.promise; },
  });
  const { vm, tree } = renderSfc(options, { candidateId: 8, preview });
  assert.match(textOf(tree), /2sham.*37633/s);
  assert.equal(byTestId(tree, 'binding-candidate-accept').length, 0);
  request.resolve({ ...preview, artistName: 'live', status: 'confirmed', evidence: [] });
  await request.promise;
  assert.match(textOf(vm._render()), /live.*已处理/s);
  assert.deepEqual(reads, [8]);
});

test('25 A04 repeats a URL only once and retains distinct local origins', () => {
  const options = loadSfc('shell/BindingCandidateDialog.vue', {
    NotificationDialog: { render: (h) => h('div') },
    fetchBindingCandidate: () => Promise.withResolvers().promise,
  });
  const { vm } = renderSfc(options, { candidateId: 8 });
  const url = 'https://yande.re/post/show/1136180';
  vm.candidate = { status: 'pending', evidence: ['61', '62', '61'].map((workId) =>
    ({ kind: 'local_work_candidate', source: 'P', workId, url })) };
  const text = textOf(vm._render());
  assert.equal(text.split(url).length, 2);
  assert.match(text, /P 61.*P 62/);
});

test('25 A04 shows only known local origins and never infers them from the target platform', () => {
  const options = loadSfc('shell/BindingCandidateDialog.vue', {
    NotificationDialog: { render: (h) => h('div') },
    fetchBindingCandidate: () => Promise.withResolvers().promise,
  });
  const { vm } = renderSfc(options, { candidateId: 8 });
  const item = { kind: 'local_work_candidate', workId: '1136180', url: 'https://yande.re/post/show/1136180' };
  vm.candidate = { platform: 'Y', status: 'pending', evidence: [item, { ...item, source: 'Y' },
    { ...item, source: null, workId: '62' }, { ...item, source: 'P', workId: '61' }] };
  const text = textOf(vm._render());
  assert.match(text, /（Y 1136180、P 61）/);
  assert.doesNotMatch(text, /undefined|null|Y 62/);
});
