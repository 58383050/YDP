B12_M1_FIRST_R5: PASS

# B12 M1 整改后一审 r5（增量：4 行证据 + 8 条观察取值）

## 1. 范围与取证

- 范围：`artifacts/B12/review/m1-first-r4.md` 的 4 条 FAIL（916、924、927、928）＋ W-01…W-07（W-05 含 894/915/917，共 12 个 seq）。
- 不判：其余 31 行、832/833/945 的 `未实现` 与欠账、971 的 R-01、NO_GRILL 十行口径。
- 实跑（`node --test --test-concurrency=1 --test-reporter=tap`，逐文件）：
  - `tests/unit/waterfall/filter.test.js` → `EXIT=0`，`# tests 2 / # pass 2 / # fail 0`
  - `tests/integration/logs/logs-domain.test.js` → `EXIT=0`，`8 / 8 / 0`
  - `tests/integration/logs/31-diagnostic-package.test.js` → `EXIT=0`，`3 / 3 / 0`
  - `tests/integration/misc-search/526-batch-persist.test.js` → `EXIT=0`，`13 / 13 / 0`
  - `tests/integration/backup/774-pre-migration-snapshot.test.js` → `EXIT=0`，`1 / 1 / 0`
  - `tests/integration/image/80-static-formats-chain.test.js` → `EXIT=0`，`7 / 7 / 0`
  - `tests/unit/download/1066-absent-session-stop-at-source.test.js` → `EXIT=0`，`3 / 3 / 0`
  - `tests/unit/web/1041-stream-wiring.test.js` → `EXIT=0`，`4 / 4 / 0`
  - `tests/unit/download/728-content-key-algorithm.test.js` → `EXIT=0`，`2 / 2 / 0`
  - `tests/unit/download/726-shared-content-status.test.js` → `EXIT=0`，`3 / 3 / 0`
  - `tests/unit/b12/882-multi-page-status-isolation.test.mjs` → `EXIT=0`，`1 / 1 / 0`
- 924 的 e2e 未跑（派单 §4：按报告口径确认「定位器缺陷不是功能失败」即可）；其失败面另见 §4。
- 未跑全量 `node --test`、build、四校验器。

## 2. 逐 seq 判定

| seq | 新 loc 对 | 新 ev 对 | gap 对 | 判定 |
|---|---|---|---|---|
| 880 | ✓ 未改：`content-key.js:5,9`（内容身份唯一算法）＋`download/repository.js:26,205`（任务/在办按 workId＋pageKey） | ✓ `728:16,20,26-31` 摘要唯一、流式＝整包；`726:14-17,41-49` 同字节跨路径共享／不同版本分立；`882:16,56-58,77` 真实 `work_source.source_pid='88001'`＋页键 | ✓ 无 gap（无未决口径）；「无单条完整因果」按 W-01 保留观察 | PASS |
| 886 | ✓ 未改：`preview-model.js:1`、`PreviewImage.vue:49`、`cover/fetcher.js:56` | ✓ `preview.spec.js:225` 无独立多页模式、`:107` 原图实际像素；`preview-model.test.js:70` 单页/多页身份；`80-static-formats-chain.test.js:130-141,152-168,175-206` APNG/动画 JXL 在下载准入、预览 415、封面、相似度全链排除 | ✓ 无 gap（W-02 已由 80 用例补齐） | PASS |
| 894 | ✓ 未改：`PreviewToolbar.vue:49`、`tag-cn.js` 异步替换边界 | ✓ `tag-display.spec.js:52` 选文不跳变；与载体逐字一致（原报告 `:70` 未进载体，见 W-C） | ✓ 有 gap：原件 `NO_GRILL` 未决，与 `PF_CURRENT.json` 的 `status=NO_GRILL` 一致 | PASS |
| 906 | ✓ 未改：`download-actions.js:13` 唯一入口、`download/service.js:1` | ✓ `708-frontend-download-wiring.test.js:10-14,35-48` 入口只提交 `/api/download/request`、失败按真实响应回执；`1066:1,68` 不换站／真实取源 | ✓ 有 gap：`NO_GRILL` 未决，与原件一致；「无浏览器回退直接断言」按 W-03 保留观察 | PASS |
| 909 | ✓ 未改：`snapshot.js:6` 单浏览文档；无新增专门同步端点 | ✓ `1041-stream-wiring.test.js:60-63` 事件表恰八类＋`open`、未知事件不提供处理器；`684-shared-cursor-broadcast.test.js` 两会话共享游标各交付一次 | ✓ 无 gap；「无显式路由枚举」按 W-04 保留观察 | PASS |
| 915 | ✓ 未改：缺席，由真实路由全集守卫承担 | ✓ `waterfall.spec.js:1`（无收藏/随机入口）；`admission.spec.js:1`；`918-no-auto-stream-switch.test.mjs:26-40` 真实路由枚举无 hot/favorite/tag-stream | ✓ 无 gap | PASS |
| 916 | ✓ `waterfall/filter.js:3,13-17` 唯一黑名单面（只隐藏显式名单词）、`view.js:1` 入流面 | ✓ `filter.test.js:21-25` 空名单全保留＋`applyBlacklist(cards,['r18']).length===3`（标签语义不触发成人过滤）；`882:16,56-58,77` 与 PF-088 无关（见 W-A） | ✓ 无 gap（核心证据可承担） | PASS（W-A） |
| 917 | ✓ 未改：`filter.js:13`、`ViewFilterControl.vue:11,18`、`view.js:1` | ✓ `admission.spec.js:1`；`1068-keep-position.spec.js:1`；`920-source-platform-filter.test.mjs:10-19` 无来源选择入口、只严格/宽松与已选来源 | ✓ 无 gap | PASS |
| 918 | ✓ 未改：`PanelList.vue:122,131`、`FastScroll.vue:2`、`ArtistPanel.vue:350` | ✓ `selection.spec.js:62,97`（Ctrl+A 当前列表、Ctrl+点击单项）；`fast-scroll.spec.js:74`（W-06 已由 `:1` 改为真实用例行） | ✓ 无 gap | PASS |
| 924 | ✓ `logs/routes.js:3-6,11,21,53`（全 API）；`LogsModal.vue:10,88`（唯一 UI＝模态）；`shell/routes.js:9-32,37-46`（白名单无日志页） | △ `logs-domain.test.js:197-209`（真实后台日志保留＋导出落审计）、`:211-225`（`GET /api/logs` 可检索）、`31-diagnostic-package.test.js:73-88`（导出触发面恰两文件、无自动路径）均 `EXIT=0`；`logs-modal.spec.js:71-88` `EXIT=1`，属定位器缺陷 | ✓ 有 gap：如实写明 `:81 page.locator('header')` strict mode 命中两处、E10 1 failed、只修定位器即可，未冒充绿态 | PASS（观察项） |
| 927 | ✓ `error-report.js:11-16,34-44`（三源采集）、`logs/routes.js:4-5,21`（`/api/logs/ui`）、`logs/diagnostics.js:22-37`（唯一脱敏导出＋审计） | ✓ `logs-domain.test.js:110-145`（install→onerror→pagehide→落库，`kind/location/at` 读回，message 已脱敏）、`:147-179`（Cookie/Basic/Proxy-Authorization 在落库与导出两处 0 命中）；`31-diagnostic-package.test.js:47-70`（本机路径/凭据 0 命中） | ✓ 无 gap | PASS |
| 928 | ✓ `db-bootstrap.js:49-56,65-84`（冷启动只对配置的新版 `r275.db` 检查/恢复/迁移）、`wiring/migration-domain.js:13-31`（只搬图库/包目录）、`526:118-130`（缺席守卫面，属缺席类依据） | ✓ `526-batch-persist.test.js:114-132`（旧 `.yande_state.json` 原样保留、用户目录不被改动、`local_file` 计数不变）；`774-pre-migration-snapshot.test.js:11-59`（启动只对 `config.dbFile` 做快照/迁移/回滚） | ✓ 无 gap（旧 `loc` 的目录迁移器已排除） | PASS（W-F） |

## 3. 四条 FAIL 闭合

- **916**：`filter.test.js:21-25` 直接断言「空名单全保留」「`r18` 标签不因语义被过滤」，`rg -i "adult|r18|nsfw|成人" src/server/waterfall src/web/waterfall` 仅 `filter.js:3` 的注释（声明不加成人过滤），无第二实现。义务段「不额外过滤合格成人作品」成立。残留：ev 里 `882` 属 PF-052/880 的身份口径（见 W-A）。
- **924**：`logs-domain:197-209` 断言真实后台日志保留与导出审计记录（PF-096「不丢审核证据」），`:211-225` 断言查询可检索；`31-diagnostic-package:73-88` 断言导出触发面恰 `server/logs/routes.js`＋`web/dashboard/LogsModal.vue`、模态无定时器/自动调用；`shell/routes.js:9-32` 白名单使 `#/logs` 等一律回 home。e2e 未绿已按 §4 挂 gap，不冒充通过。
- **927**：`logs-domain:110-145` 从真实 `onerror` 触发走到 `log_entry` 落库并读回 `kind/location/at`（诊断展示链），`:147-179` 对 14 个合成凭据在落库与导出两处断言 0 命中（不泄凭据），两半都有绿态断言。
- **928**：`526:114-132` 断言旧状态文件原样保留、用户目录内容不变、`local_file` 计数不变（旧数据不入库）；`774:11-59` 证明启动只对 `config.dbFile` 做快照与迁移、失败整体回滚。`loc` 已从目录迁移器改为冷启动权威入口，缺席依据另给，符合「缺席类义务须给缺席依据」。

## 4. 924 的 e2e 观察项

- 结论：**是定位器缺陷，不是功能失败**。`tests/e2e/dashboard/logs-modal.spec.js:81` 的 `page.locator('header')` 在运行时命中两个元素——`TopBar.vue:7` 的 `v-app-bar`（渲染为 `<header>`）与 `ExtensionOverlay.vue:6` 的 `<header class="extension-header">`（`TopBar.vue:31` 常驻挂载），`:82` 触发 Playwright strict mode violation。
- 该失败已如实登记：`fill.json` 924 行的 `gap` 写明 `:81`/`:82`、E10 `1 failed`、只修定位器即可，并明确「属观察项，不阻断」，未写成已通过。
- 缺口影响：`#/logs`、`#/diagnostics`、`#/tech-logs` 的路由枚举断言（`:73-78`）在该用例失败前已执行，但整条用例红，不能计为绿态；「不建独立日志页」的绿态依据改为 `31-diagnostic-package:73-88` 的触发面枚举＋`shell/routes.js` 白名单。建议定位器修好后补跑 E10 作补强。

## 5. 账目两载体

- `fill.json`：162 行＝**147 已实现／2 待依赖／13 未实现**。
- `rule-table.md`：162 行＝**147 已实现／2 待依赖／13 未实现**。
- 本轮 12 个 seq（880、886、894、906、909、915、916、917、918、924、927、928）逐行比对 `id/loc/plan/ev/status`：**零差异**。162 行守恒成立。
- `gap`：894、906、924 有值（前两条为原件 `NO_GRILL` 未决，924 为 e2e 定位器观察项）；其余 9 个 seq 无 `gap`，与「证据可承担」一致。

## 6. WARNING（不阻断）

- **W-A 916**：ev 中的 `tests/unit/b12/882-multi-page-status-isolation.test.mjs:16,56-58,77` 断言的是「同 PID 不同页状态隔离」与 `work_source.source_pid`，属 PF-052/880 的身份口径；PF-088 的 `feature/note` 无身份条款，建议从 916 的 ev 移除，只保留 `filter.test.js:21-25`。
- **W-B 906／909**：`1066-absent-session-stop-at-source.test.js:1`、`684-shared-cursor-broadcast.test.js:1` 是注释行锚，建议改为首个 `test(` 行（1066 为 `:43`，684 为该文件首个用例行）。
- **W-C 894**：载体只保留 `tag-display.spec.js:52`，r3 报告里的 `:70`（迟到译表不改写已选文本）未进载体；异步半边目前由 `:52` 代表，建议补 `:70`。
- **W-D 916**：loc 的 `src/server/waterfall/view.js:1` 是文件头注释，建议给真实筛选调用行。
- **W-E 924**：e2e 未绿；「不建独立日志页」的绿态证据目前是导出面枚举＋路由白名单，不是路由枚举用例，定位器修好后应补跑。
- **W-F 928**：`loc` 混入测试文件路径 `tests/integration/misc-search/526-batch-persist.test.js:118-130`；缺席类义务虽允许给缺席依据，但测试锚宜只放 `ev`，`loc` 保留实现面。

## 7. 结论

- 4 条 FAIL 全部闭合：916、927、928 有绿态真断言承担义务；924 核心义务有绿态断言，e2e 缺口按定位器缺陷如实挂 `gap` 作观察项。
- 8 条观察取值落位：W-01/02/03/04 的 ev 与保留说明、W-05 三行去括注、W-06 `:74`、W-07 loc 重排均与载体一致。
- 两载体 162 行守恒、12 行零差异；本轮未发现 `src/` 改动。

closed=12/12 FAIL=0
