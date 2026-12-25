// B05 M3 主题 e2e（seq 128/521/1012）：亮/暗两态由唯一持有者 theme-state 写入 $vuetify.theme.dark，
// 顶栏、500px 侧栏、来源管理弹窗、日志弹窗同源取值；重启恢复，不被系统深浅覆盖；无首次向导与语言入口。
import { test, expect } from '../fixtures/proof.js';
import { startWaterfallEnv, seedWaterfall } from '../fixtures/waterfall-env.js';

const LIGHT_BAR = 'rgba(246, 248, 252, 0.82)'; // TopBar.vue .app-bar-glass 亮色毛玻璃底
const DARK_BAR = 'rgba(30, 30, 30, 0.82)';     // TopBar.vue .app-bar-glass 暗色毛玻璃底
const DARK_BG = 'rgb(33, 33, 33)';             // tokens.colors.dark.background
const DARK_SURFACE = 'rgba(30, 30, 30, 0.82)'; // ArtistPanel.vue 暗色毛玻璃面（与顶栏同色）

let env;
let artistId;

test.beforeAll(async () => {
  env = await startWaterfallEnv();
  artistId = (await seedWaterfall(env, { count: 12 })).artistId;
  // 侧栏「来源管理」入口需要真实账号记录（走既有写端点，不直写 SQL）。
  const res = await fetch(`${env.baseUrl}/api/accounts`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ artistId, platform: 'p', accountUid: 'theme-1', displayName: 'A' }),
  });
  if (res.status !== 200) throw new Error(`seed account failed: ${res.status}`);
});

test.afterAll(async () => {
  await env.close();
});

const isDark = (page) =>
  page.locator('.v-application').evaluate((el) => el.classList.contains('theme--dark'));

async function openPanel(page) {
  await page.getByTestId('panel-toggle').click();
  await expect(page.getByTestId('artist-panel')).toBeVisible();
}

test('128/1012 首次亮色 → 切换暗色后顶栏/侧栏/来源管理/日志同色 → 重启仍暗色', async ({ page }) => {
  await page.goto(env.baseUrl);
  await expect(page.getByTestId('waterfall-page')).toBeVisible();
  // 首次无偏好＝亮色（不跟随系统、无首次选择向导）。
  expect(await isDark(page)).toBe(false);
  await expect(page.getByTestId('topbar')).toHaveCSS('background-color', LIGHT_BAR);
  await expect(page.getByTestId('settings-drawer')).toHaveCount(0);

  await page.getByTestId('topbar-theme').click();
  await expect.poll(() => isDark(page)).toBe(true);
  await expect(page.getByTestId('topbar')).toHaveCSS('background-color', DARK_BAR);
  // 持久化在切换同一次动作里发出：先确认落库，重启断言才有意义。
  await expect
    .poll(async () => (await (await page.request.get(`${env.baseUrl}/api/ui-prefs/waterfall_theme`)).json()).value)
    .toBe('dark');

  await openPanel(page);
  await expect(page.getByTestId('artist-panel')).toHaveCSS('background-color', DARK_SURFACE);
  await page.getByTestId(`manage-a${artistId}`).click();
  await expect(page.locator('.source-modal__dialog')).toHaveCSS('background-color', DARK_BG);
  await page.getByTestId('source-manager-close').click();

  await page.getByTestId('topbar-settings').click();
  await page.getByTestId('settings-drawer').getByTestId('logs-toggle').click();
  await expect(page.locator('.logs-modal__dialog')).toHaveCSS('background-color', DARK_BG);
  await page.getByTestId('logs-close').click();

  // 重启（重载）＝暗色冷启动，不被系统深浅覆盖。
  await page.reload();
  await expect(page.getByTestId('topbar')).toHaveCSS('background-color', DARK_BAR);
  expect(await isDark(page)).toBe(true);
  const stored = await (await page.request.get(`${env.baseUrl}/api/ui-prefs/waterfall_theme`)).json();
  expect(stored.value).toBe('dark');
});

test('521 已有深色不被覆盖；不增首次选择向导、不恢复语言入口', async ({ page }) => {
  // 承接上一条已存 dark：这次是「已有深色」的冷启动。
  await page.goto(env.baseUrl);
  await expect(page.getByTestId('topbar')).toHaveCSS('background-color', DARK_BAR);
  await expect(page.locator('.v-application')).toHaveClass(/theme--dark/);

  const header = await page.getByTestId('topbar').innerText();
  expect(/语言|language/i.test(header)).toBe(false);
  await page.getByTestId('topbar-settings').click();
  const dialog = page.getByTestId('settings-drawer');
  await expect(dialog).toBeVisible();
  await expect(dialog).not.toContainText('主题'); // 主题只有顶栏第四项一个入口
  await expect(dialog).not.toContainText('语言');
  await expect(page.getByTestId('exit-confirm-dialog')).toHaveCount(0); // 首启无向导类弹层
});

test('128 暗色侧栏不残留亮色块：面板与账号按钮行同为暗色取值', async ({ page }) => {
  await page.goto(env.baseUrl);
  // 本用例自带「确保暗色」步骤，不依赖前序用例留下的状态（切换项本身是双向的）。
  if (!(await isDark(page))) await page.getByTestId('topbar-theme').click();
  await expect.poll(() => isDark(page)).toBe(true);
  await openPanel(page);
  await expect(page.getByTestId('artist-panel')).toHaveCSS('background-color', DARK_SURFACE);
  const row = page.getByTestId(`artist-row-a${artistId}`);
  await expect(row).toBeVisible();
  const rowBg = await row.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(rowBg).not.toBe(LIGHT_BAR);
});
