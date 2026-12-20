// 461/463/464（+ 5/8 保留段）：核实主页证据及无法定位画师档案时的行为。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createWaterfallEnv } from '../waterfall/_waterfall-fixture.js';
import { listArtistPanel } from '../../../src/server/artist-panel/query.js';
import { verifiedHomepageUrl } from '../../../src/server/identity/account-homepage.js';
import { createIdentifyRoutes } from '../../../src/server/identity/identify.js';

const ROOT = path.resolve(import.meta.dirname, '../../..');

test('461 UID 识别写入已核实主页，面板与绑定证据一致', async (t) => {
  const env = createWaterfallEnv(t);
  const route = createIdentifyRoutes({
    repo: env.identityRepo,
    baseUrl: 'https://www.pixiv.net',
    clientFor: (source) => (source === 'P'
      ? {
          origin: 'https://www.pixiv.net',
          fetchUser: async (uid) => ({ ok: true, user: { uid, name: '画师P' } }),
        }
      : null),
  }).find(({ path }) => path === '/api/identify');
  const result = await route.handler({ body: { uid: '12345', createArtist: true } });
  assert.equal(result.outcome, 'ok');
  assert.equal(result.candidates[0].homepageUrl, 'https://www.pixiv.net/users/12345');

  const panel = listArtistPanel(env.identityRepo);
  const account = panel.artists.flatMap((artist) => artist.accounts)
    .find((row) => row.accountUid === '12345');
  assert.ok(account, '识别写入的账号必须出现在面板');
  assert.equal(account.homepageUrl, 'https://www.pixiv.net/users/12345');
  assert.deepEqual(
    env.identityRepo.getAccount(account.id).bindingEvidence.map(({ kind, url }) => [kind, url]),
    [['homepage_link', 'https://www.pixiv.net/users/12345']],
    'UID 核对取得的主页必须以 homepage_link 保存，不能退化成作品回链',
  );
});

test('461/463/464 无主页证据且没有有效画师 ID 时保持无链接', (t) => {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist();
  const yId = env.identityRepo.addAccount({
    artistId,
    platform: 'Y',
    accountUid: 'artist_tag',
    displayName: '画师Y',
    evidence: [],
  });
  const kId = env.identityRepo.addAccount({
    artistId,
    platform: 'K',
    accountUid: '777',
    displayName: '画师K',
    evidence: [{ kind: 'cross_link', url: 'https://konachan.com/user/777' }],
  });

  const panel = listArtistPanel(env.identityRepo, { otherSourceKeys: () => ['K'] });
  const row = panel.artists.find((artist) => artist.artistId === artistId);
  assert.ok(row, '画师行必须存在');

  const byId = new Map(row.accounts.map((account) => [account.id, account]));
  assert.equal(byId.get(yId).homepageUrl, null, 'Y 标签不能冒充数字画师 ID');
  assert.equal(byId.get(kId).homepageUrl, null, 'cross_link 可能是作品页，不得当主页直达');

  const other = row.otherSources.find((group) => group.platform === 'K');
  assert.equal(other.accounts[0].homepageUrl, null);
});

test('461/463/464 只有 http(s) 的主页证据 URL 才成为主页链接', () => {
  assert.equal(verifiedHomepageUrl({ bindingEvidence: [{ kind: 'homepage_link', url: 'javascript:alert(1)' }] }), null);
  assert.equal(verifiedHomepageUrl({ bindingEvidence: [{ kind: 'catalog_tag', url: 'https://x.example' }] }), null);
  assert.equal(verifiedHomepageUrl({ bindingEvidence: [{ kind: 'homepage_link', url: '  ' }] }), null);
  assert.equal(
    verifiedHomepageUrl({ bindingEvidence: [{ kind: 'cross_link', url: 'https://www.pixiv.net/artworks/1' }] }),
    null,
    '作品回链不得冒充账号主页',
  );
  assert.equal(verifiedHomepageUrl({}), null);
  assert.equal(verifiedHomepageUrl(), null);
});

// 现行 R275 写入端（git show HEAD:src/server/identity/input-resolve.js）以 cross_link 保存
// 「UID 核对后取得的主页」；面板必须继续还原这类已核实证据，同时不得把作品回链当主页。
test('461/5/8 现行 R275 的 cross_link 主页证据仍还原为直达链接，作品回链仍排除', (t) => {
  const env = createWaterfallEnv(t);
  const homepageArtist = env.seed.artist();
  const homepageAccount = env.identityRepo.addAccount({
    artistId: homepageArtist,
    platform: 'P',
    accountUid: '12345',
    displayName: '画师P',
    evidence: [{ kind: 'cross_link', url: 'https://www.pixiv.net/users/12345' }],
  });
  const workArtist = env.seed.artist();
  const workAccount = env.identityRepo.addAccount({
    artistId: workArtist,
    platform: 'P',
    accountUid: '67890',
    displayName: '画师Q',
    evidence: [{ kind: 'cross_link', url: 'https://www.pixiv.net/artworks/1' }],
  });

  const panel = listArtistPanel(env.identityRepo, { platformBaseUrl: 'https://www.pixiv.net' });
  const byId = new Map(panel.artists.flatMap((artist) => artist.accounts).map((row) => [row.id, row]));
  assert.equal(
    byId.get(homepageAccount).homepageUrl,
    'https://www.pixiv.net/users/12345',
    '现行 R275 已核实的 cross_link 主页证据必须继续成为面板直达链接',
  );
  assert.equal(byId.get(workAccount).homepageUrl, null, '作品回链不得冒充账号主页');
});

// F-01：已存 cross_link 的主页判定必须与 parseHomepageUrl 同一规则（可信主机 + 平台/UID 比对），
// 不能因为路径像 /users/<uid> 或 /profile/<平台>/<uid> 就把任意主机当成主页。
test('461/F-01 cross_link 主页证据只认可信主机与同一 UID', () => {
  const base = 'https://www.pixiv.net';
  const evidence = (url, accountUid = '12345') => ({
    platform: 'P',
    accountUid,
    bindingEvidence: [{ kind: 'cross_link', url }],
  });
  assert.equal(
    verifiedHomepageUrl(evidence('https://www.pixiv.net/users/12345'), base),
    'https://www.pixiv.net/users/12345',
    '可信主机上的本账号主页仍还原',
  );
  assert.equal(
    verifiedHomepageUrl(evidence('https://not-pixiv.example/users/12345'), base),
    null,
    '非 Pixiv 主机的 /users/<uid> 不是主页',
  );
  assert.equal(
    verifiedHomepageUrl(evidence('https://not-pixiv.example/profile/P/12345'), base),
    null,
    '通用 /profile/<平台>/<uid> 形态同样要求同源可信主机',
  );
  assert.equal(
    verifiedHomepageUrl(evidence('https://www.pixiv.net/artworks/12345'), base),
    null,
    '作品回链不是主页',
  );
  assert.equal(
    verifiedHomepageUrl(evidence('https://www.pixiv.net/users/99999'), base),
    null,
    '其他 UID 不是本账号主页',
  );
  assert.equal(
    verifiedHomepageUrl(evidence('https://www.pixiv.net/users/12345'), null),
    'https://www.pixiv.net/users/12345',
    '没有运行时平台 origin 时，可信 Pixiv 主机上的同一 UID 主页仍可识别',
  );
  assert.equal(
    verifiedHomepageUrl(evidence('https://not-pixiv.example/users/12345'), null),
    null,
    '没有平台 origin 时也不得把任意主机的 /users/<uid> 当作 Pixiv 主页',
  );
});

test('461/F-01 面板对错误主机的 cross_link 不产出链接', (t) => {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist();
  const accountId = env.identityRepo.addAccount({
    artistId,
    platform: 'P',
    accountUid: '12345',
    displayName: '画师P',
    evidence: [{ kind: 'cross_link', url: 'https://not-pixiv.example/users/12345' }],
  });

  const panel = listArtistPanel(env.identityRepo, { platformBaseUrl: 'https://www.pixiv.net' });
  const row = panel.artists.flatMap((artist) => artist.accounts).find((account) => account.id === accountId);
  assert.equal(row.homepageUrl, null, '错误主机的 cross_link 不得经面板变成链接');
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
