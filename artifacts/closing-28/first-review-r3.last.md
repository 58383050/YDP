审核报告已写入 `artifacts/closing-28/first-review-r3.md`。

**结论：`CLOSING28_FIRST_R3: FAIL`**

**门禁（本人实跑）**
- 定向 19/19、identity 68/68、platform 29/29 全通过。
- 全仓 `node --test --test-concurrency=1`：`2784 tests / 2783 pass / 0 fail / 1 skipped`，退出 0。
- `CODE_COUNT=0`（最大代码文件 19,926 B）；四支校验器、需求包核查、归属快照均 PASS（`modules=486 seq=274/1 missing=0 state=28`，与 r2 快照一致）。

**七项阻断**
- C28-01、C28-02、C28-03、C28-04、C28-06、C28-07：根因已由代码门控与红→绿用例闭合，另有独立反证（P-only + 已绑定 Y 的回链/外链冲突、跨轮候选证据合并、D 同名不同 ID、D Wiki 404 对照组等）。
- C28-05：**未闭合**。`src/server/platform/artist-record-links.js:4` 只收紧了 `href` 前的边界，仍在整段 HTML 上匹配；注释、`title` 属性值、转义代码块中的 ` href=` 可复现地进入强证据路径。实测输出 `accounts=[["Y","710","auto"],["P","610","auto"]]`、`requests=["/ajax/user/610?full=1"]`，即非链接内容仍可自动绑定 P/610。

**建议整改**：把外链提取改为按标签/属性扫描（跳过注释、`script`/`style`、其它属性值），补 §3.4 列出的纯函数用例；同时关闭 r1 W-01（外链过滤无用例）与 W-03（跨轮候选合并无用例）。