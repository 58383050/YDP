# CLOSING-22 整改 r2

B02 · seq 1098 · F-06、F-07

## 红态

`node --test --test-concurrency=1 --test-name-pattern 'F-06|F-07' tests/integration/identity/1098-startup-source-discovery.test.mjs` 退出 1，2 tests / 0 pass / 2 fail。两条均在最终确认断言得到 `actual: 'pending_identity'`、`expected: 'confirmed'`。F-06 的早期候选与退避断言通过。F-07 的旧画师已删除、ID 确实重用和旧解绑事件保留断言通过。

## 实现与绿态

| 项目 | 实现位置 | 定向回归 |
| --- | --- | --- |
| F-06 | `src/server/identity/startup-discovery.js:44` 用候选状态区分待处理与人工决策。满足单一强证据时走现有自动绑定，匹配的待处理候选在同一事务内变为已确认。 | `tests/integration/identity/1098-startup-source-discovery.test.mjs:312` 验证作品 61 只请求一次，作品 62 从 503 恢复，最终 P/777 自动绑定并纳入抓取范围，待确认列表清空。 |
| F-07 | `src/server/identity/repository.js:275` 在画师清理事务中写入移除事件。 `:417` 用事件 ID 界定生效的解绑记录。 | `tests/integration/identity/1098-startup-source-discovery.test.mjs:337` 经真实扫描删除旧画师并重用 ID，核对旧解绑事件仍完整可查，新画师 P/888 自动绑定。新画师随后解绑并重查，仍待识别且移出抓取范围。 |

[选择] F-07 使用同一事件表的顺序界定画师存续期。备选为在清理时删除旧解绑事件，采用事件边界可保留原始审计载荷，也无需改表或回填。早于本修复且已经发生 ID 重用的库，若缺少当时的画师移除事件，原记录仅含数值 ID，无法重建该次边界。

红态原命令重跑退出 0，2 tests / 2 pass / 0 fail。对启动发现、身份绑定和图库移除三个集成文件执行 `node --test --test-concurrency=1`，30 tests / 30 pass / 0 fail。

## 门禁

- `node --test --test-concurrency=1` 退出 0，2705 tests / 2704 pass / 0 fail / 1 skipped，`duration_ms=612046.2769`。跳过的是 r5 B1 监听失败夹具，候选端口均被外部占用。全量日志中 F-03、F-06、F-07 均通过。
- 串测期间及结束后，`src/`、`tests/` 均为 1577 个文件，排序后的「相对路径 + 文件 SHA-256」清单指纹均为 `22f59d98e2cbf86fe5d5d48af7a1cd1422aa7b8a01feca9cc21dc9c339bfb27e`。
- 规定代码后缀按字节检查，`CODE_COUNT=0`，`repository.js` 为 19908 B，新增回归所在文件为 19063 B。
- 五项离线检查输出 `PASS_PACKAGE_CHECKS_ONLY`、`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B02`、`PASS ZERO-READER keys=1986`。
- `node tools/export-contract.mjs --seqs 1098 --out <临时目录>/contract.json` 输出 `SNAPSHOT modules=480 seq=274/1 missing=0 state=28`。
- `git -c core.whitespace=cr-at-eol diff --check -- src tests` 退出 0。

## 最高要求第 2—5 项自证

| 项目 | 2 模块化 | 3 权威实现 | 4 实际读点与判定 | 5 修改空间 |
| --- | --- | --- | --- | --- |
| F-06 | `startup-discovery.js` 负责取证后的确认决策，候选只读查询归入既有 `candidate-reads.js`，保留身份仓储的调用接口。 | 自动绑定走 `autoAssociate`，候选状态写入走 `setCandidateStatus`，两者共用现有事务。 | 候选状态用于区分人工处理，候选行 ID 用于结清匹配的待处理项。候选防重继续使用同一批已登记候选。 | 取证与自动确认共用同一证据集合，候选列读取集中在候选读模块。 |
| F-07 | 画师移除与身份审计的写入由身份仓储管理，发现域通过现有 `hasBindingRemoval` 读取结果。 | 画师移除仍走 `clearForArtist`，解绑仍写入同一 `binding_removed` 记录。 | 清理事务产生的事件 ID 由真实自动确认入口读取。 | 解绑事件格式和读取范围都封装在身份仓储，沿用既有事件主键顺序。 |

两项均未新增继承或模块级可变状态。Git HEAD 为 `4967394509cd78ddbaed279062ec895e0530ac03`。
