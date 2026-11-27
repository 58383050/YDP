# B05 M5 整改 r9a — 普通刷新丢锚点（二审 r2 阻断 1）

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」），见本文件末节「五项自证」。

## 1. 缺陷与改法

**缺陷**：`WaterfallPage.vue` 的普通刷新 body 只有 `{ strict, viewId }`，服务端 `/api/waterfall/refresh`
早已接受 `anchorWorkId` 并交 `buildView` 决定首屏归属页。内容变化且候选跨页时，刷新后回到第 1 页，
当前正在看的作品从页面上消失。

**改法（两处，同一事实只有一个表示）**：

1. `src/web/waterfall/WaterfallPage.vue:296` 新增 `visibleAnchorWorkId()`；
2. `src/web/waterfall/WaterfallPage.vue:316` 刷新 body 补 `anchorWorkId`。

`visibleAnchorWorkId` 取法一句话：**它只回答「当前视口顶部是哪个作品」**——遍历
`[data-work-id]`，`bottom <= 0` 的跳过，`top <= 0`（跨过顶边）的那张即答案；顶边落在卡片间隙时
取 `top` 最小的下一张；一张都取不到（空页）返回 `null`。

```js
// src/web/waterfall/WaterfallPage.vue:296
visibleAnchorWorkId() {
  let nearest = null;
  for (const el of this.$el?.querySelectorAll('[data-work-id]') ?? []) {
    const { top, bottom } = el.getBoundingClientRect();
    if (bottom <= 0) continue;
    if (top <= 0) return Number(el.dataset.workId);
    if (!nearest || top < nearest.top) nearest = { top, el };
  }
  return nearest && Number(nearest.el.dataset.workId);
},
```

```js
// src/web/waterfall/WaterfallPage.vue:316
body: JSON.stringify({ strict: this.wf.strict || null, viewId: this.wf.viewId, anchorWorkId: this.visibleAnchorWorkId() }),
```

`null` 时服务端按原行为（`anchorByCurrent` 返回 `null` → 第 1 页）；只保留 `null` 一种写法，
不传 `undefined`。`applySimilarityCompletion` 未改动：整轮完成仍一律回顶（688 所测分支）。

## 2. e2e 场景改造（把假绿换成真实跨页）

`tests/e2e/waterfall/1068-keep-position.spec.js` 全量重写：

| 步骤 | 内容 |
|---|---|
| 种子 | 18 张（既有前置：1280×800、3 列、`scrollHeight >= 1500`） |
| 取 W | 滚到 600 后从 DOM 取视口顶部作品（与 `visibleAnchorWorkId` 同口径） |
| 造跨页 | `env.seed.round()` + 40 × `env.seed.work/release`，`postedAt = 1600000000000 + i*60000`（时间更早、同画师、真实域内写者，不碰前端状态） |
| 触发刷新 | 名单保存成功 → 本页 `onBlacklistChanged` → `refreshView`（真实回执链，不推 similarity-complete） |
| 断言 | ① 刷新后 `[data-work-id="W"]` count = 1；② W 仍在可见区域；③ `scrollY >= 刷新前 - 40`（不断言精确像素） |

排序口径：`compareWorks` 按 `postedAt` 旧→新，故 40 张更早作品占满第 1 页（`PAGE_SIZE=40`），
原 18 张连同 W 被挤到第 2 页——这正是旧用例「内容不变」无法覆盖的分支。

## 3. e2e 绿输出

`powershell -ExecutionPolicy Bypass -File artifacts/B05/m5/build/run-e2e-1068.ps1`：

```
=== vite build ===
../../dist/web/index.html                   0.44 kB │ gzip:   0.32 kB
../../dist/web/assets/index-DuA9KjrR.css  770.74 kB │ gzip:  94.41 kB
../../dist/web/assets/index-DT5Ng3fO.js   410.21 kB │ gzip: 121.92 kB
✓ built in 16.50s
=== vite exit: 0 ===
=== playwright: 688-completion-rescroll + 1068-keep-position ===

Running 2 tests using 2 workers

  ok 1 [chromium] › tests\e2e\waterfall\688-completion-rescroll.spec.js:33:1 › 688 整轮完成一律回顶：reordered 为 false 与 true 都不保位（GM-319、RUN-02） (993ms)
  ok 2 [chromium] › tests\e2e\waterfall\1068-keep-position.spec.js:27:1 › 1068 普通后台刷新保位：内容变化跨页后仍回到当前作品（删掉锚点即红） (1.9s)
=== summary: ok=2 not ok=0 ===
```

退出码 0（`EXIT=0`）。

**脚本侧观察（非本次改动，脚本未修改）**：`run-e2e-1068.ps1` 在「出现第一条 `ok N` 结果行」时
`break`，但 `$okCount/$notOkCount` 是在 3 秒 `Start-Sleep` **之前**读的，因此 2 worker 下先落行的
一例会被计数、后落行的一例不计——同一构建（`index-DT5Ng3fO.js`）复跑时实测出现两种结果：

- `ok 1 … / ok 2 …` + `=== summary: ok=2 not ok=0 ===`，退出码 0（本轮两次）；
- `ok 1 … / ok 2 …` + `=== summary: ok=1 not ok=0 ===`，退出码 1（三次，两例实跑均 `ok`）。

判据 1 以退出码 0 的那两次为准采信；`ok=1` 是脚本计数竞态，与产品行为和本 spec 无关。
修该脚本不在本次可写文件范围内，故不在此改，仅登记为观察项。

## 4. 变异反证（仓外副本，红）

副本 `D:\tmp\r275-mut-r9a-20261121072803`（`src/`、`tests/`、`dist/`、三个配置文件复制，`node_modules` 目录联接），
仅删掉 body 里的 `anchorWorkId: this.visibleAnchorWorkId(),` 一行后 `vite build`（exit 0）并跑同一 spec：

```
Running 1 test using 1 worker

  x  1 [chromium] › tests\e2e\waterfall\1068-keep-position.spec.js:27:1 › 1068 普通后台刷新保位：内容变化跨页后仍回到当前作品（删掉锚点即红） (6.6s)

    Error: 刷新后页面必须仍含作品 2（候选跨页时不回第 1 页）

    expect(locator).toHaveCount(expected) failed

    Locator:  locator('[data-work-id="2"]')
    Expected: 1
    Received: 0
    Timeout:  5000ms

       95 |   // 核心断言：W 仍在页面内，且落在可见区域（跨页后回第 1 页会让它整个消失）
       96 |   const card = page.locator(`[data-work-id="${anchorWorkId}"]`);
    >  97 |   await expect(card, `刷新后页面必须仍含作品 ${anchorWorkId}（候选跨页时不回第 1 页）`).toHaveCount(1);
          |                                                                   ^
```

红在「刷新后不含 W」（`Received: 0`），与二审实测一致：无锚点 → `page=1`，作品 2 不在第 1 页。

副本目录 `D:\tmp\r275-mut-r9a-20261121072803` 的 `node_modules` 目录联接已删除；目录本体因本机策略
禁止递归删除而留在临时区，**不是**仓库内容，仓库内 `src/web/waterfall/WaterfallPage.vue` 未被变异。

## 5. `node --test` 末四行

裸 `node --test` 会扫到 `artifacts/B03/snapshots/**` 的历史快照测试（`bad port`），
按项目口径只跑 `tests/`：

`node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"`

```
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
```

（`tests 1078 / pass 1077 / fail 0 / skipped 1`。）

## 6. 判据 4 与体积

```
$ rg -n "anchorWorkId" src/web/waterfall/WaterfallPage.vue
192:        if (anchor != null) qs.set('anchorWorkId', String(anchor));
206:        const anchorWorkId = payload.anchor ? payload.anchor.workId : null;
207:        if (anchorWorkId != null) {
209:            const el = document.querySelector(`[data-work-id="${anchorWorkId}"]`);
315:          // anchorWorkId 让服务端按「当前视口顶部作品」归属页出首屏（内容变化跨页时不回第 1 页）。
316:          body: JSON.stringify({ strict: this.wf.strict || null, viewId: this.wf.viewId, anchorWorkId: this.visibleAnchorWorkId() }),
```

刷新 body 的唯一一处为 `WaterfallPage.vue:316`，同一行内同时出现 `strict: this.wf.strict || null`、
`viewId: this.wf.viewId`、`anchorWorkId: this.visibleAnchorWorkId()`——满足「至少 1 处、且在同一处
同时出现三者」。

体积：`WaterfallPage.vue` 19892 B、`1068-keep-position.spec.js` 6031 B，均 ≤ 20000 B。
`src,tests` 中 >20000 B 的仅 `src/server/pinyin-table.json`（266981 B）与 `src/server/tag-cn.json`
（388749 B）两份既有登记数据文件，不在 pre-commit 的代码扩展名清单内，本次未改动。

## 7. 五项自证

1. **功能完整**：1068 的「普通刷新保位」在内容变化跨页时成立，证据＝§3 的 `ok 2` 与 §4 的变异红；
   seq 650/651 的视口锚点取值落在 `WaterfallPage.vue:296`，回写链路 `refreshView`→`/api/waterfall/refresh`
   →`buildView`→`anchorByCurrent` 未新增第二实现。
2. **模块化**：未新增模块、未新增 `extends`；`visibleAnchorWorkId` 是组件内纯读取方法（只读 DOM 几何，
   不写外部状态、不发起请求），不新增全局/模块级可变状态，`@state-holder` 名单不变；依赖方向仍为
   UI→HTTP→域，未反向。
3. **禁止补丁套补丁**：`anchorWorkId` 只在刷新 body 一处表示；服务端既有 `anchorWorkId` 通路就是唯一
   权威实现，未加覆写、旁路或兼容层，未新增第二个「保位」实现。
4. **禁止给不存在的东西加判定**：方法只有 `refreshView` 一个调用方；不新增公开面、不重复校验服务端
   已保证的不变量（不判 viewId 有效性、不判页号），无可达性外分支。
5. **必须留下良好的修改空间**：新增 9 行方法 + body 一行改动；「视口顶部作品」这一事实只在
   `visibleAnchorWorkId` 一处计算，e2e 断言读同一 DOM 口径但属测试侧观测，不构成产品侧第二表示。

## 8. 改动文件

- `src/web/waterfall/WaterfallPage.vue`（19892 B）
- `tests/e2e/waterfall/1068-keep-position.spec.js`（6031 B）
- `artifacts/B05/m5/build/report-r9a.md`（本文件）
