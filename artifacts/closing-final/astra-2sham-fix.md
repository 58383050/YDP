# B03 · 派单 seq 25 · 2sham 启动复核与 A04 证据

基线 4589d65。使用临时 SQLite、回环 HTTP 和 Vue 渲染夹具，未连接生产实例，未提交。25 为派单编号，关联启动识别 1098、账号仲裁 537–540、548/549 和通知 1046。

## 排查结论

启动入口 src/server/wiring/startup-jobs.js:29–35、56 在迁移就绪、扫描成功且图库未冻结时执行发现，不要求新增文件。src/server/identity/startup-discovery.js:9–31、343–352 取当前在盘作品，pending 不属于已绑定平台。历史候选不会直接取得信任，也不会仅凭两条 URL 获得绑定。

复现了一条会连续错过 #7 的路径。原逻辑按画师 ID 串行发现，未绑 P 时还会读取 Y/D 全部作品寻找回链（startup-discovery.js:285–297）。较早画师收到 429 后，src/server/wiring/startup-identity.js 的 shouldRetry 暂停该站，后续同站 lookup 直接返回待重试。若在退避期间退出，再启动仍从首位重来。测试用同库两次无新增扫描和两次新发现调用，在等待处中断模拟重启，未实际重启操作系统。没有实机请求日志，无法断定用户当时触发了限流，亦无法确定最初缺来源的记录由哪个版本写入。

[选择] src/server/identity/repository.js:51–54 一次读取待办画师 ID，startup-discovery.js:340–345 先处理有待办者，组内保留 ID 顺序。相较并发抢跑，保留原请求节流与每位画师的统一仲裁。没有绕过退避。同组前序请求仍可能限流，当前站点不可用、没有可复核作品、归属冲突或人工否认时仍不能保证自动绑定。

证据中的 undefined 来自本地条目的 source，和账号 platform 是两个字段。当前构造点 startup-discovery.js:72 写入 anchor.source。旧条目缺来源时，原去重键把它和 Y 条目分开，弹窗直接插值。未限流的对照用例在修复前已能自动绑定，但绑定证据残留两条缺来源候选，证明该显示问题本身不阻断仲裁。

[选择] src/server/identity/binding.js:188–212 在合并时仅淘汰已有相同作品号和 URL 的完整记录所覆盖的无来源候选。等长替换也写回，重复观察不写回。src/web/shell/BindingCandidateDialog.vue:57 仅拼接已知来源，保留链接。不能用目标平台补本地来源，因为 P 作品也能回链 Y。没有批量修改旧库。

## 可运行证据

- tests/integration/identity/25-pending-restart.test.mjs 覆盖 #7、Y/37633、1136180 与 1073414，两次启动后仅一条 auto、候选 confirmed 且进入抓取集合。另测无来源记录被核实证据替换、等长写回、幂等和 P/Y 同编号保留。
- tests/integration/notifications/25-candidate-preview.test.mjs 的 25 A04 shows only known local origins 覆盖来源缺失、null、跨站编号和实际渲染。
- 修复前运行下列首条命令，6 tests / 3 pass / 3 fail。#7 账号为 []，已绑定对照组多两条无来源 candidate，弹窗实出「undefined 1136180、Y 1136180、null 62、P 61」。随后补充等长写回测试。最终结果依次为 7/7 和 274/274，均 0 fail、0 skipped、0 cancelled。

```powershell
node --test --test-reporter=spec tests/integration/identity/25-pending-restart.test.mjs tests/integration/notifications/25-candidate-preview.test.mjs
node --test --test-concurrency=2 --test-reporter=spec "tests/integration/identity/*.test.*" "tests/integration/notifications/*.test.*" "tests/unit/web/10*.test.*"
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 -and $_.Extension -match '^\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$' } | Measure-Object
node tools/export-contract.mjs --seqs 25 --out NUL
```

代码 CODE_COUNT=0。全类型 103 件为 101 PNG、2 JSON。改动文件最大 repository.js 19663 B。快照输出 modules=523 seq=375/1 missing=0 state=32，按授权范围未另存文件。git diff --check -- src tests 无输出。前后需求包 PASS_PACKAGE_CHECKS_ONLY，四校验器 PASS V1–V7、PASS SCHEDULE、PASS BATCH-TABLE B03、PASS ZERO-READER（2154 → 2155）。本轮未跑全仓或独立审核。

## 结构自查

2. 查询归仓储，调度归启动发现，证据合并归绑定模块，显示归原弹窗。未新增继承、模块可变状态或内部字段访问。
3. 复用原仲裁、候选写入和证据晋升，无第二套绑定规则、迁移或旁路。
4. pendingArtistIds 由发现入口调用。来源缺失和等长替换均有实测用例。
5. 优先级只在启动排序表达，合并只在 mergeEvidence 处理，弹窗不推断账号归属。
