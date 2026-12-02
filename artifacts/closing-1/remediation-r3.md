# CLOSING-1 r3 整改

## 红态与绿态

两份审核探针按派单原命令，在产品改动前后各执行一次。探针退出码均为 0，按输出判定业务结果。仓内两组测试先加断言，再改产品代码。红态共 6 项，4 通过、2 失败，失败分别是站点请求标签串换和额外出现 `running` 相似轮。

| 指纹 | 红态输出 | 绿态输出 | 实现与回归 |
| --- | --- | --- | --- |
| F-01 · 604/609/610/611 | 两站 PATCH 均为 200，账号 UID 仍为 41，本地显示名变为 `artist_b`。两站均请求 `tags=artist_b`，给画师 1 写入 PID 152。 | 同样改名后，Y 请求 `/post.json?tags=artist_a`，D 请求 `/posts.json?tags=artist_a`，两站均只给画师 1 写入 PID 141。 | `src/server/identity/repository.js:156` 在绑定时保存标签，`:14` 从绑定证据读回。`src/server/crawl/engine.js:40` 和 `src/server/platform/authorization.js:45` 分别从账户读面和绑定事件传递标签，`src/server/platform/works/record-fetcher.js:83` 统一构造请求。`tests/integration/crawl/611-normal-visit-tags.test.mjs:62` 跑真实本地改名路由、Y/D 适配器、绑定补捞与正常访问，断言请求和 SQLite 作品归属。 |
| F-07 · SUP-02 | Pixiv 页接口返回 500，候选为 `gate_pending`，准入页集为 `null`。再进页后新增相似轮 2，状态 `running`，发出 `similarity-started`。 | 同样的 500 后再进页，抓取轮仍为 `settling`，已发布作品集仍为 `[1]`，相似轮只有已完成的 1，事件为 `[]`，封面调用为 0。 | `src/server/similarity/round-store.js:66` 在既有建轮事务中处理完成轮复用。`tests/integration/similarity/sup-02-reselection-completed.test.mjs:17` 经真实取数、门控与持久化复现；同文件另外两条回归验证准入页身份实际变化时进页或关轮可开新轮。 |

[选择] Y/D 在写入绑定时将初始标签记录在现有 `binding_evidence`。识别入口所给的初始名称来自站点 Artist API，直接绑定入口沿用绑定时提交的名称。无标签记录的账户继续使用原有 UID 取数形态。替代方案是新增数据库列或每次抓取时重新查站点，分别会增加结构变更或新网络依赖。

## 技术门禁

- `node --test --test-concurrency=1` 退出 0，2619 项，2618 通过、0 失败、1 跳过，耗时约 465 秒。日志 `D:/tmp/r275-closing1-rem-r3-full.log`。
- 定向串行回归 31 通过、0 失败，覆盖本轮两项、seq 199/629/1033、绑定补捞、SUP-01、恢复通知和详情资格。日志 `D:/tmp/r275-closing1-rem-r3-scoped.log`。
- `npm.cmd run build -- --outDir D:/tmp/r275-closing1-rem-r3-build` 退出 0，转换 747 个模块。构建输出含 Sass 弃用和分块体积提示。
- 需求包核对 `PASS_PACKAGE_CHECKS_ONLY`。四校验器末行分别为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B04`、`PASS ZERO-READER keys=1856`。
- `node tools/export-contract.mjs --seqs 74,199,611,629,1033,1053-1054 --out D:/tmp/r275-closing1-rem-r3-contract.json` 输出 `modules=454 seq=261/7 missing=0 state=21`。SUP-02 由命名用例和实际入口取证。
- 按钩子扩展名检查 `src/`、`tests/`，输出 `CODE_FILES=1345 CODE_COUNT=0 MAIN_BYTES=19869`。`tools/` 同后缀扫描也无超限。`git diff --check` 退出 0。
- 将扫描范围扩大到 Git 跟踪文件和未忽略文件后，超限数为 7。包括 `_intake/` 的 4 件、`sources/frozen/` 的 1 件、`artifacts/B05/m5/` 的 `r10-apply.mjs`（32,348 B）和 `build/r32-scratch.mjs`（20,531 B）。这些路径超出本单写入授权，因此全仓字面零超限门禁未达成。

## 最高要求第 2—5 项自证

- **2 模块化**　身份仓储持久化并读出绑定事实，抓取执行器和授权补捞通过现有调用参数传递，取数器构造站点请求。相似轮仓储在既有事务中维护轮次身份与冻结成员。两条回归均可脱离 UI 运行。本轮没有新增 import 方向、继承、模块级可变状态或产品文件。体积扫描的实际范围和结果见门禁。
- **3 单一权威**　目录标签只在绑定时持久化，正常访问与绑定补捞共用取数器。完成轮复用仍由同一个建轮事务决定。
- **4 公开面与判定**　账户字段和绑定通知字段分别由正常抓取和补捞实用。页集未知分支由真实 Pixiv 500 触发，已知页集继续按现有页身份比较。
- **5 修改空间**　标签只存于一处绑定证据，显示名更新仍由既有身份入口负责。未来调整相似轮复用条件只需改现有建轮判定。
