import { test, expect } from '../fixtures/proof.js';
import { startWaterfallEnv } from '../fixtures/waterfall-env.js';

function seedVerifiedBinding(db, { artistId, platform, accountUid, displayName, evidence }) {
  const id = Number(
    db.prepare(
      `INSERT INTO account (artist_id, platform, account_uid, display_name, status, binding_origin, binding_evidence)
       VALUES (?, ?, ?, ?, 'active', 'manual', ?)`,
    ).run(artistId, platform, accountUid, displayName, JSON.stringify(evidence)).lastInsertRowid,
  );
  db.prepare(`INSERT OR IGNORE INTO artist_fetch_scope (artist_id) VALUES (?)`).run(artistId);
  return { account: { id } };
}

test('3 461 已核实主页只打开对应地址，不写身份、不切范围、不触发抓取', async ({ page, context }) => {
  const env = await startWaterfallEnv();
  try {
    const repo = env.identityRepo;
    const artistId = env.seed.artist();
    const url = 'https://www.pixiv.net/users/9001';
    const artworksUrl = 'https://www.pixiv.net/users/9001/artworks';
    const { account } = seedVerifiedBinding(env.db, {
      artistId, platform: 'P', accountUid: '9001', displayName: '作者',
      evidence: [{ kind: 'homepage_link', url }],
    });
    const visits = [];
    await context.route(requestUrl => requestUrl.origin !== env.baseUrl, route => {
      visits.push(route.request().url());
      return route.fulfill({ contentType: 'text/html', body: '<title>profile</title>' });
    });
    await page.goto(env.baseUrl);
    await page.getByTestId('panel-toggle').click();
    const button = page.getByTestId('account-button-' + account.id);
    await expect(button).toHaveAttribute('href', artworksUrl);
    const snapshot = () => ({
      accounts: repo.listAllAccounts(), artists: repo.listArtists(), selected: repo.listSelection(),
      candidates: repo.listArtistCandidates(artistId), tasks: env.crawlRepo.listAllTasks(),
    });
    const before = snapshot();
    const writes = [];
    page.on('request', req => {
      if (req.method() !== 'GET' && /^\/api\/(accounts|identify|artists|binding-candidates|crawl|rescan)(\/|$)/.test(new URL(req.url()).pathname)) {
        writes.push(req.url());
      }
    });
    const opened = context.waitForEvent('page');
    await button.click();
    const profile = await opened;
    await expect(profile).toHaveURL(artworksUrl);
    await profile.close();
    expect(visits.filter(value => value === artworksUrl)).toHaveLength(1);
    expect(writes).toEqual([]);
    expect(snapshot()).toEqual(before);
    expect(new URL(page.url()).origin).toBe(env.baseUrl);
  } finally {
    await env.close();
  }
});
