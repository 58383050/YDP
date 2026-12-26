# B03 · seq 25 账号关联确认外链

候选详情 GET 在 `src/server/notifications/routes.js:48–51` 调用 `src/server/attribution/source-links.js` 的 sourceHref，按证据自身的来源和作品号派生 workHref。未改库、通知预览或确认与否认逻辑。

`src/web/shell/BindingCandidateDialog.vue:16–20,56–66` 按种类和 URL 合并行，按来源标签去重并保留首次出现顺序。候选与各作品分别使用 `target="_blank" rel="noopener noreferrer"`。[选择] 仅将 HTTP(S) 候选设为链接，其他值保留文字，避免把任意协议直接交给浏览器。缺来源时不猜平台。

## 可运行证据

- `tests/integration/notifications/25-candidate-preview.test.mjs:8` 的 `25 A04 links the candidate and each distinct P/Y/D work from the detail response` 从临时 SQLite 库走真实 HTTP 详情，再编译渲染 Vue 组件，断言四个链接的文字、地址、打开属性、重复来源、标点及库内原始证据。未访问外站。
- 先加用例运行 `node --test tests/integration/notifications/25-candidate-preview.test.mjs`，5 项中 4 过 1 失败，实际链接列表 []，预期 4 个。实现后 5/5 通过。
- 最终回归 `node --test --test-concurrency=1 tests/unit/attribution/source-links.test.js tests/unit/web/1046-binding-candidate-entry.test.js tests/integration/notifications/*.test.* tests/integration/identity/1098-startup-artist-lifetime.test.mjs`，51 tests / 51 pass / 0 fail / 0 skipped。
- 改动前后需求包核查 PASS_PACKAGE_CHECKS_ONLY，四校验器末行 PASS V1–V7、PASS SCHEDULE（55 项 / 1120 条 / 后发 19）、PASS BATCH-TABLE B03、PASS ZERO-READER keys=2153。
- `Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 -and $_.Extension -match '^\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$' } | Measure-Object` 计数 0。改动文件依次为路由 4088 B、弹窗 4343 B、用例 5015 B。未过滤时有既有 JSON、PNG。git diff --check -- src tests 无输出。未提交。

## 归属快照节选

`node tools/export-contract.mjs --seqs 25 --out artifacts/closing-final/astra-candidate-links.md` 生成后仅保留下列相关记录。modules=524，missing=0，state=33。

```json
{
    "seq25":  [
                  "tests/integration/notifications/25-candidate-preview.test.mjs"
              ],
    "modules":  [
                    {
                        "path":  "src/server/notifications/routes.js",
                        "exports":  [
                                        "notificationFeed",
                                        "createNotificationRoutes"
                                    ],
                        "imports":  [
                                        {
                                            "spec":  "../errors.js",
                                            "to":  "src/server/errors.js",
                                            "line":  8
                                        },
                                        {
                                            "spec":  "../attribution/source-links.js",
                                            "to":  "src/server/attribution/source-links.js",
                                            "line":  9
                                        },
                                        {
                                            "spec":  "./snooze.js",
                                            "to":  "src/server/notifications/snooze.js",
                                            "line":  10
                                        }
                                    ],
                        "stateHolders":  [

                                         ],
                        "bytes":  4088
                    },
                    {
                        "path":  "src/web/shell/BindingCandidateDialog.vue",
                        "exports":  [
                                        "default"
                                    ],
                        "imports":  [
                                        {
                                            "spec":  "./NotificationDialog.vue",
                                            "to":  "src/web/shell/NotificationDialog.vue",
                                            "line":  39
                                        },
                                        {
                                            "spec":  "./notification-api.js",
                                            "to":  "src/web/shell/notification-api.js",
                                            "line":  40
                                        }
                                    ],
                        "stateHolders":  [

                                         ],
                        "bytes":  4343
                    }
                ]
}
```

## 第 2–5 项自核

2. 路由负责详情投影，组件负责展示，测试覆盖二者接线。只调用导出函数，无新增继承或模块可变状态。
3. 三个平台地址模板仍由 sourceHref 唯一维护，无补丁或迁移。
4. workHref 由弹窗直接消费，协议筛选由非网页候选用例覆盖，未新增公开函数。
5. 新增平台的地址规则只需维护既有构造器。分组与去重仍集中在 evidenceRows。
