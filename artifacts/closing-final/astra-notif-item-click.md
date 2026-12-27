# B08 · 1059 通知组头与 1046 账号关联依据

## 变更与验证

- 1059 · `src/web/shell/NotificationUnit.vue:5` 将分组标题、未读标记和数量放进同一原生按钮，通过 aria-expanded 表达状态。移除独立开合按钮，子项激活和清理保持独立。单项沿用原处理入口判定。
- 1059 · `src/web/shell/NotificationSidebar.vue:38` 和 `src/web/shell/notification.css:3` 在共用滚动容器上使用现有 scrollVisibility 指令。[选择] 上滑时仅展开卡片的组头在卡片范围内贴顶，下滑时自然滚离。与固定整个分区相比，这样保留重要区、普通区共用的单一滚动流。`tests/unit/web/_notification-sfc.js` 向去掉 import 的组件测试提供真实指令。
- 1046 · `src/web/shell/BindingCandidateDialog.vue:16`、`:42`、`:66` 采用 `astra-evidence-labels.md` 验证的七种中文提示，以类型和展示值分组，保留不同文件夹名及原作品链接。只从 url 生成链接。复用工作区已有 `tests/integration/notifications/25-candidate-preview.test.mjs:18` 和 `:33`，未修改该文件。
- 写入范围按本轮正文明确要求覆盖 shell 和 tests，末尾 MUTATE 只列了 1059 测试和报告。没有接入生产数据库。集成测试通过 notificationEnv 使用临时库。

### 运行结果

1. `node --test tests/unit/web/1059-sidebar-single-scroll.test.js tests/integration/notifications/25-candidate-preview.test.mjs` 红态 14 条，10 通过，4 失败（分组整行开合、上滑组头、文件夹名、七类依据）。实现后 14 通过，0 失败。
2. `node --test --test-concurrency=1 "tests/integration/notifications/*.test.*" "tests/unit/web/10[45]*.test.*" "tests/unit/web/810*.test.*" "tests/unit/b03/19[15]*.test.*"` 得 142 通过，0 失败，0 跳过。仅跑相关回归，未跑全仓。
3. 下段脚本实测 `PASS Chrome 80 rows, 500 -> 499, collapse, Enter, A04`。覆盖点包括标签点击、回滚 1 像素、标题右端空白点击、键盘展开、子项打开详情和两种中文依据。使用隔离组件页面和模拟响应。
4. 修改前后运行 AGENTS.md §6 的需求包核查与四校验器（批次参数 B08），均得到 `PASS_PACKAGE_CHECKS_ONLY`、`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B08`、`PASS ZERO-READER keys=2231`。
5. 按钩子代码后缀扫描 src、tests 超过 20000 字节的文件，`CODE_COUNT=0`。`git diff --check -- src/web/shell tests/unit/web` 无输出。`node tools/export-contract.mjs --out "$env:TEMP/astra-notif-$PID.json" --seqs 1046,1059` 得 `modules=542 seq=408/2 missing=0 state=33`，快照在临时目录。

## Chrome 复验

在仓库根目录执行 `node --input-type=module`，将下段作为标准输入。Vite 在内存构建真实侧栏，Playwright 拦截全部请求，无需启动后台。

```js
import { build } from 'vite';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { buildCards } from './src/server/notifications/cards.js';
const entry = `import Vue from 'vue';
import Sidebar from '/shell/NotificationSidebar.vue';
new Vue({ render: create => create(Sidebar, { props: {
  panel: { artists: [] }, subscribeSimilarity: () => () => {}
} }) }).$mount('#app');`;
const { output } = await build({ logLevel: 'error', plugins: [{ name: 'fixture',
  resolveId(id) { if (id === 'fixture') return id; },
  load(id) { if (id === 'fixture') return entry; }
}], build: { write: false, rollupOptions: { input: 'fixture', output: { inlineDynamicImports: true } } } });
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 480 } });
  page.setDefaultTimeout(4500);
  const cards = buildCards({ bindingCandidates: Array.from({ length: 80 }, (_, index) => ({ id: index + 1 })) });
  await page.route('**/*', route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/') return route.fulfill({ contentType: 'text/html', body: '<div id="app"></div>' });
    if (path === '/api/notifications') return route.fulfill({ json: { runId: 'fixture', cards } });
    if (path.includes('/binding-candidates/')) return route.fulfill({ json: { status: 'pending', evidence: [
      { kind: 'folder_name', name: '春' }, { kind: 'local_work_candidate', url: 'https://example.org/work' }
    ] } });
    return route.fulfill({ json: { rounds: [] } });
  });
  await page.goto('http://fixture.invalid/');
  for (const asset of output.filter(item => item.fileName.endsWith('.css'))) await page.addStyleTag({ content: asset.source });
  await page.addScriptTag({ type: 'module', content: output.find(item => item.isEntry).code });
  const byId = name => page.getByTestId('notification-' + name);
  await byId('handle').dispatchEvent('mouseenter');
  const head = byId('main');
  await head.locator('.nfu__label').click();
  await byId('row').last().waitFor();
  assert.equal(await byId('row').count(), 80);
  const scroll = byId('scroll');
  const top = (await scroll.boundingBox()).y;
  await scroll.evaluate(el => { el.scrollTop = 500; });
  await page.waitForSelector('.nf__scroll.sv-hidden');
  assert.ok((await head.boundingBox()).y < top);
  await scroll.evaluate(el => { el.scrollTop -= 1; });
  await page.waitForSelector('.nf__scroll:not(.sv-hidden)');
  assert.ok(Math.abs((await head.boundingBox()).y - top) < 1);
  await head.click({ position: { x: (await head.boundingBox()).width - 4, y: 5 } });
  assert.equal(await byId('row').count(), 0);
  await head.press('Enter');
  await byId('row-main').first().click();
  await byId('dialog').getByText('本地文件夹名匹配：春').waitFor();
  assert.match(await byId('dialog').innerText(), /本地作品回链（作者待核实）/);
  console.log('PASS Chrome 80 rows, 500 -> 499, collapse, Enter, A04');
} finally { await browser.close(); }
```

## 第 2—5 项自证

2. 模块化。侧栏绑定滚动容器，通知卡渲染并发出开合事件，弹窗整理展示依据。使用既有导出接口，无新增继承或模块级可变状态。七类映射冻结，分组 Map 属于单次计算。
3. 唯一实现。方向由 scrollVisibility 判断，开合仍由 toggleGroup 更新，中文映射只在弹窗维护。未增加第二个按钮、监听链或数据迁移。
4. 有效调用。只有分组有开合语义，单项仍按 entryActionOf 决定是否可操作。模板消费 label、value 和 works，无新增公开接口或重复身份校验。
5. 修改空间。调整开合交互只涉及卡片，调整贴顶表现只涉及对应样式，调整七类措辞只涉及弹窗映射。无须同步修改接口或数据库。
