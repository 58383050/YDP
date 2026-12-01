B12_M1_FIRST_R2: FAIL

# B12 M1 加固整改后一审 r2（增量）

## 1. 范围与取证
- 只判 `artifacts/B12/review/m1-fix-r1-rows.md` 的 9 行：`839,862,875,878,881,882,888,913,919`。不重开其余 9 条守卫，不判账目、`971`、12 条未实现或 2 条待依赖。
- 逐条命令：`node --test --test-concurrency=1 --test-reporter=tap <file>`；9 条均 `EXIT=0`，末段均为 `fail 0`。
- 汇总命令：`node --test --test-concurrency=1 --test-reporter=tap <21 份 B12 守卫文件>`；实际 `GUARD_FILES=21 / EXIT=0 / tests 23 / pass 23 / fail 0 / skipped 0`。
- 未跑全量 `node --test`、build、四校验器；按派单 §3 不在本轮范围。

## 2. 逐行判定

| seq | 判定 | 三问结果 | 实测末行 |
|---|---|---|---|
| 839 | PASS | ①真实出面：`tests/integration/b12/839-legacy-p-auth-entry.test.mjs:20-41` 起真实 `/api/platform` 服务与临时 SQLite；P 登录走真实 `createAccountLogin`，假 P 站点是真实 socket。`browserLauncher` 是受控窗口替身（`tests/integration/platform/_fixture.js:352`），但被断言的账号状态与凭据落库走真实流程，未被替身替换。②反证可红：账号三元组 `P/777/valid` 或 `cipher/iv` 落库任一错误即红。③单跑 `EXIT=0`。 | `tests 1 / pass 1 / fail 0` |
| 862 | PASS | ①真实出面：`tests/integration/b12/862-no-daily-global-round.test.mjs:29-73` 启动真实 `src/server/main.js` 子进程，真实 SQLite 读 `crawl_round`；仅包装 `setInterval` 观测注册，不替换被断言对象。②反证可红：出现 `ms >= DAY_MS` 的定时器或轮次不是唯一 `incremental` 即红。③单跑 `EXIT=0`。 | `tests 1 / pass 1 / fail 0` |
| 875 | PASS | ①真实出面：`tests/integration/b12/875-visible-first-fill.test.mjs:32-79` 向真实 SQLite 写入 41 张已发布卡，经真实 `GET /api/waterfall` 与 `/page` 出料。②反证可红：首屏不是精确 40 个 workId、第二页不是剩余 1 个、page/version 不符即红。③单跑 `EXIT=0`。 | `tests 1 / pass 1 / fail 0` |
| 878 | FAIL | ①**否**：`tests/unit/b12/878-login-fault-vs-network.test.mjs:12-14` 直接把 `{ status, headers }` 手写对象交给 `outcomeFromResponse`，`:24-28` 又用手写 `state()` 调 `recordTrusted404`；没有真实 HTTP 响应、真实进程或 SQLite。它只证明纯函数映射，不是本轮要求的真实响应出面。②反证可红：期望标签或主待办结果写错会红，但红的对象仍是手填输入。③单跑 `EXIT=0`。 | `tests 2 / pass 2 / fail 0` |
| 881 | PASS | ①真实出面：`tests/unit/b12/881-same-artist-similarity-clusters.test.mjs:20-71` 用真实 sharp 图片跑真实 `metricsOfPair`/`comparePair`，再经真实 `createPairExecutor` 落真实 SQLite 的 pair fact，真实 `buildClusters` 与簇仓读回；executor 注入的 metrics 是上面真比较器算出的对象，不是手填簇。②反证可红：同字节封面不为 `match`、簇含 103 或簇仓读回不一致即红。③单跑 `EXIT=0`。 | `tests 1 / pass 1 / fail 0` |
| 882 | PASS | ①真实出面：`tests/unit/b12/882-multi-page-status-isolation.test.mjs:17-89` 用临时 SQLite、真实下载仓、真实 `downloadStateOf` 与真实 `statusBadge`；`released` 仅提供来源列表夹具，不是被断言的下载状态对象。②反证可红：p0 完成后 p1 继承在途/已下载徽标，或 p1 徽标非 null 即红。③单跑 `EXIT=0`。 | `tests 1 / pass 1 / fail 0` |
| 888 | PASS | ①真实出面：`tests/integration/b12/888-preview-detail-rotates.test.mjs:8-46` 用真实 Chrome 打开真实瀑布流与预览组件，读可见 `preview-image` 的 `style.transform`；`page.route` 只提供 HD 图片字节，不替换旋转组件或角度状态。②反证可红：点击旋转后角度不是 90/180 即红。③单跑 `EXIT=0`。 | `tests 1 / pass 1 / fail 0` |
| 913 | PASS | ①真实出面：`tests/integration/b12/913-cross-image-navigation-preserves-position.test.mjs:8-55` 用真实 Chrome 滚到 600、打开真实预览、切下一张、关闭并读回瀑布流 `scrollY`；HD 路由只提供图片字节。②反证可红：详情索引不变或关闭后 `scrollY != 600` 即红。③单跑 `EXIT=0`。 | `tests 1 / pass 1 / fail 0` |
| 919 | PASS | ①真实出面：`tests/unit/b12/919-error-keeps-current-content.test.mjs:14-65` 向真实 SQLite 写 3 张已发布卡，经真实 `createWaterfallDomain` 建冻结快照并读回。②反证可红：失配 `seekPage` 不清空旧 items、或成功刷新不推进 version 即红。③单跑 `EXIT=0`。 | `tests 1 / pass 1 / fail 0` |

## 3. FAIL 详情
- **878 · Q1 不成立。** 位置：`tests/unit/b12/878-login-fault-vs-network.test.mjs:12-14`（手写 response 对象）与 `:24-28`（手写 `state()`）。
- 复现：`node --test --test-concurrency=1 --test-reporter=tap tests/unit/b12/878-login-fault-vs-network.test.mjs`；实际 `EXIT=0`、`tests 2 / pass 2 / fail 0`。
- 与本次加固的关联：本次加固确实补了 `requires_login`、`http_403`、`connection` 三路标签和“不得立主待办”的断言，但仍沿用纯单元的手填响应对象；没有把登录/403/网络故障接到真实 HTTP 响应或真实账号健康消费链上。故 Q2/Q3 成立，Q1 不成立，按派单三问缺一即 FAIL。

## 4. 结论
- 9 行中 8 行通过，1 行阻断；其余 8 行未发现弱断言、桩件替换被断言对象或单跑失败。
- 21 份守卫汇总 `tests 23 / pass 23 / fail 0`，说明 FAIL 是证据出面不足，不是用例运行失败。
- 本轮未改产品源码；9 份用例均在 B12 测试目录，未发现新增 `extends`、未登记模块级可变状态或仅供测试的公开面。

closed=8/9 FAIL=1
