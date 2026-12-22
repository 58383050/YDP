import { test, expect } from '@playwright/test';
import { startWaterfallEnv, PNG_2PX } from '../fixtures/waterfall-env.js';

let env;
let artistId;
let otherArtistId;
let newWorkId;
let origWorkId;
let unrelatedWorkId;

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
  unrelatedWorkId = env.seed.work({ source: 'Y', sourcePid: '101', postedAt: 1700000000100, resolution: '2000x2000' });
  env.seed.release({ roundId: round.id, artistId, source: 'Y', workId: unrelatedWorkId });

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

test('新站图感知横幅、左侧面板徽标与筛选、只看新站图完整相似簇穿透分辨率、DPY 提示与显式标为已看', async ({ page }) => {
  await page.goto(env.baseUrl);
  await page.waitForSelector('[data-testid^="waterfall-item-"]');

  // 1) 顶部非阻塞提示条可见，且常规瀑布流仍包含无关旧图
  const banner = page.getByTestId('new-site-banner');
  await expect(banner).toBeVisible();
  await expect(banner).toContainText('新站点刚入流 1 张作品');
  await expect(banner).toContainText('TW');
  await expect(page.getByTestId(`waterfall-item-${unrelatedWorkId}`)).toBeVisible();

  // 2) 右键打开 DPY 确认框显示待入流新站点提示（取消不生效）
  await page.locator('[data-testid="waterfall-card"]').first().click({ button: 'right' });
  await page.getByTestId('menu-mark-dpy').click();
  await expect(page.getByTestId('dpy-pending-new-site-hint')).toBeVisible();
  await page.getByTestId('dpy-confirm-cancel').click();

  // 3) 左侧画师面板显示 TW +1 徽标，且“有新站图”筛选可收拢对应画师
  await page.getByTestId('panel-toggle').click();
  await page.getByTestId('artist-panel').waitFor();
  await expect(page.getByTestId(`artist-row-a${artistId}`).getByTestId('artist-new-site-badge')).toHaveText('TW +1');
  await page.getByTestId('new-site-entry').click();
  await expect(page.getByTestId(`artist-row-a${artistId}`)).toBeVisible();
  await expect(page.getByTestId(`artist-row-a${otherArtistId}`)).toHaveCount(0);
  await page.getByTestId('panel-close').click();

  // 4) 点击横幅 [只看新站图]：仅展示完整相似簇（含低分辨率已下载原图），剔除无关旧图
  await page.getByTestId('new-site-enter').click();
  await expect(page.getByTestId('new-site-mode-bar')).toBeVisible();
  await expect(page.getByTestId(`waterfall-item-${newWorkId}`)).toBeVisible();
  await expect(page.getByTestId(`waterfall-item-${origWorkId}`)).toBeVisible();
  await expect(page.getByTestId(`waterfall-item-${unrelatedWorkId}`)).toHaveCount(0);

  // 5) 点击 [标记本批已看并退出]：推进水位、退出新站模式并清除横幅与徽标
  await page.getByTestId('new-site-ack-exit').click();
  await expect(page.getByTestId('new-site-mode-bar')).toHaveCount(0);
  await expect(page.getByTestId('new-site-banner')).toHaveCount(0);
  await expect(page.getByTestId(`waterfall-item-${unrelatedWorkId}`)).toBeVisible();
});
