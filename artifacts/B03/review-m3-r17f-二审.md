SECOND_REVIEW_FAIL

# B03 / M3 r17f 二审报告

结论：**1 项阻断，4 项本轮非阻断；上轮 SR-M3-R17E-B01 已关闭。**

候选与镜像三向核验全部一致，r17g／r17g-b 的 10 处同步无外溢，历史指定删除项未回退。但全文审核发现 SSE 发布器仍校验由当前调用方固定保证的事件类型，违反最高要求第 4 项，五项不能同时成立。

## 1. 审核身份与边界

- 身份：本会话独立只读二审，按用户指定的 `gpt-6.1-sol / reasoning ultra` 席位任务执行。
- 本会话未参与作者或一审工作，未调用其会话，未委派子 Agent。
- 未写入、修改或删除任何文件；未构建产品、创建测试数据库或生成浏览器报告。
- 未读取禁止使用的旧工程、旧补丁链及 `pre-redo-2026-11-03`。
- 审核对象为 **B03 内 M3 账号健康候选全文及其 35 文件集合**。本报告不宣布 B03 全部 196 条规则完成。
- 会话 ID 由主控从宿主记录，本报告不编造 ID。

用户给出的仓库顶层 `02_现行规则原件_已修正/` 等目录不存在。本席实际读取工程入口登记的原件位置：

`D:/program files/tools/codeg-YDP/_intake/extracted/R275_D018/`

其下的 `02`、`06`、`09` 作为规则及裁决来源；未以审核报告替代原件。

## 2. 冻结对象及哈希

以下 SHA256 均由本席读取原始字节计算。

| 对象 | 字节 | SHA256 |
|---|---:|---|
| 候选 `artifacts/B03/candidates/m03-plan.9379d0fc.md` | 356687 | `9379d0fcc745ff46ce55fb97a493b33eb19f5d528541d9c40b1270cb1488a5d6` |
| 一审 `artifacts/B03/review-m3-r17f-一审.md` | 11680 | `343e2fdb8e9beb3399ef33a67ec63de470fc5e88fd8ea8221886a0a07b997b13` |
| 上轮二审 `artifacts/B03/review-m3-r17e-二审.md` | 111272 | `2f5a715dac30e9e74c05c49e73f23e89a7aeae2f975fd36da155db851015d49b` |
| 执行报告 `D:/tmp/b03r7-exec-k1/r17-report.md` | 71959 | `a2ec55375c5dae3c9c20e50e4f749b478c704d2fb6e6a74c9dde75066f53c9c1` |
| `artifacts/B03/fill.json` | 194675 | `3163fae67c223cbb75c36704b166335d88be2fa49d3e74327e6c9676505719db` |
| `artifacts/B03/construction-plan.md` | 59964 | `f3410b02801a60cc96cbd4d03882caaa989c99d0c004f51164cd638138d728dd` |

镜像旧候选只用于本轮差异核验：

| 候选 | 字节 | SHA256 |
|---|---:|---|
| r17e `m03-plan.c74bc0d7.md` | 356065 | `c74bc0d777906a6fea2693315c2ed5ae8fbf1cf3940fb56f7a12c1dd7353000b` |
| r17g `m03-plan.8bb6bdfa.md` | 356168 | `8bb6bdfac4cad58b7e460a41e4de6ba89d53544b49db721464f57614ef073c62` |
| 最终 `m03-plan.9379d0fc.md` | 356687 | `9379d0fcc745ff46ce55fb97a493b33eb19f5d528541d9c40b1270cb1488a5d6` |

仓库候选与镜像最终候选逐字节相等。

## 3. 全量三向核验

### 3.1 方法

独立读取候选全文，解析 §3 的 35 行清单；按 §4 围栏边界提取全部 35 块内容，保留文件末尾 LF。逐文件比较：

1. §3 字节数、SHA256；
2. §4 提取内容的字节数、SHA256；
3. `D:/tmp/b03r7-exec-k1/` 对应文件原始字节。

结果：**35/35 三向相等；缺失 0，额外 0，差异 0；总计 195719 B。** 一审 U-1 已补足。

### 3.2 文件清单

下表字节与哈希同时适用于 §3、§4 和镜像文件。

| 文件 | 字节 | SHA256 |
|---|---:|---|
| `src/server/account-health/faults.js` | 4480 | `2c6d4e3a3b9d9dfcc5c83306731d12c80b420da6a665efb8ed3098ed8628bd30` |
| `src/server/account-health/human-actions.js` | 5678 | `87d728e37886d927548e69575950a8406efac6f2f859367c8a02e91733c44b14` |
| `src/server/account-health/probe-plan.js` | 4752 | `c14b2f4b50c062af2394cf00ccb1a80814760b05259e8dfba0231896e51aafb6` |
| `src/server/account-health/probe-runner.js` | 6665 | `2e7d6e9a29549a5b4e5939e4c23120fb7a68d5f2e1091b5e0c2ba6a7e21d7d17` |
| `src/server/account-health/probe-verdict.js` | 2982 | `1faacf50feec40aaaa9816339cae82b3755d8de1aa812b3e88fbcf0e4fcf6527` |
| `src/server/account-health/repository.js` | 6658 | `15eda3ebc24d977a9df1f6393818526058dd52289d4d474a754dd745174b2ed4` |
| `src/server/account-health/routes.js` | 4315 | `3bf1db90fb314e110123ca9fd14aaf99762034d832e8a5e9f9e8d482fb6a4423` |
| `src/server/platform/http-get.js` | 2689 | `e88b208de8005738bc3bf31385f04ba936ce1ea2a09ec8e79b3ec37290318bb7` |
| `src/server/platform/profile.js` | 2796 | `6abf2d35f230ff22a2f4520c6510f45ba775ef97ff3b8f84c43c38ce1fab0bec` |
| `src/server/platform/sessions.js` | 475 | `11dbd53897531885ac199cc304b1be38d5cd24320efd7b02ac960686421c5dc4` |
| `src/server/artist-panel/stream.js` | 1803 | `9d8c6cd43a9be19c13f19b0cc9d666df7ce5f7442482880ef16433c569bd7ea5` |
| `src/server/http.js` | 4153 | `71b676c685d4d6e36aa1b5589a02bf7333b4dda8b13e3bc07565fb2968d44cf8` |
| `src/server/db/migrations/006_account_health_columns.sql` | 2347 | `0190b2fa521bd7c9aeef617503402df0f01d55b4032428689704a12878dcdcb3` |
| `src/server/main.js` | 2508 | `f7841a7e508970c4786018585ef98f11ebcf78734083817dd45c112ccdab82b4` |
| `src/server/artist-panel/query.js` | 3622 | `00ec9034d99ee23e8c6f319449c43e41ebc9c06c9d41177dbac9c470e7b4c18f` |
| `src/server/artist-panel/routes.js` | 1504 | `77159984297eab61d2b2f7c6fbe716691c9b6c596292fd0cf4b41cefa83a5fe2` |
| `src/server/config.js` | 1210 | `f146bf1f8e0c2220a9d9a8b2f7bc38ab883506fa7ac5bb70b7d41286da83880c` |
| `src/web/shell/tokens.json` | 755 | `e0ec7276a73b31cf8bfee3e6041a6d73652e06e94e38ef2d89e77a9ef9ea7312` |
| `src/web/artist-panel/SourceButtons.vue` | 10550 | `204d025f0bf4260a84c0e09b9fe3e255f0d3438d6a77386288ee348b86d1bd71` |
| `src/web/App.vue` | 873 | `2b6240a0c684200d21e7e859bbbf4da79cd8046d8a0d8c6a3582bc7d6a14cb4c` |
| `src/web/main.js` | 1305 | `59ed513e9ede360fe8ee84e5e5dfdf0a6c6168c97a8fd01f3b81827a8656ebef` |
| `playwright.config.js` | 997 | `6f882796550ff722cd0aa583a66314d6f694961c92f76dc621d27d6b2aaac7ad` |
| `tests/unit/account-health/probe-plan.test.js` | 6326 | `fa3a3c2b36f1d53c6cf1416f086a43889d85cc20d020f6140d3f6ac5523c6980` |
| `tests/unit/account-health/probe-verdict.test.js` | 10570 | `190fd27ac85e16412be2cd32bdb9b49f78258ad30b2b5781c958e5e05cd8b6d1` |
| `tests/unit/account-health/faults.test.js` | 7943 | `ef6807028e81995b0c7173b64ea4abfc9da5894d8db494135d0b01d34d8db388` |
| `tests/unit/account-health/human-actions.test.js` | 9338 | `87170b7b8fbf4e7c4393639cd603ec442561a3475b39d331663f38e4f2271c69` |
| `tests/unit/account-health/dependency-direction.test.js` | 4742 | `3df0e97b3ee5b19b5fc347c9fa6866f74b5becfa09b49e084b50b1efe033bea5` |
| `tests/unit/platform/egress-whitelist.test.js` | 4156 | `33b60b8be6342cdd6c976521bed52eeb21ce9951fda03d24eb8ccd347e7a8063` |
| `tests/unit/server/config.test.js` | 2482 | `36c7ad2884c3a2592a9346423edfffdb009482490038d4fa399f41d363f146a1` |
| `tests/integration/account-health/_fixture.js` | 6903 | `810de23ce58c1d662a6a22a73338ed4ff00e61c9b24bcb2ed5f830894d21266d` |
| `tests/integration/account-health/runner.test.js` | 20300 | `19171d07c0e6a8651e36c17acad008360972d8d5d2016611c5cc1efc9ba27b9b` |
| `tests/integration/account-health/actions.test.js` | 17287 | `6902c29434b29ae4087dff29394c28c2340afd184ce7f27c55e9276981a6548e` |
| `tests/integration/account-health/sse.test.js` | 3652 | `f2e2985438398f8c0e8635601464efa3d3b83e0c68017e247b511815b6d3c46f` |
| `tests/e2e/account-buttons.spec.js` | 22593 | `cfa9b8b4cb36716078c49335644ec3108bf23e28ae1be975ef6d0c9f4ce93487` |
| `tests/e2e/fixtures/m3-env.js` | 6310 | `58fc13e94192a9bd0c52b4f531830f7500fdc6613bdd4d54c7c3a7b5a757b6b4` |

收尾再次读取候选和 35 文件：候选哈希未变，文件差异仍为 0。

## 4. 原阻断及 10 处同步

### 4.1 SR-M3-R17E-B01：关闭

镜像 `http-get.js:61` 与候选第 1145 行均为：

```js
// 调用前提由上游保证：仅在本文件 fetch 成功、正文读取成功后执行，两参均已是
```

下一行仍保留两参为可解析绝对 URL、解析失败不可达的前置条件说明。

独立比较 r17e 与最终候选的对应完整文件：

- 唯一不同内容行为 **第 61 行**。
- `2696 → 2689 B`，净减 7 B。
- 其余内容逐字一致，行数不变。
- 去除注释及位置元数据后，解析所得 AST 相等。
- 未修改计时器、正文读取、异常分类、`finally` 或 `sameOrigin` 函数体。
- 注释行中的 `:\d` 命中为 0。

故判定为：**恰好收口，无业务外溢。**

### 4.2 r17g／r17g-b：核验通过

本席对旧、中间、最终候选运行 `git diff --no-index`，并在阅读确认两个验证脚本无写操作后执行其逆向还原核验。

| 轮次 | 申报操作 | 独立结果 |
|---|---|---|
| r17g | §3 行 8 字节及哈希、§3 合计、§4 http-get 全块、标题、状态、更替行，共 6 项 | 逆向还原与底本逐字节相等；代码块仅 http-get 改变，另 34 块不变 |
| r17g-b | §3 处置列、§5.6-F、§6.1 第 5 项括注、首部范围行，共 4 项 | 逆向还原与底本逐字节相等；35 块均不变 |

两次净字节变化分别为 `+103 B`、`+519 B`，最终为 356687 B。

§2.3、§6.4、seq 映射及原有 PENDING 未随本轮同步改变。`[选择]` 字面计数仍为 8；该数字包含标题与说明，**不解释为 8 个独立工程取舍**。

## 5. 原件与规则覆盖

本席读取 `02/G_CURRENT_EFFECTIVE_CLEAN.json` 中 seq 144—184 对应的 41 条原件，以及 `02/GM_F01.json` 中 seq 560／GM-239，并逐条对照实现、用例与候选 §5.3。

独立集合核验：

```text
SEQ_ROWS = 42
UNIQUE = 42
MISSING = []
原件记录与 ledger 对应 record 不一致 = []
```

核对结论：

| 范围 | 结论 |
|---|---|
| 144—145 | 单账号故障、人工处置、停用隐藏及恢复链在册；真实主页部分仍按既有登记移交 B02，没有冒充已实现 |
| 146—154 | 正式间隔、固定 30 天单位、不确定阶段保持、7 天复检、补检时间策略及停用锚点均有对应实现和用例 |
| 155—158 | 同账号核验、不可信跳转、合法会话、身份不可确认及畸形身份段保持不确定的处理在册；平台真实细则仍未宣布锁定 |
| 159—171 | 状态版本作废、审计、幂等、持久化成功后生效、滚动 24 小时及专门核验暂停均有对应落点 |
| 172—173 | 同一共享故障状态及暂态不误入人工处理的实现、用例在册 |
| 174—184 | 已锁色值、2px 边框、6px 内侧紫点、双问题保留与悬停真实原因有对应断言；焦点呈现与暗底精确验收仍按原件保留未决 |
| 560 | 检查对象、低频判定与恢复决策在册；实际调度／取消归档接线仍按既有边界归接收方 |

已核对 `06` 两份裁决、D001—D018 的适用范围及 `fill.json` notes[13]。未用本轮审核扩大绑定入口、补造平台证据、修改已 Locked 决定，或把后续侧栏／审核宿主当成当前已存在。

上述结论限于 **M3 可验面和已登记移交边界**，不等于全部平台实证、F13 宿主或 B03 整批验收完成。

## 6. 历史回归核查

| 项目 | 本席结论 |
|---|---|
| B16 | `platformBaseUrl`、`listRecords`、`countEvents` 在镜像 src/tests 全语料无命中 |
| B17 | `unknown_action` 无命中；动作合法性仍由路由边界负责 |
| B18 | 179 用例只验已锁状态边框，未恢复焦点呈现的越权断言 |
| B19 | 定时覆盖正文读取，`finally` 清理保留；正文停滞和中断用例保留 |
| B20 | 人工动作落体结构保留，未恢复领域层第二次合法动作枚举 |
| B21 | `sameOrigin` 无不可达 catch；本轮仅修注释 |
| B22 | `profile.js` 外部输入解析防御保留；已删 token 节点未恢复 |
| B23 | m3-env 不再重导出 `call`；`startServer` 仍为模块私有 |
| B24 | UI 暗色不可达尾部和对应 token 叶子均未恢复 |
| r13 | `fakePlatform.clear`、m3Fixture 五个返回字段仍删除；内部绑定及实际用途保留 |
| r13b | seedAccount.artistId、commitAction.event、deliverResult.audit 的返回副本仍删除 |
| r17／r17e | httpGet.body、deliverResult.faults、health.lastVerdict、event.at/version、counts.shown 均未恢复 |

既往 selected／formerNames／platformNames 保留裁定、TEST_ONLY 字段、hideButton 重复事实、历史夹具行号及选择原文不自足等登记，未因本轮测试通过而宣布解决。

## 7. 阻断问题

### SR-M3-R17F-B01：SSE 对当前调用方已固定保证的事件类型重复校验

**位置**

- 镜像 `src/server/artist-panel/stream.js:10、27`。
- 候选第 **1229、1246** 行。
- 配套测试：`tests/integration/account-health/sse.test.js:61—65`；候选第 **4118—4122** 行。

**当前代码**

```js
const EVENTS = new Set([PANEL_CHANGED, 'review-changed', 'library-changed']);
```

```js
publish(type, detail) {
  if (!EVENTS.has(type)) throw new Error(`unknown_sse_event:${type}`);
  const frame = `event: ${type}\ndata: ${JSON.stringify(detail)}\n\n`;
  for (const res of clients) res.write(frame);
}
```

**独立调用链证据**

镜像 src/tests 共 82 文件。全语料检索并沿注入链核对：

| 调用方 | 事件类型来源 |
|---|---|
| `src/server/main.js:26` | `stream.publish(PANEL_CHANGED, detail)` |
| `tests/integration/account-health/_fixture.js:109` | 同一固定常量 |
| `tests/e2e/fixtures/m3-env.js:45` | 同一固定常量 |
| SSE 正常广播用例 `sse.test.js:23、46、70` | 同一固定常量 |
| 唯一未知值 `sse.test.js:64` | 测试主动构造 `'unknown-event'` |

账号健康域得到的 `publish` 已在组合根绑定事件名，只接收 detail。HTTP、前端及领域输入均不能传入事件类型。

因此，`!EVENTS.has(type)` 的拒绝分支在当前业务调用链上不可达；唯一触发者是专门断言该分支存在的测试。尚无 `review-changed`／`library-changed` 发布方，也不能用其未来接入证明当前校验必要。

**判据及原件关系**

直接违反用户最高要求第 4 项原文：

> 不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。

`02` 中 G-CAND-180／seq 172 要求同一故障共享处理状态及同步更新，并未建立外部任意事件类型输入边界。施工方案 §5.2 规定三种事件名，是所选推送契约；它没有要求增加未知类型运行时拒绝分支，且按项目协议不能代替原件成为通过条件。

本席实际运行全部 4 项 SSE 测试，均通过。这也确认未知类型分支确由专门测试触发；**该测试通过不能豁免最高要求第 4 项**。

**整改要求**

回到既有 `stream.js` 发布职责，去掉此重复校验及其专用集合，清理只用于证明该校验存在的测试和说明。保留现有 SSE 广播、固定事件名接线及真实 socket 行为验证。无需新文件、补偿机制或未来消费者。

本项为全文审核发现的存量阻断，**不是 r17f 注释整改造成的回归**。

## 8. 一审 N-1…N-4 的独立判定

均维持非阻断，本席未整改。

| 二审编号 | 对应一审 | 判定 |
|---|---|---|
| SN-M3-R17F-01 | N-1 | §3 第 298 行“本表为 r17b 当前字节”仍不准确。表内全部实际数值、哈希及代码块已独立核实，未因此绑定错误对象；按文字精度登记 |
| SN-M3-R17F-02 | N-2 | r17f 日志未完整进入 §5.5／§6.3／§6.5，§6.1 仍引用较早字节态。现有日志可读取、结果及本轮代码字节可交叉核实，暂不升级为缺证据阻断 |
| SN-M3-R17F-03 | N-3 | §6.1 第 5 项仍保留“r17b 当前 2696 B”，括注能说明行数沿用。措辞应澄清，但当前定位已实核有效，未升级 |
| SN-M3-R17F-04 | N-4 | 镜像保留 3 份候选；仓库仅 1 份。本次对象由完整路径及 SHA256 明确锁定，旧镜像候选又有“保留未删”记录，不据历史“恒为 1”文字升级阻断 |

## 9. 测试与证据

### 9.1 本席独立执行

| 命令 | 结果 |
|---|---|
| `node tools/verify-batch-plan.mjs` | exit 0；`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | exit 0；`PASS SCHEDULE（55 项 / 1120 条）` |
| `node tools/verify-batch-table.mjs B03` | exit 0；196 行，`PASS BATCH-TABLE B03` |
| `node --test tests/unit/account-health/*.test.js tests/unit/platform/egress-whitelist.test.js` | exit 0；89 passed，0 failed |
| `node --test tests/integration/account-health/sse.test.js` | exit 0；4 passed，0 failed |
| 已读确认只读的 `r17g-verify.cjs`、`r17gb-verify.cjs` | exit 0；两次逆向还原均为 true |

**本席实际运行测试合计 93 项，通过 93，失败 0。**

三项 ledger 校验只证明规则账、归属及对照表结构，不代替功能验收。对照表仍统计“未实现 196”，本席没有修改状态。

### 9.2 既有 r17f 日志

本席读取全部日志并扫描错误标记，核实结论行及哈希：

| 日志 | 字节 | SHA256 | 既有结果 |
|---|---:|---|---|
| `r17f-node.log` | 27071 | `f8064eeda42933bff37c425959d88f84f13c7218403096b8a9c81e84dba418b5` | 277 passed，0 failed |
| `r17f-build.log` | 11114 | `ce9c9ad513fc611758b87572c393d476c8d478db923932ad9c0908443e39cf86` | built in 4.27s |
| `r17f-e2e-buttons.log` | 3744 | `d10bf2be5adb2357b2fc19645f008bf9e9441e9f1db26760d5b4647efec960d1` | 20 passed |
| `r17f-e2e-smoke.log` | 134 | `529dcd76972574015c530380d450d44e02d12e405675049d9f07411d154d3727` | 1 passed |
| `r17f-edit-verify.log` | 1548 | `d0474bdded7dda1239ad0c9beb66f0d34ae2403549f14a50a689b68a7be7e00d` | 单行差异及新旧哈希吻合 |

未发现 `[spawn error]`、`ENOENT`、`MODULE_NOT_FOUND`、失败用例结论或异常栈标记。构建日志存在既有 Sass 弃用警告。

以上 **277／20／1／build 为执行席既有运行证据，本席未冒称独立全套复跑**。

## 10. 五项逐条判定

1. **功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖。**  
   **M3 本次审核边界内通过。** 42 条集合齐全，逐条回原件核对；可验面有实现及证据，既有移交与未决面没有被冒充为已实现。本结论不覆盖 B03 整批收口。

2. **模块化：依赖单向，职责分层，领域可脱离 UI 测试。**  
   **通过。** 领域策略、分类、人工处置、持久化及编排分层保持；依赖检查与领域测试独立运行通过，注释整改未改变依赖边。

3. **禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。**  
   **通过。** 本轮仅原地修改注释，未新增第二实现、补丁文件、旁路或迁移。历史指定收窄面保持。

4. **禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。**  
   **不通过。** SR-M3-R17F-B01：事件名已由当前组合根固定保证，SSE 发布器仍保留重复校验及仅由专门测试触发的拒绝分支。

5. **必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。**  
   **通过，附非阻断文字登记。** 原阻断中的硬编码行号已删除，后续插删代码行无需联动维护该注释；本轮改动无跨层外溢。SN-01／SN-03 的历史措辞仍须保持如实登记。

## 11. 未核验项与 BLOCKED 项

- **一审 U-1：已补足。** 全部 35 块完成三向字节核验。
- **一审 U-2：已补足。** 独立全文 diff，并执行经阅读确认只读的逆向还原脚本；两次均逐字节还原底本。
- **一审 U-4：已补足。** 使用 Node 读取全部 r17f 日志并扫描错误标记，不依赖受限的 `Select-String`。
- **全套独立复跑：BLOCKED。** 完整 277 项中的集成夹具调用 `fs.mkdtempSync` 创建真实测试数据库；Vite 构建写入 dist；Playwright 夹具与运行器产生临时数据库及测试产物。当前明确禁止任何文件写入，故本席没有执行这些写操作，也没有用内存数据库、mock 或旧 dist 替代规定验证。既有完整日志已核实，但不能表述为本席独立复跑。
- 历史已删除候选的全部早期原始证据未重新构造；仅在当前字节、现存报告和明确裁定支持的范围内沿用，未据此新增“已解决”结论。
- 未进行真实平台访问、凭据使用或生产验证；平台待验证事实保持原有登记。

**最终判定：SECOND_REVIEW_FAIL。** 原阻断已关闭，但 SR-M3-R17F-B01 使最高要求第 4 项不成立；不得据本报告记入二审 PASS。