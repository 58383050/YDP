# Astra 第二阶段 15 条 Artist Panel E2E 收口报告

日期：2026-12-20
批次：B03 / circle-y123-20261218
执行席：codex/gpt-6.3-astra
状态：已完成本轮修复与定向验证，未提交、未推送、未发布

## 最小影响闭包

| 规则 | 权威实现 | 直接消费方 | 结构守卫 | 负例 |
|---|---|---|---|---|
| 画师行名称悬停展示 | `src/web/artist-panel/ArtistRow.vue` 的 `nameTitle` | ArtistRow 模板、row-state E2E、507 unit | L0 code-size、verify-readers、git diff check | 当前站点用户名与历史名称分组，隐藏改名时间 |
| 候选确认与批量导入失败文案 | `src/web/artist-panel/binding-error.js` | SearchCandidates、misc-search/artist-search | L0、直接消费方 Node 测试 | 不显示 `candidate_not_found`、`candidate_not_pending`、`database_locked` 等内部码，保留后端明确中文说明 |
| 新增来源回执名称 | `src/web/artist-panel/SourceManagerModal.vue` 写成功回执 | PanelList 的 `added-receipt` | L0、source-manager E2E | 面板重取失败时不使用写前旧名冒充新主名 |
| 画师列表其他来源入口 | 现行 ArtistRow/面板结构裁决 | other-sources E2E | L0、other-sources E2E | 列表不生成其他来源或别名入口与浮层 |

## 15 条失败分类

### 与已确认新裁决冲突的旧断言，共 10 条

1. `other-sources.spec.js` 7 条。旧用例要求画师列表保留“其他来源”入口，并要求点击打开浮层。现行裁决已移除画师列表的其他来源/别名按钮，来源账号由行内来源按钮展示。
2. `row-state.spec.js` 的 fetchDate 断言。现行裁决要求画师行去除 fetchDate。
3. `row-state.spec.js` 的 `title` 完整名断言。现行裁决改为悬停直显完整名浮层。
4. `row-state.spec.js` 的来源按钮标签断言。现行标签为 `PB1` 至 `PB8`，旧断言只覆盖 `P1` 至 `P8`。

### 真实产品缺陷，共 5 条

1. 名称悬停把当前站点用户名和历史名合并为“其他名称”，违反当前名称展示裁决。
2. 名称悬停没有输出“各站点用户名”分组，平台优先级排序结果无法按规定语义呈现。
3. 来源写入成功后面板重取失败，回执仍使用写入前缓存的旧主名。
4. 候选确认的未知内部错误码会直接进入用户文案，例如 `database_locked`。
5. 批量候选导入失败会直接展示 `candidate_not_found` 等内部错误码。

## 修改清单

- 新增 `src/web/artist-panel/binding-error.js`，作为候选确认和批量导入失败文案的唯一映射实现。
- 修改 `src/web/artist-panel/SearchCandidates.vue`，复用统一文案映射，隐藏内部错误码，保留后端明确中文错误。
- 修改 `src/web/misc-search/artist-search.js`，批量导入复用统一文案映射。
- 修改 `src/web/artist-panel/SourceManagerModal.vue`，写成功回执优先使用写端点返回的实际账号显示名。
- 修改 `src/web/artist-panel/ArtistRow.vue`，将当前站点用户名与历史名称分组展示，保留无时间/证据泄露约束。
- 更新 `tests/e2e/artist-panel/other-sources.spec.js`，验证现行移除入口裁决及负例。
- 更新 `tests/e2e/artist-panel/row-state.spec.js`，同步 fetchDate、悬停直显、来源按钮标签和名称展示裁决。
- 更新 `tests/unit/b03/507-long-name-reveal.test.mjs`，同步名称分组断言。
- 更新 `tests/unit/b12/1046-search-candidates-selection.test.mjs`，为 SFC 夹具注入共享文案映射。
- 本轮未修改生产服务、`.data/r275.db` 或生产端口。

## 验证结果

### 隔离构建与 3 个 spec

工作目录：`D:\tmp\r275-astra-phase2-e2e-20261220-r4`
端口：`15199`
浏览器：系统 Chrome
数据目录：隔离目录下的 `data`
命令：

```text
npm.cmd run build
node_modules\\.bin\\playwright.cmd test tests/e2e/artist-panel/other-sources.spec.js tests/e2e/artist-panel/row-state.spec.js tests/e2e/artist-panel/source-manager.spec.js --workers=1 --reporter=line,json
```

结果：

- build exit 0
- E2E exit 0
- 23 passed / 0 failed / 0 skipped / 0 flaky
- 原始日志：`D:\tmp\r275-astra-phase2-e2e-20261220-r4\build.log`
- 原始日志：`D:\tmp\r275-astra-phase2-e2e-20261220-r4\e2e.log`

说明：原 `other-sources.spec.js` 的 7 个旧入口场景已整体替换为现行裁决的两个独立负例，因此本轮 3 spec 的总用例数从 28 变为 23。没有通过删除断言来掩盖行为差异，入口移除、无浮层和行内来源按钮仍有直接断言。

### 直接消费方 Node 测试

命令覆盖 ArtistRow 名称展示、其他来源读取、候选确认、批量候选、检索会话和名称读取链。

结果：25 passed / 0 failed / 0 skipped
证据：`artifacts/B03/circle-y123-20261218/phase2-l2-15-fix-20261220/astra-e2e-15/direct-consumers-node-r3.log`

### 结构守卫与 L0

命令：

```text
node tools/validate.mjs l0 --path src/web/artist-panel/ArtistRow.vue --path src/web/artist-panel/SourceManagerModal.vue --path src/web/artist-panel/SearchCandidates.vue --path src/web/artist-panel/binding-error.js --path src/web/misc-search/artist-search.js --path tests/e2e/artist-panel/other-sources.spec.js --path tests/e2e/artist-panel/row-state.spec.js --path tests/e2e/artist-panel/source-manager.spec.js --path tests/unit/b03/507-long-name-reveal.test.mjs --path tests/unit/b12/1046-search-candidates-selection.test.mjs --evidence artifacts/B03/circle-y123-20261218/phase2-l2-15-fix-20261220/astra-e2e-15
```

结果：L0 PASS

- git-diff-check PASS
- git-diff-cached-check PASS
- code-size checked 10 files, all under 20 KB
- verify-readers PASS
- 证据：`artifacts/B03/circle-y123-20261218/phase2-l2-15-fix-20261220/astra-e2e-15/l0-final.log`
- 机器结果：`artifacts/B03/circle-y123-20261218/phase2-l2-15-fix-20261220/astra-e2e-15/validation.json`

## 剩余事项

- 本轮没有执行全仓库 L2 全量门禁，因此不宣称全阶段 L2、L3 或发布通过。
- 共享工作树仍有其他并行修改和未跟踪证据，本轮未清理、暂存、覆盖或提交它们。

