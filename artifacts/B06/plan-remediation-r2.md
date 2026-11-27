# B06 施工方案 · 整改 r2 报告

判据 = 项目最高要求（五项原文照抄，源 AGENTS.md「最高要求」）：本报告逐条落实 rtifacts/B06/plan-first-review-r1.md FAIL/5（阻断 1—5）与观察 1—4，被改文件仅 rtifacts/B06/plan.md；每条阻断改完即写回并在本报告追加小节，末段统一重算指纹并给 diff 归属与第 2—5 项逐条表态。

---


## 阻断 1 · seq 71 负向子句补缺席断言

- 改在哪：§1 行 71、§6 行 71。
- 怎么算：§1 行 71 判据指向统一为「经组合根注入的 priority 解析器（`platform/priority.js:13`）」，`sort-key.js:9#displaySourceOf` 明示为展示层消费不进正式链（与 §8.3 `priority.js` 同口径）；§6-71 追加负向子句核法＝组件源「实际取图平台」「临时回退」词面 grep 0 命中＋组件测试渲染后 DOM/props 语义节点查询为零。
- 断言红例：组件渲染 `PreviewToolbar.vue`＋`DownloadPanel.vue`，查询「实际取图平台/临时回退」语义节点 → 0 个 → 用例绿。
- 断言红绿反例（拦截）：施工若在任一组件加「实际取图平台：Y（P 临时回退）」角标/列 → 词面 grep 命中且 DOM 查询 >0 → 用例红。

## 阻断 2 · seq 89／1066 64MiB／30s 负向子句断言

- 改在哪：§6 行 89、§6 行 1066。
- 怎么算：①体量定死——无合格小版时构造 67,108,865 B（64MiB+1）合成原文件流式下载，断言任务成功、产物哈希＝来源哈希；②键集 0 命中枚举——`max_download_size|MAX_DOWNLOAD_SIZE|download_total_timeout|DOWNLOAD_TOTAL_TIMEOUT|67108864|30000` 在 `src/server/download/` grep 0 命中，`limits.js` 键集无新增（归 §6-30）。§6-1066 由「引用同一断言集」改为逐条列出 ①—⑥ 指向 §6-89。
- 断言红例：67,108,865 B 无小版用例 → 成功且哈希相等 → 绿；grep 键集 0 命中 → 绿。
- 断言红绿反例（拦截）：实现若保留 64MiB 硬上限或 30s 总超时（任一常量/配置键）→ 用例 ① 超限永久失败或 grep 命中 → 红。

## 阻断 3 · seq 738 尾段负向子句断言

- 改在哪：§6 行 738。
- 怎么算：①路由/API 面枚举——`library/routes.js` 既有 5 端点（GET `/api/library/status`、POST root、POST rescan、POST redownload、POST repair/:id/apply）为唯一白名单，无 DELETE 本地文件端点、无额外校验入口；自动补回＝无定时器/启动钩子调用补回创建（补回仅 `POST /api/restore/download` 手动勾选）。②更新节奏——状态变动仅走 `DOWNLOAD_CHANGED` 增量（GET 重取），断言旧顺序数组与排序键不变、无全量重排/重筛调用。
- 断言红例：路由表枚举 5 端点无 DELETE → 绿；状态变动后卡片顺序快照与变动前逐位相等 → 绿。
- 断言红绿反例（拦截）：施工若加「删除本地文件」按钮/DELETE API、或状态变动触发全量重筛重排 → 路由枚举/零调用断言红、顺序保持断言红。

## 阻断 4 · seq 731 依赖指针失实

- 改在哪：§1 行 731、§2.1 队列契约行（去 `networkState` 依赖）、§2.1 失败语义行、§7-3、§6-731。
- 怎么算：删除失实指针「`platform/connection-state.js` 既有 ping 语义」——实测该文件 `ping()` 恒返 `{connected:true}`，无法区分线路故障。改引真实线路故障事实＝`src/server/platform/network-health.js:15#isLineFault`（connection/timeout/read_failed 三态实测命中）＋`src/server/platform/failure.js:19#classifyOutcome` 的 `'connection'`（temporary 集实测含 connection/timeout/read_failed）。「恢复」定义＝退避重试探测成功（队列自身下一次重试即探测），不新增恢复事件源、不新增独立探测器，故无需登记 §3 新状态持有者、无需 `[选择]`。
- 断言红例：注入 `'connection'`/`timeout`/`read_failed` → 任务保持等待态；随后一次重试探测成功 → 自动续跑 → 绿；导出面与定时器 grep 0 命中 → 绿。
- 断言红绿反例（拦截）：施工若另造恢复事件源/守护定时器 → 导出面与定时器 0 命中断言红（且属 §3 未登记可变状态）。
- 备注：§2.1 失败语义行同步把 `failure.js#classifyOutcome` 升级为 `failure.js:19`（观察 1 清单项，归属观察批）。

## 阻断 5 · 旋转产物语义二义（选向 a：旋转只改显示）

- 选向与理由：选 (a)。seq 716 义务「保持原始格式，不做自动图片格式转换」、seq 89/77「保留原字节」、`ledger/SCHEDULE.md` §6 行 266「旋转只改显示，.rot 在下载时按实时角度写入」、既有 B05 `.rot` 显示机制四者同压一个结论；方向 (b) 须新增 JXL/AVIF 重编码面、拆分 89/77 原字节断言并处理双重旋转，改动面大且与义务冲突，不取。D019-4 第 2 点「下载产出的图片按该角度旋转」按显示层读法执行（第 3 点「.rot 用于显示与后续下载」支持该读法），语义取舍登记 §7-10。
- 改在哪（五处同口径）：§1 行 716（writer.js 单落点＋无转码/重采样路径）；§4 删 rotator.js 行、writer.js 职责改「原子落盘＋实时角度 .rot 边车写入」；§6-716（哈希相等与角度无关＋.rot 边车＋显示按既有 .rot 机制）；§6-D019-4／§1 REQ-D019-4（.rot 写入＋产物字节恒等＋显示按 .rot 机制）；§7-1 去「旋转重采样」覆盖声明、新增 §7-10。
- 连带清理：§2.1 队列契约去 `rotator` 依赖；§5.2 M1 关键产出去 rotator.js、REQ-D019-4 落盘链改为「.rot 边车写入链」。全方案 `rotator` 字面 0 残留。
- 断言红例：带角度下载 → 产物哈希＝来源响应哈希且 `.rot` 内容＝当时角度 → 绿。
- 断言红绿反例（拦截）：施工若实现产物重采样（产物哈希 ≠ 来源哈希）→ §6-716 无条件哈希断言红。

## 观察闭合（观察 1—4，不占阻断）

- 观察 1（依赖指针升级 `文件:行`/既有用例名）：已按一审清单落行号——`failure.js:19`（§1 行 71、§2.1 失败语义行）、`sort-key.js:9#displaySourceOf`（§1 行 71，明示不进正式链）、`naming.js:49#rotationSidecarOf`（§1 REQ-D019-4）、`repository.js:70#upsertFile`、`waterfall-model.js:78#statusBadge`（§1 行 736）、`path-config.js:28`（§2.1，注明 B06 为消费方）、`port-pool.js:40` TIERS（§1 行 746、§2.1）、`preview/hd.js:91#isAnimatable`（§1 行 80）、`artist-panel/stream.js:17`（§1 行 717）、`preview-model.js:9#rotationState`（§1 REQ-D019-4）、`cache-governor.js:22#safeKey`（§7-9，模块私有）、`removal.js:12`（§1 行 719）、`waterfall/routes.js:69#reveal`（§1 行 87）、`crawl/startup.js` 同型＋回归承担 `tests/integration/crawl/page-facts-recovery.test.js`（§1 行 715）、`prefs.js:14` 键表＋`:34#validatePrefValue`（§2.4）、`routes.js:54` redownload 占位（阻断 3 路由枚举承载，不重复展开）。
- 观察 2（§1 行 71 与 §8.3 判据统一）：§1 行 71 已统一为「经组合根注入的 priority 解析器（`platform/priority.js:13`）」，`displaySourceOf` 明示展示层消费不进正式链，与 §8.3 `priority.js` 同口径（随阻断 1 落盘）。
- 观察 3（体积数字更正）：§4 体积红线 `CardActions.vue` 12939 B → 4172 B（实测）；`WaterfallPage.vue` 19452 B 与实测一致不动；§8.2 无数字表述。
- 观察 4（点名参照物）：§6-23 补「系统磁盘错误处理保留」承接方式（§2.1 写盘失败语义＋`B06-730` 失败即弃）；§6-69 补 GM-195 无手动清空词面 0 命中＋回归承担 `tests/integration/preview/preview-cache.test.js`；§6-77/80 断言链点名「高清预览」段（`preview/hd.js:91`）；§6-724 写明复用目标 `src/web/dashboard/`。

---

## diff 实测与 hunk 归属

`git diff --no-index --numstat D:\tmp\b06-r2-before.md "artifacts/B06/plan.md"` 实测：`36	36`（36 增 / 36 删，全为行级替换；§7-10 新增 1 行与 §4 rotator.js 行删除 1 行对冲，总行数不变）。

| hunk（新行号） | 归属 |
|---|---|
| L22 | 阻断 1（§1 行 71 判据统一）＋观察 1/2 |
| L26、L28、L37（715）、L41、L58、L68 | 观察 1 指针升级 |
| L38（§1 行 716）、L98、L154、L155 删行、L216、L251、L308、L312、L320—321 | 阻断 5（五处同口径＋连带清理；L98/L320 兼观察 1 指针） |
| L39（§1 行 717）、L104、L112、L129 | 观察 1 指针升级 |
| L53、L106（去 networkState）、L110、L314 | 阻断 4（L110 兼观察 1 failure.js:19） |
| L193 | 观察 3（体积更正） |
| L230、L234、L237、L239、L259 | 观察 4（点名参照物） |
| L235（§6-71） | 阻断 1（负向缺席断言） |
| L242、L304 | 阻断 2（§6-89／§6-1066） |
| L273 | 阻断 3（§6-738） |
| L266 | 阻断 4（§6-731） |
| L333 | 指纹层（末行自指重算） |

## 最高要求第 2—5 项逐条表态

- 阻断 1：只加断言与判据指向，不新增模块/状态/校验实现（第 4 条不违——断言的是义务原文已写明的负向子句）；单一落点 `source-selection.js` 不变（第 2 条）；§1 行 71 与 §8.3 同口径消除双表述（第 5 条）。
- 阻断 2：断言定体量（67,108,865 B）与键集枚举，不新增任何上限/超时实现（第 4 条不违——缺席断言守「不给不存在的东西加判定」反面：给义务已要求的缺席以核法）；§6-1066 逐条指向 §6-89，同一断言集单一表示（第 5 条）。
- 阻断 3：断言以既有 5 端点白名单与既有增量更新为锚，不新增删除/校验/补回面（第 4 条）；路由枚举单一事实取自 `library/routes.js` 实表（第 3 条）。
- 阻断 4：删除失实指针，改引实测源码事实（isLineFault:15、classifyOutcome:19）；恢复＝既有退避重试节奏内的探测成功，不新增事件源/探测器/状态持有者（第 2 条状态纪律、第 4 条均不违）；§1/§2.1/§7-3/§6-731 四处同口径（第 5 条）。
- 阻断 5：选向 (a) 后产物语义单一——字节恒等＋显示按既有 .rot 机制，rotator.js 重采样面整体删除而非旁挂兼容层（第 3 条：不留第二套旋转实现）；§7-10 登记 [选择] 附替代方案（合规义务 4）；五处同口径（第 5 条）；writer.js 单落点承接 .rot 边车写入，职责一句可述（第 2 条）。
- 观察 1/2/3/4：均为指针精度、口径统一、数字更正与参照物点名，不引入新实现、新状态、新公开面，无事实重复表示（第 2—5 项全部不违）。

## 指纹

正文（除末行指纹行外整文件）三值见末两行；末行自指已实测 MATCH=true（复算两次一致）。末行落定后候选未再改动。
B06_PLAN_REMEDIATION_R2: DONE bytes=10866 lines=84 sha256=87038894d60a29452f85d6503bd975a1f5db64ff2c4f31c404ef4b6247549ee7
BODY: bytes=10866 lines=84 sha256=87038894d60a29452f85d6503bd975a1f5db64ff2c4f31c404ef4b6247549ee7
