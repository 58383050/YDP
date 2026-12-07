**CLOSING28_FIRST_R1: FAIL** — 报告已写入 `artifacts/closing-28/first-review-r1.md`。

**门禁（本人实跑）**
- 全仓 `node --test --test-concurrency=1`：2775 tests / 2774 pass / 0 fail / 1 skipped
- `CODE_COUNT=0`；四支校验器 PASS；需求包 `PASS_PACKAGE_CHECKS_ONLY`；快照 `seq=274/1 missing=0 state=28`
- 新增用例 10/10；identity 1098 组 59/59；platform 1098 组 29/29

**阻断项（均可复现）**
- `F-01` `src/server/identity/startup-discovery.js:301-318`：作品 `source` 回链读取处于 retry 时，链接阶段仍自动绑定 P。临时 probe 输出 `ACCOUNTS=[["Y","710","auto"],["P","610","auto"]] CANDIDATES=[] ILLUST_CALLS=1`，冲突账号 611 从未被比对；下一轮因 P 已绑定不再回读。违反同文件 `:249-250` 既有不变量与 `1098-startup-source-discovery.test.mjs:231` 的 F-06 口径。
- `F-02` `src/server/identity/startup-discovery.js:187`：冲突候选以 `evidence: []` 落库，已提取的 `homepage_link`/`cross_link` 被丢弃；probe 显示 610/611 两个候选证据均为空，UI 因此显示「未获得可核实的匹配依据」（`SearchCandidates.vue:39`）。

**不阻断**
- `W-01` 外链过滤（相对/mailto/带凭据/畸形 href）只有代码无用例
- `W-02` 链接仲裁未包事务，绑定与候选确认分两次提交
- `O-01` 改名用例未直接证明 `Y > D > P`（只提供了 Y 名）
- `O-02` 生产改名只在启动触发且与启动发现未串行（`main.js:427/434`），同次启动的新绑定要到下次启动才改名

需求二的批量改名能力本身已用真实临时图库 + 生产改名作业证明（3 个 P 名目录 → `y_artist_a/b/c`，`renamed=3`、`skipped=[]`）。