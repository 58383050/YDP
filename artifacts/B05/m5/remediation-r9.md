# B05M5 方案整改 r9（F06／F08／F07）

- 靶子：一审增量 r10 `FAIL/3`（`artifacts/B05/review-m5/B05M5-part01-first-r10.md`），三条残留 F06／F08／F07。
- 修订前：`311850 B / 947 行 / acad318d235fa4054bf2869b2e2f09eb11daec69788984eb1bd3d8d1dd8ffe79`。
- 修订后：`313149 B / 949 行 / 6a2b7bfc02470a84fae3fa0fae4e6783ddba4105932924f4b7c48b66e694fc31`。
- 末行自报（正文口径，去末行及其前导 `CRLF`）：`bytes=313031 lines=947 sha256=ed321ce8bfee9e506abc52c8f9ec85280818003a18265352a3c6963237b4712c`。
- 说明：原末行自报 `bytes=311732 lines=945 sha256=f053ff2a…` 是 r8 遗留的过期自报，与本轮三处改动无关；本轮已按实际正文重算并同步。

## 1 F06 · 进度触发条件改挂 live 投影

### 病根行（r9 前）

- `:285`：`簇集合与落账前不同才发一次 similarity-group`。
- `:290`：`buildClusters→整体替换本轮 similarity_cluster→簇集合变化即发 similarity-group`。
- 同源使用点：`:571` `簇集合变化时发 similarity-group`、`:877` 断言 `簇集合变化发 similarity-group`、`:880` `每簇演进落账即发 group 信号`、`:881` `每簇演进落账恰发一条 similarity-group`、`:885` `簇集合变化时发 similarity-group` 与 `group 按真实簇事件发出`。

### 权威行（现行）

- `:284—:286`：唯一触发口径＝`live 投影集合相对上一次已发投影是否变化`；本次读同一 `SIM/REPO:listLiveClusters({roundId})`，与该轮上一次已发 `similarity-group` 的 live 投影签名比较（首次基线＝`similarity-started` 的零投影）；投影签名只是通知去重的派生比较值，不落库、不写 017、不参与完成/发布判定；物化簇只负责持久化，不参与触发。
- `:288`：`clusterCount` 与事件进度同源＝`listLiveClusters` 当前集合；不读物化簇、不累加事件计数（F-12）。
- `:290—:292`：零 pending 也先投影；`buildClusters` 只做物化持久化，live 投影按同一 `listLiveClusters` 重算，变化才发 `similarity-group`。

### 全部使用点（现行行号）

| 行 | 角色 | 现行口径 |
|---|---|---|
| `:288` | 进度值 | `clusterCount` 唯一来源＝`listLiveClusters` 当前集合 |
| `:518` | SSE 载荷 | `clusterCount` 同源 `listLiveClusters`；物化簇不参与进度口径 |
| `:573` | §2.4⑤ 通知 | `live 投影相对上一次已发投影变化时发 similarity-group` |
| `:679` | A01 消费 | 条目读 `listLiveClusters`；`similarity-group` 只作触发 |
| `:879` | 684-投影断言 | `materialized=1 live=2 groupEvents=1 a01=2` |
| `:882` | 684 逐组更新 | `每次 live 投影相对上一次已发投影变化即发 group 信号` |
| `:883` | 684-01 逐组事件 | `每次 live 投影相对上一次已发投影变化恰发一条 similarity-group` |
| `:887` | 688 终局重排 | `group 按 live 投影相对上一次已发投影变化发出`；F16-03 分支同口径 |

### 可跑断言

```text
$ node artifacts/B05/m5/r9-assertions.mjs
F06 materialized=1 live=2 groupEvents=1 a01=2
```

对应产品用例：`tests/integration/similarity/round.test.js::'684 运行中组数非零'`，期望 `materialized=1 live=2 groupEvents=1 a01=2`（物化 1 个、live 2 个、事件恰 1 次、A01 读到 O/N 两成员）。

### 五项表态

- 功能完整：触发条件、进度值、SSE 载荷、A01 消费与 684/688 断言已全部改为 live 投影口径；断言实得值见上。
- 模块化：未新增业务状态持有者，未新增第二写方；投影签名是通知去重派生值，不落库、不参与完成/发布判定。
- 禁止补丁套补丁：触发只保留 `:284—:286` 一处权威，物化只负责持久化；旧「簇集合变化」措辞已全部清除。
- 禁止加无谓判定：未保留兼容分支；`listLiveClusters` 是唯一进度读面。
- 修改空间：触发口径、进度值、事件载荷、A01 消费与两条断言均已列行，一处改动只牵动同一事实。

## 2 F08 · 恢复入口与推导表共用同一资格函数

### 病根行（r9 前）

- `:733`：`持久分支＝§2.4.1-b 推导账——只有 R1 任务全 done→资格真`。
- 该句把恢复入口限定在 R1，排除 §2.4.1-b 的 (d)，与同组在推导表可用 (d) 发布形成相反结果。

### 权威行（现行）

- `:568`：`partialReleaseEligible({ roundId, artistId, failureSite? }) -> boolean` 为 gates 内唯一判定，四入口共用；例外资格完整析取＝`(a)∨(c)∨(d)`；`(d)`＝关联重扫扫描已取尽、待发布集合有成功回执，且未完成集合逐件必要页对均终态、其中至少一对在判定时点现态仍为确定性失败。
- `:566`：入口 4 逐组调用同一 `partialReleaseEligible({ roundId, artistId })`，不传 `failureSite`，持久分支＝`(a)∨(d)`。
- `:617—:623`：§2.4.1-b 推导账 R1（a）与 R7（d）并列；`:618` R2 明确为观察行、不参与资格。
- `:625`：恢复对每组调用同一 `partialReleaseEligible`，R7 的扫描取尽事实在恢复时同样成立。

### 全部使用点（现行行号）

| 行 | 角色 | 现行口径 |
|---|---|---|
| `:566` | 入口 4 | 持久分支 `(a)∨(d)`，恢复不传 `failureSite`，(c) 恒假 |
| `:568` | 唯一资格函数 | 完整析取 `(a)∨(c)∨(d)` |
| `:617` | R1 | `(a)` 任务全 done |
| `:618` | R2 | 部分发布事实不参与资格（F17-02） |
| `:623` | R7 | `(d)` 扫描取尽＋成功回执＋逐件必要页对终态 |
| `:625` | 恢复说明 | 恢复同样可用 R7 的 `(d)` |
| `:735` | 恢复入口实现说明 | 删除「只认 R1」，改为引用 `:568` 的 `(a)∨(d)`；R2 仍不参与资格 |
| `:874` | F08 断言 | `recovery_d=true／derivation_d=true／same=true` |

### 可跑断言

```text
$ node artifacts/B05/m5/r9-assertions.mjs
F08 recovery_d=true derivation_d=true same=true
```

对应产品用例：`tests/integration/similarity/round.test.js::'683 恢复资格同一函数'`，同一 `(roundId,artistId)` 组构造 `(a)=false／(d)=true` 的持久事实，入口 4 与 §2.4.1-b 同调 `partialReleaseEligible`，两者均判 true。

### 五项表态

- 功能完整：恢复入口已与推导表共用同一函数、同一组证据；`(d)` 的逐件确定性失败现态随 `:568` 一并传入。
- 模块化：未新增第二资格函数；R2 仍不参与资格，未连带删除。
- 禁止补丁套补丁：同一恢复规则只剩 `:568` 一处定义，`:735` 只引用，不另立「只认 R1」分支。
- 禁止加无谓判定：删除旧限定句，不保留兼容分支；恢复仍不传 `failureSite`，(c) 恒假是同一函数的输入事实。
- 修改空间：R1／R2／R7、入口 4、恢复说明与断言均已列行，一事实一处。

## 3 F07 · 游标写方唯一为 similarity-session.js

### 病根行（r9 前）

- `:665`：`writeSimilarityCursor(...) // 只增不减；写方只有 WaterfallPage`。
- 该句与 `:690`（页面不持游标）、`:701`／`:705`／`:707`（会话持游标、由 similarity-session.js 写）直接冲突。

### 权威行（现行）

- `:703`：`similarity-session.js` 会话状态含每画师 `completedSeq` 游标；`flush 串行推进游标`。
- `:707`：`similarity-model.js` 只提供 localStorage 游标的纯读写与画师范围判定；不持游标、不持 flush 链；写方＝`similarity-session.js`。
- `:692`：`WaterfallPage.vue` 卸载只退 applied，不持游标、不去重、不停会话。
- `:709`：除 §3 登记表外，M5 不新增模块级可变状态；一次性消费身份由 `similarity-session.js` 的 completedSeq 游标承担。

### 全部使用点（现行行号）

| 行 | 角色 | 现行口径 |
|---|---|---|
| `:667` | 写函数注释 | 写方只有 `similarity-session.js`；`similarity-model.js` 仅纯读写、不持写权 |
| `:692` | WaterfallPage 职责 | 不持游标、不去重、不停会话 |
| `:703` | 会话状态持有者 | `similarity-session.js` 持每画师 completedSeq 游标并推进 |
| `:707` | 纯函数模块 | 只读写，不持游标；写方＝`similarity-session.js` |
| `:709` | 状态登记总结 | 无新增模块级可变状态；游标由 session 承担 |
| `:882` | F07 断言 | `mounted=false、cursorAdvanced=1、replay=0` |

### 可跑断言

```text
$ node artifacts/B05/m5/r9-assertions.mjs
F07 mounted=false cursorAdvanced=1 replay=0
```

对应产品用例：`tests/integration/similarity/round.test.js::'684 离页完成提示'`（F07），WaterfallPage 卸载后 session 仍消费完成事件，游标推进，重新进入不重放。

### 五项表态

- 功能完整：写方改为 `similarity-session.js`；页面只订阅 applied，离页不中断消费；断言实得值见上。
- 模块化：未新增状态、未新增第二写方；`similarity-model.js` 保持纯读写，不持写权。
- 禁止补丁套补丁：游标写方只剩 `:667`／`:703`／`:707` 同一口径，旧「只有 WaterfallPage」句已删除。
- 禁止加无谓判定：未保留页面写游标的兼容分支；页面职责仍是只订阅 applied。
- 修改空间：写函数、页面、会话、纯函数模块、状态登记与 F07 断言均已列行。

## 4 逆替换复算

复算输入：`artifacts/B05/m5/r9-before.md`（r9 前原件，`311850 B / acad318d…`）。复算脚本把本轮全部替换逐条反向还原，要求逐字节等于原件。

```text
$ node artifacts/B05/m5/r9-apply.mjs
R9_APPLY edits=7 applied=0 already=7 before=6a2b7bfc02470a84fae3fa0fae4e6783ddba4105932924f4b7c48b66e694fc31 after=6a2b7bfc02470a84fae3fa0fae4e6783ddba4105932924f4b7c48b66e694fc31 bytes=313149

$ node artifacts/B05/m5/r9-reverse.mjs
R9_REVERSE match=true reconstructed=acad318d235fa4054bf2869b2e2f09eb11daec69788984eb1bd3d8d1dd8ffe79 before=acad318d235fa4054bf2869b2e2f09eb11daec69788984eb1bd3d8d1dd8ffe79
```

`R9_APPLY` 幂等复跑显示 `applied=0 already=7`，说明 7 条超长行子串已全部落位；全文逆替换由 `R9_REVERSE` 证明，最终全文件 SHA 以文首 `6a2b7bfc…` 为准。

复核输出：

```text
$ node --check artifacts/B05/m5/r9-assertions.mjs
$ node --check artifacts/B05/m5/r9-apply.mjs
$ node --check artifacts/B05/m5/r9-reverse.mjs
# 三件均 exit 0（无输出）

LAST_OK=true
ACTUAL=M5_PLAN: PASS-READY bytes=313031 lines=947 sha256=ed321ce8bfee9e506abc52c8f9ec85280818003a18265352a3c6963237b4712c
EXPECT=M5_PLAN: PASS-READY bytes=313031 lines=947 sha256=ed321ce8bfee9e506abc52c8f9ec85280818003a18265352a3c6963237b4712c

BAD_TOTAL=0
```

`BAD_TOTAL=0` 的检索词：`簇集合变化`、`簇集合与`、`落账前不同`、`每簇演进落账`、`写方只有 WaterfallPage`、`只有 R1 任务全 done`。

结构 gate（本轮未改代码，仍复核）：

```text
$ node tools/verify-batch-plan.mjs
PASS V1–V7
$ node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
$ node tools/verify-batch-table.mjs B05
PASS BATCH-TABLE B05
$ node tools/verify-readers.mjs
PASS ZERO-READER keys=971

# 代码扩展名体积扫描（.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html）
CODE_COUNT=0
```

说明：不过滤扩展名的目录扫描会命中 2 个既有数据 JSON（`src/server/pinyin-table.json`、`src/server/tag-cn.json`），非代码扩展、不在 `pre-commit` 的 20 KB 钩子范围，本轮未触碰。

## 5 五项表态（总结）

1. **功能完整**：三条各有可跑输出——`F06 materialized=1 live=2 groupEvents=1 a01=2`、`F08 recovery_d=true derivation_d=true same=true`、`F07 mounted=false cursorAdvanced=1 replay=0`；对应产品用例名已写在各条。
2. **模块化**：不新增业务状态、不新增第二写方；`partialReleaseEligible` 仍是唯一资格函数，游标仍由 `similarity-session.js` 唯一写，`similarity-model.js` 保持纯函数；`WaterfallPage` 不持游标。
3. **禁止补丁套补丁**：触发口径、恢复资格、游标写方各只剩一处权威；物化只负责持久化；旧「簇集合变化／只认 R1／只有 WaterfallPage」句已删除，无覆写、无旁路、无兼容层。
4. **禁止给不存在的东西加判定**：未保留旧分支，未新增无调用方的公开面；恢复仍不传 `failureSite`，`(c)` 恒假是同一函数的输入事实，不是第二判据。
5. **修改空间**：F06／F08／F07 的全部使用点均按行列出；同一事实只在一处定义，其余为引用；逆替换复算证明清单外正文逐字未变。

B05M5_REMEDIATION: DONE
