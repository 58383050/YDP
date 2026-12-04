# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: dashboard\port-monitor.spec.js >> 213/216/240 八张 Pixiv 候选口独立卡按 7911—7918 固定升序；宽屏两列四行
- Location: tests\e2e\dashboard\port-monitor.spec.js:13:1

# Error details

```
Error: page.goto: net::ERR_CONNECTION_REFUSED at http://127.0.0.1:15199/#/dashboard
Call log:
  - navigating to "http://127.0.0.1:15199/#/dashboard", waiting until "load"

```

# Page snapshot

```yaml
- generic [ref=e3]:
  - generic [ref=e6]:
    - heading "无法访问此网站" [level=1] [ref=e7]
    - paragraph [ref=e8]:
      - strong [ref=e9]: 127.0.0.1
      - text: 拒绝了我们的连接请求。
    - generic [ref=e10]:
      - paragraph [ref=e11]: 请试试以下办法：
      - list [ref=e12]:
        - listitem [ref=e13]: 检查网络连接
        - listitem [ref=e14]:
          - link "检查代理服务器和防火墙" [ref=e15] [cursor=pointer]:
            - /url: "#buttons"
    - generic [ref=e16]: ERR_CONNECTION_REFUSED
  - generic [ref=e17]:
    - button "重新加载" [ref=e19] [cursor=pointer]
    - button "详情" [ref=e20] [cursor=pointer]
```

# Test source

```ts
  1   | // B04 M3 端口监控端到端（seq 212/213/216/217/223/225/231/232/241/246/247/255/434）：
  2   | // 八张独立端口卡固定序、两列布局、标题栏原位展开、双卡上限、三信息区、窗口口径、
  3   | // 其他来源空态、脱敏。数值随真实观测如实变化——断言结构与口径说明，不绑数值（§14.3）。
  4   | import { test, expect, shot } from '../fixtures/proof.js';
  5   | 
  6   | const BASE = 'http://127.0.0.1:15199';
  7   | 
  8   | test.beforeEach(async ({ page }) => {
> 9   |   await page.goto(`${BASE}/#/dashboard`);
      |              ^ Error: page.goto: net::ERR_CONNECTION_REFUSED at http://127.0.0.1:15199/#/dashboard
  10  |   await expect(page.getByTestId('port-monitor-page')).toBeVisible();
  11  | });
  12  | 
  13  | test('213/216/240 八张 Pixiv 候选口独立卡按 7911—7918 固定升序；宽屏两列四行', async ({ page }) => {
  14  |   const cards = page.getByTestId('port-monitor-pixiv').getByTestId('port-card');
  15  |   await expect(cards).toHaveCount(8);
  16  |   // PT04=A：端口号升序（data-port 属性即端口标识，状态变更不移位）
  17  |   const ports = [];
  18  |   for (let i = 0; i < 8; i += 1) {
  19  |     ports.push(Number(await cards.nth(i).getAttribute('data-port')));
  20  |   }
  21  |   expect(ports).toEqual([7911, 7912, 7913, 7914, 7915, 7916, 7917, 7918]);
  22  |   // PT24=B：宽屏每行两张（视口 1280：取前四卡 x 坐标，奇偶列各两个不同值）
  23  |   const xs = [];
  24  |   for (let i = 0; i < 4; i += 1) {
  25  |     xs.push((await cards.nth(i).boundingBox()).x);
  26  |   }
  27  |   expect(xs[0]).not.toBe(xs[1]);
  28  |   expect(xs[1]).not.toBe(xs[2]);
  29  |   expect(xs[2]).not.toBe(xs[3]);
  30  |   expect(xs[0]).toBe(xs[2]);
  31  |   expect(xs[1]).toBe(xs[3]);
  32  |   // seq 245（PT27=C）：窗口变窄优先保两列，真正过窄才降单列——阈值＝容器实测最小可读
  33  |   // 卡宽派生（.pm__gridwrap 容器查询 719px＝2×min-card），不是固定视口断点。
  34  |   // 窄视口（容器宽 <719px）→ 单列；不横向裁剪、不缩字。
  35  |   await page.setViewportSize({ width: 600, height: 900 });
  36  |   const narrowXs = [];
  37  |   for (let i = 0; i < 2; i += 1) {
  38  |     narrowXs.push((await cards.nth(i).boundingBox()).x);
  39  |   }
  40  |   expect(narrowXs[0]).toBe(narrowXs[1], '过窄容器降单列：相邻卡同列');
  41  |   await page.setViewportSize({ width: 1280, height: 720 }); // 复位（其他用例依赖宽屏两列）
  42  | });
  43  | 
  44  | test('434 端口卡保留各自独立边框与卡间距（非零间距连续卡/无边界大框）', async ({ page }) => {
  45  |   const first = page.getByTestId('port-monitor-pixiv').getByTestId('port-card').first();
  46  |   const style = await first.evaluate((el) => {
  47  |     const s = getComputedStyle(el);
  48  |     return { borderWidth: s.borderStyle, width: s.borderTopWidth, radius: s.borderRadius };
  49  |   });
  50  |   expect(style.borderWidth).not.toBe('none');
  51  |   expect(Number.parseFloat(style.width)).toBeGreaterThan(0);
  52  |   const grid = page.getByTestId('port-monitor-pixiv');
  53  |   const gap = await grid.evaluate((el) => getComputedStyle(el.querySelector('.pm__grid')).columnGap);
  54  |   expect(Number.parseFloat(gap)).toBeGreaterThan(0);
  55  | });
  56  | 
  57  | test('241/215 卡片三信息区与首层字段：状态、双事实短句、窗口口径注明近5分钟', async ({ page }) => {
  58  |   const card = page.getByTestId('port-monitor-pixiv').getByTestId('port-card').first();
  59  |   // 三信息区（PT25=A）
  60  |   await expect(card.getByTestId('port-card-section-network')).toBeVisible();
  61  |   await expect(card.getByTestId('port-card-section-requests')).toBeVisible();
  62  |   await expect(card.getByTestId('port-card-section-errors')).toBeVisible();
  63  |   // 状态徽标与双事实短句（NH01=C/NH02=B：两独立事实并列，无法验证项写未知）
  64  |   await expect(card.getByTestId('port-card-status-7911')).not.toBeEmpty();
  65  |   await expect(card.getByTestId('port-card-status-dual')).not.toBeEmpty();
  66  |   // seq 235（PT18=A）节点身份三态门控：本批无映射事实源＝「当前节点未知」，
  67  |   // 不把端口号/拟切换节点误当当前上游节点。
  68  |   await expect(card.getByTestId('port-card-node')).toHaveText(/当前节点未知/);
  69  |   await expect(card.getByTestId('port-card-node')).not.toContainText('791');
  70  |   // PT09=C：主层统计注明近5分钟窗口口径
  71  |   await expect(card.getByTestId('port-card-window')).toContainText('近5分钟');
  72  | });
  73  | 
  74  | test('232 窗口口径三态直示：零请求短句 / 未知／未采集 / 分类计数，未知不伪装 0', async ({ page }) => {
  75  |   const windowLine = page
  76  |     .getByTestId('port-monitor-pixiv')
  77  |     .getByTestId('port-card')
  78  |     .first()
  79  |     .getByTestId('port-card-window');
  80  |   const text = await windowLine.textContent();
  81  |   const okShape =
  82  |     text.includes('近5分钟0次抓取请求') ||
  83  |     text.includes('未知／未采集') ||
  84  |     (text.includes('成功') && text.includes('近5分钟'));
  85  |   expect(okShape).toBe(true);
  86  | });
  87  | 
  88  | test('217/223/231/255 标题栏原位展开：上限两张，第三张自动收起最早展开者，无底部展开按钮', async ({ page }) => {
  89  |   const grid = page.getByTestId('port-monitor-pixiv');
  90  |   // seq 255：无底部整行「展开本端口详情」按钮（控件枚举 0 命中）
  91  |   await expect(page.getByTestId('port-monitor-page')).not.toContainText('展开本端口详情');
  92  |   // 标题栏点击原位展开（配折叠箭头；详情在同卡三信息区下方）
  93  |   await grid.getByTestId('port-card-head-7911').click();
  94  |   await expect(grid.getByTestId('port-card-head-7911')).toHaveAttribute('aria-expanded', 'true');
  95  |   await expect(grid.getByTestId('port-card').first().getByTestId('port-card-detail')).toBeVisible();
  96  |   await grid.getByTestId('port-card-head-7912').click();
  97  |   await expect(grid.getByTestId('port-card-head-7912')).toHaveAttribute('aria-expanded', 'true');
  98  |   // 第三张：自动收起最早的 7911，无限制提示弹窗
  99  |   await grid.getByTestId('port-card-head-7913').click();
  100 |   await expect(grid.getByTestId('port-card-head-7911')).toHaveAttribute('aria-expanded', 'false');
  101 |   await expect(grid.getByTestId('port-card-head-7912')).toHaveAttribute('aria-expanded', 'true');
  102 |   await expect(grid.getByTestId('port-card-head-7913')).toHaveAttribute('aria-expanded', 'true');
  103 |   await expect(page.getByTestId('port-monitor-page')).not.toContainText('最多');
  104 |   // 再次点击收起（原位折叠）
  105 |   await grid.getByTestId('port-card-head-7913').click();
  106 |   await expect(grid.getByTestId('port-card-head-7913')).toHaveAttribute('aria-expanded', 'false');
  107 | });
  108 | 
  109 | test('273 跨内页展开记忆：切走再回保留展开卡；上限跨页同样适用', async ({ page }) => {
```