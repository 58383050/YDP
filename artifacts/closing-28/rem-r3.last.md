C28-05 已按词法扫描一次性闭合，报告写入 `artifacts/closing-28/rem-r3.md`，未提交 git。

**改法**
- `src/server/platform/artist-record-links.js:34` 新增 `readStartTag`，按 HTML Standard §13.2.5 的标签名/属性名/属性值状态读取开始标签；`:78` 的 `externalLinksOfHtml` 只对真实开始标签取属性，注释、CDATA、doctype/PI、结束标签、`<script>/<style>/<title>/<textarea>` 等 raw text、转义文本一律跳过；`:109` 只认 `<a>` 的 `href`。整段 `HREF` 正则已删除。

**红 → 绿**
- 纯函数：新增 `tests/unit/platform/1098-artist-record-links.test.mjs`（11 条），红态 `pass 3 / fail 8`，绿态 `11/11`。
- 集成：`1098-c28-link-arbitration.test.mjs:162/169/176` 新增注释、属性值、转义代码块三条；红态实测 `accounts=[["P","610","auto"],["Y","710","auto"]]`，绿态仅 `Y/710`、无候选、无 `/ajax/user/610`。

**门禁**
- 全量 `node --test --test-concurrency=1`：`2798 tests / 2797 pass / 0 fail / 1 skipped`（首轮唯一失败为冻结快照 `routes.test.js` 的 `bad port` 既有偶发，单独复跑 9/9）。
- `CODE_COUNT=0`；四支校验器全 PASS；需求包 `PASS_PACKAGE_CHECKS_ONLY`（G 536）；归属快照 `modules=486 seq=274/1 missing=0 state=28`，与 r2 同形。

**两点 [选择]**（报告 §1.3）：只认 `<a>`（派单原文，比 review §3.4 更窄）；畸形百分号不取（`new URL` 不抛错，需显式过滤）。