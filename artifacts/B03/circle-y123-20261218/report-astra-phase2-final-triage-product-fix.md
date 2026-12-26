# 第二阶段三项产品整改交付（节省额度链）

依据同目录 report-group-phase2-final-gate-failure-triage.md、report-group-phase2-final-triage-test-integration.md 与 phase2-final-triage-test-integration/controller-l1-{e2e,node-crlf}/validation.json。整改前主控 E2E 31 绿 4 红、Node 38 绿。本轮只处理以下三项，尚待独立复验。

- **654**　原先切换范围后独占写成功又推进 selectionRevision 并重取面板。src/web/artist-panel/ArtistPanel.vue:397–420 将独占写与普通勾选分开。切换范围由 src/web/waterfall/WaterfallPage.vue:243、284–295 加载一次，当前响应提交后回顶。再次点击同一画师时范围未变，只走一次原刷新。依据 src/server/identity/binding.js:22–36 的独占事务，src/web/main.js:97–110、136–165 由面板持有方在成功后更新勾选与相似会话，保留在途面板的其他字段。失败仍查看、提示未保存，不改变勾选。普通及批量勾选保留原刷新。
- **1046**　BindingCandidateDialog.vue 的目标链接缺少路由消费。src/web/shell/routes.js:13–17 精确解析数字且限正安全整数，尾缀、查询及非数字不匹配。src/web/App.vue:144 在首屏前及导航获准后应用内容路由，离开时仅清除仍属于该链接的范围。src/web/shell/store.js:220 集中清除互斥的社团范围。不调用勾选或绑定写入口。
- **505**　src/web/artist-panel/SearchCandidates.vue:157 原样显示后端错误码且未核 HTTP 成功。确认在途防重，只有 HTTP 成功并返回账号才发 confirmed。候选不存在、已处理及归属变化分别显示中文，已有中文冲突原样保留，其他错误码附在中文提示后。不自动重试。

## 静态检查及交接

七个上述产品文件执行 node tools/validate.mjs l0（--path 传七文件逗号列表），退出 0。因其他工作树 CRLF，仅该进程环境临时设置 core.whitespace=cr-at-eol。工作树及暂存 diff 检查 406/132 ms，体积 7/7 合规，最大 store.js 19975 B，verify-readers 2508 ms。临时证据 ../../../tmp/r275-solo-l0-9db888b2-810f-4cb8-953d-a27e89badef1/validation.json（相对仓库根）。七文件默认 git diff --check 退出 0，Vue SFC 脚本提取及 JS 的 node --input-type=module --check 全通过。

主控 L1 请复验 tests/e2e/artist-panel/{selection,source-manager}.spec.js、tests/unit/b12/1046-search-candidates-selection.test.mjs、tests/unit/web/688-refresh-body.test.js 及精确路由负例。Group L2 区分生产 SSE 与夹具。tests/e2e/fixtures/waterfall-env.js:114 未注入 publish；生产 src/server/identity/routes.js:26–34 发布通用 identity-changed，src/web/shell/stream-wiring.js:44 仍会重取面板。已去掉独占写主动 GET，不能据夹具推断生产零 GET。广播没有来源窗口或操作标识，屏蔽会漏掉其他变更；若要求消除此同步读取，需另授权服务端事件契约及接收端。

未改测试、构建物、配置或生产，未运行测试、构建、发布。名称旧预期、各站用户名及 S4 观察项不在本单。未判验收通过。
