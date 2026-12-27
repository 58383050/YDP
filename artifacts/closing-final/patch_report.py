# -*- coding: utf-8 -*-
import io

P = "artifacts/closing-final/exec-report.md"
t = io.open(P, encoding="utf-8").read()

old = "| 全仓串行 | `node --test --test-concurrency=1` | <!--FULLTEST--> |"
new = (
    "| 全仓串行 | `node --test --test-concurrency=1` | "
    "**3302 tests / 3272 pass / 29 fail / 1 skipped**（789.8 s，`full-test.log`）——失败组见 §5.1 |"
)
assert old in t, "gate row not found"
t = t.replace(old, new)

marker = "定向证据："
section = """### 5.1 全仓 29 条失败的归属（如实列出，不谎报全绿）

本会话对 `src/`、`tests/` **零改动**（`git status` 仅 `artifacts/*`），因此全仓结果与干净 HEAD 等价，失败不是本会话引入。失败组：

| 失败组 | 条数 | 文件 |
|---|---:|---|
| B12 Pixiv 主页/短链识别（831） | 12 | `tests/integration/b12/831-*.test.mjs` |
| B12 作品页/UID 冲突（835） | 8 | `tests/integration/b12/835-*.test.mjs` |
| B12 生产 baseUrl 探活（946⑤） | 1 | `tests/unit/b12/946-debt11-production-baseurl.test.mjs` |
| 平台 refresh challenge | 1 | `tests/integration/platform/refresh-challenge.test.js` |
| 下载 1066 未知尺寸/流式 | 6 | `tests/integration/download/1066-*`、`tests/unit/download/1066-*` |
| 下载 r1-r7 缓冲错误分类 | 1 | `tests/unit/download/r1-r7-fixes.test.js` |
| B06 历史产物用例 | 1 | `artifacts/B06/m1/occupancy-zero-reader.test.mjs` |

以上与 CLOSING-32 记录的既有失败集一致（身份/出网、真实 Pixiv 探活、下载传输层、历史产物），均落在本会话文件面之外。

定向证据："""
assert marker in t, "marker not found"
t = t.replace(marker, section, 1)

io.open(P, "w", encoding="utf-8").write(t)
print("ok")
