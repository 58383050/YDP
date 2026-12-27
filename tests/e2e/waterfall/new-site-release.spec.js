import { test, expect } from '@playwright/test';
import { startWaterfallEnv, PNG_2PX } from '../fixtures/waterfall-env.js';

let env;
let artistId;
let otherArtistId;
let newWorkId;
let origWorkId;
let page1WorkIds;

test.beforeAll(async () => {
  env = await startWaterfallEnv({ now: 1700000000000 });
  artistId = env.seed.artist({ selected: true });
  env.identityRepo.addName({ artistId, name: '新站画师', source: 'Y', current: true });
  const accY = env.identityRepo.addAccount({ artistId, platform: 'Y', accountUid: 'y-1' });
  env.crawlRepo.setAccountFirstFullDone(accY, true);
  env.identityRepo.addAccount({ artistId, platform: 'TWITTER', accountUid: 'tw-1' });

  otherArtistId = env.seed.artist({ selected: false });
  env.identityRepo.addName({ artistId: otherArtistId, name: '普通画师', source: 'Y', current: true });

  const round = env.seed.round();
  // 播种 45 张常规旧图（共 2 页：每页 40 张），支持验证 page === 1 静默与 page > 1 弹横幅及页码恢复
  page1WorkIds = [];
  for (let i = 0; i < 45; i += 1) {
    const workId = env.seed.work({
      source: 'Y',
      sourcePid: String(1000 + i),
      postedAt: 1700000005000 - i * 10,
      resolution: '2000x2000',
    });
    env.seed.release({ roundId: round.id, artistId, source: 'Y', workId });
    page1WorkIds.push(workId);
  }

  // 低分辨率已下载原图（600x400 < 1500），验证在 newSiteOnly 下穿透分辨率筛选
  origWorkId = env.seed.work({ source: 'Y', sourcePid: '102', postedAt: 1700000000050, resolution: '600x400' });
  env.seed.release({ roundId: round.id, artistId, source: 'Y', workId: origWorkId });
  env.seed.localFile({
    artistId,
    relPath: 'artist/orig.png',
    owned: 1,
    present: 1,
    bytes: PNG_2PX,
    versionId: env.seed.versionIdOf(origWorkId),
  });

  // 新站已入流作品 (initial_site=1, released_at=1700000002000)
  newWorkId = env.seed.work({ source: 'TWITTER', sourcePid: '201', postedAt: 1700000000080, resolution: '2000x2000' });
  const cwNew = env.crawlRepo.recordWork({
    roundId: round.id,
    source: 'TWITTER',
    workId: newWorkId,
    artistId,
    releaseState: 'candidate',
    now: 1700000002000,
    initialSite: true,
  });
  env.crawlRepo.setWorkReleaseState(cwNew.id, 'released', 1700000002000);

  // 未完成相似轮：仅落盘 similarity_pair completed match 事实
  env.db.prepare(
    `INSERT INTO similarity_pair (artist_id, round_id, work_id, page_key, peer_work_id, peer_page_key, pair_result, pair_state, pair_origin, created_at)
     VALUES (?, NULL, ?, NULL, ?, NULL, 'match', 'completed', 'admission', ?)`,
  ).run(artistId, Math.min(newWorkId, origWorkId), Math.max(newWorkId, origWorkId), 1700000002000);

  // 开启分辨率筛选 width >= 1500
  env.db.prepare("INSERT OR REPLACE INTO ui_pref (key, value) VALUES ('waterfall_resolution_filter', ?)")
    .run(JSON.stringify({ enabled: true, root: { kind: 'cmp', axis: 'width', op: 'gte', value: 1500 } }));
});

test.afterAll(async () => {
  await env.close();
});

test('新站两段式横幅流转（page=1 静默 / page>1 弹出 / 只看新站不 ack / 返回全部恢复原页并静默 ack / 显示全部乐观关闭）与设置项', async ({ page }) => {
  const panelLoaded = page.waitForResponse((res) => new URL(res.url()).pathname === '/api/artist-panel' && res.ok());
  await page.goto(env.baseUrl);
  await Promise.all([
    page.waitForSelector('[data-testid^="waterfall-item-"]'),
    panelLoaded,
  ]);

  // 1) 停留在第 1 页时静默汇入，不弹横幅
  await expect(page.getByTestId('waterfall-page')).toHaveAttribute('data-wf-page', '1');
  await expect(page.getByTestId('new-site-banner')).toHaveCount(0);
  await expect(page.getByTestId('new-site-mode-bar')).toHaveCount(0);

  // 2) 右键打开 DPY 确认框仍显示待入流新站点提示（取消不生效）
  await page.locator('[data-testid="waterfall-card"]').first().click({ button: 'right' });
  await page.getByTestId('menu-mark-dpy').click();
  await expect(page.getByTestId('dpy-pending-new-site-hint')).toBeVisible();
  await page.getByTestId('dpy-confirm-cancel').click();

  // 3) 左侧画师面板显示 TW +1 徽标，且“有新站图”筛选可收拢对应画师
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByTestId('panel-toggle').click();
  await page.getByTestId('artist-panel').waitFor();
  await expect(page.getByTestId(`artist-row-a${artistId}`).getByTestId('artist-new-site-badge')).toHaveText('TW +1');
  await page.getByTestId('new-site-entry').click();
  await expect(page.getByTestId(`artist-row-a${artistId}`)).toBeVisible();
  await expect(page.getByTestId(`artist-row-a${otherArtistId}`)).toHaveCount(0);
  await page.getByTestId('panel-close').click();

  // 4) 翻到第 2 页（page > 1）：弹出定稿提醒横幅，无「标为已看」按钮
  const pageInput = page.getByTestId('page-input');
  await pageInput.fill('2');
  await pageInput.press('Enter');
  await expect(page.getByTestId('waterfall-page')).toHaveAttribute('data-wf-page', '2');

  const banner = page.getByTestId('new-site-banner');
  await expect(banner).toBeVisible();
  await expect(banner).toContainText('新站（TW）刚入流 1 张作品');
  await expect(page.getByTestId('new-site-enter')).toHaveText('只看新站');
  await expect(page.getByTestId('new-site-show-all')).toHaveText('显示全部');
  await expect(page.getByTestId('new-site-ack')).toHaveCount(0);

  // 5) 点击 [只看新站]：横幅收起进入轻量筛选态，仅展示完整相似簇，且暂不推进数据库水位
  await page.getByTestId('new-site-enter').click();
  await expect(page.getByTestId('new-site-banner')).toHaveCount(0);
  const modeBar = page.getByTestId('new-site-mode-bar');
  await expect(modeBar).toBeVisible();
  await expect(modeBar).toContainText('仅看新站（TW）');
  await expect(page.getByTestId('new-site-exit')).toHaveText('返回全部');
  await expect(page.getByTestId(`waterfall-item-${newWorkId}`)).toBeVisible();
  await expect(page.getByTestId(`waterfall-item-${origWorkId}`)).toBeVisible();
  await expect(page.getByTestId(`waterfall-item-${page1WorkIds[0]}`)).toHaveCount(0);
  const ackWhileFiltering = env.db.prepare('SELECT ack_released_at FROM artist_new_site_ack WHERE artist_id = ?').get(artistId);
  expect(ackWhileFiltering).toBeUndefined();

  // 6) 点击 [返回全部]：退出筛选、直接恢复第 2 页、后台静默推进水位，不再弹出提醒横幅
  await page.getByTestId('new-site-exit').click();
  await expect(page.getByTestId('new-site-mode-bar')).toHaveCount(0);
  await expect(page.getByTestId('new-site-banner')).toHaveCount(0);
  await expect(page.getByTestId('waterfall-page')).toHaveAttribute('data-wf-page', '2');
  await expect.poll(() => env.db.prepare('SELECT ack_released_at FROM artist_new_site_ack WHERE artist_id = ?').get(artistId)?.ack_released_at).toBe(1700000002000);

  // 7) 模拟新一批新站图入流，验证 [显示全部] 乐观立即关闭并后台推进水位
  const round2 = env.seed.round();
  const newWork2 = env.seed.work({ source: 'TWITTER', sourcePid: '202', postedAt: 1700000000090, resolution: '2000x2000' });
  const cwNew2 = env.crawlRepo.recordWork({
    roundId: round2.id, source: 'TWITTER', workId: newWork2, artistId,
    releaseState: 'candidate', now: 1700000009000, initialSite: true,
  });
  env.crawlRepo.setWorkReleaseState(cwNew2.id, 'released', 1700000009000);
  await page.reload();
  await page.waitForSelector('[data-testid^="waterfall-item-"]');
  await page.getByTestId('page-input').fill('2');
  await page.getByTestId('page-input').press('Enter');
  await expect(page.getByTestId('new-site-banner')).toBeVisible();

  await page.getByTestId('new-site-show-all').click();
  await expect(page.getByTestId('new-site-banner')).toHaveCount(0);
  await expect(page.getByTestId('waterfall-page')).toHaveAttribute('data-wf-page', '2');
  await expect.poll(() => env.db.prepare('SELECT ack_released_at FROM artist_new_site_ack WHERE artist_id = ?').get(artistId)?.ack_released_at).toBe(1700000009000);

  // 8) 设置抽屉展示「导入时仅勾选新画师」开关且持久化
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByTestId('topbar-settings').click();
  const drawer = page.getByTestId('settings-drawer');
  await expect(drawer).toBeVisible();
  const setting = drawer.getByTestId('import_select_only_new_artist');
  await expect(setting).toContainText('导入时仅勾选新画师');
  await expect(setting).toContainText('开启后自动取消其他画师勾选；关闭则保持当前勾选不变');
  const toggleInput = setting.locator('input[type="checkbox"]');
  await expect(toggleInput).not.toBeChecked();
  await toggleInput.click({ force: true });
  await expect(toggleInput).toBeChecked();
  await expect.poll(async () => (await page.request.get(`${env.baseUrl}/api/ui-prefs/import_select_only_new_artist`)).json()).toEqual({
    key: 'import_select_only_new_artist',
    value: true,
  });
});
