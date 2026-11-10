B02_PLAN_FIRST_REVIEW_R1_PASS
B02_PLAN_FIRST_REVIEW_R1_DONE

# B02 施工方案 r1 一审报告（只读审核）

判据 = 项目最高要求（五项原文照抄）：① 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖；② 模块化：依赖单向，职责分层，领域可脱离 UI 测试；③ 禁止补丁套补丁：同一业务规则只有一个权威实现，不用覆写/旁路/兼容层/后置修缮；④ 禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退；⑤ 必须留下良好的修改空间：一个小改动不能牵涉太多更改，同一事实不得在多处重复表示。五项并列，缺一不可；审核 PASS 需五项同时成立。

审核性质：一审（与作者不同会话，只读）。不改任何文件；本报告是唯一授权写入，其余文件一律未改动。未运行任何 build / test / Playwright；仅做读取、grep、哈希计算。

---

## 1. 实算哈希表（自己计算，未采信作者自报）

候选目录 `artifacts/B02/candidates/` 实测仅 3 个 `b02-plan.*` 文件，无额外版本（满足「多一卷即 FAIL」前置）。

| 卷 | 字节 | SHA256（全量） |
|---:|---:|---|
| `b02-plan.47235b4d.1.md` | 15293 | `7de00487593cd0104fab2e72a9917f73eefabb0e13c1143c040552c5d8faae22` |
| `b02-plan.47235b4d.2.md` | 10487 | `11953ab48018776c49ca8227bedac3ac0b421bf7672f2cc3449a5ac51c5d2055` |
| `b02-plan.47235b4d.3.md` | 11413 | `e53bc1925b0cd428c4b2f9e233ce60e84919ae9dc810048851608c0459058ebb` |
| **三卷按顺序无分隔符拼接** | 37193 | `47235b4d4a55f0f44ff8af40d59cb01255020d6301b8c0c8b0f8f92059fe5702` |

拼接哈希前 8 位 = `47235b4d`，与主索引及文件名声明一致 → **PASS**。（带换行分隔符拼接为 `2b148ec6…`，非本口径；本报告采用无分隔符拼接，与 `47235b4d` 锁定值一致。）

## 2. 读取清单

- 审核对象：`artifacts/B02/construction-plan.md`（主索引）；三卷候选 `.1/.2/.3.md`（全文）；`artifacts/B02/plan-report-r1.md`（作者自报，仅登记、不作判据）；`artifacts/B02/rule-table.md`（75 行，逐字原文列）；`artifacts/B02/fill.json`（rows 75 条 / notes 21 条）。
- 回原件核对：`_intake/extracted/R275_D018/02_现行规则原件_已修正/` 下 `G_CURRENT_EFFECTIVE_CLEAN.json`（536 条）、`GM_F03.json`、`GM_F14.json`、`GENERAL_LOCKED.json`、`DOMAIN_LOCKED.json`（24 条 list[0]–list[23]）、`S_CURRENT.json`。
- 分批权威：`ledger/BATCH_PLAN.json`（B02 assignments）。
- 既有代码现实：`src/server/platform/sessions.js`（桩，7 行）、`src/server/account-health/probe-verdict.js`：36、`src/server/config.js`、`src/server/main.js`、`src/server/platform/http-get.js`、`artifacts/B03/construction-plan.md`：720 接缝行。
- 未读取（禁读，合规保持）：tag `pre-redo-2026-11-03`、旧工程、旧补丁链、`05_规则效力证据_非工程施工指令`。

## 3. 九项审核重点结论

1. **逐条回原件**：75 行「原文（逐字）」逐条比对 `02/` 对应文件与条目索引，前缀 75/75 命中、全串包含 74/75；唯一非全串包含为 seq 9（规则表按 YAML 序列化渲染 `choice: B<br>...`，JSON 为 rule 数组 join，逐字同义、仅排版差异，非方案缺陷）。行→原件文件/条目映射全部解析成功，无 NO ENTRY / LOAD FAIL。**符合**。
2. **既有代码接缝**：`sessions.js` 桩为 `usableSession(/* platform */){return null;}`（具名形参被注释，字面 0 参）；`probe-verdict.js:36` 已传 `usableSession(expected.platform)` 实参，桩忽略之。真实现接纳该实参即可，B03 调用点零改动成立；桩被删除后仅剩一条读取路径；`B03/construction-plan.md:720`「无合法会话返回空」接缝在 B02 落地后自然消解（无合法会话仍返回 null → 保留 `uncertain('no_usable_session')` 分支）。**实质成立**；「同签名」措辞见观察 O-1，不作阻断。
3. **单一权威**：端口池 92/93/94/95/96/818 全指唯一 `port-pool.js`；来源优先级 76/595/610/611/1036/1072/1091 全指唯一 `priority.js`；失效判定确认门唯一 `failure.js`；候选准入唯一 `admission.js`。未发现第二实现点。**符合**。
4. **依赖方向**：三卷全文 grep `import …(identity|account-health|artist-panel|library)` 仅命中卷一线 9、线 60 两条「不得 import」纪律声明，无实际反向 import；跨域一律经 `main.js` 注入（卷一 §1.3 五行表）。**符合，无立即阻断**。
5. **第 4 项（不为未来预留公开面）**：§3.1 仅 5 个端点、全部有本批调用方，表头明写「不为 B10/B08 预留」；§4 负向清单逐条拒绝 B04 门控钩子 / B05 UI / B06 下载 / B08 展示 / B10 设置；§13.4 明写「port-pool 快照/分配面只登记接缝、本批不导出无调用方的 API」；§2.1 work 顶层标识不替 B04/B05 预建模，非键列按 002—006 惯例由后续批迁移追加（非本批预留空列）；[选择]4（seq 96）明写「不向用户提供设置项」。所有 B0X 提及均为登记/负向，非已建无调用方面。**符合**。
6. **七块边界**：B02-01…07 计数 25/20/14/8/4/2/2 = 75，与 §6 表 75 行一致；§0.1 边界规则「每条规则唯一主实现文件」，双重登记 8 行「随主行、证据不双计」；无重复实现、无未认领。**符合**。
7. **`[选择]` 6 处**：§9.1 沿用 4（1036 loc / 1044 loc / 94 plan(5) / 96 plan(4)）+ 新增 2（#5 puppeteer-core 受控浏览器 / #6 config.json 密钥来源+env 覆盖），逐处有理由与替代方案。#5 原件 1098 只定体验（受控窗口、自动提取验证、禁手贴 Cookie）未定提取机制，替代「内嵌 WebView（更重无依据）」「手贴 Cookie（1098 明文禁止）」——确为原件未规定之取舍，且未引入原件禁止的机制；#6 原件只要求「加密保存」未定密钥管理，`config.json` 为 `loadConfig` 既有读取机制（config.js 零改动，由 login.js 直接读取专用键），替代「OS 凭据库」理由成立。**符合**。
8. **假站点可验**：§11 覆盖 fake-pixiv（多端口与 Ajax 详情/Cookie/403/429/401/404/慢断连/标签变化）、fake-pixiv 端口态（六项资格＋4 备口）、fake-danbooru、fake-yandere（598 临时故障/恢复两态）、fake-konachan（Host 头 `.com` 200、`.net` 请求恒 0）、fake 自定义实例（88 验收流水线状态机）。§1.1 适配器类 = pixiv/danbooru/yandere/konachan 四类 + 自定义实例，全部有对应假站点；故障注入全部离线可复现，不连真实平台、不用生产凭据。无「只能在真实站点验」的黑洞。814/822/824 旧版基线缺件按 notes19「只登记不判已验」，seq 9/95/97 引用的 MD 缺件按 notes10「只报告不补写」——均为诚实登记，非伪装已验。**符合**。
9. **移交不代做**：§7 表头「不代验、不代实现；不新增移交登记，全部沿用 fill.json 已登记条目」，逐行「已登记（notes X），本批不实现」；fill.json 移交类 notes（4/5/11/15/16/17）全部为「跨批引用登记（均未收口）/ 移交 / 不得当作已验 / 本批未自行实现」；B03→B02 行（seq 88）为「B02 执行时核对」既有产物，属接收核对非代做；§10 改动清单无任何 B04/B05/B06/B08/B10 实现改动。**符合**。

## 4. 75 条逐条复核表（未实现 70 ＋ 不涉及 5）

「符合」= 落点/判法/验法回原件成立、可验、无第二实现；「不涉及」= 撤销/取消/解释性纪律，零实现。主落点取自 §6 表，原件取自 rule-table.md「原件」列并已逐字核对。

| 序号 | seq | 规则ID | 原件 | 主落点（§6） | 层 | 复核表态 |
|---:|---:|---|---|---|---|---|
| 1 | 9 | G-CAND-09 | G_CURRENT_EFFECTIVE_CLEAN.json | konachan.js 域名白名单＋负向静态扫描（.net=0） | SRV/负向 | 符合（故障不静默切 .net，复用既有错误恢复链路，不建旁路） |
| 2 | 13 | G-CAND-17 | G_CURRENT_EFFECTIVE_CLEAN.json | 负向：refresh 任务类型清单无逐画师启停字段 | 负向 | 符合（负向核验，无正向实现文件） |
| 3 | 49 | G-CAND-54 | G_CURRENT_EFFECTIVE_CLEAN.json | 负向：无「测连通」入口＋network-health.js 自愈 | 负向/SRV | 符合（唯一自愈子系统，与 821 同向） |
| 4 | 60 | G-CAND-65 | G_CURRENT_EFFECTIVE_CLEAN.json | registry.js（新源默认启用＋单源关闭持久化） | SRV | 符合（人群切分依 notes2，不与 1090 互推） |
| 5 | 65 | G-CAND-71 | G_CURRENT_EFFECTIVE_CLEAN.json | works/metadata.js（标签当前值覆盖） | SRV/DB/负向 | 符合（负向：无历史表、无回溯任务类型） |
| 6 | 76 | G-CAND-82 | G_CURRENT_EFFECTIVE_CLEAN.json | priority.js（队尾默认＋两序表＋旧三源不可逆序） | SRV | 符合（单一权威 priority.js） |
| 7 | 88 | G-CAND-94 | G_CURRENT_EFFECTIVE_CLEAN.json | registry.js（实例登记验收流水线状态机→正式可用） | SRV | 符合（§11 fake 自定义实例可验；B03 既有产物仅作核对对象 notes5） |
| 8 | 90 | G-CAND-96 | G_CURRENT_EFFECTIVE_CLEAN.json | refresh.js（启动查新作业） | SRV | 符合 |
| 9 | 91 | G-CAND-97 | G_CURRENT_EFFECTIVE_CLEAN.json | cache-governor.js（三前置回收＋保护集＋原子压缩） | SRV | 符合 |
| 10 | 92 | G-CAND-98 | G_CURRENT_EFFECTIVE_CLEAN.json | port-pool.js（8 口/六资格/4 备口/限流不绕过） | SRV | 符合（唯一端口分配器） |
| 11 | 93 | G-CAND-99 | G_CURRENT_EFFECTIVE_CLEAN.json | port-pool.js（每口 3 槽共享图片池＋Ajax 分账） | SRV | 符合（唯一端口分配器） |
| 12 | 94 | G-CAND-100 | G_CURRENT_EFFECTIVE_CLEAN.json | port-pool.js（新释放槽仲裁） | SRV | 符合（[选择]3 内置常量＋观测收敛，理由/替代齐） |
| 13 | 95 | G-CAND-101 | G_CURRENT_EFFECTIVE_CLEAN.json | detail-queue.js（当前详情直通/八口豁免/LIFO） | SRV | 符合（引用 MD 缺件 notes10 只报告不补写，判据取本条正文） |
| 14 | 96 | G-CAND-102 | G_CURRENT_EFFECTIVE_CLEAN.json | detail-queue.js（通道记账分离）→port-pool 标志 | SRV | 符合（[选择]4 内置有界预算，不暴露设置项） |
| 15 | 97 | G-CAND-103 | G_CURRENT_EFFECTIVE_CLEAN.json | detail-queue.js（受控并行预算，已开始不中断） | SRV | 符合 |
| 16 | 98 | G-CAND-104 | G_CURRENT_EFFECTIVE_CLEAN.json | detail-queue.js（严格 LIFO，无四类防饿例外） | SRV | 符合 |
| 17 | 99 | G-CAND-105 | G_CURRENT_EFFECTIVE_CLEAN.json | detail-queue.js（入队资格过滤＋账号/PID/页号去重） | SRV | 符合 |
| 18 | 100 | G-CAND-106 | G_CURRENT_EFFECTIVE_CLEAN.json | detail-queue.js（进程内生命周期，无持久化） | SRV | 符合 |
| 19 | 101 | G-CAND-107 | G_CURRENT_EFFECTIVE_CLEAN.json | detail-cache.js（24h 窗口/安全回收/容量双限登记） | SRV | 符合 |
| 20 | 102 | G-CAND-108 | G_CURRENT_EFFECTIVE_CLEAN.json | detail-cache.js（TTL 起点固定/合法替换唯一重置） | SRV | 符合 |
| 21 | 103 | G-CAND-109 | G_CURRENT_EFFECTIVE_CLEAN.json | detail-cache.js（退出/崩溃丢弃未校验字节） | SRV | 符合 |
| 22 | 104 | G-CAND-110 | G_CURRENT_EFFECTIVE_CLEAN.json | detail-cache.js（四要件命中免验/坏源失效通道） | SRV | 符合 |
| 23 | 594 | GM-012 | GM_F03.json | works/backfill.js → admission.js（准入/去重唯一权威） | SRV | 符合（choice「待核对」依 notes18 照常判未实现、标注只入 ev） |
| 24 | 595 | GM-060 | GM_F03.json | priority.js → failure.js（确认门）/availability.js | SRV | 符合（单一权威，三文件为同条不同侧面非二实现） |
| 25 | 596 | GM-068 | GM_F03.json | —（转指 seq 606） | — | 不涉及（撤销性证据即正文逐字「本题为旧规则；以Q216最新规则为准。」，零实现） |
| 26 | 597 | GM-069 | GM_F03.json | —（转指 seq 606） | — | 不涉及（同上，撤销声明，零实现） |
| 27 | 598 | GM-076 | GM_F03.json | failure.js（临时故障预览回退许可，正式面不改）→priority.js | SRV | 符合（移交 B05/B06 见 notes16/17，仅引用不代做） |
| 28 | 599 | GM-082 | GM_F03.json | 负向：admission 管线/任务路由/控件无 R18 过滤分支 | 负向 | 符合（负向核验） |
| 29 | 600 | GM-084 | GM_F03.json | —（转指 seq 606） | — | 不涉及（撤销声明，与 596 同文同哈希，零实现） |
| 30 | 601 | GM-086 | GM_F03.json | works/versions.js＋007_platform.sql（work_version） | SRV/DB | 符合 |
| 31 | 602 | GM-087 | GM_F03.json | works/admission.js（旧 PID 新内容→新候选） | SRV | 符合（准入唯一入口，字段与 594 同源） |
| 32 | 603 | GM-208 | GM_F03.json | works/availability.js（全部失效→不置失效） | SRV/接缝 | 符合（接缝登记，目标批复核，本批不代做） |
| 33 | 604 | GM-209 | GM_F03.json | works/metadata.js（变则更新/不重下/不重复行） | SRV | 符合 |
| 34 | 605 | GM-210 | GM_F03.json | works/metadata.js（负向：无定期全量回访任务类型） | SRV/负向 | 符合 |
| 35 | 606 | GM-216 | GM_F03.json | 负向：无 AI 判别/排除/筛选 | 负向 | 符合（负向核验；承接 596/597/600 转指，未因转指豁免或吞并） |
| 36 | 607 | GM-231 | GM_F03.json | works/availability.js（重扫缺项→不置失效） | SRV | 符合 |
| 37 | 608 | GM-296 | GM_F03.json | works/availability.js（唯一置失效入口＝来源确认删除） | SRV | 符合（单一权威） |
| 38 | 609 | GM-309 | GM_F03.json | works/metadata.js（标签再访问覆盖，不重下/不重复） | SRV | 符合 |
| 39 | 610 | GM-310 | GM_F03.json | priority.js（标签维序表 Y>D>P；三序表独立） | SRV | 符合（单一权威 priority.js） |
| 40 | 611 | GM-311 | GM_F03.json | works/metadata.js（只落最高优先源标签）→priority.js | SRV | 符合（单一权威） |
| 41 | 612 | GM-312 | GM_F03.json | 负向：本批不新增标签展示位；跨批引用 1040→B05 | 负向/接缝 | 符合（移交不代做） |
| 42 | 613 | GM-329 | GM_F03.json | failure.js（标签侧永久失效）→metadata.js | SRV | 符合 |
| 43 | 811 | GM-119 | GM_F14.json | cache-governor.js（保护集含离线浏览必需响应） | SRV/接缝 | 符合（读取路径接缝 B05/B06，仅登记） |
| 44 | 812 | GM-134 | GM_F14.json | accounts/login.js（失效事实＋publish 事件） | SRV/接缝 | 符合（展示接缝 B08，仅登记） |
| 45 | 813 | GM-135 | GM_F14.json | sessions.js（恢复事件触发，消费回调注入） | SRV/接缝 | 符合（执行器接缝 B06 RUN-04；B03 零改动；注入回调验收触发关系） |
| 46 | 814 | GM-174 | GM_F14.json | 负向：无跨页同步/互斥设施；基线缺件只登记 | 负向 | 符合（notes19 只登记不判已验，未伪装已验） |
| 47 | 815 | GM-178 | GM_F14.json | connection-state.js（ping）→ConnectionBanner.vue | SRV/UI | 符合 |
| 48 | 816 | GM-179 | GM_F14.json | web/api.js（失败明示/按钮不置灰/无指令队列） | UI/SRV | 符合 |
| 49 | 817 | GM-180 | GM_F14.json | —（choice=取消） | — | 不涉及（取消声明，零实现） |
| 50 | 818 | GM-188 | GM_F14.json | port-pool.js（前台/后台层级常量，相对次序无抢占） | SRV | 符合（唯一端口分配器） |
| 51 | 819 | GM-189 | GM_F14.json | limits.js（参数逐项溯源，无新造数值/无设置项） | SRV | 符合 |
| 52 | 820 | GM-192 | GM_F14.json | web/main.js（加载零查新请求，负向断言） | UI/负向 | 符合（负向） |
| 53 | 821 | GM-196 | GM_F14.json | limits.js（限速沿用溯源，403/429 不绕过） | SRV | 符合 |
| 54 | 822 | GM-212 | GM_F14.json | config.js（仅回环绑定断言）→负向枚举 | SRV/负向 | 符合（config.js 已硬编码 host=127.0.0.1 且零改动，822 以其为核验对象；旧版缺件只登记） |
| 55 | 823 | GM-214 | GM_F14.json | 负向：无自启注册项/main.js 仅手动启动/关标签不停服 | 负向/SRV | 符合 |
| 56 | 824 | GM-215 | GM_F14.json | 负向：无第二种打开方式；旧版方式缺件只登记 | 负向 | 符合（notes19 只登记不判已验） |
| 57 | 1036 | G09 | GENERAL_LOCKED.json | priority.js（两维适用对象不混用） | SRV | 符合（[选择]1 loc；单一权威；口径观察见 O-3/N-02） |
| 58 | 1044 | G16 | GENERAL_LOCKED.json | accounts/login.js（P/D 登录）→AccountPanel.vue；提醒接缝 B08 | SRV/UI/接缝 | 符合（[选择]2 loc；移交不代做，notes4） |
| 59 | 1072 | RUN-06 | DOMAIN_LOCKED.json | priority.js＋failure.js（回退不改正式面三不变断言） | SRV | 符合（移交 B05/B06 见 notes5，仅引用；单一权威） |
| 60 | 1081 | R09-FRESH-01 | DOMAIN_LOCKED.json | 随 seq 90（同组用例，证据不双计） | SRV | 符合（双重登记 90/1081 同指单一实现） |
| 61 | 1082 | R09-CACHE-01 | DOMAIN_LOCKED.json | 随 seq 91 | SRV | 符合（双重登记 91/1082） |
| 62 | 1083 | R09-PORT-01 | DOMAIN_LOCKED.json | 随 seq 92 | SRV | 符合（双重登记 92/1083） |
| 63 | 1084 | R09-IMAGE-SHARED-03 | DOMAIN_LOCKED.json | 随 seq 93 | SRV | 符合（双重登记 93/1084，G 册版末 50 字例外由 96 独立成条，不建两套） |
| 64 | 1085 | R09-DETAIL-BG-01 | DOMAIN_LOCKED.json | 随 seq 97 | SRV | 符合（双重登记 97/1085） |
| 65 | 1086 | G-CAND-108 | DOMAIN_LOCKED.json | 随 seq 102 | SRV | 符合（双重登记 102/1086） |
| 66 | 1087 | G-CAND-109 | DOMAIN_LOCKED.json | 随 seq 103 | SRV | 符合（双重登记 103/1087） |
| 67 | 1088 | G-CAND-110 | DOMAIN_LOCKED.json | 随 seq 104 | SRV | 符合（双重登记 104/1088） |
| 68 | 1090 | S03-1 | S_CURRENT.json | registry.js（现状集合默认启用；K 验收前置门控） | SRV | 符合（人群切分 notes2，与 60 不互推用例数据） |
| 69 | 1091 | S03-2 | S_CURRENT.json | priority.js（三序表独立/不可破坏子序列/插位自由） | SRV | 符合（单一权威；「两张序表/三张独立序表」口径观察见 O-3/N-02，已裁定不整改） |
| 70 | 1094 | S06 | S_CURRENT.json | network-health.js（四件能力单一子系统，无守护/页面/硬编码环境） | SRV | 符合 |
| 71 | 1095 | S08 | S_CURRENT.json | —（解释纪律） | — | 不涉及（解释性纪律，无实现面，零实现） |
| 72 | 1096 | S08-1 | S_CURRENT.json | accounts/repository.js（三字段白名单）→AccountPanel | SRV/UI/DB | 符合（无备注/别名列） |
| 73 | 1097 | S08-2 | S_CURRENT.json | accounts/repository.js（二次确认＋凭据移除，不触远端）→routes.js | SRV | 符合 |
| 74 | 1098 | S08-3/Pixiv | S_CURRENT.json | accounts/login.js（受控浏览器/自动提取验证/加密保存复用） | SRV | 符合（[选择]5/6 理由与替代齐；1098 禁手贴 Cookie 已照；config.js 零改动） |
| 75 | 1099 | S08-3 | S_CURRENT.json | accounts/login.js＋routes.js（入口整合）→负向：独立导航 0 命中 | SRV/负向 | 符合 |

计数：符合/未实现 70 行（含接缝标注 6 行、双重登记 8 行）＋ 不涉及 5 行（序号 25/26/29/49/71 = seq 596/597/600/817/1095）= 75。BATCH_PLAN.json 里 B02 assignments 实测 75 seq、零重复、集合与 §6 表 75 行完全一致 → 不丢 seq 覆盖。

## 5. 阻断清单

**0 项**（PASS 前置满足）。无「方案不覆盖某条规则 / 落点错 / 不可验证断言」成立项。

## 6. 登记观察（非阻断，仅登记，不作判据、不整改）

- O-1「同签名」措辞：桩 `sessions.js` 字面为 `usableSession(/* platform */)`（具名形参被注释，0 参），而 §1.1/§7/§10 称 `usableSession(platform)`「同签名/签名不变」。经核：调用点 `probe-verdict.js:36` 已传 `expected.platform` 且零改动，桩忽略该实参、真实现接纳即可，B03 零改动与「仅剩一条读取路径」两条实质断言均成立；「同签名」应理解为调用契约 `usableSession(platform)` 不变，而非被删除桩的字面形参表。措辞不精确，机制无损 → 登记，不阻断。
- O-2 notes 计数：任务书写「fill.json 20 条 notes」，实测文件为 **21 条**（index 0–20）；notes[20] 为一审 N-02…N-12 登记条。按「不信自报、判据回原件与现实」原则以实测 21 条为准，21 条内容均为合法登记、无为本审核伪造的填充项。系任务书与文件现状的簿记差异，非方案缺陷 → 登记，不阻断。
- O-3 N-02…N-12 预登记项：notes[20] 含 N-02（1036「两张序表」与 1091/610「三张独立序表」口径不一致、未标 `[选择]`）、N-07（1098「既有 Locked」无目标 seq/batch）、N-09（811/1072 移交按 §6 三列格式缺目标 seq）等；均属用户 2026-11-03 已裁定「非阻断项只登记不整改」的范畴，本一审不重开、不新列为阻断。其中涉审核重点 9 的两项经核仍未改变「移交仅引用、不代做」的实质结论。
- O-4 作者自报计数：`plan-report-r1.md` 的「含接缝标注 8」与 §6 表层列实际 6 行接缝标注（603/612/811/812/813/1044）不一致；按任务书「作者自报仅登记、不作判据」，一律以方案 §6 表与原件为准 → 登记，不作判据。

## 7. 五项最高要求逐条表态

1. **功能完整 — PASS**：BATCH_PLAN.json B02 = 75 seq，与 §6 逐条落点表 75 行集合一致、零重复、零丢失；70 条各有主落点＋层＋§8 里程碑验收命令（M1–M7 规则数 11/19/6/8/5/14/7 合计 70），5 条不涉及附包内撤销/取消证据且零实现；逐字原文回 `02/` 核对成立。无「只自圆其说、不落地」的规则。
2. **模块化 — PASS**：21 个新文件收敛于 `platform/` 单域三层（adapters/accounts/works 子域＋五个横切模块），依赖单向（§1.2 纪律 1，全文无实际反向 import），跨域只经 `main.js` 组合根注入（§1.3），每域可脱离 UI 以 node:test 驱动、§11 全部假站点离线可验（符合「领域可脱离 UI 测试」）。
3. **禁止补丁套补丁 — PASS**：sessions 桩被删除而非旁路；优先级 6 行同指 priority.js、端口池唯一 port-pool.js、失效判定唯一 failure.js、准入唯一 admission.js；双重登记 8 组同指主行；无覆写链、无兼容层、无后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验 — PASS**：端点表仅 5 个、全部有本批调用方，明写「不为 B10/B08 预留」；§4 负向清单逐条拒绝未来批的钩子/展示/设置/下载面；port-pool 快照/分配面只登记接缝、不导出无调用方 API；5 条不涉及行零实现、不设不可达分支；814/822/824 与 seq 9/95/97 的缺件一律「只登记/只报告」，不写「为以后可能」的回退。
5. **必须留下良好的修改空间 — PASS**：新表非键列按既有 002—006 惯例由后续批迁移追加、work 顶层标识不替后批预建模；同一事实单一表示（端口池/优先级/失效/准入各一权威）；§10 改动清单 8 处既有文件改动中 5 处为纯增量或注释级（config.js 零改动、http-get.js 仅注释、main.js 只增不改）；§8 里程碑段间禁止回改前段公共面，小改动不牵全局。

五项同时成立 → 一审结论 **PASS**。

---
只读审核声明：本次仅写入本报告；审核对象、规则表、fill.json、源码、ledger 等一律未改动；未运行构建/测试/Playwright；禁读清单未触碰。
