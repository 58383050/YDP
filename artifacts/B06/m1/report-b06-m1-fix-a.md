# B06 M1 fix-A（E2—E6）
判据 = 项目最高要求（五项原文见 `AGENTS.md`「最高要求」）；证据均在 `artifacts/B06/m1/`。

## 逐项红→绿
| 项 | seq | 红（命令＋输出） | 绿（命令＋输出） | 实现位置 / 用例 |
|---|---|---|---|---|
| E2 | 708/736/738/1030 | `fix-a-red-e2.txt`：tests 4 / pass 0 / fail 4（命名用 workId、validate 无 sourcePid/pageKey） | `fix-a-green-e2.txt`：tests 4 / pass 4 / fail 0；下载域定向 56/56 | `src/server/download/admission.js:30`；`src/server/download/service.js` validate；`tests/unit/download/708-platform-identity.test.js`；`1030-site-naming.test.js` |
| E3 | 736/738/1030 | `fix-a-red-e3.txt`：tests 1 / fail 1（`D_` 前缀与 `source_pid` 全等比较） | `fix-a-green-e3.txt`：tests 1 / pass 1 / fail 0；下载域 57/57 | `src/server/waterfall/repository.js` matchLocalFile 唯一归一；`tests/integration/download/736-danbooru-prefix-match.test.js` |
