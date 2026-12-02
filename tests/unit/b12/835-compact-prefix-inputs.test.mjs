import test from 'node:test';
import assert from 'node:assert/strict';
import { createSearchSession } from '../../../src/web/misc-search/artist-search.js';
import { uidMatchIds } from '../../../src/web/artist-panel/panel-model.js';
import { registerArtist } from '../../../src/server/identity/binding.js';
import { identifyApp } from './_835-platform.js';

const cases = [
  ['uid12345', 'P', '12345'],
  ['UiD12345', 'P', '12345'],
  ['pid151563153', 'P', '12345'],
  ['151563153', 'P', '12345'],
  ['yId777', 'Y', '501'],
  ['did888', 'D', '601'],
];
const pixiv = {
  illust: { 151563153: { userId: '12345', userName: 'Pixiv artist' } },
  users: { 12345: { name: 'Pixiv artist' } },
};

test('835 空库直接收录六种输入，重复识别已绑定账号不再建空画师', async (t) => {
  for (const [term, source, uid] of [...cases, ['profile', 'P', '12345']]) {
    const { base, repo, platform } = await identifyApp(t, { data: pixiv });
    const search = createSearchSession({
      uidMatchIds,
      artists: () => [],
      refresh: () => {},
      fetch: (path, options) => fetch(base + path, options),
    });
    const input = term === 'profile' ? `${platform.origin}/profile/P/12345` : term;
    await search.submit(input);
    assert.equal(search.state.identify.candidates[0].account?.account_uid, uid, term);
    const [artist] = repo.listArtists();
    assert.equal(artist.status, 'confirmed');
    assert.deepEqual(repo.listSelection(), [artist.id]);
    assert.ok(repo.getFetchScope(artist.id));
    assert.deepEqual(repo.listAllAccounts().map((row) => [row.artist_id, row.platform, row.account_uid, row.binding_origin]),
      [[artist.id, source, uid, 'auto']]);
    await search.submit(input);
    assert.deepEqual(repo.listArtists(), [artist]);
    assert.equal(repo.listAllAccounts().length, 1);
    repo.setSelection(artist.id, false);
    await search.submit(input);
    assert.deepEqual(repo.listSelection(), []);
  }
});

test('835 空库或显式新建时，多候选待人工确认，未知结果不建画师', async (t) => {
  const { base, repo } = await identifyApp(t, {
    data: {
      yTags: { 777: { first: 'artist', second: 'artist' } },
      yArtists: { first: { id: 501, name: 'first' }, second: { id: 502, name: 'second' } },
    },
  });
  const search = createSearchSession({
    uidMatchIds,
    artists: () => [],
    refresh: () => {},
    fetch: (path, options) => fetch(base + path, options),
  });
  await search.submit('did999');
  assert.deepEqual(repo.listArtists(), []);
  await search.submit('yid777');
  const [artist] = repo.listArtists();
  assert.equal(artist.status, 'pending_identity');
  assert.equal(repo.getFetchScope(artist.id), null);
  assert.deepEqual(repo.listAllAccounts(), []);
  const ids = search.state.identify.candidates.map((candidate) => candidate.candidateId);
  assert.deepEqual(ids.map((id) => repo.getCandidate(id)?.status), ['pending', 'pending']);

  const existingId = registerArtist(repo);
  const populatedSearch = createSearchSession({
    uidMatchIds,
    artists: () => [{ artistId: existingId, accounts: [] }],
    refresh: () => {},
    fetch: (path, options) => fetch(base + path, options),
  });
  await populatedSearch.submit('yid777');
  assert.ok(populatedSearch.state.identify.candidates.every((candidate) => candidate.candidateId === undefined));
  await populatedSearch.associate(null);
  assert.deepEqual(populatedSearch.state.identify.candidates.map((candidate) => candidate.candidateId), ids);
  assert.deepEqual(repo.listArtists().map((row) => row.id), [artist.id, existingId]);
  assert.deepEqual(repo.listAllAccounts(), []);

  const selectionBeforeConfirm = repo.listSelection();
  assert.ok(!selectionBeforeConfirm.includes(artist.id));
  const confirmation = await fetch(`${base}/api/binding-candidates/${ids[0]}/confirm`, { method: 'POST' });
  assert.equal(confirmation.status, 200);
  assert.equal(repo.getArtist(artist.id).status, 'confirmed');
  assert.deepEqual(repo.listSelection(), [artist.id, ...selectionBeforeConfirm]);
  repo.setSelection(artist.id, false);
  const secondConfirmation = await fetch(`${base}/api/binding-candidates/${ids[1]}/confirm`, { method: 'POST' });
  assert.equal(secondConfirmation.status, 200);
  assert.deepEqual(repo.listSelection(), selectionBeforeConfirm);

  await populatedSearch.submit('pid555');
  await populatedSearch.associate(null);
  const account = repo.listAllAccounts().find((row) => row.account_uid === '9001');
  assert.equal(account.account_uid, '9001');
  assert.equal(account.binding_origin, 'auto');
  assert.ok(![artist.id, existingId].includes(account.artist_id));
  assert.deepEqual(repo.listSelection(), [...selectionBeforeConfirm, account.artist_id]);
});

test('640/835 来源管理首次绑定默认勾选，取消勾选后绑定及重新绑定保留选择', async (t) => {
  const { base, repo } = await identifyApp(t, {
    data: {
      yTags: { 777: { first: 'artist', second: 'artist' } },
      yArtists: { first: { id: 501, name: 'first' }, second: { id: 502, name: 'second' } },
    },
  });
  const search = createSearchSession({
    uidMatchIds,
    artists: () => [],
    refresh: () => {},
    fetch: (path, options) => fetch(base + path, options),
  });
  await search.submit('yid777');
  const [artist] = repo.listArtists();
  assert.equal(artist.status, 'pending_identity');
  assert.equal(search.state.identify.candidates.length, 2);
  assert.deepEqual(repo.listSelection(), []);

  async function bind(accountUid) {
    const response = await fetch(`${base}/api/accounts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ artistId: artist.id, platform: 'Y', accountUid }),
    });
    assert.equal(response.status, 200);
    return (await response.json()).account;
  }
  const first = await bind('501');
  assert.equal(repo.getArtist(artist.id).status, 'confirmed');
  assert.deepEqual(repo.listSelection(), [artist.id]);
  repo.setSelection(artist.id, false);
  const second = await bind('502');
  assert.deepEqual(repo.listSelection(), []);

  for (const account of [first, second]) {
    assert.equal((await fetch(`${base}/api/accounts/${account.id}`, { method: 'DELETE' })).status, 200);
  }
  assert.equal(repo.getArtist(artist.id).status, 'pending_identity');
  await search.submit('yid777');
  assert.deepEqual(repo.listArtists().map((row) => row.id), [artist.id]);
  await bind('501');
  assert.equal(repo.getArtist(artist.id).status, 'confirmed');
  assert.deepEqual(repo.listSelection(), []);
});

test('640 已移除搜索建档的编号复用后，确认文件夹画师的来源保留取消勾选', async (t) => {
  const { base, repo } = await identifyApp(t, {
    data: {
      yTags: { 777: { first: 'artist', second: 'artist' } },
      yArtists: { first: { id: 501, name: 'first' }, second: { id: 502, name: 'second' } },
    },
  });
  const search = createSearchSession({
    uidMatchIds,
    artists: () => [],
    refresh: () => {},
    fetch: (path, options) => fetch(base + path, options),
  });
  await search.submit('yid777');
  const [removed] = repo.listArtists();
  repo.transaction(() => repo.clearForArtist(removed.id));
  const folderArtist = repo.ensureArtistFromFolder('Folder artist');
  assert.equal(folderArtist, removed.id);
  repo.setSelection(folderArtist, false);
  const candidateId = repo.addCandidate({ artistId: folderArtist, platform: 'Y', accountUid: '501' });
  const confirmation = await fetch(`${base}/api/binding-candidates/${candidateId}/confirm`, { method: 'POST' });
  assert.equal(confirmation.status, 200);
  assert.equal(repo.getArtist(folderArtist).status, 'confirmed');
  assert.deepEqual(repo.listSelection(), []);
});

test('835 侧栏紧凑前缀和裸 PID 走真实识别端点，保留 URL 与本地 UID', async (t) => {
  const { base, platform } = await identifyApp(t, { data: pixiv });
  const requests = [];
  const rows = [{ artistId: 1, accounts: [{ platform: 'P', accountUid: '12345' }, { platform: 'Y', accountUid: '777' }] }];
  const session = createSearchSession({
    uidMatchIds,
    artists: () => rows,
    searchIds: () => null,
    nextTick: () => {},
    fetch(path, options) {
      requests.push(path);
      if (path.startsWith('/api/artist-panel?')) return Promise.resolve(Response.json({ artists: [] }));
      return fetch(base + path, options);
    },
  });
  for (const [term, source, uid] of [...cases, [`${platform.origin}/profile/P/12345`, 'P', '12345']]) {
    await session.submit(term);
    assert.equal(requests.at(-1), '/api/identify', term);
    assert.equal(session.state.term, term);
    assert.equal(session.state.identify?.outcome, 'ok', term);
    assert.deepEqual(session.state.identify.candidates.map((row) => [row.platform, row.accountUid]), [[source, uid]], term);
  }
  for (const term of ['P:12345', 'Y/777', '12345']) {
    await session.submit(term);
    assert.match(requests.at(-1), /^\/api\/artist-panel\?/);
    assert.deepEqual([...session.state.uidHits], [1], term);
  }
  await session.submit('nextid12345');
  assert.match(requests.at(-1), /^\/api\/artist-panel\?/, '未登记的未来前缀仍可作名称检索');
});

test('835 紧凑文本保持唯一自动关联、多候选待确认、未识别保留未知', async (t) => {
  const data = {
    ...pixiv,
    illust: { ...pixiv.illust, 151563154: { userId: '12346', userName: 'Another Pixiv artist' } },
    users: { ...pixiv.users, 9001: { name: 'UID lookup' } },
    yTags: { 777: { first: 'artist', second: 'artist' } },
    yArtists: { first: { id: 501, name: 'first' }, second: { id: 502, name: 'second' } },
  };
  const { base, repo, platform } = await identifyApp(t, { data });
  const artistId = registerArtist(repo);
  const requests = [];
  const session = createSearchSession({
    uidMatchIds,
    artists: () => [{ artistId, accounts: [] }],
    refresh: () => {},
    fetch(path, options) {
      requests.push({ path, body: options?.body && JSON.parse(options.body) });
      if (path.startsWith('/api/artist-panel?')) return Promise.resolve(Response.json({ artists: [] }));
      return fetch(base + path, options);
    },
    nextTick: () => {},
  });
  const link = `${platform.origin}/profile/P/12347`;
  const uniqueCases = [
    ['pId151563153', { text: 'pId151563153' }, '12345'],
    ['151563154', { text: '151563154' }, '12346'],
    [link, { url: link }, '12347'],
    ['uid9001', { text: 'uid9001' }, '9001'],
    ['did888', { text: 'did888' }, '601'],
  ];
  for (const [term, body, uid] of uniqueCases) {
    await session.submit(term);
    assert.deepEqual(requests.at(-1).body, body);
    const before = repo.listAllAccounts().length;
    assert.equal(session.state.identify.candidates[0].account, undefined);
    await session.associate(artistId);
    assert.deepEqual(requests.at(-1).body, { ...body, artistId });
    const { account } = session.state.identify.candidates[0];
    assert.equal(account.binding_origin, 'auto');
    assert.equal(account.account_uid, uid);
    assert.equal(account.artist_id, artistId);
    assert.equal(repo.listAllAccounts().length, before + 1);
  }
  await session.submit('yid777');
  await session.associate(artistId);
  const multi = session.state.identify;
  assert.equal(multi.candidates.length, 2);
  assert.ok(multi.candidates.every((candidate) => candidate.queued && Number.isInteger(candidate.candidateId)));
  assert.equal(repo.listAllAccounts().length, uniqueCases.length);
  await session.submit('did999');
  assert.deepEqual(session.state.identify, { outcome: 'uncertain', candidates: [] });
  const count = platform.requests.length;
  await session.submit('nextid12345');
  assert.match(requests.at(-1).path, /^\/api\/artist-panel\?/);
  assert.equal(platform.requests.length, count);
});
