# CLOSING-26 · B02 / seq 1098 真实浏览器 prove-it 验收

**结论：三项硬指标全部 PASS。** 在真实 Chrome（Playwright `channel: 'chrome'`，Chrome 158.0.8127.108）中打开由真实 `src/server/main.js` 提供的 `npm run build` 产物 `dist/web`，实测：

| # | 硬指标 | 结果 | 关键证据 |
|---|---|---|---|
| 1 | 瀑布流选中 1 个画师出图 | PASS | API 20 items / `pageCount=1`；DOM 20 卡片；`img.complete && naturalWidth > 0` 10/10；截图 `1-artist.png` |
| 2 | 瀑布流选中 3 个画师出图 | PASS | API 60 items（page1 40 + page2 20）；DOM 60 卡片；加载成功封面 37 张，覆盖 `[34,52,293]`；截图 `3-artists.png`、`3-artists-selected.png` |
| 3 | 画师列表出现 Y/D/P 三站按钮 | PASS | 画师 293 `hong_bai` 行按钮标签 DOM 实测 `["Y","D","P"]`；截图 `ydp-buttons.png` |

浏览器控制台 error 0、pageerror 0；封面请求 95 条全部 HTTP 200。

> 口径说明：本报告按派单的三个硬指标取证，派单标识 `BATCH=B02`、`SEQ=1098` 照录。`ledger/RULE_LEDGER.csv` 中同号 1098 是 Pixiv 浏览器辅助登录条目；本派单未要求、也未对登录流程做浏览器取证，不能把本报告当作该条规则的证据。

## 1. 环境与构建

| 项 | 值 |
|---|---|
| 工作区 | `D:\program files\tools\codeg-YDP` |
| HEAD | `7c043645da8d3efe1bbb152410128dbd58d8b27e` |
| `src/server/main.js` SHA-256 | `C6DD4A0FE96C79828C2C7EA93AC4C09D024E23B8794C0D8BCC1C83652C77CF77` |
| Node / npm | `v24.21.0` / `11.19.0` |
| Playwright | `1.64.1`（`@playwright/test` 同版本） |
| 浏览器 | 本机 Chrome `158.0.8127.108`（`chromium.launch({ channel: 'chrome', headless: true })`） |
| 本次对 `src/`、`tests/` 的改动 | 0（`git status --porcelain -- src tests` 为空） |

构建命令与实际输出（`npm.cmd run build`，2026-12-06 22:48）：

```text
> r275-browse@0.1.0 build
> vite build

vite v5.4.21 building for production...
transforming...
DEPRECATION WARNING [legacy-js-api]: The legacy JS API is deprecated and will be removed in Dart Sass 2.0.0.
...
../../dist/web/index.html                   0.44 kB │ gzip:   0.32 kB
../../dist/web/assets/index-Qc2aJSAQ.css  828.13 kB │ gzip: 102.94 kB
../../dist/web/assets/index-anu7AHuw.js   653.45 kB │ gzip: 194.04 kB
...
✓ built in 15.63s
```

`dist/web` 产物时间 `2026-12-06 22:48:21`。服务实测 `GET /` HTTP 200，HTML 引用 `/assets/index-anu7AHuw.js` 与 `/assets/index-Qc2aJSAQ.css`；两资产均 HTTP 200（668,731 B / 828,135 B），确认浏览器加载的是构建产物而不是开发源。`GET /api/health` 实测 HTTP 200 `{"status":"ok"}`。

## 2. 数据夹具：为什么不能直接用生产库原始状态

真实 `.data/r275.db` 当前状态（以 `DatabaseSync(..., { readOnly: true })` 只读采样）：

```json
{
  "rounds": [{ "id": 1, "kind": "incremental", "status": "running" }],
  "releaseStates": [{ "release_state": "candidate", "n": 434 }],
  "works293": [{ "release_state": "candidate", "settlement": "pending_settle", "n": 20 }],
  "files293": [{ "n": 51 }],
  "filesAll": [{ "n": 24351 }],
  "selection": [{ "artist_id": 293 }],
  "accounts293": [{ "platform": "Y", "status": "active" }],
  "library": [{ "library_root": "D:\\1an", "backup_dir": "D:\\1an_backup" }]
}
```

即：没有任何 `released` 作品；唯一 incremental 轮仍在 `running`；画师 293 的 51 个本地文件为 `owned+present`，lenient 模式会隐藏已下载项。直接打开生产库瀑布流不会出图，不能用来证明「选中画师后显示图片」。

因此用 SQLite `VACUUM INTO` 把真实库热复制到隔离临时目录 `D:\tmp\closing26`，只改副本；真实 `.data` 只读、未写入。副本同时复制真实 `.data/cover` 缓存与本地密钥文件。夹具变更（`D:\tmp\closing26\prepare.mjs`）：

1. `crawl_round` 未关闭轮置 `closed`；
2. 画师 `293 / 34 / 52` 的真实 `crawl_work` 置 `released` + `settled`（每画师 20 条，共 60 条）；
3. 删除三画师的 `local_file`，使其真实作品在 lenient 模式下可见（封面仍从复制的真实 cover 缓存读取）；
4. 清空 `crawl_task`、`rescan_queue`、`artist_fetch_scope`，避免隔离副本启动后发起抓取；
5. `library_config.library_root` 指向不存在的 `D:\tmp\closing26\library_missing`，避免启动扫描真实 `D:\1an` 回填 `local_file`；
6. `artist_selection` 初始只留 `293`（场景 1）；
7. 给画师 293 补两条本地 account 夹具：`D`（`closing26-d`）与 `P`（`closing26-p`），状态 `active/manual`；Y 账号是真实行（`account_uid=37680`）。

准备命令与实际输出：

```powershell
node D:\tmp\closing26\prepare.mjs "D:\program files\tools\codeg-YDP" D:\tmp\closing26
```

```json
{
  "destDb": "D:\\tmp\\closing26\\data\\r275.db",
  "dbBytes": 7933952,
  "rounds": [{ "id": 1, "kind": "incremental", "status": "closed" }],
  "selected": [{ "artist_id": 293, "name": "hong_bai" }],
  "released": [
    { "artist_id": 34, "n": 20 },
    { "artist_id": 52, "n": 20 },
    { "artist_id": 293, "n": 20 }
  ],
  "accounts293": [
    { "platform": "D", "account_uid": "closing26-d", "status": "active" },
    { "platform": "P", "account_uid": "closing26-p", "status": "active" },
    { "platform": "Y", "account_uid": "37680", "status": "active" }
  ],
  "localFiles": [],
  "tasks": { "n": 0 },
  "fetchScope": { "n": 0 },
  "library": { "library_root": "D:\\tmp\\closing26\\library_missing" },
  "strict": { "value": "lenient" }
}
```

**边界**：Y/D/P 三枚按钮由本地 account 行驱动；Y 是真实账号，D/P 是上述夹具行，未验证真实 D/P 登录。封面是真实缓存图片，未验证新抓取/下载链路。

## 3. 真实服务

```powershell
node D:\tmp\closing26\serve.mjs "D:\program files\tools\codeg-YDP" D:\tmp\closing26
# SERVER_URL http://127.0.0.1:11056/
```

`serve.mjs` 用 `fork` 启动真实 `src/server/main.js`，环境：`R275_DATA_DIR=D:\tmp\closing26\data`、`R275_LIBRARY_ROOT=D:\tmp\closing26\library_missing`、`R275_PORT=0`、`R275_PLATFORM_BASE_URL=http://127.0.0.1:9`（不可达，阻断外呼）。服务实测 `GET /` HTTP 200，页面引用构建产物。

## 4. 浏览器实测

命令：

```powershell
node D:\tmp\closing26\prove.mjs "http://127.0.0.1:11056/" D:\tmp\closing26 "D:\program files\tools\codeg-YDP\artifacts\closing-26"
```

`prove.mjs` 只做四件事：打开页面、读真实 API、读真实 DOM、截图；任何 `img.complete && naturalWidth > 0` 不成立、DOM 数量不足、控制台报错都会 `throw` 并以非 0 退出。完整 stdout JSON 见 `artifacts/closing-26/prove-it.err.log` 第 40538—41508 行；以下为关键字段。

### 4.1 场景 1：选中 1 个画师（hong_bai，293）

API（`GET /api/waterfall`）：

```json
{
  "viewId": "wf-18-1796569162205",
  "version": 1,
  "page": 1,
  "pageSize": 40,
  "pageCount": 1,
  "itemCount": 20,
  "artists": [293]
}
```

DOM 断言：

| 项 | 实测 |
|---|---|
| `[data-testid^="waterfall-item-"]` 卡片数 | 20 |
| `img[data-testid="card-cover"]` 总数 | 20 |
| `img.complete === true && naturalWidth > 0` | **10 / 10 已渲染封面全部成立** |
| 覆盖画师 | `[293]` |

逐行封面数据（`complete` / `naturalWidth × naturalHeight`）：

| workId | complete | naturalWidth | naturalHeight |
|---|---|---|---|
| 473 | true | 565 | 800 |
| 474 | true | 565 | 800 |
| 472 | true | 800 | 523 |
| 471 | true | 800 | 450 |
| 469 | true | 800 | 450 |
| 470 | true | 800 | 450 |
| 467 | true | 800 | 487 |
| 468 | true | 800 | 487 |
| 466 | true | 800 | 487 |
| 465 | true | 575 | 800 |

截图：`1-artist.png`（见 §5）。

### 4.2 场景 2：通过真实画师面板选中 3 个画师

通过面板 checkbox 依次选择 `34 akizero1510`、`52 aoi_sakura_(seak5545)`；每次 `POST /api/artists/<id>/selection` 均 HTTP 200。选中计数 DOM 实测：

```text
已选总数 3 · 当前筛选内已选 1
```

### 4.3 场景 3：3 个画师的瀑布流出图

重载后 API：

```json
{
  "page1": { "viewId": "wf-20-1796569166804", "pageCount": 2, "itemCount": 40, "artists": [34, 293] },
  "page2": { "itemCount": 20 },
  "all":   { "itemCount": 60, "artists": [34, 52, 293] }
}
```

DOM 断言：

| 项 | 实测 |
|---|---|
| `[data-testid^="waterfall-item-"]` 卡片数 | 60 |
| DOM `data-work-id` 覆盖画师 | `[34, 52, 293]` |
| 滚动探测后 `img.complete && naturalWidth > 0` 的封面 | **37 张** |
| 这 37 张封面覆盖的画师 | **`[34, 52, 293]`（三个画师都有已加载封面）** |

代表性封面（workId · 画师 / 尺寸）：473 · 293 `565×800`、20 · 34 `429×800`、40 · 52 `560×800`、1 · 34 `514×800`、25 · 52 `600×800`、455 · 293 `466×800`。完整 37 行逐条数据见 §4 开头引用的 JSON。

截图：`3-artists-selected.png`（选中 3 个的瞬间）、`3-artists.png`（重载后 3 画师瀑布流）。

### 4.4 画师列表 Y/D/P 三站按钮

在画师面板搜索 `hong_bai`，画师 293 行渲染出 `[data-testid="account-buttons"]` 三个按钮，DOM 标签实测：

```json
["Y", "D", "P"]
```

断言：`labels.includes('Y') && labels.includes('D') && labels.includes('P')`，否则 `throw`。截图：`ydp-buttons.png`。

### 4.5 控制台与网络

| 项 | 实测 |
|---|---|
| `page.on('console', type=error)` | 0 条 |
| `page.on('pageerror')` | 0 条 |
| `browserErrors` | `[]` |
| `/api/cover/*` 响应 | 95 条，全部 HTTP 200（0 条非 200） |

## 5. 截图

| 截图 | 内容 |
|---|---|
| ![1 个画师](1-artist.png) | 选中 293 `hong_bai`，瀑布流实际显示图片 |
| ![选中 3 个画师](3-artists-selected.png) | 面板中 `已选总数 3`，第三位画师刚勾选 |
| ![3 个画师瀑布流](3-artists.png) | 重载后 3 画师瀑布流实际显示图片 |
| ![Y/D/P 按钮](ydp-buttons.png) | 画师 293 行的 `Y` `D` `P` 三站按钮 |

文件均为 1440×1000 视口、headless Chrome 实拍 PNG，落盘于 `artifacts/closing-26/`。

## 6. 回归测试

```powershell
node --test "tests/unit/waterfall/*.test.js" "tests/unit/web/artist-panel-model.test.js"
```

实际末行：

```text
ℹ tests 140
ℹ pass 140
ℹ fail 0
ℹ duration_ms 2536.9249
```

本次未重跑全量 `node --test`（2596 项）；只跑了与本派单直接相关的瀑布流/画师面板单测。未改源码，全量基线沿用 `AGENTS.md` 记录的 2595 pass / 0 fail / 1 skipped。

## 7. 未验证项与边界

- **生产库原始状态不能直接出图**：夹具是必要前提；本报告证明的是「真实服务 + 真实构建 + 真实封面缓存在隔离夹具下出图」，不是「当前生产库原始数据直接出图」。
- **D/P 是夹具账号**：画师 293 的 D/P account 行为本次新增的本地行；未做真实 D/P 登录、会话或授权验证。Y 是真实账号行。
- **未测抓取/下载**：夹具清空了抓取任务与范围，`R275_PLATFORM_BASE_URL` 指向不可达地址；本次未验证新作品抓取、原图下载、旋转、预览、右键等交互。
- **未测生产实例**：未连接或修改生产服务/数据库；所有写入只发生在 `D:\tmp\closing26` 隔离副本。
- **未提交 git**：`src/`、`tests/` 改动为 0；本任务的交付产物是本报告与 4 张 PNG。

## 8. prove-it 交付格式

```text
做了什么：用真实 Chrome 打开真实 main.js 提供的 dist/web，实测 1 画师/3 画师瀑布流出图与画师列表 Y/D/P 按钮并截图。
测试：node D:\tmp\closing26\prove.mjs ... → 3 个硬指标全过，0 失败；node --test 瀑布流/画师面板单测 → 140 通过，0 失败
截图：artifacts/closing-26/1-artist.png、3-artists-selected.png、3-artists.png、ydp-buttons.png
没验证到的：生产库原始状态直接出图（无 released 作品且在跑轮未收口，故用隔离副本夹具）；真实 D/P 登录；抓取/下载/预览等交互。
```

## 附录：可复现要点

- 夹具脚本 `D:\tmp\closing26\prepare.mjs` 使用 `VACUUM INTO` 热复制，真实库只读；关键 SQL 见 §2 第 1—7 条。
- 服务脚本 `D:\tmp\closing26\serve.mjs` 用 `fork('src/server/main.js')`，`R275_PORT=0` 由服务自选端口，URL 写入 `url.txt`。
- 浏览器脚本 `D:\tmp\closing26\prove.mjs` 的断言选择器：
  - 卡片：`[data-testid^="waterfall-item-"]`
  - 封面：`img[data-testid="card-cover"]`
  - 画师行：`[data-testid="artist-row-a293"]`
  - 账号按钮：`[data-testid="account-buttons"] .account-button__label`
  - 选中计数：`[data-testid="selected-counts"]`
- 判定条件：`img.complete && img.naturalWidth > 0`；DOM 卡片数 ≥ API itemCount；`browserErrors.length === 0`。
