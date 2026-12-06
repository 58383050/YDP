# CLOSING-22 整改 r3

B02 · seq 1098 · F-08、F-07。F-07 对照 GM-065「已移除的画师后来重新添加时，作为新收录画师重新建立相关历史和状态。」

## 红态与绿态

- 红态执行 `node --test --test-concurrency=1 --test-name-pattern 'F-07|F-08' tests/integration/identity/1098-startup-source-discovery.test.mjs`，退出 1，4 项中 1 通过、3 失败。F-07 有移除事件的回归通过，无移除事件的存量库得到 `pending_identity`，预期 `confirmed`。F-08 同平台与跨平台反例均得到 `confirmed`，预期 `pending_identity`。
- 绿态执行 `node --test --test-concurrency=1 tests/integration/identity/1098-startup-source-discovery.test.mjs`，退出 0，14 通过、0 失败。包含 F-03 当前画师人工解绑保护、F-06 匹配的待确认候选升级、F-07 两种库及 F-08 两种冲突。
- 用 `node --input-type=module -` 在 SQLite 内存库对身份仓储的 `hasBindingRemoval` 断言旧格式事件分别无边界、早于边界、晚于边界，退出 0，输出 `legacy event attribution: no boundary=false; before removal=false; after removal=true`。

## 1098 实现与验收位置

| 发现 | 实现 | 可运行证据 |
| --- | --- | --- |
| F-08 | `src/server/identity/startup-discovery.js` 的 `reconcile` 同时核对本次强证据的唯一账号与每条已有候选的状态和平台账号键。 | `tests/integration/identity/1098-startup-source-discovery.test.mjs` 中 F-08 两个用例走真实图库扫描和回环站点。验证冲突候选仍待确认、画师保持 `pending_identity`、账号列表为空且抓取范围为空。 |
| F-07 | `src/server/identity/identity-events.js` 的 `hasBindingRemoval` 按当前存续期读取解绑审计。已写入的移除事件提供事件序号下界。新解绑在同一条审计事件中标识存续期归属，后续移除使该解绑记录失效。 | 同一测试文件中 F-07 两个用例均走绑定路由、解绑路由、扫描移除和 ID 重用。存量用例在临时库中保留旧格式解绑行并去掉移除事件。两种库均验证新画师绑定 P/888 并入抓取，随后的人工解绑使当前画师撤出抓取并保持待确认。 |

**[选择]** 存量 `artist` 行没有创建时间。无移除事件的旧式解绑记录只携带可重用的画师 ID，无法确定其归属。本轮仅在存在存续期证据时将解绑判给当前画师。把所有未标记的旧事件视为当前解绑会复现 F-07。由文件时间或平台名称推断会把不同业务事实当作建档记录。SQLite 表结构与历史事件原值均保持，存续期关联随新解绑记录写入。

## 门禁

- `node --test --test-concurrency=1` 退出 0，2,708 项中 2,707 通过、0 失败、1 跳过，`duration_ms=621843.6958`。跳过的是 r5 B1 监听失败夹具，候选端口均被外部占用。
- 通过 `rg --files tests/integration/identity tests/integration/library` 枚举两目录下的测试文件并传给 `node --test --test-concurrency=1`，退出 0，158 通过、0 失败。
- 全仓指定代码后缀超 20,000 B 的文件数 `CODE_COUNT=0`。
- 四条校验器末行为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B02`、`PASS ZERO-READER keys=1987`。
- 需求包检查 `PASS_PACKAGE_CHECKS_ONLY`，102 文件。
- 临时目录归属快照输出 `SNAPSHOT modules=481 seq=274/1 missing=0 state=28`。

## 最高要求第 2—5 项自证

| 项 | F-08 | F-07 |
| --- | --- | --- |
| 2 模块化 | 自动确认门留在启动发现的现有事务内，经身份仓储接口读取候选与账号。候选键比较使用纯函数。 | 事件追加、查询与存续期归属由事件模块负责，身份仓储组合，发现域读取现有的 `hasBindingRemoval` 接口。 |
| 3 禁止补丁套补丁 | `autoAssociate` 继续是绑定入口。冲突与一致性在原确认门中判定。 | 解绑仍由既有解绑事务写入一条 `binding_removed`。事件读取集中在同一查询。 |
| 4 禁止给不存在的东西加判定、校验 | 候选状态和账号键来自当前画师已有记录。校验结果直接控制自动确认。 | 动作来自实际解绑路由和图库移除。存续期判定由启动发现入口消费。 |
| 5 必须留下良好的修改空间 | 候选匹配、去重和结清复用同一个键函数。 | 事件种类和存续期编码集中于事件模块，写入与查询复用同一编码函数。 |

本轮采用函数组合，无新增继承和模块级可变状态。执行产物待独立审核。
