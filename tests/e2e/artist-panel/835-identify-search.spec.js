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
        if (hasTarget && term === 'pid555') {
          const target = page.getByTestId('candidate-target');
          await target.selectOption({ label: '新建画师' });
          expect(env.identityRepo.listArtists()).toHaveLength(1);
          await shot(testInfo, page, 'new-target-selected');
          await page.getByTestId('candidate-associate').click();
        }
        if (term === 'pid555') {
          await expect(page.getByTestId('candidate-associated')).toBeVisible();
        } else {
          await expect(page.getByTestId('candidate-checkbox')).toHaveCount(2);
          await expect(page.getByTestId('candidate-confirm')).toHaveCount(0);
          expect(env.identityRepo.listAllAccounts()).toEqual([]);
          await shot(testInfo, page, 'new-artist-pending');
          await expect(page.getByTestId('candidate-batch-import')).toBeDisabled();
          if (hasTarget) {
            await expect(page.getByTestId('search-candidates')).toBeFocused();
            const before = env.identityRepo.listSelection();
            const writes = [];
            const record = req => {
              if (new URL(req.url()).pathname.endsWith('/selection')) writes.push(req.url());
            };
            page.on('request', record);
            await page.keyboard.press('Control+a');
            await expect(page.getByTestId('candidate-checkbox').first()).toBeChecked();
            await expect(page.getByTestId('candidate-checkbox').last()).toBeChecked();
            expect(writes).toEqual([]);
            expect(env.identityRepo.listSelection()).toEqual(before);
            page.off('request', record);
            await page.getByTestId('candidate-checkbox').first().uncheck();
          }
          await page.getByTestId('candidate-select-all').click();
          await expect(page.getByTestId('candidate-batch-import')).toBeEnabled();
          await page.getByTestId('candidate-batch-import').click();
          await expect(page.getByTestId('candidate-associated')).toHaveCount(2);
        }
        const accounts = env.identityRepo.listAllAccounts();
        if (term === 'pid555') {
          expect(accounts).toMatchObject([{ account_uid: '9001', binding_origin: 'manual' }]);
        } else {
          expect(accounts.map((account) => account.account_uid)).toEqual(['501', '502']);
          expect(accounts.every((account) => account.binding_origin === 'manual')).toBe(true);
        }
        for (const account of accounts) {
          expect(account.artist_id).not.toBe(existing);
          expect(env.identityRepo.getArtist(account.artist_id).status).toBe('confirmed');
        }
        expect(env.identityRepo.listArtists()).toHaveLength(
          term === 'pid555' ? (hasTarget ? 2 : 1) : (hasTarget ? 3 : 2),
        );
        const selected = env.identityRepo.listSelection().sort((left, right) => left - right);
        const expectedSelected = hasTarget ? [existing] : [];
        expect(selected).toEqual(expectedSelected);
        for (const account of accounts) {
          await expect(page.getByTestId(`artist-select-a${account.artist_id}`)).not.toBeChecked();
        }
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
    // 多候选新流程不再自动先把模糊结果落成待识别画师；保留本用例对“待识别画师经来源管理首次绑定”的覆盖。
    const pendingArtistId = env.identityRepo.startIdentification();
    env.identityRepo.setCurrentName(pendingArtistId, '待识别画师', 'manual');
    await page.goto(env.baseUrl);
    await page.getByTestId('panel-toggle').click();
    const search = page.getByTestId('panel-search');
    await search.fill('yid777');
    await search.press('Enter');
    await expect(page.getByTestId('candidate-checkbox')).toHaveCount(2);
    const artist = env.identityRepo.listArtists().find((row) => row.id === pendingArtistId);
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
    expect(env.identityRepo.getArtist(pendingArtistId).status).toBe('confirmed');
    expect(env.identityRepo.listSelection()).toEqual([]);
    await expect(page.getByTestId(`artist-select-a${pendingArtistId}`)).not.toBeChecked();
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
      if (term === 'pid555') {
        await expect(target).toHaveValue('new');
        await expect(associate).toBeEnabled();
        await expect(associate).toHaveText('新建画师');
        await target.selectOption(String(artistId));
        await expect(associate).toHaveText('关联至画师');
        await associate.click();
        await expect(page.getByTestId('candidate-associated')).toBeVisible();
        expect(env.identityRepo.listAllAccounts()).toMatchObject([
          { artist_id: artistId, account_uid: '9001', binding_origin: 'manual' },
        ]);
      } else {
        await expect(associate).toHaveCount(0);
        await expect(page.getByTestId('candidate-checkbox')).toHaveCount(2);
        await expect(page.getByTestId('candidate-confirm')).toHaveCount(0);
      }
    }
    await expect(page.getByTestId('candidate-batch-import')).toBeVisible();
    await shot(testInfo, page, 'pending-confirmation');
    await page.getByTestId('candidate-select-all').click();
    await target.selectOption(String(artistId));
    await expect(page.getByText(/同一画师每个分类站只能绑定一个账号/)).toBeVisible();
    await target.selectOption('new');
    await page.getByTestId('candidate-batch-import').click();
    await expect(page.getByTestId('candidate-associated')).toHaveCount(2);
    const accounts = env.identityRepo.listAllAccounts();
    expect(accounts.map((account) => account.account_uid)).toEqual(['9001', '501', '502']);
    expect(accounts.every((account) => account.binding_origin === 'manual')).toBe(true);
    expect(accounts.filter((account) => account.account_uid !== '9001').every((account) => account.artist_id !== artistId)).toBe(true);
    expect(env.identityRepo.listAllAccounts()).toHaveLength(3);
  } finally {
    for (const close of cleanup.reverse()) await close();
  }
});
