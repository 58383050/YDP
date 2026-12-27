import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createSharedServer } from '../../helpers/server-contract.mjs';
import { entryActionOf } from '../../../src/web/shell/notification-targets.js';
import { loadSfc, renderSfc, textOf, byTestId } from '../../unit/web/_notification-sfc.js';
import {
  insertArtist, insertCandidate, finishCandidateReview, insertFolder, setCurrentName, getNotifications,
} from './_blackbox.js';

const getServer = createSharedServer(before, after, { prefix: 'r275-b08-25-', createLibraryRoot: false });

async function renderEvidence(candidate) {
  const options = loadSfc('shell/BindingCandidateDialog.vue', {
    NotificationDialog: { render: (create) => create('div') },
    fetchBindingCandidate: async () => candidate,
  });
  const { vm } = renderSfc(options, { candidateId: 8 });
  await vm.$nextTick();
  return textOf(vm._render());
}

test('1046 A04 从通知打开详情时显示匹配的文件夹名，展示真实站点标签', async () => {
  const srv = getServer();
  const db = srv.openDb();
  const artistId = insertArtist(db);
  insertFolder(db, artistId, '画集_春');
  const evidence = [{ kind: 'catalog_tag', tag: 'site_tag' }, { kind: 'folder_name', name: '画集_春' }];
  const candidateId = insertCandidate(db, { artistId, platform: 'Y', accountUid: '37633', evidence });
  assert.equal((await getNotifications(srv)).cards.some((c) => c.key === 'A04:' + candidateId), false);
  finishCandidateReview(db, artistId);
  const card = (await getNotifications(srv)).cards.find((entry) => entry.key === 'A04:' + candidateId);
  const detail = (await srv.request('GET', '/api/notifications/binding-candidates/' + entryActionOf(card).id)).body;
  assert.deepEqual(detail.evidence, evidence);
  const text = await renderEvidence(detail);
  assert.match(text, /本地文件夹名匹配：画集_春/);
  assert.match(text, /站点标签匹配：site_tag/);
  assert.doesNotMatch(text, /folder_name|catalog_tag/);
  assert.deepEqual(JSON.parse(db.prepare('SELECT evidence FROM binding_candidate WHERE id = ?').get(candidateId).evidence), evidence);
});

test('1046 A04 弹窗逐条说明匹配依据，区分待核实回链和已核实作者', async () => {
  const url = 'https://yande.re/post/show/1136180';
  const cases = [
    [{ kind: 'folder_name', name: '春' }, '本地文件夹名匹配：春'],
    [{ kind: 'folder_name', name: '夏' }, '本地文件夹名匹配：夏'],
    [{ kind: 'empty_folder_exact', name: '秋' }, '本地空文件夹名完全匹配：秋'],
    [{ kind: 'catalog_tag', tag: 'artist_tag' }, '站点标签匹配：artist_tag'],
    [{ kind: 'local_work_candidate', url }, `本地作品回链（作者待核实）：${url}`],
    [{ kind: 'local_work_author', url }, `本地作品回链（作者已核实）：${url}`],
    [{ kind: 'cross_link', url }, `作品或画师页外链：${url}`],
    [{ kind: 'homepage_link', url: 'https://pixiv.net/users/12' }, '账号主页链接：https://pixiv.net/users/12'],
  ];
  const text = await renderEvidence({ status: 'pending', evidence: cases.map(([item]) => item) });
  for (const [item, expected] of cases) {
    assert.ok(text.includes(expected), expected);
    assert.ok(!text.includes(item.kind), item.kind);
  }
});

test('25 A04 links the candidate and each distinct P/Y/D work from the detail response', async () => {
  const srv = getServer();
  const db = srv.openDb();
  const url = 'https://yande.re/post/show/1240297';
  const evidence = [['P', '133614452'], ['Y', '1136180'], ['D', '12345'], ['P', '133614452']]
    .map(([source, workId]) => ({ kind: 'local_work_candidate', source, workId, url }));
  evidence.push({ kind: 'local_work_candidate', workId: '42', url: 'javascript:void(0)' });
  const candidateId = insertCandidate(db, { artistId: insertArtist(db), platform: 'Y', accountUid: '37633', evidence });
  const detail = (await srv.request('GET', '/api/notifications/binding-candidates/' + candidateId)).body;
  const options = loadSfc('shell/BindingCandidateDialog.vue', {
    NotificationDialog: { render: (h) => h('div') },
    fetchBindingCandidate: async () => detail,
  });
  const { vm } = renderSfc(options, { candidateId });
  await vm.$nextTick();
  const tree = vm._render();
  const links = [];
  function collect(node) {
    if (node.tag === 'a') links.push([textOf(node), node.data.attrs]);
    for (const child of node.children ?? node.componentOptions?.children ?? []) collect(child);
  }
  collect(tree);
  assert.deepEqual(links, [
    [`（#${detail.artistId}）`, `#/artist/${detail.artistId}`],
    ['Y · 37633 · （无显示名）', 'https://yande.re/artist/show/37633'],
    [url, url],
    ['P 133614452', 'https://pixiv.net/artworks/133614452'],
    ['Y 1136180', 'https://yande.re/post/show/1136180'],
    ['D 12345', 'https://danbooru.donmai.us/posts/12345'],
  ].map(([label, href]) => [label, { href, target: '_blank', rel: 'noopener noreferrer' }]));
  assert.ok(textOf(tree).includes(url + '（P 133614452、Y 1136180、D 12345）'));
  assert.deepEqual(JSON.parse(db.prepare('SELECT evidence FROM binding_candidate WHERE id = ?').get(candidateId).evidence), evidence);
});

test('1046 preview links to local artist and D/P profiles before detail arrives', () => {
  for (const [platform, accountUid, href] of [
    ['D', '186678', 'https://danbooru.donmai.us/artists/186678'],
    ['P', '42', 'https://www.pixiv.net/users/42'],
  ]) {
    const options = loadSfc('shell/BindingCandidateDialog.vue', {
      NotificationDialog: {}, fetchBindingCandidate: () => Promise.withResolvers().promise,
    });
    const preview = { artistId: 7, artistName: 'ano', platform, accountUid, displayName: 'akagi_koku' };
    const { tree } = renderSfc(options, { candidateId: 8, preview });
    for (const [field, url] of [['target', '#/artist/7'], ['account', href]]) {
      const anchor = byTestId(tree, `binding-candidate-${field}`)[0].children.find((child) => child.tag === 'a');
      assert.deepEqual(anchor?.data.attrs, { href: url, target: '_blank', rel: 'noopener noreferrer' });
    }
  }
});

test('25 A04 feed carries a compact candidate preview without the evidence payload', async () => {
  const srv = getServer();
  const db = srv.openDb();
  const artistId = insertArtist(db);
  setCurrentName(db, artistId, '2sham', 'manual');
  const candidateId = insertCandidate(db, { artistId, platform: 'Y', accountUid: '37633', displayName: '2sham' });
  assert.equal((await getNotifications(srv)).cards.some((c) => c.key === 'A04:' + candidateId), false);
  finishCandidateReview(db, artistId);
  const card = (await getNotifications(srv)).cards.find((c) => c.key === 'A04:' + candidateId);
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
