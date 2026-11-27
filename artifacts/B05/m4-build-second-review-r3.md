M4_BUILD_SECOND_REVIEW_INC: PASS/3

# B05 M4 施工二审增量 r3

日期：2026-11-17。**S-01、S-04 的剩余阻断均解除；阻断 0，观察 3。** 本轮为二审增量，范围为 r2 §1.1／§1.4 的未闭合部分、八条用例迁移、新增测试文件处置与未夹带核查。**PASS 后终局仍须二审全量，本报告不构成 M4 施工终局收口。** 一审 r4 和整改 r3 的结论均未代替本轮源码实读、独立复现或 gate 实跑。

判据 = 项目最高要求（五项原文照抄）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许登记在案的持有者）；单文件上限 20 KB。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

## §1 S-01：请求代次与销毁资格——解除

### 1.1 按 r2 解除判据逐项核读

以下组件简名均指 `src/web/waterfall/`；测试简名均指 `tests/e2e/waterfall/`。

| 验收点 | 自行打开的实现位置 | 判定及理由 |
|---|---|---|
| 资格绑定请求代次 | `PreviewImage.vue:43`、`:71`、`:90` | `dead` 已由实例内 `reqSeq:0` 替代；每次 load 领取 `token=++reqSeq`，`isCurrent(token)` 只判同代。card 只用于构造取图地址，不再充当提交资格。 |
| 切离后旧代保持失效，回同一卡不复活 | `PreviewImage.vue:55`、`:56`、`:86`、`:90` | card watcher 调 load，B 与返回 A 各推进代号；A1 的 token 不会重新等于 A2 的 token。不存在「返回 A 就恢复旧请求」分支。 |
| 关闭也使在途失效 | `PreviewImage.vue:62`、`:63`、`:64`、`:65` | beforeDestroy 先推进 reqSeq，再 release、endDrag；不用第二份 dead 状态。响应、blob、拒绝三个迟到方向均受失效约束。 |
| 成功、失败共用唯一判定 | `PreviewImage.vue:94`、`:100`、`:103` | 响应后先验资格才处理 HTTP 错误；blob 后先验资格才 createObjectURL；catch 内先验资格才发 error。过期请求既不发提示，也不新建 URL。 |
| 新一代及当前真实失败仍可提交 | `PreviewImage.vue:96`、`:101`、`:104` | 没有把资格修成恒假，也没有吞掉所有失败；本轮正向与反向探针输出见 §1.3。 |
| 修法仍在原职责内 | `PreviewImage.vue:31`、`:35`、`:71`；`PreviewDialog.vue:14`、`:132`、`:157` | 没有新增 prop、emit、导出或父侧过滤。父组件仍只消费 error(reason) 和既有 resetOffset()，不读写 reqSeq、objectUrl、位移等子字段。 |

组件请求资格仍只由 isCurrent 判定；三处调用是同一资格的不同异步提交边界，不是三套规则。reqSeq 是组件实例字段，token 是一次 load 的局部常量；没有新增生产模块级或全局状态。方案 `m4-plan.md:55` 明示组件内瞬态不入模块状态登记表。高清缓存、在途表的既有持有者未改。

搜索 `reqSeq|isCurrent` 的结果仅落在该组件的上述字段、两个推进点、一个判定和三个调用。两个产品文件未出现 abort／AbortController，也未新增显示后清洗；`src/server/preview/cache.js` 与全部服务端文件的字节均未变化（§4.1 全树反向摘要证明），706 的服务端在途获取语义没有被绕过。

### 1.2 同一输入红→绿：ABA_REJECT／ABA_SUCCESS／ABA_AFTER_CLOSE

本轮直接从本会话 r2 报告中提取两段 `javascript` 代码块，逐段经标准输入执行 `node --input-type=module`。没有使用整改方的脚本或修前／修后输出，也没有临时回写旧产品。ABA 输入仍为：A1 在途→B→返回同一 card 实例 A，A2 已成功→A1 迟到失败／成功→销毁。

可复跑入口：

```powershell
$OutputEncoding = New-Object System.Text.UTF8Encoding($false)
$source = [IO.File]::ReadAllText((Join-Path $PWD 'artifacts/B05/m4-build-second-review-r2.md'))
$blocks = [regex]::Matches($source, '(?s)```javascript\r?\n(.*?)\r?\n```')
foreach ($block in $blocks) { $block.Groups[1].Value | node --input-type=module }
```

旧列来自本会话 r2 §1.1／§2.2 的亲跑记录；新列是本轮重跑的实输出：

| 探针 | r2 旧输出（红） | 本轮新输出（绿） |
|---|---|---|
| ABA_REJECT | `{"current":1,"image":"blob:audit-1","events":[["error","preview_fetch_failed"]],"generated":1,"revoked":0}` | `{"current":1,"image":"blob:audit-1","events":[],"generated":1,"revoked":0}` |
| ABA_SUCCESS | `{"current":1,"image":"blob:audit-2","generated":2,"revoked":0}` | `{"current":1,"image":"blob:audit-1","generated":1,"revoked":0}` |
| ABA_AFTER_CLOSE | `{"generated":2,"revoked":1}` | `{"generated":1,"revoked":1}` |

本轮原样 stdout：

```text
ABA_REJECT {"current":1,"image":"blob:audit-1","events":[],"generated":1,"revoked":0}
ABA_SUCCESS {"current":1,"image":"blob:audit-1","generated":1,"revoked":0}
ABA_AFTER_CLOSE {"generated":1,"revoked":1}
```

迟到失败不发 error，故父侧无新 notice；迟到成功保留 A2 的 URL，生成计数不增长；关闭后 1 建 1 收，无遗留 URL。三个 r2 反例均闭合。

### 1.3 销毁边界与新一代成功：防止反向假绿

另用无落盘 Node 脚本提取当前 SFC 的真实 data、methods、beforeDestroy；仅在 fetch、URL、window 边界注入可控替身。分别覆盖销毁后响应、销毁后拒绝、已进入 blob() 后销毁，以及返回同一卡的新一代、重新打开的新组件。没有复制 load 或 isCurrent 的业务体。实际输出：

```text
AFTER_CLOSE_SUCCESS {"image":null,"created":0,"events":[]}
AFTER_CLOSE_REJECT {"created":0,"events":[]}
AFTER_CLOSE_BLOB {"image":null,"created":0,"events":[]}
SAME_CARD_NEW_GENERATION {"image":"blob:positive-2","created":2,"revoked":1}
REOPEN_NEW_INSTANCE {"image":"blob:positive-3","created":3,"revoked":2}
CURRENT_FAILURE {"status":415,"events":[["error","animatable_excluded"]]}
CURRENT_FAILURE {"status":502,"events":[["error","preview_fetch_failed"]]}
```

后三组分别证明：当前代仍能生成并显示新 URL；旧图按切换／关闭释放；当前有效请求的 415、502 仍如实上抛。销毁资格与切卡资格已合并为一套代次机制，无永久拒绝或永久静默。

### 1.4 新增用例能挡住 r2 实现

`preview.spec.js:219` 的完整用例已自行回读并实跑：

- `:245` 至 `:258` 固定 A1→B→A2→A1 拒绝的顺序；`:257` 要求 notice 数为 0，`:258` 要求 src 仍为 A2。回退到 card 身份判定，A1 catch 会通过，`:257` 变红。
- `:260` 至 `:283` 关闭重开后做迟到成功；`:277` 要求新一代已生成两张图，`:278` 要求只剩一个未回收 URL，`:282` 要求旧代成功前后计数完全一致，`:283` 要求 src 不变。回退后旧 A3 再建一个 URL，`:282`／`:283` 变红。
- 测试的 `held[0].abort('failed')`（`:255`）是 Playwright 对浏览器路由的失败注入；产品没有 abort。不得把它误读为用取消服务端获取掩盖 706。

**S-01 解除。**

## §2 S-04：无动作 keyup 的静默窗口——解除

### 2.1 源码、原件及唯一性

自行回原件 `sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js:5326` 至 `:5336`：debounce 每次调用都清旧 timer、设新 timer，仅 immediate 且此前无 timer 时执行；`:9540` 至 `:9555` 是 debounce 包住整个 keyup 回调，再在回调内按键判定。`q` 没有导航动作，但会延长静默窗口。轮通道在 `:9535` 至 `:9539` 另持一门。

| 核点 | 本轮实际实现 | 判定 |
|---|---|---|
| q 也更新门 | `PreviewDialog.vue:181` 先取得 passGate 的 armed；`:182` 才过滤非 prev／next；`:183` 才按 armed 返回 | q 不导航，但先更新 keyGateTimer。 |
| 最后事件后静默 500ms | `PreviewDialog.vue:164` 至 `:171` | 每次 clearTimeout、重设 timer；timer 到期置 null；方法体与 r2 一致。 |
| 两通道独立 | 实例字段 `:69`／`:70`；调用 `:181`／`:189`；销毁清理 `:108`／`:109` | 只共享函数，不共享 timer。 |
| 常量、判定没有复制 | `PreviewDialog.vue:53` 唯一 GATE_MS；`:164` 唯一 passGate | `preview-model.js:60` 至 `:67` 的 keyIntent 仍是纯意图判定，没有第二份计时。 |
| 守卫、按键集不变 | `PreviewDialog.vue:174` 至 `:178`、`:184`、`:190`；`preview-model.js:65` 至 `:73` | close 仍原位直接分派；Original 放大仍禁键／轮换图；a/A/d/D 固定别名保留，f/F 无收藏实现。 |

关闭分支在门前返回是既有行为：`PreviewDialog.vue:120` 发 close，`WaterfallPage.vue:366` 至 `:367` 置 preview=null，`:54` 的 v-if 销毁组件并清掉两 timer。真实关闭后不存在继续沿用该实例导航门的消费者，因此不为一个保留不销毁的虚拟宿主增加关闭后延窗逻辑。本项可接受，不构成新的功能阻断。

### 2.2 KEYUP_TRACE 同输入对照

同样执行 §1.2 所列 r2 原代码块。完整调用当前 onKeyup＋passGate，虚拟时钟按 1000→1400→1600ms 推进；冻结参考直接取原件 debounce。dispatch 仅收集意图。

| 时间／输入 | r2 旧 current / frozen | 本轮 current / frozen |
|---|---|---|
| 1000／ArrowRight | next / next | next / next |
| 1400／q | next / next | next / next |
| 1600／ArrowRight | next,next / next | next / next |

本轮实输出：

```text
KEYUP_TRACE {"time":1000,"key":"ArrowRight","current":["next"],"frozen":["next"]}
KEYUP_TRACE {"time":1400,"key":"q","current":["next"],"frozen":["next"]}
KEYUP_TRACE {"time":1600,"key":"ArrowRight","current":["next"],"frozen":["next"]}
```

故 r2 的「next,next / next」已转为「next / next」，不是仅测试 passGate 方法体就宣布解除。

### 2.3 恢复、通道独立与守卫反证

额外虚拟时钟脚本调用同一真实方法，1600ms 后静默至 2100ms（恰满 500ms）再输入；继续检查独立轮门、f/F、Original 放大、Esc 与销毁清理。实际输出：

```text
KEYUP_RECOVERY {"time":1000,"key":"ArrowRight","current":["next"]}
KEYUP_RECOVERY {"time":1400,"key":"q","current":["next"]}
KEYUP_RECOVERY {"time":1600,"key":"ArrowRight","current":["next"]}
KEYUP_RECOVERY {"time":2100,"key":"ArrowRight","current":["next","next"]}
WHEEL_FIRST next
F_KEYS_NO_ACTION {"current":["next","next","next"]}
ORIGINAL_ZOOM_BLOCKED true
ESC_CLOSE true
OWN_TIMERS_AFTER_DESTROY 0
```

F_KEYS_NO_ACTION 中第三个 next 来自前一行的独立轮门首发；输入 f、F 后数量不增长。不是三次按键导航。新用例 `preview-keys.spec.js:223` 的 `:228`／`:229` 保证首发成功，`:231` 至 `:236` 固定右键→400ms→q→200ms→右键后仍为 2/N，`:238` 至 `:240` 保证静默后恢复为 3/N。回退到 r2 的先过滤后更新门，`:236` 会收到 3/N 而变红。原有 698 各断言的迁移保持证明见 §3。

**S-04 解除。**

## §3 新增测试文件处置：可接受（记观察）

### 3.1 两文件各有职责，没有重复规则权威

`preview.spec.js` 负责预览打开、取图生命周期、预取、下载回执、关闭及缺席族；`preview-keys.spec.js` 负责预览顺序导航、键／轮门、缩放与旋转。是同一预览功能按行为分族，产品规则仍在原组件和模型中，测试没有新增业务实现。

用已安装的 `@babel/parser` 只解析这两个 spec 的顶层 test 调用，实际得到：

```text
FILE_CASES tests/e2e/waterfall/preview.spec.js 13
FILE_CASES tests/e2e/waterfall/preview-keys.spec.js 9
TOTAL 22 UNIQUE 22
```

旧 20 条均保留：12 条留在 preview、8 条移入 keys；本轮各加 1 条，合计 22。标题无重复只是初筛；实际回读也确认迁移项没有在原文件保留第二份。两族会共同断言预览已打开／图像可见等前置条件，但同一迁移用例及其业务断言没有两处权威。

### 3.2 八条逐一核对：断言未改动或放宽

旧位置为本会话 r2 实读的 `preview.spec.js`，新位置为当前 `preview-keys.spec.js`。不仅按标题比较；当前完整 test 调用体不做 AST 重印、不改字串，恢复旧顺序、旧文首及用例间旧注释后，在内存中重建 r2 spec。实际 SHA-256 精确命中 r2 §7 的整文件指纹，证明这 8 条及其余旧 12 条调用体都保持逐字，结果见表后。表内另列关键断言语义，避免仅凭哈希代替实读。

| 旧→新起始行 | 用例 | 自行核对的断言语义与当前依赖行 | 比较结论 |
|---|---|---|---|
| 69→35 | 692 上一张／下一张严格按当前瀑布流顺序：首尾停住，不循环 | 首发 1/N；右→2/N、左→1/N；首张再左仍1/N；重开末张再右仍末张（新 `:39`、`:43`、`:47`、`:51`、`:56`、`:59`）；各550ms等待保留 | 完整调用体相同；未放宽 |
| 114→61 | 698 固定别名 a/A/d/D 与可改键并存；未登记键不动作 | d→2/N、a→1/N（`:67`／`:71`）；f、F、q 各输入后仍1/N（`:74` 至 `:77`）；Esc 后 dialog=0（`:82`） | 相同；未放宽。该例标题对大小写／改键的表述范围没有被迁移扩充为额外证据 |
| 138→84 | 698 键／轮各持500ms前导门：窗口内连按只走一步 | 两次连续 ArrowRight 后仅2/N（`:87` 至 `:89`）；轮门独立另由701-a及本轮探针核验 | 相同；未放宽，未因标题额外冒认本例单独覆盖轮门 |
| 146→91 | 698/701 放大态（非FitToPage）不换图；退出放大归零角度 | rotate90（`:97`）；Original 放大时键、轮均留1/N（`:103`／`:105`）；zoom-out 回 normal、rotate0（`:108`／`:109`），静默后导航至2/N（`:113`） | 相同；未放宽 |
| 171→115 | 701 四档缩放按原件 scaleImgStyleMap 取值 | FitWidth=100vw且maxWidth空；FitHeight=100vh且maxHeight空；FitPage的两个max值为100vw/100vh；Original的width/height/maxWidth全空（`:121`、`:124`、`:127`、`:133`） | 相同；未放宽 |
| 282→142 | 701-a FitToPage 放大态切图不改缩放态：键／轮仍可继续导航 | 键后2/N、档位active、仍scroll放大（`:154`／`:156`／`:157`）；独立轮后3/N（`:161`） | 相同；未放宽，F-1防线保留 |
| 306→165 | 701-b 退出放大归零位移与角度；Original放大态仍禁止换图 | 真处理器鼠标事件拖动80/60（`:179` 至 `:185`），旋转90（`:188`）；zoom-out 同时normal、rotate0、translate0（`:191`／`:193`／`:194`）；Original放大右键仍1/N（`:200`） | 相同；未放宽，F-2与698守卫保留 |
| 397→204 | 698 持续输入只放行首发，静默500ms后恢复放行 | 首发2/N（`:210`）；400ms后右、再200ms后右仍2/N（`:212` 至 `:217`）；静默700ms后右为3/N（`:219` 至 `:221`） | 相同；未放宽 |

内存重建实输出（Node标准输入脚本，未生成或覆盖任何文件）：

```text
RECONSTRUCT_R2 {"bytes":19259,"lines":415,"sha256":"c2a6baa17ca495cd1d94cfdb635c6394ecde4307e722df383bd58837a602d914","matches":true}
```

重建方式：解析顶层 test 的源代码区间，直接 slice 当前原始文本；排除两个新增用例；顺序恢复为 690、691成功、691失败、692、694、698别名、698连按、698/701、701四档、699、700、43、48、57、75、701-a、701-b、691迟到失败、691关闭迟到成功、698持续输入；恢复旧文首及 701-a／701-b／S-01 r2／S-04 r2 四组用例间注释；保持旧 CRLF。未修改调用体、断言或等待。得到的整文件字节数与摘要同时命中旧值，因而不是“只比较当前两个文件互相是否相同”的循环证明。

### 3.3 体积与三选一结论

| 文件 | 本轮实算 | 低于20000 B |
|---|---:|---|
| `tests/e2e/waterfall/preview.spec.js` | 13201 B | 是 |
| `tests/e2e/waterfall/preview-keys.spec.js` | 11969 B | 是 |

另在内存中保留全部22个现有 test 调用体、只留原 preview 的一份 import／fixture／helper 文首、不带迁移用例间的说明注释，得到 `ONE_FILE_EXISTING_BODIES 22579` B。这个实算已经超限；不依赖整改报告声称的23944 B。直接并回会破坏单文件上限，删除会丢掉8条原有和1条新增用例。按导航交互边界拆分合理，没有压缩或生成代码绕过体积要求。

**三选一：可接受（记观察 O-1）。** 确有超出整改 r3 原写入清单的新测试文件，记录该偏差；经本轮独立复核，未造成断言削弱、重复权威、覆盖丢失或超限。不能仅因这项授权范围偏差计功能阻断，也不以一审接受替代上述证据。六处注释错位及小 helper 重复另记 O-2／O-3。

## §4 未夹带与 gate

### 4.1 相对 r2 的差异集：两产品＋两测试，第三产品文件为0

r2 报告时间为 `2026-11-16T19:19:36.6904871Z`。先按 src／tests 全文件修改时间穷举，仅4项晚于该时刻：两个组件、原 spec、新 spec。鉴于这几项均为工作区未跟踪文件，普通 git diff 不能提供它们相对 r2 的完整旧正文，因此又做了以下独立字节证明：

1. 在内存中将 PreviewImage 的 reqSeq、token 与对应注释恢复为 r2 dead／card 版本；还原后的6202 B与 r2旧摘要精确一致。
2. 在内存中将 PreviewDialog 的 onKeyup 恢复为 r2「先过滤，再passGate」；10055 B与 r2旧摘要精确一致，故 passGate方法体、onWheel、close、放大守卫、import／调用面均未夹带修改。
3. 用 §3.2 的方法还原旧 preview spec；移除新增 keys spec 的清单行。
4. 其它 src／tests 文件直接使用现字节摘要；按 r2 的同一算法重新计算全树 manifest，命中 r2 全树旧摘要。

实输出：

```text
RECONSTRUCT_R2_IMAGE {"bytes":6202,"sha256":"f53efd2ce3ee720a443a495b43afd58d63fb270c9d0baac3c84c88071571da13","matches":true}
RECONSTRUCT_R2_DIALOG {"bytes":10055,"sha256":"954533c59a1ca6f8aa1792adb5d837234ea7889df4c82f1c5341c4374d333cec","matches":true}
R2_RESTORED_FILES=441
R2_RESTORED_MANIFEST_BYTES=45773
R2_RESTORED_SHA=165e95f3f2a18436e54824ece47d4ec18e64a31491c798211100cc7c62b7831b
R2_RESTORED_MATCH=True
```

此处仅在字符串和摘要清单中还原，没有临时回写任何产品／测试文件。除了时间证据，现已取得全树内容证明：

| 文件 | 本轮变更 |
|---|---|
| `src/web/waterfall/PreviewImage.vue` | S-01：dead/card资格改为实例请求代次；三处既有异步边界共用isCurrent |
| `src/web/waterfall/PreviewDialog.vue` | S-04：close分支之后、意图过滤之前更新键门 |
| `tests/e2e/waterfall/preview.spec.js` | 迁出8条；新增ABA用例 |
| `tests/e2e/waterfall/preview-keys.spec.js` | 新文件，接收8条；新增q混合输入用例 |

**没有第三个产品文件。** hd.js、preview-model.js、hotkeys.js、缓存、路由、父页面、测试夹具及其它所有 src／tests 文件保持 r2 字节。S-02／S-03 的实现及测试未变，不重判为新解除，也未被本轮推翻。此次增量没有推翻其余19条seq的已判项；旧用例全保留，但这不替代终局全量逐句复核。

### 4.2 node --test：实跑0 fail

命令：

```powershell
node --test | Select-Object -Last 10
exit $LASTEXITCODE
```

末段实输出（exit 0）：

```text
ℹ tests 1024
ℹ suites 0
ℹ pass 1023
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 18246.8707
```

### 4.3 两指定单文件 e2e：合计22 passed

仅运行本轮指定的两个文件，不是全量e2e；未运行构建。命令：

```powershell
$env:HTTP_PROXY=''; $env:HTTPS_PROXY=''; $env:ALL_PROXY=''
$env:http_proxy=''; $env:https_proxy=''; $env:all_proxy=''
node node_modules/@playwright/test/cli.js test tests/e2e/waterfall/preview.spec.js tests/e2e/waterfall/preview-keys.spec.js --output=D:/tmp/b05-m4-second-review-r3-e2e --reporter=line
```

实际输出／退出码：

```text
Running 22 tests using 2 workers
22 passed (20.9s)
EXIT=0
```

这是同一次命令的合计：preview的13例＋keys的9例全部通过，不冒称分别执行两次。新增691 ABA、新增698混合键及八条迁移例均在本次运行内。

夹具 `tests/e2e/fixtures/waterfall-env.js:39` 起的 STATIC_ROOT 使用既有dist/web。本轮另读 `dist/web/assets/index-Comp0iPB.js:6`，确认浏览器产物含 reqSeq、销毁推进、token比较，以及先passGate后prev/next过滤的实际代码；`dist/web/index.html` 修改时间为 `2026-11-16T19:27:27Z`，在整改后、本轮审阅前。因而没有拿缺少本次修复的旧浏览器产物充作绿证据；源码的精确方法行为另由 §1／§2直接提取执行。

### 4.4 体积及四校验器

按项目代码扩展名递归统计 src／tests：

```text
CODE_FILES=423
OVER_20000_COUNT=0
```

四项分别捕获本次退出码与末行；实际结果：

```text
node tools/verify-batch-plan.mjs => EXIT=0 | PASS V1–V7
node tools/verify-schedule.mjs => EXIT=0 | PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B05 => EXIT=0 | PASS BATCH-TABLE B05
node tools/verify-readers.mjs => EXIT=0 | PASS ZERO-READER keys=951
```

## §5 观察（仅本轮新增或直接引出，计3）

不重新判 r1 §6 的旧观察；也不机械继承一审 r4 的4个观察数量。

| 编号 | 事项与独立判定 | 处理／是否阻断 |
|---|---|---|
| O-1 | **成立、可接受**：新增keys spec超出整改原派单写入列表。按行为边界拆分后，两文件各低于20KB；8条旧调用体保持、2条新例有效、22例实跑绿；单文件保留全部调用体的内存试算22579 B。 | 记范围偏差；三选一为「可接受（记观察）」，不要求并回或删除；不计功能阻断。 |
| O-2 | **成立、可接受**：拆分后6处说明注释与紧随用例错位，且整改报告§4.2「逐字搬运／仅补交叉引用」说法不够准确。实读位置：preview `:154` 的701-a说明挂在75之前（实际keys:142）；preview `:188` 的S-04 r2说明挂在691关闭例之前（实际keys:204）；preview `:217` 的S-04 r3说明挂在ABA之前（实际keys:223）；keys `:140` 的701-b说明挂在701-a之前（实际keys:165）；keys `:163` 的S-01 r2说明挂在701-b之前（实际preview:165/:190）；keys `:202` 的S-01 r3说明挂在持续输入之前（实际preview:219）。 | 影响查读定位，未改变任何测试调用体或产品规则；记1项文书观察，后续可对齐注释。本轮无权改写既有报告或测试，未动。 |
| O-3 | **成立、可接受**：openHome／openPreview／indexText在两spec各一份（preview `:20`／`:26`／`:31`；keys `:20`／`:26`／`:31`）。都是小型测试准备步骤，产品语义及迁移断言未复制。 | 存在将来同步维护的小成本；两文件尚各有独立职责，不因此要求新增helper文件或扩大改动。没有第二套业务权威。 |

Esc在门前处理的可接受理由已在§2.1给出；不把一个关闭后不存在的消费者另计风险。新增ABA用例在本轮确已通过，其「显示A2／A4后才释放旧路由」和URL计数断言见§1.4；没有独立复现出测试失效或抖动，因此不凭假设新增阻断。

## §6 五项逐条表态

| 最高要求 | 本轮表态与证据 |
|---|---|
| 1. 功能完整 | **成立（本增量范围）**。S-01的ABA迟到失败、成功、关闭、blob阶段、新一代正常提交均有实输出；S-04同输入KEYUP_TRACE转绿且静默后恢复、轮门独立。8条旧调用体与其它旧例保持，node 0 fail、指定e2e 22 passed。未把增量判定冒充19seq全量终局。 |
| 2. 模块化 | **成立**。组件依赖与公开契约不变；PreviewImage负责图像加载及视觉瞬态，PreviewDialog负责预览交互分派，修法落回既有职责。reqSeq替代dead而未并存，属于实例data（方案:55），没有新增生产模块可变持有者；两timer仍为各实例独立。测试env／ids在各spec的beforeAll创建、afterAll close（两文件:8/:9、:11、:16），属于独立测试环境句柄，不持产品状态或跨spec共享业务事实。全仓 `rg -n '\bextends\b' src tests` 仍仅 `src/server/library/renamer.js:37` 与测试假类 `tests/unit/web/exit-flow.test.js:51`，全树还原证明两处非本轮新增；本轮新增extends=0。423个代码文件超限=0。 |
| 3. 禁止补丁套补丁 | **成立**。S-01只有isCurrent一处资格规则，S-04只有passGate一处静默门；无父侧过滤、后清洗、abort、兼容层或另造服务端取图路径。新增测试文件是按交互边界拆分断言，不是产品补丁文件。 |
| 4. 禁止给不存在的东西加判定、校验 | **成立**。两个判定均有本会话r2实跑的可达反例和当前消费者；没有新增无调用方导出、重复上层不变量、猜页或回退。Esc销毁后不加虚构门消费者。verify-readers末行PASS。 |
| 5. 必须留下良好的修改空间 | **成立，附O-2／O-3观察**。代次只由reqSeq表示，原dead删除；资格只在isCurrent判，门只在passGate判；S-04没有把计时散到keyIntent。两产品文件即可完成修复，未牵动服务端、父页面或方案；测试按行为分族后保持体积余量。错位注释和小helper重复作为维护观察，不构成结构性缺失。 |

## §7 指纹实算与收尾自检

### 7.1 方案及候选文件实算

SHA-256使用文件原始字节，不做换行归一化。方案 **v3.2／63664 B／443行**，摘要与用户指定值及本会话r2值一致：

| 对象 | 字节 | SHA-256 |
|---|---:|---|
| `artifacts/B05/m4-plan.md` | 63664 | `ccc746cea333c3776d4100ccd16361a346ef1bc0272e2f32eed427591a104d29` |
| `src/web/waterfall/PreviewImage.vue` | 6487 | `6dda9b153017c8ea9b9ff478b0018cbb7f4a8ae5d40d646f420a8aa0097827df` |
| `src/web/waterfall/PreviewDialog.vue` | 10322 | `5d4743e070c35829266b728789dc1cb1164e0b558359c714ca4a10931b1a015e` |
| `tests/e2e/waterfall/preview.spec.js` | 13201 | `50c11932b47b020b435bb7ae63fe8cd2c53365d9ed75ec717d3c38834470f7c7` |
| `tests/e2e/waterfall/preview-keys.spec.js` | 11969 | `025304b2f6cfd00902f5f8c2a8c3aca782b7f451dd36150647999e93987c205e` |
| `artifacts/B05/m4-build-second-review-r2.md`（对照原证据） | 33101 | `4145f0a9c43660c1fa268790e59c92aa0662093718e86ab3cabf6d28abbbfda8` |

方案未顺手变更，故本轮无方案变更单3；不重新改判变更单2的既有事项。

### 7.2 本轮审阅起止守恒

算法同r2：Get-ChildItem递归列src／tests全部文件、按FullName排序；每行「相对路径（/分隔）＋空格＋该文件SHA-256小写」，用LF连接且末尾不加LF；对UTF-8清单取摘要，清单不落盘。

本轮开始与上述实跑／无写入探针结束后的两次实际值完全相同：

```text
SRC_TESTS_FILES=442
SRC_TESTS_MANIFEST_BYTES=45879
SRC_TESTS_SHA=aac4ff9420488ea796fd87fa039c4fe9e21ab1d495a8a1b5a820368aeaef427c
```

此为本轮未改src／tests的证据；§4.1的r2反向全树摘要则另证「整改方相对r2只动这四项」，两种证明各回答一个问题。

### 7.3 收尾自检

- 已自行核读r2解除判据、整改r3、一审r4、当前两个组件、两spec全部调用体、对应模型／热键／父侧关闭链、原件debounce与keyup段；没有采信一审或整改方结论代替证据。
- S-01／S-04解除均有旧红→新绿的同输入对照；另跑新一代成功和静默后恢复，排除「永远不提交／永远不导航」的反向假绿。
- 八条迁移逐项有旧／新行号、断言语义与整旧spec指纹命中；全部22例实际运行。
- **未改产品／测试文件**；未改ledger、方案、既有报告；未提交、未运行构建、未跑全量e2e、未连接生产。所有定向脚本均经Node标准输入运行，无脚本文件落盘，亦未把产品暂时回退后再恢复。
- 唯一手工写入的交付物为本报告 `artifacts/B05/m4-build-second-review-r3.md`。获准测试按既有夹具自动生成／覆盖截图、临时数据库及运行时数据：截图路径由 `tests/e2e/fixtures/proof.js:19` 至 `:27`、`:48` 至 `:54` 决定；Playwright产物目录为 `D:/tmp/b05-m4-second-review-r3-e2e`。这些为测试副产物，未手工删除、回滚或改写，不虚称整个工作区只有一个文件发生磁盘写入。
- 阻断数0；观察数3。**下一闸为二审全量，只有全量PASS才可判M4施工终局收口。**

M4_BUILD_SECOND_REVIEW_INC: PASS/3
