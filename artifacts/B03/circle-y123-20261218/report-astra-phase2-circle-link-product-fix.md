# 第二阶段社团链接导入整改交付

节省额度链，seq 472、835，EA-472-01/02、EA-LAT-M02-01/03。原红态见同目录 report-group-phase2-live-coverage-red.md §4 和 phase2-live-coverage-red/controller-l1-red/validation.json（8 项 7 过 1 失败，835-circle-link-import.test.mjs:56）。

## 根因与交付

旧 link-import.js:29–44 识别 circle_tag 后仍执行个人 writeBinding，之后才建社团。link-credits.js:14–22 的社团站点检索键不能单独证明账号所有权。

- src/server/identity/link-import.js:10–45 在事务中独立处理社团，按确认社团和唯一、有社团出处的本地归属复用，拒绝歧义、个人或不匹配目标。目录沿用 withSplitFolder 的占用检查和回滚。社团不转移个人作品、不写个人绑定、不确认个人候选，不凭署名新增 society_account，已有合法社团账号保留。个人路径仍走原绑定、命名与首次发现。
- societies.js:14–25、split-candidate.js:96–103、153–159 共用社团目录建档，保留初始勾选。[选择] 用现有 artist_name.source 记录 society 出处，避免仅凭同名复用个人或另存 ID 映射。未迁移旧数据，旧同名目录缺少社团出处时拒绝自动合并。
- identify.js:36、63–67 不把未选社团排入个人候选或触发个人发现。按 src/web/misc-search/artist-search.js:204–212、artist-panel/SearchCandidates.vue:54、142 的回执契约，社团返回 account 容器内的 artist_id 和 societyId，只有目录归属和社团标识，无个人账号 ID。真实个人导入仍使用原账号回执。

## 验证边界

四文件 node --check 无报错。node tools/validate.mjs l0 对上述四文件分别传 --path，退出 0。git-diff-check 341 ms、git-diff-cached-check 102 ms、code-size checked=4 limit=20000、verify-readers 2273 ms 均 PASS。link-import、identify、societies、split-candidate 分别 4253、3547、7743、9947 字节。临时证据 D:/tmp/r275-validation-l0-2026-12-19T14-19-20-793Z/validation.json。

主控 L1 复跑原 8 项，重点 tests/integration/identity/835-circle-link-import.test.mjs:8、重复导入、同名个人冲突、合法社团账号保留、首位个人导入与勾选首轮。本席未跑产品测试、L1–L3、构建或发布，未验收。
