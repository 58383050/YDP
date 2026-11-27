# B09 施工方案 · 一审增量 r9（核整改 r9 是否闭合二审全量 r7 十二条阻断 B01—B12）

判据＝项目最高要求五项（AGENTS.md「最高要求」，派单原文照抄）。判据回 `artifacts/B09/rule-table.md`、`D:/tmp/b09-obligations.md` 与源码，不引用 r7 结论免检。

## 0 被审对象指纹核验

| 口径 | 实测 | 派单值 | 判 |
|---|---|---|---|
| 整文件 | 123024 B / 838 LF / `9994e7382058617c6b10f3d92a4f3adb2f4b0cc39dd8c43868bb77537d5fa667` | 同 | 一致 |
| 正文（去末行及前导 LF） | 122913 B / `a34f80b85ce5d40e83ec61253f81b8a059d47912f80e23da0a343ae87c63fe7e` | 同 | 一致 |
| 末行自指 | `PLAN_B09: DONE bytes=122914 lines=837 sha256=a4ed7fd66dd1885740628c428b27bee956b761523dff327317a44f58d3871c8d` | 同 | 一致 |
| 卫生 | U+FFFD=0、BEL=0、C0=0、CR=0；`PLAN_B09:` 行计数=1（唯一） | 要求 0/唯一 | 通过 |

增量基线：r7 所审版本 `D:/tmp/b09-r7-before.md` 97910 B / 724 LF / `dd25b094…` 实测一致。

## 1 十二条逐条结论

| 项 | 改后行号（plan.md） | r7 反例重走 | 挡住行 | 第二实现 |
|---|---|---|---|---|
| B01 | L184—194、L299—313、L346—355、L719、L732、L760、L807（S-22） | Sauce 相似图＋作品 A 真实＋作者一致：yande 无命中 ⇒ runner 派生 contentIdentity=null（L388—389）⇒ verify.js ① 判 `source_relation_unconfirmed`（L301），不出网、matched:false → index_only → 不停止（L399—410 只消费 verified_original）、不归组（L732 关系未核实图不进已核实组）、不裁剪（L760 裁剪只含关系核实图）；命中但 source 声明指向另一作品页 ⇒ L306—310 `source_mismatch`。**转绿** | L301、L306 | 无：同图判据单点在 verify.js（S-22 登记，runner 只派生 contentIdentity 不判关系）；三处消费共用同一 verification 输出 |
| B02 | L184—194、L289—296、L346—355、L718、L808（S-23） | md5 精确命中＋post.source＝pixiv 作品页＋artist tag 候选：页锚定核对（L294—295 uid 缺席不走平台拒核分支；L278—281 页元数据即产出）沿真实适配器 `fetchPosts({tags:'md5:…'})` 三段证据全部来自真实响应字段 → L346—354 matched:true＋pageIdentity → verified_original → L410 后续来源零请求（断言 L718「523 首站核实走真实Yande契约」「523 首站核实后后续来源零请求」）。uid 命名空间约束保留（L289—293、L719 R3-B02 反例）。**转绿** | L294—295、L346 | 无：页锚定身份在 verify.js 单点产出；grouping 消费页身份 key（L447—448）；未新建第二核实路径 |
| B03 | L29—32、L165—170、L393—394、L627、L707、L799、L813 | 无接入条件＋杂图随第三站发送：SOURCE_ACCESS.saucenao=false（L165 冻结常量）→ L393 先判 access 开关，false → 不调用适配器、零 POST，落 `not_queried(access_disabled)` 留证；307 指向另一 origin：httpPostForm `redirect:'manual'`（L29—32）不追跳转，POST 字节不离开目标主机，attempt 落 `http_307` unavailable、目标 origin 零请求零字节（§6.1 段10(o)(p) 断言具名，L707）。**转绿** | L393、L29 | 无：发送前判定单点在 runner；适配器协议与启用解耦；无旁路放行路径 |
| B04 | L314—326、L373—374、L670、L719—720 | Sauce 唯一候选＋Pixiv 回查 429／正文读取超时：消费 `platform/failure.js:19—45` 同一分类（实测 TEMPORARY 集含 http_429/read_failed/timeout 等）→ L319 `verify_temporary` checked:false → assess 步骤 7 L211—212 → unavailable → 图 failed → 恢复重查（L373—374），不再一次故障即终局；404/410 → L323—324 `page_unreachable` 终态留证、恢复跳过。两类留证与重查行为可区分（断言 L720）。**转绿** | L319、L323 | 无：分类消费既有同一导出，verify.js 一处分支承载两类，状态机复用既有 unavailable 重查路径 |
| B05 | L189—194、L230—233、L425—426、L719、L732、L748 | 两候选 Alice/Bob、不同 Pixiv 作品链接、均缺 member_id：出处声明候选两条互不相同 originalUrl 原文 ≥2 → conflicts 非空（L189—191，uid:* 与 name:*/host:* key 都如实登记）→ state conflict 桶（L425—426）→ §6.3 段6/段7 冲突证据展示；「只有一个缺 UID 候选」单一声明 → conflicts 空 → 未核实出口不变。**转绿** | L189 | 无：冲突判定单点在 selectVerifyTarget；旧「按 key 判冲突」被单一「互不相同出处声明」规则替换，未两套并存；定义处承诺与消费方对齐 |
| B06 | L532—546、L549、L557、L746—748 | 轮询未刷新点旧行／异会话有效 UID 作参数：请求体只收 key（L532、L557），定位只对 viewOf(sessionId).groups 中 key 相等组（L534—536），不在集 → 404 stale_group、不查询身份仓储、不预填；有效当前组走 (platform, accountUid) 双字段 0/1/≥2 三态（L538—543）；单图候选不经本端点、纯前端预填（L545、L574—575，断言 L746—747）。**转绿** | L534—536 | 无：定位输入单点＝viewOf 权威分组；api.js 签名收窄，无第二端点 |
| B07 | L559—575、L645、L647、L746—747 | 深链进入＋侧栏关闭＋点已登记分组：App 收请求即 `setPanelOpen(true)`（store.js 既有公开 setter，实测 App.vue:21—31/89—98 v-if 挂载）→ 挂载后 watch 消费一次 → scrollToArtist（ArtistPanel.vue:474 既有方法）；未登记 Pixiv 画师＋同名已存在：预填＝既有 setPanelSearch 姓名检索，originalUrl 经既有通知构件显示原文、不提交 /api/identify（既有识别契约只反解主页形态——identify.js:47—55、profile.js:22—29 实测核实，断言「525 作品URL不提交识别端点」）。两条真实 B03 路径可达。**转绿** | L561、L570 | 无：App 只调既有 setter、ArtistPanel 只增公开 prop/事件契约；无第二识别面 |
| B08 | L462—467、L492—493、L501—502、L515—516、L549、L577—579、L654、L760 | 关标签页无 POST close＋进程重启＋同文件夹重开：pagehide sendBeacon 尽力通知（L577—579）＋接管契约兜底（L462—467：status≠'closed' 或已关闭会话均可接管，已决图立即裁剪、未决图含 attempts＋epoch 迁移）→ A 裁剪、B 带 checkpoint 迁移、旧会话 closed；反向交错：running 中 close → L492 置 closed＋closedAt → pendingSessions/resumeAll 过滤（L501—502）不再选中 → run 落 409 不重发。closedAt 与 running 关系＝互斥、closed 单点（L516）。三入口断言齐（L760）。**转绿** | L462、L492、L501 | 无：生命周期判定单点在 repository+runner，前端只发通知；closed 状态单点 |
| B09 | L63—64、L376、L386—390、L528—531、L642、L733、L765 | A 指纹落库后、IQDB 限流等待期把 p 换成同大小同 mtime 的 B：scan 一次读盘同一 buffer（L63—64）→ runner 每图每次 run 恰此一次读取、上传字节＝步骤 1 同一 buffer（L386）→ 假站收到的字节 md5==指纹 md5；展示走 raw 读盘 sha256 比对 fingerprintOf → 不一致 409 content_changed 不返回字节（L528—531），B 不会被当作 A 的缩略图；下次恢复步骤 1 重算捕获变更（L376—378）。断言具名（L733、L765）。**转绿** | L63、L528 | 无：读取单点＝scan 一次读盘；runner/raw 均只依赖指纹边界，不重读路径第二套 |
| B10 | L34—41、L634—636、L787 | 同一 `Retry-After: 120`（或同日期）双入口：换算实现＝probe-plan.js:74—80 算法迁入 http-get.js（实测旧本体 L74—80 与方案 L36—37 描述逐项一致）；probe-plan 删本体、probe-runner 改 import＋保留 `?? 0`（L635—636）→ 两入口同一转换，修正头值规则只可能改一处；缺席：探活入口 `?? 0`、RS 侧 null 直通（L101—104），业务默认与换算分离。**转绿** | L38—39 | 无：旧实现删除而非并存，无兼容层 |
| B11 | L637、L774 | 按现状（实测 egress-whitelist.test.js:14—35 名单不含四行、:49—65 只查路径不查符号）：加四真实 import → 路径断言红；登记后删 verify.js import → 符号断言「缺席」红（集合空≠{httpGet}）；改导入另一通道符号 → 「符号变更」红；只加路径不登记 → 路径断言红；多余第五行 → 「额外」红。四行符号集与 §2.4 通道路线一致（yande-md5={retryAfterMs}、iqdb/saucenao={httpPostForm,retryAfterMs}、verify={httpGet}）。**转绿** | L637 | 无：gate 为既有测试文件增量职责，名单与符号集一处登记（§6.6），不新建第二 gate 文件 |
| B12 | L405—406、L469—471、L487—488、L494—497、L549、L765 | idle 完成态点重核：L496 资格＝status≠'closed'（open/running/idle 均可）→ 放行重查，与 L549 409 条件（仅 closed）一致；source 在途时 reverify：resetAttempts epoch+1（L487—488、L495）→ 原请求 checkpoint 附发送前旧 epoch（L405—406）→ saveAttempt 守卫仅 epoch==当前值写入、否则丢弃（L470—471）→ 旧代结果不落账、不覆盖新纪元 → 下次运行从首站开始、旧 verified 不复活。断言具名（L765）。**转绿** | L496、L470 | 无：守卫单点在 repository.saveAttempt，runner 只带值；无第二纪元实现 |

## 2 观察项 O-F7-1…4 核销

| 项 | 结论 | 证据 |
|---|---|---|
| O-F7-1 | **核销** | L99—100 统一返回面加「无 ok 字段」注记；L119—120 fetchPosts 三态标注为「B02 既有提供方契约形状，含 ok——非本域统一返回面」；L138/L147 真空示例已删 `ok:true`（diff 证实）。统一面只剩一种形状 |
| O-F7-2 | **核销** | L647 登记增量体积预算（≤600 B、现 18,840 B 余量 1,160 B）与预拆边界（超限拆 `external-request.js` 纯函数、注入三个既有依赖）——预拆登记，非事后压缩 |
| O-F7-3 | **核销** | L822 ⑤ 改为「adapters/*.js＋SOURCE_ORDER 一行＋sources.js 组合工厂注册一行＋出网白名单登记一行」四处同步，与 L61—84/L774 口径一致 |
| O-F7-4 | **核销** | L74—83 三工厂增 `origin` 参数（数据配置非通道函数，S-02 不变）、L134/L145 改 `{origin}`、L707(p) 跨域 307 两假站接线、L787 S-02 同步；真实 socket/fetch 语义保留 |

## 3 回归面

- **五个 seq 与 48 义务段覆盖不变**：§6.1—§6.5 表行计数 old/new 均 12/8/9/10/9＝48；新增断言全部落在既有段内，无段删除、无段合并。
- **diff 归属**：`git diff --no-index --numstat` = 246 增 / 132 删；-U0 共 70 hunk、-U1 归并 50 hunk，逐一归属十二声明面＋四观察面（含 §4.1 行的 origin/职责镜像同步→O-F7-4/B01，§8.1 表态行→十二面汇总，L838→末行指纹自指更新）。**应改未改：无**。
- **`[选择]`**：S-01…S-21 编号与内容稳定（S-02/S-14 内容更新均在声明面：S-02 登记 origin 注入与 B10 迁移例外、S-14 增 access_disabled）；新增 S-22（L807，B01）、S-23（L808，B02）两条，均带理由与替代方案。计数 21→23——增量是整改引入新工程取值的必然结果（最高要求 4：原件没写的取值不标 `[选择]` 即越权），落点在整改声明面内，判不构成回归（详见 O-R9-1）。
- **末行唯一**、U+FFFD/BEL/C0/CR＝0：通过（§0）。

## 4 I1—I4

| 项 | 判定 |
|---|---|
| I1 改动完备性 | 十二条声称落点全部在 diff 中逐 hunk 对应存在（B01 七处、B02 五处、B03 七处、B04 三处、B05 五处、B06 三处、B07 三处、B08 八处、B09 六处、B10 三处、B11 两处、B12 五处）。**应改未改：无** |
| I2 红→绿复现 | 十二个 r7 反例全部重走并转绿（§1 表「反例重走」列，各给出挡住行）；断言名与载体文件逐一具名 |
| I3 新符号具名唯一消费 | `pageIdentity`（产出 L346—354；消费 L215/L447—448/L537）、`source_relation_unconfirmed`/`source_claim_missing`/`source_mismatch`/`verify_temporary`（产出 verify.js；消费 assess 步骤 7＋attempt 留证＋§6.2 段5/6 断言）、`access_disabled`（产出 L393；消费 checkpoint 枚举 L371/L479＋S-14＋§6.1 段10(o)）、`SOURCE_ACCESS`（定义 L165/L627；唯一消费 runner L393）、`epoch`（写 L487—488/L494—497；读守卫 L469—471；迁移列 L642）、`retryAfterMs` 通道导出（消费＝probe-runner 改 import＋RS 三适配器顶层 import）、`listEffectiveAccountsByPlatformUid`（消费＝view-artist L539）、`externalRequest`/`external-request-failed`（消费＝App L561—568/ArtistPanel watch L565）、`http_307`/`stale_group`/`content_changed`（各有端点与断言消费）。均具名、无未消费公开面 |
| I4 改动落在整改面 | 50 个归并 hunk 全部归属声明面（§3）；无未审面被动改动 |

## 5 观察清单（非阻断）

- **O-R9-1，`[选择]` 计数口径**：整改使 §7 计数 21→23（S-22/S-23 新增）。既有编号无重排、无丢失；新增两条是 B01/B02 闭合所必需的新工程取值，不标 `[选择]` 即违反最高要求 4，故按「既有编号稳定＋新增须落声明面」口径判不构成回归。若后续轮次按字面「计数不变」卡此项，任何引入新工程取值的整改都无法闭合，建议主控在派单口径中明确该例外。
- **O-R9-2，§2.4 合并列举歧义**：L85「httpPostForm/retryAfterMs 由 iqdb/saucenao/yande-md5 顶层 import」按合并列举读法可误解为 yande-md5 也 import httpPostForm，与 §6.6 逐行符号集（yande-md5={retryAfterMs}）存在文字张力。规范登记面是 §6.6/S-02（「符号面按 §6.6 白名单逐行登记」），施工以 §6.6 为准即无冲突；建议施工期把 L85 改写为逐模块列举。非阻断。
- **O-R9-3，§2.6 指针**：L387 写「时序断言 §6.5 段6」，B09 换图时序断言实际在 §6.5 段9（L765，具名两条）；段6 是内容变更重查。指针偏差一行，断言本身在场且可达。非阻断。
- **O-R9-4，整改报告指针**：整改 r9 称 O-F7-3 落在「L821 ⑤」，实际 ⑤ 表态行在 L822（L821 为空行）。内容在场且改净，指针差一行。非阻断。

## 6 五项最高要求逐条表态

1. **功能完整：本轮范围内成立。** 十二条阻断逐一闭合、原反例全部转绿且有挡住行（§1）；五 seq 48 义务段覆盖不变，新增断言不减少既有覆盖；缺口仍如实登记（S-01、Sauce 凭据缺口带 SOURCE_ACCESS=false 发送前置）。本轮只判整改面＋回归面，不构成 B09 收口、不构成功能已实现。
2. **模块化：成立。** 关系核对、冲突判定、纪元守卫、换算、读取边界各保留单点（§1 第二实现列全为「无」）；组件交接走公开 prop/事件与 store 公开 setter；状态持有者未新增（epoch 为 rs_image 列，归属既有 RS/REPO 持有者，L642 登记）；20 KB 预拆边界预先登记（O-F7-2）。
3. **禁止补丁套补丁：成立。** Retry-After 旧本体删除而非并存；指纹与上传同一读取事实；closed 语义、冲突规则各一处权威实现；无覆写/旁路/兼容层。
4. **禁止给不存在的东西加判定、校验：成立。** 同图判据只用真实契约事实（S-22，Sauce/IQDB 相似度不构成同图证据）；页锚定产出身份而非猜绑（S-23）；name/host 冲突职责与消费方对齐；view-artist 只对权威分组定位；closed 状态与 raw 409 均为验收义务要求的生命周期/同一性成员，无预置分支。
5. **必须留下良好的修改空间：成立。** 新增来源四处同步口径已改净（O-F7-3）；ArtistPanel 预拆边界登记（O-F7-2）；endpoint 签名收窄、verify 输入扩参均为局部改动；同一事实（指纹、换算、身份、冲突）各保留单一表示。

B09_PLAN_FIRST_REVIEW_R9_INCREMENTAL: PASS/4
