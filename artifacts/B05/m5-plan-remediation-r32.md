# B05 M5 方案整改 r32

## 0. 对象与改前/改后口径

- 被改文件：`artifacts/B05/m5-plan.md`。
- 一审依据：`artifacts/B05/m5-plan-first-review-r31.md`，`REVIEW_R31: FAIL blockers=1 observations=0`（B31-00：正文 `lines` 末行自报 718，LF 计数 717）。
- **改前**（r31 候选）：
  - 整文件 `159600 B / 719 行（CRLF=719）/ SHA-256 6c66beed98e668dbdbee27e990379de57b02fc2885089ae946008323e0f5b430`。
  - 正文：`159482 B`；LF 计数 `717`（内容行 718）；`SHA-256 fcb7a05fe0e305e8c8719af53ed9eb47d4de3beb482ae7d69cd20e4524963c48`。
  - 末行原文：`M5_PLAN: PASS-READY bytes=159482 lines=718 sha256=fcb7a05fe0e305e8c8719af53ed9eb47d4de3beb482ae7d69cd20e4524963c48`
- **改后**（r32 候选）：
  - 整文件 `159600 B / 719 行（CRLF=719）/ SHA-256 e0a26ad2b775efc95daef73aa99c031d74e1282961b0b5f128b501e6ccea791a`。
  - 正文：`159482 B`；LF 计数 `717`；`SHA-256 973ea028c7508bfef2b696d62b80bd6bdf64ddb77c499008474a758eac6d6b57`。
  - 末行新文：`M5_PLAN: PASS-READY bytes=159482 lines=717 sha256=973ea028c7508bfef2b696d62b80bd6bdf64ddb77c499008474a758eac6d6b57`

## 1. 只改两处

1. `:714` 指纹载体指针：`artifacts/B05/m5-plan-remediation-r31.md` → `artifacts/B05/m5-plan-remediation-r32.md`（本轮报告）。
2. `:719` 末行：`lines=718` → `lines=717`（LF 计数口径）；因第 1 处指针字符由 `r31` 变 `r32`，正文 SHA 由 `fcb7a05f…` 变为 `973ea028…`，故末行 `sha256` 同步重算。`bytes=159482` 不变（指针替换前后同为 3 字符、同字节长度）。

**未改其它内容**：将当前候选按上述两处反向替换构造 r31 对照件，`git diff --no-index --numstat` ＝ `2 2`（2 insertions / 2 deletions）；diff 仅命中 `:714` 与 `:719` 两行，无第三行变化。除这两行外，正文、状态表、断言、§1—§8 均未触碰。

## 2. 自检（`D:\tmp\fp5.cjs` 同口径，逐项实测）

- 正文口径（从文件头到末行前、去掉该行前 CRLF；`lines` 为切片的 `\n` 计数）：
  - `BODY bytes=159482`；`lines=717`；`sha=973ea028c7508bfef2b696d62b80bd6bdf64ddb77c499008474a758eac6d6b57`。
  - `fp5.cjs` 末行回环：`LAST bytes=159482 lines=717 sha=973ea028… | MATCH=true`。
- 整文件口径：`bytes=159600`；`lines=719`（不含末尾空行）；`sha256=e0a26ad2b775efc95daef73aa99c031d74e1282961b0b5f128b501e6ccea791a`。
- 卫生：`U+FFFD=0`、`BEL=0`、孤立 LF=0、`CRLF=719`（与整文件 719 行一致）、`M5_PLAN: PASS-READY` 1 处、`bindRescanExecutionRound` 0 命中。
- 改动面：`git diff --no-index --numstat` ＝ `2 2`（对 r31 对照件），仅 `:714` 指针与 `:719` 末行。

## 3. 交付与边界

- 写入：`artifacts/B05/m5-plan.md`、`artifacts/B05/m5-plan-remediation-r32.md`。
- 未改代码、未跑构建/测试/提交。

REMEDIATION_R32: DONE bytes=159600 lines=719 sha256=e0a26ad2b775efc95daef73aa99c031d74e1282961b0b5f128b501e6ccea791a