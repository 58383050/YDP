# B03 · seq 25 自动关联与 A04 首屏修复

基线 d877765。仅使用临时库、本机 HTTP 夹具和 Vue 组件渲染。未连接生产环境，未提交。以下是可复现路径，无法仅凭四行 URL 断定 #7 的本地来源、内容哈希、其他标签响应或实际耗时。

## 关联判定（25 / 539 / 540 / 549 / 1098）

- 原先 startup-discovery.js 的同名补强要求 targets.length === 0。两件本地 P 作品分别回链 Y 1136180、1073414，均解析到 2sham / 37633，附加画师标签返回空列表时，跨站批次已经通过独立性校验，却因存在目标作品而退出补强。现在同源和跨站共用判定（src/server/identity/startup-discovery.js:92–126）。跨站仍受 cross-source-evidence.js 的独立组数、来源和目标归属约束。重试、不同 UID、人工否认、解绑、账号占用等保护继续生效。
- 原先按作品号去重后只取前两件，两个不同编号的相同内容会挤掉第三件独立作品。[选择] 保留前两件避免漏掉相互冲突的账号，补取首个不同内容，避免全库逐件额外请求。采样、请求计数和回链共用同一批样本（startup-discovery.js:21–31、287–297、326、347）。
- 同一画师、平台和 UID 的 pending 受唯一索引约束。四行链接不能证明有四条任务。测试预置重复历史证据，下一轮启动发现重新核实后只产生一个 Y 自动绑定、两条核实依据，原 pending 转 confirmed，待办清空。仅有相同内容则仍 pending。没有使用历史链接直接授信，也没有批量改写旧库。需等待该画师完成新一轮发现。
- 证据见 tests/integration/identity/25-independent-backlinks.test.mjs 三例。首次跨站夹具的文件名与目录不匹配，未触发请求，修正后以 Node registerHooks 在内存加载 git show HEAD:src/server/identity/startup-discovery.js 重放，3 tests / 1 pass / 2 fail，两个正例均返回空账号列表，副本反例通过。

## 通知详情（25 / 1046）

列表原来只有 ID，弹窗初值为空，整个正文依赖详情 GET。详情路由本身只读本地数据，未发现点击后串行外站探测。未测得实机网络或排队时长。

[选择] src/server/identity/candidate-reads.js:20–26 一次 LEFT JOIN 读取名称及账号摘要，避免逐卡查询或向列表装入全部证据。cards.js:74、notification-targets.js:12、NotificationSidebar.vue:72–76、390 将摘要传给弹窗。BindingCandidateDialog.vue:5–20、49–67 首帧显示摘要与读取提示，只发一次详情 GET，实时响应替换摘要，只有实时 pending 才显示决定按钮。相同类别和 URL 合并展示，保留不同本地来源编号，不改证据存储。

tests/integration/notifications/25-candidate-preview.test.mjs 覆盖列表摘要、悬挂 GET 下首帧及已处理响应、相同链接的不同本地来源。修复前前两例分别缺 preview 和正文，分组用例修复前同一 URL 出现三次。1053-dpy-and-candidate-providers.test.js 同步核对完整目标字段与确认后消卡。

## 绿态与体积

- node --test --test-reporter=spec tests/integration/identity/25-independent-backlinks.test.mjs tests/integration/notifications/25-candidate-preview.test.mjs → 6 tests / 6 pass / 0 fail。
- node --test --test-concurrency=2 --test-reporter=spec "tests/integration/identity/*.test.*" "tests/integration/notifications/*.test.*" "tests/unit/web/10*.test.*" → 270 tests / 270 pass / 0 fail / 0 cancelled / 0 skipped，exit 0。
- git diff --check -- src tests 无输出。Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 } 全类型 103 件，101 个 PNG、pinyin-table.json、tag-cn.json，均未改动。按 .git/hooks/pre-commit 扩展名过滤 CODE_COUNT=0。startup-discovery.js 17898 B，NotificationSidebar.vue 18400 B。
- 本轮为定向验证，未运行全仓测试、实机浏览器或独立审核。

## 结构自查

2. 采样与仲裁留在身份发现，摘要由候选读接口提供，交互与展示留在原组件。没有新增 extends、模块可变状态或跨模块内部字段访问。
3. 复用原有独立性、证据晋升、绑定与待办状态写入路径，无迁移、覆写或第二套绑定入口。
4. 摘要由弹窗直接消费，分组只处理实际返回的证据，决定操作仍以实时详情为准。
5. 样本在一个位置选定，各调用方复用。展示分组不影响持久化证据身份，后续调整不会改动绑定判定。
