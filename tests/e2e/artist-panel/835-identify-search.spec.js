import { test, expect, shot } from '../fixtures/proof.js';
import { startWaterfallEnv } from '../fixtures/waterfall-env.js';
import { fakePlatform835, pointAdaptersAt } from '../../unit/b12/_835-platform.js';

for (const term of ['pid555', 'yid777']) {
  for (const hasTarget of [false, true]) {
    test(`835 ${hasTarget ? '选择新建画师' : '从空库添加'} · ${term}`, async ({ page }, testInfo) => {
      const cleanup = [];
      const platform = await fakePlatform835({ after: (callback) => cleanup.push(callback) }, {
        data: {
          yTags: { 777: { first: 'artist', second: 'artist' } },
          yArtists: { first: { id: 501, name: 'first' }, second: { id: 502, name: 'second' } },
        },
      });
      try {
        const env = await startWaterfallEnv({ identifyBaseUrl: platform.origin });
        cleanup.push(() => env.close());
        pointAdaptersAt(env.db, platform.origin);
        const existing = hasTarget ? env.seed.artist() : null;
        await page.goto(env.baseUrl);
        await page.getByTestId('panel-toggle').click();
        const search = page.getByTestId('panel-search');
        if (!hasTarget) {
          await page.getByTestId('empty-add').click();
          await expect(search).toBeFocused();
        }
        const identifyCalls = [];
        page.on('request', (request) => {
          if (new URL(request.url()).pathname === '/api/identify') identifyCalls.push(request.postDataJSON());
        });
        const local = page.waitForResponse((response) =>
          new URL(response.url()).searchParams.get('q') === term && response.ok());
        await search.fill(term);
        await local;
        expect(identifyCalls).toHaveLength(0);
        if (term === 'yid777') await page.getByTestId('panel-search-submit').click();
        else await search.press('Enter');
        if (hasTarget) {
          const target = page.getByTestId('candidate-target');
          await target.selectOption({ label: '新建画师' });
          expect(env.identityRepo.listArtists()).toHaveLength(1);
          await shot(testInfo, page, 'new-target-selected');
          await page.getByTestId('candidate-associate').click();
        }
        if (term === 'pid555') {
          await expect(page.getByTestId('candidate-associated')).toBeVisible();
        } else {
          const buttons = page.getByTestId('candidate-confirm');
          await expect(buttons).toHaveCount(2);
          expect(env.identityRepo.listAllAccounts()).toEqual([]);
          await shot(testInfo, page, 'new-artist-pending');
          await buttons.first().click();
          await expect(page.getByTestId('search-candidates')).toHaveCount(0);
        }
        const [account] = env.identityRepo.listAllAccounts();
        expect(account.artist_id).not.toBe(existing);
        expect(account).toMatchObject(term === 'pid555'
          ? { account_uid: '9001', binding_origin: 'auto' }
          : { account_uid: '501', binding_origin: 'manual' });
        expect(env.identityRepo.getArtist(account.artist_id).status).toBe('confirmed');
        expect(env.identityRepo.listArtists()).toHaveLength(hasTarget ? 2 : 1);
        expect(env.identityRepo.listSelection()).toEqual(hasTarget ? [existing, account.artist_id] : [account.artist_id]);
        await expect(page.getByTestId(`artist-select-a${account.artist_id}`)).toBeChecked();
        await shot(testInfo, page, 'artist-collected');
      } finally {
        for (const close of cleanup.reverse()) await close();
      }
    });
  }
}

test('640/835 搜索待识别画师经来源管理首次绑定后默认勾选', async ({ page }, testInfo) => {
  const cleanup = [];
  const platform = await fakePlatform835({ after: (callback) => cleanup.push(callback) }, {
    data: {
      yTags: { 777: { first: 'artist', second: 'artist' } },
      yArtists: { first: { id: 501, name: 'first' }, second: { id: 502, name: 'second' } },
    },
  });
  try {
    const env = await startWaterfallEnv({ identifyBaseUrl: platform.origin });
    cleanup.push(() => env.close());
    pointAdaptersAt(env.db, platform.origin);
    await page.goto(env.baseUrl);
    await page.getByTestId('panel-toggle').click();
    const search = page.getByTestId('panel-search');
    await search.fill('yid777');
    await search.press('Enter');
    await expect(page.getByTestId('candidate-confirm')).toHaveCount(2);
    const [artist] = env.identityRepo.listArtists();
    expect(artist.status).toBe('pending_identity');
    expect(env.identityRepo.listSelection()).toEqual([]);
    await shot(testInfo, page, 'pending-identification');

    await page.reload();
    const manage = page.getByTestId(`manage-a${artist.id}`);
    if (!(await manage.isVisible())) await page.getByTestId('panel-toggle').click();
    await manage.click();
    await page.getByTestId('source-manager-new-platform').selectOption('Y');
    await page.getByTestId('source-manager-new-uid').fill('501');
    const written = page.waitForResponse((response) =>
      new URL(response.url()).pathname === '/api/accounts' && response.request().method() === 'POST');
    await page.getByTestId('source-manager-add').click();
    expect((await written).status()).toBe(200);
    await expect(page.getByTestId('source-manager-account')).toHaveCount(1);
    await shot(testInfo, page, 'source-bound');
    await page.getByTestId('source-manager-close').click();
    expect(env.identityRepo.getArtist(artist.id).status).toBe('confirmed');
    expect(env.identityRepo.listSelection()).toEqual([artist.id]);
    await expect(page.getByTestId(`artist-select-a${artist.id}`)).toBeChecked();
    await shot(testInfo, page, 'artist-selected');
  } finally {
    for (const close of cleanup.reverse()) await close();
  }
});

test('835 搜索框识别后关联唯一结果并提交多候选人工确认', async ({ page }, testInfo) => {
  const cleanup = [];
  const platform = await fakePlatform835({ after: (callback) => cleanup.push(callback) }, {
    data: {
      yTags: { 777: { first: 'artist', second: 'artist' } },
      yArtists: { first: { id: 501, name: 'first' }, second: { id: 502, name: 'second' } },
    },
  });
  try {
    const env = await startWaterfallEnv({ identifyBaseUrl: platform.origin });
    cleanup.push(() => env.close());
    pointAdaptersAt(env.db, platform.origin);
    const artistId = env.seed.artist();
    env.identityRepo.setCurrentName(artistId, 'Target artist', 'manual');
    await page.goto(env.baseUrl);
    await page.getByTestId('panel-toggle').click();
    const search = page.getByTestId('panel-search');
    const target = page.getByTestId('candidate-target');
    const associate = page.getByTestId('candidate-associate');
    for (const term of ['pid555', 'yid777']) {
      await search.fill(term);
      await search.press('Enter');
      await expect(target).toBeVisible();
      await expect(associate).toBeDisabled();
      await target.selectOption(String(artistId));
      await associate.click();
      if (term === 'pid555') {
        await expect(page.getByTestId('candidate-associated')).toBeVisible();
        expect(env.identityRepo.listAllAccounts()).toMatchObject([
          { artist_id: artistId, account_uid: '9001', binding_origin: 'auto' },
        ]);
      }
    }
    const buttons = page.getByTestId('candidate-confirm');
    await expect(buttons).toHaveCount(2);
    await shot(testInfo, page, 'pending-confirmation');
    const confirmed = page.waitForResponse((response) =>
      /\/api\/binding-candidates\/\d+\/confirm$/.test(response.url()) && response.ok());
    await buttons.first().click();
    const { candidate, account } = await (await confirmed).json();
    expect(candidate).toMatchObject({ status: 'confirmed', artist_id: artistId });
    expect(account).toMatchObject({ artist_id: artistId, account_uid: '501', binding_origin: 'manual' });
    await expect(page.getByTestId('search-candidates')).toHaveCount(0);
    expect(env.identityRepo.listAllAccounts()).toHaveLength(2);
  } finally {
    for (const close of cleanup.reverse()) await close();
  }
});
