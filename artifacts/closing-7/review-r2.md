# CLOSING-7 独立审核 r2

## 候选与范围

以 `artifacts/closing-7/review.md` 的 F-01 为复核基线，`artifacts/closing-7/rem-r1.md` 为整改索引。核查左右侧栏的悬停生命周期、R-23 黑名单编辑器及 R-25 仪表盘入口与退出，连同本轮改动的直接消费方。seq 654（GM-081）继续以改变画师勾选范围后瀑布流回顶为回归判据。

工作树 HEAD `d11abac6f6a90ff2f25c98a281ed0539c04c0c5e`。`src/`、`tests/` 下的代码和数据文件，加构建与测试配置、裁决和两份前序报告，共 1422 个文件。逐文件记录相对路径、字节数、内容 SHA-256 后的初始清单指纹为 `d3b83e71a0c8f7d5fc675f8e104602f395f74dd697f808a4241c2c44cf1743df`。首跑期间工作树有并行改动，固定第二份候选后复跑。固定版 1424 文件，清单指纹 `6d2512ee5c23c1791859bcb766cb1d1f5c47e447ed4e4c4bbe46d586efe6bdef`，拷贝后逐文件验得 `CANDIDATE_BYTES_VERIFIED=1424`，清单一致。两个候选均保留 R-23 删除旧黑名单模态的改动。

## 独立验证

Vite 由审核席构建，首轮和固定候选分别耗时 24.50 s 和 21.34 s，两次退出 0。使用系统 Chrome `158.0.8127.89`、回环服务和临时 SQLite／图库。固定候选的定向套件 `85 passed (1.3m)`，覆盖两侧进栏、离开、计时内重入，画师侧栏焦点保护，黑名单请求交错、关闭抽屉后重建，设置与偏好包、仪表盘切换、seq 654 手动勾选回顶以及原浏览位置回归。仪表盘壳、日志弹窗、来源筛选和提示区的四组直接消费用例 `26 passed (27.6s)`，临时服务按正常退出入口关闭，进程退出 0。

| 项目 | 独立 Chrome 证据 |
| --- | --- |
| F-01 · 闭合 | 1200 × 800 视口，从左右 1 px 触发区各直接回内容区及上移 2 px，四种路径各 5 次，共 20/20 收起。只接受 `isTrusted` 的宿主离开事件，以 DOM 移除计时，固定候选采样 402.6–417.8 ms，20 次均未先进入侧栏。仓库用例另验证进入栏内及 400 ms 内重入会取消待执行收起。 |
| R-23 · 浏览器行为通过 | `artifacts/B12/rulings.md:352–355`。直接打开设置即看到首个内容分区「本地标签黑名单」。计算圆角 `20px`，两个 SVG 的 `path` 与冻结原件第 2441–2442 行逐字相等。回车添加、系统剪贴板复制和导入、点击标签芯片删除全部通过。最后浏览器读真实 API 得 `value=["bar"]`。验收锚点见 F-02。 |
| R-25 · 通过 | `artifacts/B12/rulings.md:362–365`。Chrome 可访问性名称为「仪表盘」，按钮与页面可见文本均无旧代号入口。从「抓取成果」按 `Esc`，以及再次点击「仪表盘」，分别观察瀑布流可见且仪表盘 hash 清除。设置抽屉的用例验证第一下 `Esc` 关闭设置，第二下退出仪表盘。 |

## 阻断

### F-02 · R-23 移除旧组件后，seq 4 的实现锚点失效

**类别**为 `REVIEW.md` §1.1 的交付证据指向不存在的实现。R-23 在 `src/web/shell/SettingsDrawer.vue:26` 挂载 `BlacklistEditor`，并删除 `src/web/waterfall/BlacklistModal.vue`。本轮改动直接使 `artifacts/B05/fill.json:13`、`artifacts/B05/rule-table.md:13`、`artifacts/acceptance/G_需求到新实现_验收矩阵.csv:5` 的 seq 4（G-CAND-04）前端实现位置失效。两份批次账目彼此相符，结构校验仍 PASS，实际路径已不存在。

```powershell
rg -n -o 'src/web/waterfall/BlacklistModal\.vue(:[0-9]+)?' artifacts/B05/fill.json artifacts/B05/rule-table.md artifacts/acceptance/G_需求到新实现_验收矩阵.csv
Test-Path src/web/waterfall/BlacklistModal.vue
git diff --name-status -- src/web/waterfall/BlacklistModal.vue
```

实际输出依次为上述三处 `BlacklistModal.vue:1`、`False`、`D src/web/waterfall/BlacklistModal.vue`。现行 UI 的实现可定位到 `src/web/shell/SettingsDrawer.vue:26`、`src/web/waterfall/BlacklistEditor.vue:2`，Chrome 用例从 `tests/e2e/waterfall/blacklist.spec.js:20` 开始。本轮断言针对 R-23 改动造成的锚点断裂。

## 结构与直接消费方

- `ViewportEdge.vue:2–4` 只呈现视口边缘命中区并发布 `enter`。`App.vue:24–36` 和 `NotificationSidebar.vue:4,53` 是两个消费方。触发区在侧栏开合时保持挂载，宿主因而持续收到离开事件。左侧只传入 `pointerInside`，由 `ArtistPanel.vue:221,455–464` 维护焦点保护与计时。右侧计时由 `NotificationSidebar.vue:246–249` 维护。两侧共用 `tokens.json:31` 的 400 ms。
- `BlacklistEditor.vue:30–162` 的名单展示、动作与写入队列均服务于同一名单。`SettingsDrawer.vue:304–305` 调用其重读入口。偏好包应用成功后在 `PreferencePackagePanel.vue:155–158` 触发现有视图版本信号并重读打开的编辑器。旧模态和旧开合状态随 R-23 删除，渲染与规范化的调用链各有一个落点。直接消费方的黑名单编辑、偏好包交错用例通过。
- `topbar-model.js:9` 消费 `dashboard/labels.js:283` 的 `DASHBOARD_ENTRY`。`TopBar.vue:188,194–201` 的点击与按键复用同一个路由切换方法。按键监听在 `147`、`156` 行成对装卸。浏览器验证从设置返回后可继续按键退出。
- 核对本轮新模块的导入、事件与调用方后，代码结构四项未发现阻断。悬停与保存队列属于组件实例。模块作用域新增值为图标常量和导入常量，使用既有登记的 `store.js` 状态入口，无新增继承。第 3–5 项检查覆盖开合、编辑和导航的权威入口。

## 门禁

| 命令 | 固定候选实测 |
| --- | --- |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，102 文件，536 G，572 non-G，ZIP 比对通过 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1872` |
| `src/`、`tests/` 按提交钩子的代码后缀扫描 `Length -gt 20000` | `CODE_COUNT=0`，最大文件 `src/server/main.js` 为 19,959 B |
| `node tools/export-contract.mjs --out "$run/final-snapshot-contract.json" --seqs 654` | `SNAPSHOT modules=461 seq=272/1 missing=0 state=21` |
| `node --test --test-concurrency=1` | 2649 项，2647 通过，1 失败，1 跳过，505882.2948 ms，退出 1。日志 `final-snapshot-node.log`。 |

工作树首轮 `node --test --test-concurrency=1` 实测 2647 项、2644 通过、2 失败、1 跳过，退出 1。两处失败分别来自并行的 R-26 端口初始状态（`tests/integration/crawl/dashboard-routes.test.js:44` 期望 `unknown`，实得 `pending`）及迁移后复查。固定候选的端口用例已过，唯一失败为 `tests/integration/migration/517-offline-startup-presence.test.js:34`，断言期望 `['verifyPresence']`，实得 `null`。`src/server/wiring/migration-domain.js:25–30` 已将迁移后回调调整为 `rescan()`。后续工作树上的这两份测试文件定向复跑为 5 通过、0 失败。固定候选在门禁前后清单一致，Chrome 复验的在审功能文件在收尾核验时仍与固定候选一致。

## 复跑入口

临时运行资料位于 `D:/tmp/r275-closing7-audit-r2/`。稳定快照按归档中的 UTF-8 文件名解包，以免 Windows 解包器改写冻结原件文件名。`probe.mjs`、`dashboard-run.mjs` 和对应日志均位于该临时目录。

```powershell
$run = 'D:/tmp/r275-closing7-audit-r2'
Set-Location -LiteralPath "$run/candidate-utf8"
$env:R275_AUDIT_ROOT = $run
$env:R275_E2E_WEB_ROOT = "$run/candidate-utf8/dist/web"
$env:R275_E2E_SCREENSHOTS = "$run/verify-screenshots"
node node_modules/vite/bin/vite.js build
node "$run/probe.mjs"
node "$run/dashboard-run.mjs"
node --test --test-concurrency=1
```

F-01 已闭合。R-23 和 R-25 的浏览器行为通过。R-23 的验收锚点有 1 项阻断，全仓串行门禁仍有 1 项失败。

CLOSING7_AUDIT_R2: FAIL
