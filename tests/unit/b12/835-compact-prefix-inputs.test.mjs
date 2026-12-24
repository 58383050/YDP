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
      nextTick: () => {},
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
      [[artist.id, source, uid, 'manual']]);
    await search.submit(input);
    assert.deepEqual(repo.listArtists(), [artist]);
    assert.equal(repo.listAllAccounts().length, 1);
    repo.setSelection(artist.id, false);
    await search.submit(input);
    assert.deepEqual(repo.listSelection(), []);
  }
});

test('835 空库多候选只展示证据，按勾选逐项建档为人工绑定', async (t) => {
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
    nextTick: () => {},
    fetch: (path, options) => fetch(base + path, options),
  });
  await search.submit('did999');
  assert.deepEqual(repo.listArtists(), []);
  await search.submit('yid777');
  const result = search.state.identify;
  assert.equal(result.outcome, 'ok');
  assert.deepEqual(result.candidates.map((candidate) => [candidate.accountUid, candidate.rank]),
    [['501', 0], ['502', 1]]);
  assert.ok(result.candidates.every((candidate) => candidate.evidence.some((item) => item.kind === 'work_credit')));
  assert.ok(result.candidates.every((candidate) => candidate.candidateId === undefined), '未勾选前不建待识别档');
  assert.deepEqual(repo.listArtists(), []);
  assert.deepEqual(repo.listAllAccounts(), []);

  const first = await search.importCandidate(result, result.candidates[0], null);
  assert.equal(first.binding_origin, 'manual');
  assert.equal(repo.getArtist(first.artist_id).status, 'confirmed');
  const second = await search.importCandidate(result, result.candidates[1], null);
  assert.equal(second.binding_origin, 'manual');
  assert.notEqual(second.artist_id, first.artist_id);
  assert.deepEqual(repo.listAllAccounts().map((row) => [row.platform, row.account_uid, row.binding_origin]).sort(),
    [['Y', '501', 'manual'], ['Y', '502', 'manual']]);
  assert.equal(repo.listArtists().length, 2);

  const existingId = registerArtist(repo);
  const populatedSearch = createSearchSession({
    uidMatchIds,
    artists: () => [{ artistId: existingId, accounts: [] }],
    refresh: () => {},
    nextTick: () => {},
    fetch: (path, options) => fetch(base + path, options),
  });
  await populatedSearch.submit('yid777');
  assert.ok(populatedSearch.state.identify.candidates.every((candidate) => candidate.candidateId === undefined));
  assert.equal(repo.listAllAccounts().length, 2, '已有画师时搜索不得自动绑定');
  const third = await populatedSearch.importCandidate(populatedSearch.state.identify,
    populatedSearch.state.identify.candidates[0], null);
  assert.equal(third.binding_origin, 'manual');
  assert.equal(third.artist_id, first.artist_id, '重复导入同一账号须复用原画师，不重复建档');
  assert.deepEqual(repo.listArtists().map((row) => row.id).sort((a, b) => a - b),
    [first.artist_id, second.artist_id, existingId].sort((a, b) => a - b));
  assert.equal(repo.listAllAccounts().length, 2);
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
    nextTick: () => {},
    fetch: (path, options) => fetch(base + path, options),
  });
  await search.submit('yid777');
  const artistId = repo.startIdentification();
  const artist = repo.getArtist(artistId);
  assert.equal(artist.status, 'pending_identity');
  assert.equal(search.state.identify.candidates.length, 2);
  assert.deepEqual(repo.listSelection(), []);

  async function bind(accountUid) {
    return fetch(`${base}/api/accounts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ artistId: artist.id, platform: 'Y', accountUid }),
    });
  }
  const firstResponse = await bind('501');
  assert.equal(firstResponse.status, 200);
  const first = (await firstResponse.json()).account;
  assert.equal(first.account_uid, '501');
  assert.equal(repo.getArtist(artist.id).status, 'confirmed');
  assert.deepEqual(repo.listSelection(), [artist.id]);
  repo.setSelection(artist.id, false);
  const secondResponse = await bind('502');
  assert.equal(secondResponse.status, 200);
  const second = (await secondResponse.json()).account;
  assert.equal(second.account_uid, '502');
  assert.deepEqual(repo.listSelection(), []);
  assert.deepEqual(repo.listAccounts(artist.id).map((row) => row.account_uid).sort(), ['501', '502']);
  assert.equal(repo.getArtist(artist.id).status, 'confirmed');

  assert.equal((await fetch(`${base}/api/accounts/${first.id}`, { method: 'DELETE' })).status, 200);
  assert.equal((await fetch(`${base}/api/accounts/${second.id}`, { method: 'DELETE' })).status, 200);
  assert.equal(repo.getArtist(artist.id).status, 'pending_identity');
  await search.submit('yid777');
  assert.deepEqual(repo.listArtists().map((row) => row.id), [artist.id]);
  const rebind = await bind('501');
  assert.equal(rebind.status, 200);
  assert.equal((await rebind.json()).account.account_uid, '501');
  assert.equal(repo.getArtist(artist.id).status, 'confirmed');
  assert.deepEqual(repo.listSelection(), []);
});

test('640 已移除待识别画师的编号复用后，确认文件夹画师的来源保留取消勾选', async (t) => {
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
    nextTick: () => {},
    fetch: (path, options) => fetch(base + path, options),
  });
  await search.submit('yid777');
  const removed = repo.startIdentification();
  repo.transaction(() => repo.clearForArtist(removed));
  const folderArtist = repo.ensureArtistFromFolder('Folder artist');
  assert.equal(folderArtist, removed);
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
    assert.equal(account.binding_origin, 'manual');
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
