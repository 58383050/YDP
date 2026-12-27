// M3 账号按钮 UI 规则端到端验收（construction-plan.md §8：M3 含 seq 144—184、560）。
// 断言逐条对 02 原件 G_CURRENT_EFFECTIVE_CLEAN.json 的 G-CAND-182…192 正文；色值/尺寸按原件锁定值硬编码。
// r4（SR-M3-B06）：按钮渲染自真实本地记录（进程内真实服务 + 既有只读取面 GET /api/artist-panel），
// 七态状态矩阵在 tests/e2e/fixtures/m3-env.js（原组件内 LOCAL_ACCOUNTS 移入夹具文件）；
// 新增 seq 144/145/162/184 实际交互用例（左键面、右键正常/停用、保存成功/失败/恢复后按钮变化）；
// r6（B12/B14）：左键面不可跳转（主页待平台核实，B12 已登记移交）、详细记录入口带同一故障 ID
// 且诚实提示处理入口随审核工作台（M4）提供（B14 批内移交）。
// 裁定三：界面操作不触发平台网络请求，页面只读本地 /api 记录；静态核验另见 egress-whitelist.test.js。
import { test, expect } from './fixtures/proof.js';
import { startM3Env, seedSevenStates } from './fixtures/m3-env.js';

const FAULT = 'rgb(165, 68, 56)';     // #A54438 G-CAND-183 / V01=A
const IDENTITY = 'rgb(102, 80, 155)'; // #66509B G-CAND-184 / V02=B
const LIGHT_BG = 'rgb(255, 255, 255)';

let env;
let ids; // 七态账号的真实记录 id（testid = 'account-button-' + id）

test.beforeAll(async () => {
  env = await startM3Env();
  ids = await seedSevenStates(env);
});
test.afterAll(async () => {
  await env.close();
});

// P2 截图：afterEach 与 slug 实现在 fixtures/proof.js（单一实现，G2 收口补单收拢）。

const tid = (name) => `account-button-${ids[name]}`;

// B05 M2 波及适配（§2.4 home 槽整行替换，登记 artifacts/B05/m2-report.md）：账号按钮面
// 现居画师侧栏行内（SourceButtons mode='row'），经 panel-toggle 打开侧栏访问；
// 色值/边框/圆点/菜单断言本体不变，仅文案承载位（按钮文字→悬停提示）与相邻几何（横排→纵排）随面适配。
async function openPanel(page) {
  await page.getByTestId('panel-toggle').click();
  await expect(page.getByTestId('artist-panel')).toBeVisible();
  await expect(page.getByTestId('account-buttons').first()).toBeVisible();
}

async function css(locator) {
  return locator.evaluate((el) => {
    const s = getComputedStyle(el);
    return {
      color: s.color,
      borderTopColor: s.borderTopColor,
      borderTopWidth: s.borderTopWidth,
      borderTopStyle: s.borderTopStyle,
      backgroundColor: s.backgroundColor,
    };
  });
}

function luminance(rgb) {
  const m = rgb.match(/\d+/g).map(Number).slice(0, 3);
  const lin = (c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(m[0]) + 0.7152 * lin(m[1]) + 0.0722 * lin(m[2]);
}

function contrast(a, b) {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

test('174 三态与停用隐藏、文字不只靠颜色、主色与淡红整行明显分离（G-CAND-182）', async ({ page }) => {
  await page.goto(env.baseUrl);
  await openPanel(page);
  const fault = page.getByTestId(tid('fault'));
  const identity = page.getByTestId(tid('identity'));
  const normal = page.getByTestId(tid('normal'));
  await expect(fault).toBeVisible();
  await expect(identity).toBeVisible();
  await expect(normal).toBeVisible();
  await expect(page.getByTestId(tid('disabled'))).toHaveCount(0); // G152 停用隐藏
  const f = await css(fault);
  const i = await css(identity);
  const n = await css(normal);
  expect(f.borderTopColor).toBe(FAULT);          // 与淡红整行明显可辨的另一种配色
  expect(i.borderTopColor).toBe(IDENTITY);       // 第三种独立配色
  expect(f.borderTopColor).not.toBe(i.borderTopColor);
  expect(n.borderTopColor).not.toBe(FAULT);      // 正常账号保持既有风格
  expect(n.borderTopColor).not.toBe(IDENTITY);
  // 不只靠颜色表达状态（row 面承载位＝悬停提示；TYPE_LABEL 文案）
  await fault.hover();
  await expect(page.getByTestId('account-tooltip')).toContainText('主页/存在性故障');
  await identity.hover();
  await expect(page.getByTestId('account-tooltip')).toContainText('关联/归属待确认');
  // 亮色浅底下状态色文字可读（对比度断言；暗底对比度验收为原件明示待决项，见 seq 180/183）
  expect(contrast(f.color, f.backgroundColor)).toBeGreaterThanOrEqual(4.5);
  expect(contrast(i.color, i.backgroundColor)).toBeGreaterThanOrEqual(4.5);
  // 不改变 G-CAND-127 整行淡红与扫描柔蓝：本面不设整行背景（row 面＝侧栏行容器）
  const rowBg = await page.getByTestId('artist-row-sources').first().evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(rowBg).toBe('rgba(0, 0, 0, 0)');
});

test('175 已确认主页故障按钮主色 #A54438、未核验阶段不提前标色（G-CAND-183）', async ({ page }) => {
  await page.goto(env.baseUrl);
  await openPanel(page);
  const f = await css(page.getByTestId(tid('fault')));
  expect(f.color).toBe(FAULT);
  expect(f.borderTopColor).toBe(FAULT);
  // G-CAND-181 同批：未完成多端口多次核验的暂态阶段不得标为已确认故障
  const t = await css(page.getByTestId(tid('transient')));
  expect(t.borderTopColor).not.toBe(FAULT);
  expect(t.color).not.toBe(FAULT);
});

test('176 身份/归属待确认按钮主色 #66509B 且与主页故障色独立（G-CAND-184）', async ({ page }) => {
  await page.goto(env.baseUrl);
  await openPanel(page);
  const i = await css(page.getByTestId(tid('identity')));
  const f = await css(page.getByTestId(tid('fault')));
  expect(i.color).toBe(IDENTITY);
  expect(i.borderTopColor).toBe(IDENTITY);
  expect(i.borderTopColor).not.toBe(f.borderTopColor); // 两色不互换、不合并为同一状态
});

test('177 两类按钮浅底＋彩色边框＋同色文字，不回退灰边框/实心填充（G-CAND-185）', async ({ page }) => {
  await page.goto(env.baseUrl);
  await openPanel(page);
  for (const [name, main] of [['fault', FAULT], ['identity', IDENTITY]]) {
    const s = await css(page.getByTestId(tid(name)));
    expect(s.borderTopColor).toBe(main);            // 对应彩色边框
    expect(s.color).toBe(main);                     // 同色文字
    expect(s.backgroundColor).toBe(LIGHT_BG);       // 亮色浅底
    expect(s.backgroundColor).not.toBe(main);       // 禁止整块实心填充
    expect(s.borderTopColor).not.toBe('rgb(158, 158, 158)'); // 不回退默认灰边框
  }
});

test('178 双问题并存时主页故障为主体＋独立紫色次标记、右键保留两项真实问题（G-CAND-186）', async ({ page }) => {
  await page.goto(env.baseUrl);
  await openPanel(page);
  const dual = page.getByTestId(tid('dual'));
  const s = await css(dual);
  expect(s.borderTopColor).toBe(FAULT); // 主体边框
  expect(s.color).toBe(FAULT);          // 主体文字
  const dot = dual.getByTestId('secondary-dot');
  await expect(dot).toBeVisible();
  const d = await dot.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(d).toBe(IDENTITY);             // 独立紫色次标记
  await dual.click({ button: 'right' });
  await expect(page.getByTestId('account-menu-item')).toHaveCount(2); // 主体色不吞掉待办
});

test('179 状态边框固定 2px、solid、对应状态色；键盘焦点框呈现 PENDING 不作验收（G-CAND-187）', async ({ page }) => {
  await page.goto(env.baseUrl);
  await openPanel(page);
  for (const name of ['fault', 'identity']) {
    const s = await css(page.getByTestId(tid(name)));
    expect(s.borderTopWidth).toBe('2px'); // 非 1.5px 或 3px
    expect(s.borderTopStyle).toBe('solid');
    expect(s.borderTopColor).toBe(name === 'fault' ? FAULT : IDENTITY);
  }
  // 179 / G-CAND-187：原件只锁定按钮状态边框，键盘焦点框具体展示另待 Grill（PENDING），
  // 不为未发生的焦点状态作验收（SR-M3-B18）；焦点呈现随 Grill 在原职责内另落。
});

// B05 M3 恢复（seq 128）：深色态触发面由顶栏第四项（topbar-theme）承担，原断言不变。
test('180 深色主题保持 #A54438 与 #66509B 两主色不变（G-CAND-188）', async ({ page }) => {
  await page.goto(env.baseUrl);
  await page.getByTestId('topbar-theme').click();
  await openPanel(page);
  const f = await css(page.getByTestId(tid('fault')));
  const i = await css(page.getByTestId(tid('identity')));
  expect(f.borderTopColor).toBe(FAULT);  // 不改写 Hex、不擅自提亮
  expect(f.color).toBe(FAULT);
  expect(i.borderTopColor).toBe(IDENTITY);
  expect(i.color).toBe(IDENTITY);
  // 通过按钮底色适配暗色界面（具体背景色/对比度验收为原件明示待决项，本批不填）
  expect(f.backgroundColor).not.toBe(LIGHT_BG);
  expect(i.backgroundColor).not.toBe(LIGHT_BG);
  await page.getByTestId('topbar-theme').click(); // 复位亮色，避免污染后续用例
});

test('181 双问题按钮右上角紫色小圆点、右键保留两项真实待办（G-CAND-189）', async ({ page }) => {
  await page.goto(env.baseUrl);
  await openPanel(page);
  const dual = page.getByTestId(tid('dual'));
  const s = await css(dual);
  expect(s.borderTopColor).toBe(FAULT);      // 主体仍为主页故障样式
  expect(s.color).toBe(FAULT);
  expect(s.borderTopWidth).toBe('2px');
  const dot = dual.getByTestId('secondary-dot');
  const d = await dot.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(d).toBe(IDENTITY);
  const geom = await dual.evaluate((el) => {
    const b = el.getBoundingClientRect();
    const p = el.querySelector('[data-testid="secondary-dot"]').getBoundingClientRect();
    return { bx: b.x, by: b.y, bw: b.width, bh: b.height, px: p.x, py: p.y };
  });
  expect(geom.px).toBeGreaterThan(geom.bx + geom.bw / 2); // 右上角
  expect(geom.py).toBeLessThan(geom.by + geom.bh / 2);
  await dual.click({ button: 'right' });
  await expect(page.getByTestId('account-menu-item')).toHaveCount(2);
});

test('182 紫点直径 6px 且位于按钮边框内侧、不外溢（G-CAND-190）', async ({ page }) => {
  await page.goto(env.baseUrl);
  await openPanel(page);
  const dual = page.getByTestId(tid('dual'));
  const box = await dual.getByTestId('secondary-dot').boundingBox();
  expect(box.width).toBe(6);
  expect(box.height).toBe(6);
  const btn = await dual.boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(btn.x);
  expect(box.y).toBeGreaterThanOrEqual(btn.y);
  expect(box.x + box.width).toBeLessThanOrEqual(btn.x + btn.width);
  expect(box.y + box.height).toBeLessThanOrEqual(btn.y + btn.height);
  // 不外溢遮盖邻近账号按钮（row 面＝侧栏行纵排，邻位在下方）
  const next = await page.getByTestId(tid('transient')).boundingBox();
  const separated = box.y + box.height <= next.y || next.y + next.height <= box.y;
  expect(separated).toBe(true);
  const s = await css(dual);
  expect(s.borderTopWidth).toBe('2px');
  expect(s.borderTopColor).toBe(FAULT);
  expect(s.color).toBe(FAULT);
});

// B05 M3 恢复（seq 128/1012）：触发面＝顶栏第四项，断言不变。
test('183 深色主题低饱和暗底且保留主色/2px 边框/对应色文字（G-CAND-191）', async ({ page }) => {
  await page.goto(env.baseUrl);
  await page.getByTestId('topbar-theme').click();
  await openPanel(page);
  const f = await css(page.getByTestId(tid('fault')));
  const i = await css(page.getByTestId(tid('identity')));
  expect(f.borderTopColor).toBe(FAULT);
  expect(f.color).toBe(FAULT);
  expect(f.borderTopWidth).toBe('2px');
  expect(i.borderTopColor).toBe(IDENTITY);
  expect(i.color).toBe(IDENTITY);
  expect(i.borderTopWidth).toBe('2px');
  // 低饱和暗底：亮度低于亮色浅底、两态底色不同（暗底具体 Hex 原件未锁定，本批不指定）
  expect(luminance(f.backgroundColor)).toBeLessThan(luminance(LIGHT_BG));
  expect(luminance(i.backgroundColor)).toBeLessThan(luminance(LIGHT_BG));
  expect(f.backgroundColor).not.toBe(i.backgroundColor);
  await page.getByTestId('topbar-theme').click(); // 复位亮色，避免污染后续用例
});

test('184 悬停提示含故障类型/原因/是否需人工、详细记录走右键、原因缺失不编造（G-CAND-192）', async ({ page }) => {
  await page.goto(env.baseUrl);
  await openPanel(page);
  const fault = page.getByTestId(tid('fault'));
  await fault.hover();
  const tip = page.getByTestId('account-tooltip');
  await expect(tip).toBeVisible();
  await expect(tip).toContainText('主页/存在性故障'); // 真实故障类型
  await expect(tip).toContainText('可信主页 404');    // 可核实简短原因（来自本地故障事件记录）
  await expect(tip).toContainText('人工处理');        // 是否已进入人工处理
  await expect(tip).not.toContainText('详细记录');    // 不在提示内展开
  await fault.click({ button: 'right' });
  // M4 接收（原 r6 占位提示被真实路由取代）：详细记录入口点击后进入审核工作台并携带同一故障 ID
  await page.getByTestId('account-menu-entry').click();
  expect(new URL(page.url()).hash).toBe(`#/review/?issue=${encodeURIComponent(`acct:${ids.fault}:homepage_404`)}`);
  await expect(page.getByTestId('review-workbench')).toBeVisible();
  // 原因缺失不编造
  await page.goto(env.baseUrl);
  await openPanel(page);
  await page.getByTestId(tid('noReason')).hover();
  await expect(page.getByTestId('account-tooltip')).toContainText('主页/存在性故障');
  await expect(page.getByTestId('account-tooltip')).toContainText('人工处理');
  await expect(page.getByTestId('tooltip-reason')).toHaveCount(0);
  // G-CAND-181 同批：暂态阶段不误标为已确认故障或人工待办
  await page.getByTestId(tid('transient')).hover();
  await expect(page.getByTestId('account-tooltip')).toHaveCount(0);
});

test('184 菜单打开后不遮挡下一账号按钮的真实指针路径（第四阶段基准）', async ({ page }) => {
  await page.goto(env.baseUrl);
  await openPanel(page);
  await page.getByTestId(tid('fault')).click({ button: 'right' });
  const menu = page.getByTestId('account-menu');
  await expect(menu).toBeVisible();
  const box = await page.getByTestId(tid('identity')).boundingBox();
  expect(box).not.toBeNull();
  const hit = await page.evaluate(({ x, y }) => {
    const element = document.elementFromPoint(x, y);
    return element?.closest('[data-testid^="account-button-"]')?.getAttribute('data-testid') ?? null;
  }, { x: box.x + box.width / 2, y: box.y + box.height / 2 });
  expect(hit).toBe(tid('identity'));
});
