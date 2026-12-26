# CLOSING-31 整改 r4（仅 F-07 / F-08）

- 批次：B05（关联 B06 / B07 账目：seq 80、503）
- 审核输入：`artifacts/closing-31/review-r4.md`（`CLOSING31_AUDIT_R4: FAIL`）
- 整改范围：仅 F-07、F-08（F-01、F-03 已关闭，未改动）
- 交付顺序：红态用例 → 实现转绿 → 同类排查 → 定向/全仓/体积/四校验器
- 结论：两项闭合；定向用例、体积机检、四校验器全部通过；全仓串行 `3021 tests / 3020 pass / 0 fail / 1 skipped`（`EXIT=0`）
- 未执行 `git commit` / `git push`（按派单要求）

## 一、F-07｜同档缓存修复后卡片仍锁在占位

**根因**：清单只报告档位名（`['thumb','sample']`），卡片失败状态 `attempt` 的有效期却绑在名字串上（`candidatesKey = thumbnailVariants.join(',')`）。普通瀑布流把同一档的坏字节重新生成后，档位名不变 → 键不变 → `attempt` 保留在耗尽值，卡片不再请求任何一档；同时请求 URL 不含内容身份，同档修复后即使重置也仍是同一 URL，浏览器可复用旧失败响应。

**红态证据**：

- 旧判定重放（`artifacts/closing-31/red-r4.mjs`，真实 `createCoverCache`，等长重写 + 真实 mtime）：修复前后旧投影都是 `["thumb"]`，无法区分；新投影 `revision` 由 `3-1796732308967.1248` 变为 `3-1796732310980`。输出末行 `RED_CONFIRMED old projection cannot see repair; GREEN new projection can`。
- 新增用例在整改前红：`503/F-07 同档字节修复后清单 revision 变化、档位名不变` 读 `thumbnailVariants[0].revision` 得 `undefined`；`503/F-07 候选身份含缓存 revision` 因 `card-variants.js` 无该导出而模块加载失败。

**实现**：

- `src/server/cover/cache.js:103-122`：`read()` 返回值增加 `revision`（`${size}-${mtimeMs}`，取自实际缓存文件 stat）。内容身份的唯一来源；不用摘要——`read` 在瀑布流热路径上，不能为标识多算一遍哈希。
- `src/server/restore/routes.js:13-27`：`coverThumbnailVariantsOf(cache)` 每档返回 `{ variant, revision }`；可用性仍＝实际读出（与 `/api/cover?localOnly=1` 同一 `cache.read`），顺序仍是 `thumb → sample`。
- `src/web/restore/card-variants.js:1-10`（新模块）：只回答「一张卡当前该请求哪一档、何时该从优先档重试」；`thumbnailVariantAt` 去掉重复的 `Array.isArray` 边界校验（数组契约由 `restore/routes.js:38` 的清单边界保证），新增 `thumbnailCandidatesKey`（档位名＋revision）。
- `src/web/restore/restore-model.js:11`：封面候选逻辑整体移出，该模块只剩勾选/筛选/提交一个问题（最高要求 2 单一职责）。
- `src/web/restore/RestoreCard.vue:44-64`：`candidate()` 按 `attempt` 取候选；`candidatesKey()` 含 revision；watch 身份变化即 `attempt = 0`；请求 URL 带 `rev=<revision>`，同档字节修复后就是新 URL，浏览器不复用旧失败响应。

**绿态证据**：

- `node --test --test-concurrency=1 tests/unit/migration/503-missing-card-grid.test.js tests/integration/migration/503-cached-thumbnail-only.test.js tests/integration/migration/503-restore-cache-revision.test.js` → `17 tests / 17 pass / 0 fail`。
- `503/F-07 同档字节修复后清单 revision 变化、档位名不变`（`503-restore-cache-revision.test.js:33`）：修复前 `['thumb']` + revision A；等长重写并刷新 mtime 后仍 `['thumb']` + revision B≠A；`GET /api/cover/1?localOnly=1&variant=thumb&rev=B` → `200` 且字节为新值 `[7,8,9]`。生成器零调用。
- `503/F-07 内容未变时 revision 稳定，不制造无谓重试`（`:61`）：两次清单完全一致。
- `503/F-07 候选身份含缓存 revision：同档修复后必须重试，未变则不重试`（`503-missing-card-grid.test.js:47`）：revision 变 → 身份变；内容不变 → 身份不变；卡片 watch 把 `attempt` 归零；源码不再以 `thumbnailVariants.join(` 作有效期。

**同类排查**：`thumbnailVariants` 只有 `RestoreCard` 一个消费方；卡片失败状态只有 `attempt` 一处；`RestoreGrid` 仍以作品身份保持实例（未改）；补回链没有第二处把缓存可用性当布尔锁（`broken` 已在 r3 删除）。`cache.has` 仍是封面生成器「是否需要生成」的判据，属另一个问题，补回链不再使用。

## 二、F-08｜文件与缓冲入口重复查询同一 JXL 解码能力

**根因**：`classifyImageSource` 先 `isDecoderSupported(contentType)`，再经 `runtimeDecodeNeeded(contentType)` 对 `image/jxl` 查同一能力；分类只返回 MIME，调用方 `prepareInput` / `decodeFileProbe` 再查第三次才能决定转换。

**红态证据**：整改前用 getter 记录 `sharp.format.jxl` 读取（真实 `format.js`，`ff0a` 裸码流头足以分类）：

```
buffer reads 3
file reads 3
```

与审核 r4 §F-08 的 `sharpJxlCapabilityReads=3` 一致。新增用例 `80/F-08 缓冲入口对同一 JXL 只查一次解码能力`、`80/F-08 文件入口对同一 JXL 只查一次解码能力` 在旧实现下读 3 → fail。

**实现**：

- `src/server/image/format.js:356-368`：`classifyImageSource` 一次取 `supported`，返回 `{ contentType, runtimeDecode }`；`runtimeDecode` 只可能来自静态 JXL。删除 `runtimeDecodeNeeded`。
- `src/server/image/format.js:370-375`：`prepareInput` 直接消费 `runtimeDecode`，不再按类型重查。
- `src/server/image/format.js:433-436`：`decodeFileProbe` 直接消费同一次分类的 `runtimeDecode`。
- 动图仍是分类内的拒绝出口（`animatableError`），不进入结果对象——调用方没有「继续处理动图」的分支，结果只承载真正被消费的两项。

**绿态证据**：

- 同一 getter 探针：`buffer reads 1`、`file reads 1`。
- `node --test --test-concurrency=1 tests/integration/image/80-file-entry-single-pass.test.mjs` → `4 tests / 4 pass / 0 fail`（原 2 例仍通过：原生格式 1 次打开、1 次 12 B 头读；JXL 1 次分类 + 1 次转换整读）。
- 图片全链 `80-static-formats-chain.test.js`、`80-static-jxl-chain.test.js` 在定向回归中通过（见 §四）。

**同类排查**：全仓 `sharp.format` 读取只剩 `format.js:327` 一处（`isDecoderSupported`），且只被 `classifyImageSource` 调用；`admitJxlDecoder` 是外部解码器准入（启动/预检共用），不读 sharp 能力，属另一问题；缓冲、文件、封面、相似度、尺寸准入都经 `format.js` 同一导出面，无第二套分类。

## 三、账目与快照

- 本轮未改 `fill.json` / `rule-table.md` / 验收矩阵：派单 `MUTATE` 只允许 `artifacts/closing-31/rem-r4.md`，按 AGENTS.md「记账回填并入施工、主控在 M 收口时直接写 `fill.json`」由主控在收口时同步。seq 状态语义不变（仍为「已实现」），仅实现位置变化：
  - seq 503（G-CAND-524）新锚点：`src/server/cover/cache.js:103-122`；`src/server/restore/routes.js:13-27`；`src/web/restore/card-variants.js:1-10`；`src/web/restore/RestoreCard.vue:44-64`；`src/server/http/routes.js:267`。证据新增 `tests/integration/migration/503-restore-cache-revision.test.js`。
  - seq 80（G-CAND-86）新锚点：`src/server/image/format.js:356-375,433-436`。证据新增 `tests/integration/image/80-file-entry-single-pass.test.mjs:108,118`。
- 未再生 `export-contract` 快照：本轮无新增/删除模块级状态持有者，审核席按惯例自行在内存重生核对。

## 四、验证记录

| 检查 | 命令 | 实际输出 |
|---|---|---|
| 定向（F-07） | `node --test --test-concurrency=1 tests/unit/migration/503-missing-card-grid.test.js tests/integration/migration/503-cached-thumbnail-only.test.js tests/integration/migration/503-restore-cache-revision.test.js` | `17 tests / 17 pass / 0 fail` |
| 定向（F-07 关联面板） | `node --test --test-concurrency=1 tests/integration/restore/795-missing-list.test.js tests/unit/restore/804-restore-panel-display.test.js` | `4 tests / 4 pass / 0 fail` |
| 定向（F-08） | `node --test --test-concurrency=1 tests/integration/image/80-file-entry-single-pass.test.mjs` | `4 tests / 4 pass / 0 fail` |
| 身份/web 公开面回归 | `node --test --test-concurrency=1 tests/integration/identity/schema-negative.test.js` | `8 tests / 8 pass / 0 fail` |
| JXL 能力读取探针 | `node <scratch>/probe-jxl-reads.mjs`（getter 计 `sharp.format.jxl` 读取） | 整改前 `buffer 3 / file 3`；整改后 `buffer 1 / file 1` |
| 全仓串行 | `node --test --test-concurrency=1 --test-reporter=spec` | `3021 tests / 3020 pass / 0 fail / 1 skipped`，`cancelled 0`，`EXIT=0`，耗时 `1,101,728 ms`（`rem-r4-full-test.log` / `rem-r4-full-test.exit.txt`） |
| 单文件体积 | 代码后缀（`.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`）`>20000 B` | `CODE_COUNT=0`，最大 `tests/integration/waterfall/view.test.js` 19,926 B |
| 规则账 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| 排期 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| 批次表 | `node tools/verify-batch-table.mjs B05/B06/B10/B11` | 四次末行均 `PASS BATCH-TABLE` |
| 零读者 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=2085` |

## 五、最高要求第 2—5 项逐条表态

**2. 模块化（四子条 + 20 KB）**

- 依赖接口不依赖实现：卡片只经 `card-variants.js` 的导出面消费候选；清单边界只经 `coverThumbnailVariantsOf` 注入（restore 域不 import cover 内部）；分类只经 `format.js` 导出面。无深引用对方内部路径或字段。
- 单一职责：把封面候选从 `restore-model.js` 拆到 `card-variants.js`——移走「卡片封面候选与重试」→ `card-variants.js` 全部输出一起失效，`restore-model.js` 的勾选/筛选/提交仍独立成立（r4 指出的共灭问题已消除）。移走「JXL 能力选择」→ `classifyImageSource` 的返回与两个入口的分支一起失效。
- 组合优先于继承：本轮未新增 `extends`；新增能力仍为函数注入（`thumbnailVariantsOf`、`cache`），无类继承。
- 状态纪律：未新增全局/模块级可变状态；`COVER_VARIANTS` 为 `Object.freeze` 常量，`thumbnailVariantAt`/`thumbnailCandidatesKey` 为纯函数；未新增 `@state-holder`。
- 单文件上限：`CODE_COUNT=0`，最大 19,926 B。

**3. 禁止补丁套补丁**

- 缓存内容身份只有一个权威来源：`cover/cache.js` 的 `read()`。清单、卡片身份、请求 URL 都消费同一 `revision`，没有另存一份「是否已修复」标志。
- 卡片重试只有一个判据：`candidatesKey`（档位名＋revision）。删除了以名字串为有效期的旧键，没有保留双键或兼容分支。
- JXL 能力只在 `classifyImageSource` 查一次，两个入口消费同一结果；删除了 `runtimeDecodeNeeded`，没有保留「分类后再查」的旁路。

**4. 禁止给不存在的东西加判定、校验**

- 新增导出均有生产调用方：`thumbnailCandidatesKey`（`RestoreCard.vue`）、`revision`（`coverThumbnailVariantsOf` → 清单 → 卡片）。`thumbnailVariantAt` 只剩一个生产调用方，未新增公开面。
- 删除了对上层已保证不变量的重复校验：`thumbnailVariantAt` 与卡片的两个 `Array.isArray` 分支（清单边界已保证数组）。
- 未写不可达分支或「以后可能」的回退：`runtimeDecode` 只由 JXL 且无原生解码器产生，不存在第二个来源；卡片候选耗尽即 `null` → 占位，没有额外兜底分支。

**5. 必须留下良好的修改空间**

- 缓存内容身份由 `revisionOf` 一处定义；若将来改用摘要，只改这一处，清单与卡片自动跟随。
- 封面候选的偏好顺序仍只在 `cover/routes.js` 的 `COVER_VARIANTS` 一处；卡片只按清单顺序消费，改顺序不动组件。
- 卡片的重试有效期与请求身份由 `card-variants.js` 一处决定；改「何时重试」不动模板与路由。
- JXL 能力选择只在 `classifyImageSource`；改解码路径判定只动这一处，缓冲与文件入口同步生效。

## 六、遗留与说明

- 按派单要求未执行 `git commit` / `git push`；未改账目与验收矩阵（见 §三）。
- 全仓串行运行前把本机 `rg.exe`（`C:\Users\24964\.cache\codeartsdoer\bin`）加入 `PATH`，并移除会话代理变量（`HTTP_PROXY`/`HTTPS_PROXY`/`ALL_PROXY`/`NODE_USE_ENV_PROXY`）——与 r2/r3 审核口径一致：前者供 `artifacts/B06/m1/occupancy-zero-reader.test.mjs` 的 `rg` 查重，后者避免 `http-get` 的环境代理 dispatcher 绕过 MockAgent 夹具。未修改任何用例或环境文件。
- `artifacts/closing-31/review-r4.md` 保持原样，未改写审核结论。
