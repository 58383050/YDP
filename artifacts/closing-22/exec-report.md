# CLOSING-22 执行报告

B02 / seq 1098，用户裁定 A。施工取证。

## 交付对照

| 实施要求 | 实现位置 | 可运行证据 |
| --- | --- | --- |
| 扫描成功后独立后台发现，涵盖已有和新目录 | `src/server/main.js:403`、`src/server/identity/startup-discovery.js:60` | `1098 startup discovers existing and new folders; verified work binds and wakes historical crawl`、`1098 production startup discovers the Pixiv author of a new library folder` |
| 从在盘文件取作品号，按站点作品去重，查询经端口池；挑战和失败保留待识别再重试 | `src/server/library/naming.js:87`、`src/server/identity/startup-discovery.js:7`、`src/server/wiring/startup-identity.js:14` | `1098 P pages share one work request; Y uses the matching post only and retains alias ambiguity`、`1098 Cloudflare challenge and server failure keep identity pending until a delayed retry succeeds` |
| 强证据自动确认，弱证据进入现有候选及通知，人工绑定保护 | `src/server/identity/startup-discovery.js:24`、`src/server/identity/binding.js:101`、`src/server/identity/binding.js:207` | `1098 disputed authors stay candidates; manual confirmation enrolls once and existing manual ownership survives`，真实启动夹具验证 P 自动绑定与历史补捞完成 |
| 启动轮登记后，晚到的启动发现绑定沿用现有调度器入队并实际执行 | `src/server/crawl/startup.js:10`、`src/server/crawl/rounds.js:33`、`src/server/crawl/engine.js:228` | 已结算轮后的两个来源绑定分别生成一个 `full_history` 任务，真实执行器完成两项，重复触发后仍为两项 |
| 无有效作品号保持待识别 | `src/server/library/naming.js:87`、`src/server/identity/startup-discovery.js:7` | 夹具中的普通文件名及零号都未触发站点查找，画师保持 `pending_identity` |

本批用例在 `tests/integration/identity/1098-startup-source-discovery.test.mjs` 和 `tests/integration/crawl/1098-catalog-start.test.mjs:203`。

## 施工选择

- [选择] 每站最多取两条不同作品，沿用启动改名的取样上限。取一条更快，但无法发现同站第二条作品作者冲突。强证据要求本次采样均通过核对并只指向一个账号。结果跨站、多账号、多标签、作品被多个目录登记或存在人工处理记录时保守进入候选。
- [选择] 仅用户裁定 A 所产生的绑定在启动登记后唤醒本轮调度。已开始结算的轮次保留原快照，晚到任务由同一进程的后继增量轮执行。把迟到任务写回已结算轮会改变结算口径，并受批次标识唯一约束限制。
- [选择] 台阶退避从 30 秒、120 秒起步，封顶 30 分钟。来源给出更长 `Retry-After` 时使用其等待值。Cloudflare、来源限流及无合格端口期间暂停该源查询，其他源仍可推进。可恢复项留待本次进程重试，重启后由仍在库内的待识别状态重新枚举。启动查证需要已登记并合格的端口，P 请求使用对应的授权账号。

## 只读干跑

`node artifacts/closing-22/dry-run.mjs`

```text
{"pending":916,"matched":881,"unmatched":35,"D":20,"P":816,"Y":331}
```

使用 SQLite 只读连接和同一解析器，统计有 `present=1` 有效作品号的画师。881/916（96.18%）至少覆盖一个来源。下表以 916 位待识别画师为分母，来源可重叠。

| 来源 | 人数 | 占比 |
| --- | ---: | ---: |
| D | 20 | 2.18% |
| P | 816 | 89.08% |
| Y | 331 | 36.14% |

干跑只打印计数，未访问网络或写库。在线行为使用隔离夹具验证。

## 验证

- 红态 `node --test tests/integration/identity/1098-startup-source-discovery.test.mjs`，新增启动发现入口缺失，`ERR_MODULE_NOT_FOUND`。生产启动用例进一步复现已获资格的 P 端口在历史补捞重验期间暂不可用，首次任务未完成，修复后查到 `backfill_completed` 与 `full_history/done`。
- `node --test tests/unit/account-health/dependency-direction.test.js tests/integration/platform/danbooru-fetch-post.test.mjs tests/integration/identity/1098-startup-source-discovery.test.mjs` → 13 pass / 0 fail。
- `node --test --test-name-pattern='1098 production startup' tests/integration/crawl/1098-catalog-start.test.mjs` → 1 pass / 0 fail。
- 启动发现、生产目录抓取、D 适配器定向串测 12 pass / 0 fail。端口调度守卫 6 pass / 0 fail。
- 最终候选 `node --test --test-concurrency=1` → 2,698 tests / 2,697 pass / 0 fail / 1 skipped，退出码 0。现有端口监听夹具因环境条件跳过，新加的五个用例均通过。详见 `artifacts/closing-22/full-test-final.log:2770`。
- 代码后缀体积门禁 `CODE_COUNT=0`，最大 19,926 B，`src/server/main.js` 为 19,908 B。
- 包校验 `PASS_PACKAGE_CHECKS_ONLY`，四校验器末行分别为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B02`、`PASS ZERO-READER keys=1982`。
- `node tools/export-contract.mjs --seqs 1098 --out artifacts/closing-22/contract-snapshot.json` → `modules=480 seq=274/1 missing=0 state=28`。
- 本批接到既有服务器身份变更通知与确认接口，前端源文件和 `dist/web` 无改动。

## 最高要求第 2—5 项自证

2. 模块化。启动接线经身份、图库与端口池的导出接口取证，身份判定交给身份域，抓取执行交给现有调度循环。抓取范围的 SQL 按既有表职责移入 `src/server/identity/fetch-scope.js`，原仓储按组合提供同一组接口。无新增继承或模块级可变状态。请求缓存、重试及本进程登记状态分别在作业或调度实例内。
3. 禁止补丁套补丁。作品作者解析在现有适配器及 `resolveIdentifyInput`，绑定入库和候选确认均在 `binding.js`，抓取任务经 `scheduler.ensureTask`，沿用账号历史补捞及身份通知。
4. 禁止给不存在的东西加判定、校验。作品号校验针对现有文件名和实际站点响应。无可解析作品的目录跳过查询，实验中的零号、错误作品和多标签分支均从真实调用路径触发。
5. 必须留下良好的修改空间。取样、严格证据、端口退避和抓取登记各有单一归属。证据标记在绑定域有单一表示，HTTP 日期及秒数沿用共用的 `Retry-After` 解析。
