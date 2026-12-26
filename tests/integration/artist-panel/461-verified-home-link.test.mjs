// 461/463/464（+ 5/8 保留段）：核实主页证据及无法定位画师档案时的行为。
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createSharedServer } from '../../helpers/server-contract.mjs';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const PLATFORM_BASE = 'https://www.pixiv.net';
const getServer = createSharedServer(before, after, {
  env: { R275_PLATFORM_BASE_URL: PLATFORM_BASE },
});

function insertArtist(db) {
  return Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
}

function insertAccount(db, { artistId, platform, accountUid, displayName = '', evidence = [] }) {
  return Number(
    db.prepare(
      "INSERT INTO account (artist_id, platform, account_uid, display_name, binding_origin, binding_evidence) VALUES (?, ?, ?, ?, 'manual', ?)",
    ).run(artistId, platform, accountUid, displayName, JSON.stringify(evidence)).lastInsertRowid,
  );
}

async function readPanel(srv) {
  const res = await srv.request('GET', '/api/artist-panel');
  assert.equal(res.status, 200);
  return res.body;
}

test('461 homepage_link 主页证据在面板还原为直达链接', async () => {
  const srv = getServer();
  const db = srv.openDb();
  const artistId = insertArtist(db);
  const accountId = insertAccount(db, {
    artistId,
    platform: 'P',
    accountUid: '12345',
    displayName: '画师P',
    evidence: [{ kind: 'homepage_link', url: 'https://www.pixiv.net/users/12345' }],
  });

  const panel = await readPanel(srv);
  const account = panel.artists.flatMap((artist) => artist.accounts).find((row) => row.id === accountId);
  assert.ok(account, '写入的账号必须出现在面板');
  assert.equal(account.homepageUrl, 'https://www.pixiv.net/users/12345');
  const rawEvidence = JSON.parse(db.prepare('SELECT binding_evidence FROM account WHERE id = ?').get(accountId).binding_evidence);
  assert.deepEqual(rawEvidence.map(({ kind, url }) => [kind, url]), [['homepage_link', 'https://www.pixiv.net/users/12345']]);
});

test('461/463/464 无主页证据且没有有效画师 ID 时保持无链接', async () => {
  const srv = getServer();
  const db = srv.openDb();
  const artistId = insertArtist(db);
  const yId = insertAccount(db, { artistId, platform: 'Y', accountUid: 'artist_tag', displayName: '画师Y', evidence: [] });
  db.prepare(
    "INSERT INTO source_adapter (source, state) VALUES ('K', 'active') ON CONFLICT(source) DO UPDATE SET state = 'active'",
  ).run();
  const kId = insertAccount(db, {
    artistId,
    platform: 'K',
    accountUid: '777',
    displayName: '画师K',
    evidence: [{ kind: 'cross_link', url: 'https://konachan.com/user/777' }],
  });

  const panel = await readPanel(srv);
  const row = panel.artists.find((artist) => artist.artistId === artistId);
  assert.ok(row, '画师行必须存在');

  const byId = new Map(row.accounts.map((account) => [account.id, account]));
  assert.equal(byId.get(yId).homepageUrl, null, 'Y 标签不能冒充数字画师 ID');
  const other = row.otherSources?.find((group) => group.platform === 'K');
  if (other) {
    assert.equal(other.accounts[0].homepageUrl, null);
  } else {
    assert.equal(byId.get(kId)?.homepageUrl ?? null, null, 'cross_link 可能是作品页，不得当主页直达');
  }
});

test('461/463/464 只有 http(s) 的主页证据 URL 才成为主页链接', async () => {
  const srv = getServer();
  const db = srv.openDb();
  const artistId = insertArtist(db);
  const cases = [
    ['js-scheme', 'P', '20001', [{ kind: 'homepage_link', url: 'javascript:alert(1)' }], null],
    ['catalog-tag', 'P', '20002', [{ kind: 'catalog_tag', url: 'https://x.example' }], null],
    ['blank-url', 'P', '20003', [{ kind: 'homepage_link', url: '  ' }], null],
    ['artwork-backlink', 'P', '20004', [{ kind: 'cross_link', url: 'https://www.pixiv.net/artworks/1' }], null],
    ['empty-evidence', 'P', '20005', [], null],
  ];
  const ids = cases.map(([, platform, accountUid, evidence]) => [
    accountUid,
    insertAccount(db, { artistId, platform, accountUid, evidence }),
  ]);

  const panel = await readPanel(srv);
  const byId = new Map(panel.artists.flatMap((artist) => artist.accounts).map((row) => [row.id, row]));
  for (let i = 0; i < cases.length; i += 1) {
    const [label, , , , expected] = cases[i];
    const [, id] = ids[i];
    assert.equal(byId.get(id).homepageUrl, expected, label);
  }
});

test('461/5/8 现行 R275 的 cross_link 主页证据仍还原为直达链接，作品回链仍排除', async () => {
  const srv = getServer();
  const db = srv.openDb();
  const homepageArtist = insertArtist(db);
  const homepageAccount = insertAccount(db, {
    artistId: homepageArtist,
    platform: 'P',
    accountUid: '31234',
    displayName: '画师P',
    evidence: [{ kind: 'cross_link', url: 'https://www.pixiv.net/users/31234' }],
  });
  const workArtist = insertArtist(db);
  const workAccount = insertAccount(db, {
    artistId: workArtist,
    platform: 'P',
    accountUid: '67890',
    displayName: '画师Q',
    evidence: [{ kind: 'cross_link', url: 'https://www.pixiv.net/artworks/1' }],
  });

  const panel = await readPanel(srv);
  const byId = new Map(panel.artists.flatMap((artist) => artist.accounts).map((row) => [row.id, row]));
  assert.equal(
    byId.get(homepageAccount).homepageUrl,
    'https://www.pixiv.net/users/31234',
    '现行 R275 已核实的 cross_link 主页证据必须继续成为面板直达链接',
  );
  assert.equal(byId.get(workAccount).homepageUrl, null, '作品回链不得冒充账号主页');
});

test('461/F-01 cross_link 主页证据只认可信主机与同一 UID', async () => {
  const srv = getServer();
  const db = srv.openDb();
  const artistId = insertArtist(db);
  const cases = [
    ['trusted-same-uid', '41234', 'https://www.pixiv.net/users/41234', 'https://www.pixiv.net/users/41234'],
    ['untrusted-host', '41235', 'https://not-pixiv.example/users/41235', null],
    ['untrusted-profile', '41236', 'https://not-pixiv.example/profile/P/41236', null],
    ['artwork-url', '41237', 'https://www.pixiv.net/artworks/41237', null],
    ['other-uid', '41238', 'https://www.pixiv.net/users/99999', null],
  ];
  const ids = cases.map(([, uid, url]) => insertAccount(db, {
    artistId,
    platform: 'P',
    accountUid: uid,
    displayName: '画师P',
    evidence: [{ kind: 'cross_link', url }],
  }));

  const panel = await readPanel(srv);
  const byId = new Map(panel.artists.flatMap((artist) => artist.accounts).map((row) => [row.id, row]));
  for (let i = 0; i < cases.length; i += 1) {
    assert.equal(byId.get(ids[i]).homepageUrl, cases[i][3], cases[i][0]);
  }
});

test('461/F-01 无平台 origin 配置时错误主机的 cross_link 仍不产出链接', async () => {
  const srv = getServer();
  const db = srv.openDb();
  const artistId = insertArtist(db);
  const goodId = insertAccount(db, {
    artistId, platform: 'P', accountUid: '51234', displayName: '画师P',
    evidence: [{ kind: 'cross_link', url: 'https://www.pixiv.net/users/51234' }],
  });
  const badId = insertAccount(db, {
    artistId, platform: 'P', accountUid: '51235', displayName: '画师P',
    evidence: [{ kind: 'cross_link', url: 'https://not-pixiv.example/users/51235' }],
  });

  const panel = await readPanel(srv);
  const byId = new Map(panel.artists.flatMap((artist) => artist.accounts).map((row) => [row.id, row]));
  assert.equal(byId.get(goodId).homepageUrl, 'https://www.pixiv.net/users/51234');
  assert.equal(byId.get(badId).homepageUrl, null, '错误主机的 cross_link 不得经面板变成链接');
});

test('5/8 SourceButtons 正常按钮渲染已核实主页 href；悬停/按下/无持续选中仍在同一模板', () => {
  const source = fs.readFileSync(path.join(ROOT, 'src/web/artist-panel/SourceButtons.vue'), 'utf8');
  assert.match(source, /:href="item\.homepageUrl/, '已核实主页必须成为真实 href');
  assert.match(source, /@mouseenter="onAccountEnter\(item\)"/);
  assert.match(source, /onAccountEnter\(item\)\s*\{/);
  assert.match(source, /@mouseleave="hoverId = null"/);
  assert.match(source, /\.account-button--normal:hover/);
  assert.match(source, /\.account-button--normal:active/);
  const template = source.slice(0, source.indexOf('</template>'));
  assert.equal(/selected/.test(template), false, '主页链接按钮不新增持续选中样式');
});
