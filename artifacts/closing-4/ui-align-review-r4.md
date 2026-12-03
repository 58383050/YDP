# CLOSING-4 · UI 原版视觉对齐独立审核 r4

## 候选与范围

B05，seq 24、38、653、654、669、672。以 `ui-align-review-r3.md` 为基线，对照 `ui-align-rem-r3.md` 复核 F-08、F-07 的 `createMetadata.tagsOf` 及本轮直接消费方。

候选为 HEAD `9f79dd0d87a14676f520bbee3a45175d0a2e4788` 上的当前工作树。隔离副本 `D:/tmp/r275-cl4-audit-r4-1f2b992c/candidate` 的 `src/`、`tests/` 与工作树逐文件验同，共 1,405 文件、6,927,045 B，排除 E2E 生成截图。SHA-256 清单指纹为 `48503f4d40ed6674f6f97ef26feef604d9baa9c20650875498deb56faea5fdd4`。

## F-07 · 作品元数据公开读面

`src/server/platform/works/metadata.js:55–57,109` 删除了旧的 `tagsOf` 包装，作品标签读取统一经 `tagFactsOf`。`src/server/waterfall/repository.js:17,88` 在生产路径消费其标签与类型，抓取写入仍经 `metadata.js:15–22` 的 `applyTagsFromVisit`。当前候选执行 `rg -n '\btagsOf\b' src tests tools` 退出 1、零匹配。五个受影响的测试文件均已迁移至已有投影。`tests/unit/platform/works-metadata.test.js:108–119` 断言确切公开面及有标签、无记录、未知作品三种读取结果。七个定向测试文件独立运行共 23 通过、0 失败。F-07 关闭。

## 静态门禁

- `node node_modules/vite/bin/vite.js build` 在隔离候选退出 0，转换 749 个模块，16.99 秒，产物为本轮 `dist/web`。日志记录 Sass 弃用和 Vite 分块体积告警。
- 提交钩子后缀扫描 `src/`、`tests/`、`tools/` 共 1,390 文件，`CODE_COUNT=0`。`src/server/main.js` 为 19,869 B，`WaterfallPage.vue` 为 18,821 B。
- `node tools/verify-batch-plan.mjs` → `PASS V1–V7`。
- `node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。
- `node tools/verify-batch-table.mjs B05` → `PASS BATCH-TABLE B05`。
- `node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1871`。四条校验器均退出 0。
- 归属快照 `modules=458 seq=270/6 missing=0 state=21`。需求包离线校验 `PASS_PACKAGE_CHECKS_ONLY`，102 文件，ZIP 对照通过。

## F-08 · 筛选重建后的任务态角标

`src/web/waterfall/WaterfallPage.vue:331–346` 的筛选入口经 `refresh-channel.js:60–61` 提交新视图，`WaterfallPage.vue:187–193,389–396` 在提交成功后调用已有状态同步。`download-states-api.js:19–42` 以视图版本、请求顺序和卡片实例标识合并状态。下载事件与新视图提交共用同一读面。

独立运行 `tests/e2e/waterfall/r16-status-colors.spec.js:138–170`。来自临时数据库的失败任务经真实 `main.js` 投影为红色角标。第二例关闭 SSE 后点击「宽松」，刷新返回 200 且页面提交响应版本，同一卡片显示「失败」和 `rgb(255, 82, 82)`。启用的 `proof.js` 控制台与页面错误守卫通过。前后截图的 Y 102 卡片均显示红色「失败」。F-08 关闭。[切换前](<D:/tmp/r275-cl4-audit-r4-1f2b992c/shots/r16-status-colors/03-653-R-16-真实-main.js-切换宽松筛选重建后保留失败角标-before-filter.png>) · [切换后](<D:/tmp/r275-cl4-audit-r4-1f2b992c/shots/r16-status-colors/04-653-R-16-真实-main.js-切换宽松筛选重建后保留失败角标-after-filter.png>)

独立红态将上述两处产品文件替换为已核 SHA-256 的 r3 版本，沿用 r4 测试，在第二份临时副本构建运行。Chrome 单跑 F-08 出现 `1 failed`，实测新版视图与卡片可见后在 `r16-status-colors.spec.js:168` 报 `element(s) not found`。元数据单测出现 6 通过、1 失败，`works-metadata.test.js:109` 的公开面断言实际多出 `tagsOf`。两个反证均命中原阻断。[Chrome 红态](D:/tmp/r275-cl4-audit-r4-1f2b992c/chrome-red.log) · [元数据红态](D:/tmp/r275-cl4-audit-r4-1f2b992c/metadata-red.log)

## 系统 Chrome 回归

Chrome `158.0.8127.89`。`node node_modules/@playwright/test/cli.js test --config playwright.audit.mjs --project chromium --output ../results --reporter=list,json shell/ waterfall/ settings/` 实测 179 通过、0 失败、0 跳过、0 重试通过。按目录分为 shell 20、waterfall 110、settings 49。临时配置继承仓库的 Chrome 项目，采用 3 worker 和用例自启的本地服务，静态资源指向本轮构建。[逐例日志](D:/tmp/r275-cl4-audit-r4-1f2b992c/chrome.log) · [机读结果](D:/tmp/r275-cl4-audit-r4-1f2b992c/chrome.json)

| seq | 原件规则与本轮通过的直接回归 |
| --- | --- |
| 24 | G-CAND-29、GM-114。`tests/e2e/waterfall/waterfall.spec.js:202` 执行右键定位并核对 Explorer 启动参数，`24-paging.spec.js:129` 核对同作品各页的独立定位路径。 |
| 38 | G-CAND-43。`tests/e2e/waterfall/waterfall.spec.js:169,187,202` 核对来源地址及原图路径复制入口缺席，右键定位可用。 |
| 653 | GM-071。`tests/e2e/waterfall/654-selection-rebuild-top.spec.js:48` 核对严格、宽松各重建一次并回顶。`r16-status-colors.spec.js:150` 核对重建后「失败」角标。 |
| 654 | GM-081。`tests/e2e/waterfall/654-selection-rebuild-top.spec.js:14,131,136,140` 核对手动勾选回顶、两种响应顺序与后续分页。 |
| 669 | GM-224。`tests/e2e/waterfall/654-selection-rebuild-top.spec.js:14` 核对搜索只筛选画师列表，`tests/e2e/shell/654-r13-topbar.spec.js:4` 核对隐藏勾选画师后顶栏仍反映实际选择。 |
| 672 | GM-250。`tests/e2e/waterfall/1068-keep-position.spec.js:27` 核对普通后台更新跨页保位，`688-completion-rescroll.spec.js:34,92` 核对整轮完成回顶，`654-selection-rebuild-top.spec.js:14,48` 核对手动勾选及筛选回顶。 |

## 五项判据

1. **功能完整**。两项遗留问题均经独立红绿核验，六个 seq 保留各自的通过用例。
2. **模块化**。本轮产品差异仅两处。刷新通道管理请求归属与提交结果，页面装配提交后的状态同步，下载状态模块处理读取与合并。作品元数据模块的输出仍围绕标签事实。新增深引用、继承和模块级可变状态均为零，体积门禁通过。
3. **禁止补丁套补丁**。刷新及下载事件共用已有状态同步函数和下载域端点。作品标签投影只经 `tagFactsOf`。
4. **禁止给不存在的东西加判定、校验**。同步入口消费既有提交结果和状态同步保护，删除测试专用的 `tagsOf`。
5. **必须留下良好的修改空间**。普通刷新和回顶重建共用同一提交接线。下载事实仍由下载域提供，标签名称与类型仍由同一元数据投影提供。

## 全仓串行 Node 门禁

`node --test --test-concurrency=1` 最终退出 0。2,641 项，2,640 通过、0 失败、1 跳过，444.10 秒。跳过项为 `tests/unit/platform/port-qualification.test.js:204` 的监听失败场景，全部候选端口被占用，用例按既有条件跳过。首轮隔离副本遗漏 Node 自动发现的 B03 验收快照和 B06 占用规则测试，共 92 项。补齐原样输入后重新执行了完整命令。最终用例名称与 r3 对比，仅元数据断言从 `tagsOf` 改为 `tagFactsOf.tags`。结束后工作树与隔离副本的 1,405 个候选文件逐文件验同。[最终日志](D:/tmp/r275-cl4-audit-r4-1f2b992c/node-final.log:2701)

## 结论

F-08、F-07 均关闭，六个 seq 的直接回归通过，四条校验器及体积门禁全绿。本轮阻断 0。

CLOSING4_AUDIT_R4: PASS
