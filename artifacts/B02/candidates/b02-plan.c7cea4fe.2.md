# B02 施工方案（r5）— 第 2 卷：§6 逐条落点表（75 条）

用法：按「序号」回 `artifacts/B02/rule-table.md` 读该行 loc/plan；本表只给落点与层，不重复判定。

- `SRV` = 服务端（node:test 单元/集成）；`UI` = 前端（Playwright）；`DB` = 表结构（迁移＋repository 共同验）；`负向` = 只验不存在，无正向实现文件；`接缝` = 本批产出事实层、展示/执行面在目标批复核（登记见卷三 §7）；`移交` = 整簇由目标批承载、本批零实现（详情簇→B05-03，登记见卷三 §7，随 r5 回一审）。
- 一条规则只认**第一个**文件为主落点；第二个文件是同一条规则的另一侧面，不构成第二实现。
- 不涉及 5 条（seq 596/597/600/817/1095）不写实现，仅保留行号占位。

| 序号 | seq | 规则ID | 实现位置（主 → 次） | 层 |
|---:|---:|---|---|---|
| 1 | 9 | G-CAND-09 | src/server/platform/adapters/konachan.js（域名白名单常量，仅 .com）→ 负向静态扫描（.net 出现=0）＋故障矩阵假路径（卷三 §11 行 9） | SRV/负向 |
| 2 | 13 | G-CAND-17 | 负向核验：refresh.js 任务类型清单无逐画师启停字段；本批新增控件枚举 0 命中 | 负向 |
| 3 | 49 | G-CAND-54 | 负向核验：路由清单无「测连通」入口；自愈替代能力＝network-health.js（本批，故障验证链见卷三 §11 行 11） | 负向/SRV |
| 4 | 60 | G-CAND-65 | src/server/platform/adapters/registry.js（未来新源默认启用＋单源关闭持久化；现有 P/Y/D 无暂停入口） | SRV |
| 5 | 65 | G-CAND-71 | src/server/platform/works/metadata.js（标签当前值覆盖；负向：无历史表、无回溯任务类型） | SRV/DB/负向 |
| 6 | 76 | G-CAND-82 | src/server/platform/priority.js（新源队尾默认＋两序表调序校验＋旧三源不可逆序） | SRV |
| 7 | 88 | G-CAND-94 | src/server/platform/adapters/registry.js（实例登记：输入校验＋验收流水线状态机→「正式可用」；分阶段假路径卷三 §11 行 12） | SRV |
| 8 | 90 | G-CAND-96 | src/server/platform/refresh.js（启动查新作业：缓存先行时序、逐账号核验、去重、失败交退避；目录假路径卷三 §11 行 5） | SRV |
| 9 | 91 | G-CAND-97 | src/server/platform/cache-governor.js（三前置回收＋保护集＋原子压缩） | SRV |
| 10 | 92 | G-CAND-98 | src/server/platform/port-pool.js（8 口候选 7911–7918、六项资格、4 备口、限流不绕过；选口假路径卷三 §11 行 10） | SRV |
| 11 | 93 | G-CAND-99 | src/server/platform/port-pool.js（共享图片池每口合计 3 槽计数；Ajax 分账） | SRV |
| 12 | 94 | G-CAND-100 | src/server/platform/port-pool.js（新释放槽仲裁：当前预览优先＋正式下载公平） | SRV |
| 13 | 95 | G-CAND-101 | 移交 B05-03（seq 690—707）：打开/离开触发、直通、八口豁免随簇承载；登记见卷三 §7 | 移交 |
| 14 | 96 | G-CAND-102 | 移交 B05-03：详情专属通道记账随簇承载（port-pool 本批不含该通道标志）；登记见卷三 §7 | 移交 |
| 15 | 97 | G-CAND-103 | 移交 B05-03：受控并行预算随簇承载；登记见卷三 §7 | 移交 |
| 16 | 98 | G-CAND-104 | 移交 B05-03：严格 LIFO、无防饿例外随簇承载；登记见卷三 §7 | 移交 |
| 17 | 99 | G-CAND-105 | 移交 B05-03：多页入队资格与去重随簇承载；登记见卷三 §7 | 移交 |
| 18 | 100 | G-CAND-106 | 移交 B05-03：进程内生命周期随簇承载；登记见卷三 §7 | 移交 |
| 19 | 101 | G-CAND-107 | 移交 B05-03：24h 缓存窗口与到期回收随簇承载；登记见卷三 §7 | 移交 |
| 20 | 102 | G-CAND-108 | 移交 B05-03：TTL 起点/不续期/合法替换随簇承载；登记见卷三 §7 | 移交 |
| 21 | 103 | G-CAND-109 | 移交 B05-03：退出/崩溃丢弃随簇承载；登记见卷三 §7 | 移交 |
| 22 | 104 | G-CAND-110 | 移交 B05-03：四要件命中与安全失效随簇承载；登记见卷三 §7 | 移交 |
| 23 | 594 | GM-012 | src/server/platform/works/backfill.js（绑定触发的补扫作业）→ works/admission.js（准入/去重与 work 身份、跨源两级（work/页）归同唯一权威：判定顺序与枚举 §2.2(b)） | SRV |
| 24 | 595 | GM-060 | src/server/platform/priority.js（永久失效换源输入 P>Y>D，限同页行集）→ failure.js（确认门）、works/availability.js（本地字节不删；页谓词与 pending 行为见 §2.2(b)，残余见卷三 §9.4） | SRV |
| 25 | 596 | GM-068 | —（不涉及，转指 seq 606；不写实现） | — |
| 26 | 597 | GM-069 | —（不涉及，转指 seq 606；不写实现） | — |
| 27 | 598 | GM-076 | src/server/platform/failure.js（临时故障预览回退许可，限同页来源；正式面不改：P 失败→等 P 重试、同页方许可 Y/D）→ priority.js（五断言见卷三 §11 行 13；残余见卷三 §9.4） | SRV |
| 28 | 599 | GM-082 | 负向核验：admission 管线、任务路由、控件枚举无 R18 过滤分支 | 负向 |
| 29 | 600 | GM-084 | —（不涉及，转指 seq 606；不写实现） | — |
| 30 | 601 | GM-086 | src/server/platform/works/versions.js + db/migrations/007_platform.sql（work/work_version 含页列，页标识卷一 §2.2(b)；外键目标 §2.1） | SRV/DB |
| 31 | 602 | GM-087 | src/server/platform/works/admission.js（旧 PID 新内容→同 work 新版本行；准入字段与 594 同源） | SRV |
| 32 | 603 | GM-208 | src/server/platform/works/availability.js（全部来源永久失效→不置失效；本地字节状态保留；多源样本构造见卷三 §11 行 13） | SRV/接缝 |
| 33 | 604 | GM-209 | src/server/platform/works/metadata.js（变则更新、不重下、不重复行；两次访问假路径卷三 §11 行 6） | SRV |
| 34 | 605 | GM-210 | src/server/platform/works/metadata.js（调度侧负向：无定期全量回访任务类型） | SRV/负向 |
| 35 | 606 | GM-216 | 负向核验：admission/字段清单/控件无 AI 判别、排除、筛选 | 负向 |
| 36 | 607 | GM-231 | src/server/platform/works/availability.js（重扫缺项→不置失效、无置位调用） | SRV |
| 37 | 608 | GM-296 | src/server/platform/works/availability.js（唯一置失效入口＝来源确认删除；状态载体 work_source.status） | SRV |
| 38 | 609 | GM-309 | src/server/platform/works/metadata.js（标签再访问覆盖；不重下、不重复） | SRV |
| 39 | 610 | GM-310 | src/server/platform/priority.js（标签维序表 Y>D>P；三序表独立；跨源证据归同见卷一 §2.2(b)，P 为有效最高源时依序取用） | SRV |
| 40 | 611 | GM-311 | src/server/platform/works/metadata.js（只落最高优先源标签、不合并）→ priority.js（Y/D/P 依序取有效最高源） | SRV |
| 41 | 612 | GM-312 | 负向核验：本批不新增任何标签展示位（B02 无卡片 UI 改动）；展示验收＝跨批引用 seq 1040→B05（已登记） | 负向/接缝 |
| 42 | 613 | GM-329 | src/server/platform/failure.js（标签侧永久失效：保留既有、下次再访问整体替换）→ works/metadata.js（替换时按 Y>D>P 取当时有效最高源，含 P） | SRV |
| 43 | 811 | GM-119 | src/server/platform/cache-governor.js（保护集含离线浏览必需响应）→ 读取路径接缝 B05/B06 | SRV/接缝 |
| 44 | 812 | GM-134 | src/server/platform/accounts/login.js（失效事实＋publish 事件）→ 展示接缝 B08 | SRV/接缝 |
| 45 | 813 | GM-135 | src/server/platform/sessions.js（恢复事件触发；消费回调注入）→ 执行器接缝 B06（RUN-04） | SRV/接缝 |
| 46 | 814 | GM-174 | 负向核验：src/web 无跨页同步（BroadcastChannel 等 0 命中）；server 无互斥/同步设施；基线缺件只登记不判已验 | 负向 |
| 47 | 815 | GM-178 | src/server/platform/connection-state.js（ping 端点）→ src/web/platform/ConnectionBanner.vue（异常可见、内容保留、自动重连） | SRV/UI |
| 48 | 816 | GM-179 | src/web/api.js（失败明示、按钮不置灰、无指令队列）→ connection-state.js | UI/SRV |
| 49 | 817 | GM-180 | —（不涉及，choice=取消；不写实现） | — |
| 50 | 818 | GM-188 | src/server/platform/port-pool.js（前台/后台层级常量与排序；相对次序，无抢占） | SRV |
| 51 | 819 | GM-189 | src/server/platform/limits.js（参数表逐项溯源；后发例外按 seq 92/93 原文取值；无新设置项） | SRV |
| 52 | 820 | GM-192 | src/web/main.js（加载零查新请求，负向断言） | UI/负向 |
| 53 | 821 | GM-196 | src/server/platform/limits.js（限速沿用溯源；403/429 不绕过，与 seq 49 同向） | SRV |
| 54 | 822 | GM-212 | src/server/config.js（仅回环绑定断言）→ 负向枚举（0.0.0.0/自启/启动器=0）；旧版取值缺件只登记 | SRV/负向 |
| 55 | 823 | GM-214 | 负向核验：无自启注册项；main.js 仅手动启动；标签关闭不停服（进程存活断言） | 负向/SRV |
| 56 | 824 | GM-215 | 负向核验：无第二种打开方式/浏览器选择设置项；旧版方式缺件只登记 | 负向 |
| 57 | 1036 | G09 | src/server/platform/priority.js（两维适用对象不混用） | SRV |
| 58 | 1044 | G16 | src/server/platform/accounts/login.js（P/D 登录流程与页面数据；假登录链卷三 §11 行 1—4）→ src/web/platform/AccountPanel.vue（入口）；Y 登录入口负向；提醒展示接缝 B08 | SRV/UI/接缝 |
| 59 | 1072 | RUN-06 | src/server/platform/priority.js + failure.js（回退不改正式面：来源选择/字节/命名三不变断言） | SRV |
| 60 | 1081 | R09-FRESH-01 | 随 seq 90（同组用例，证据不双计） | SRV |
| 61 | 1082 | R09-CACHE-01 | 随 seq 91（同组用例，证据不双计） | SRV |
| 62 | 1083 | R09-PORT-01 | 随 seq 92（同组用例，证据不双计） | SRV |
| 63 | 1084 | R09-IMAGE-SHARED-03 | 随 seq 93（同组用例，证据不双计） | SRV |
| 64 | 1085 | R09-DETAIL-BG-01 | 随 seq 97 移交 B05-03（登记见卷三 §7） | 移交 |
| 65 | 1086 | G-CAND-108 | 随 seq 102 移交 B05-03（登记见卷三 §7） | 移交 |
| 66 | 1087 | G-CAND-109 | 随 seq 103 移交 B05-03（登记见卷三 §7） | 移交 |
| 67 | 1088 | G-CAND-110 | 随 seq 104 移交 B05-03（登记见卷三 §7） | 移交 |
| 68 | 1090 | S03-1 | src/server/platform/adapters/registry.js（现状集合默认启用；K 验收前置门控） | SRV |
| 69 | 1091 | S03-2 | src/server/platform/priority.js（三序表独立、不可破坏子序列、插位自由） | SRV |
| 70 | 1094 | S06 | src/server/platform/network-health.js（四件能力单一子系统；无守护进程/页面/硬编码环境；代理转发假路径卷三 §11 行 11） | SRV |
| 71 | 1095 | S08 | —（不涉及，解释纪律；不写实现） | — |
| 72 | 1096 | S08-1 | src/server/platform/accounts/repository.js（三字段白名单、无备注列）→ AccountPanel.vue（无编辑入口） | SRV/UI/DB |
| 73 | 1097 | S08-2 | src/server/platform/accounts/repository.js（二次确认＋凭据移除，覆盖受控浏览器会话；不触远端）→ routes.js | SRV |
| 74 | 1098 | S08-3/Pixiv | src/server/platform/accounts/login.js（受控浏览器、CDP 提取验证、加密保存复用；假登录链卷三 §11 行 1—2） | SRV |
| 75 | 1099 | S08-3 | src/server/platform/accounts/login.js + routes.js（入口整合）→ 负向：独立登录浏览器导航 0 命中 | SRV/负向 |

计数核对：本批实现/接缝 56 行、移交 B05-03 14 行（seq 95—104 主 10 行＋重复登记 1085—1088 4 行）、不涉及 5 行（序号 25/26/29/49/71）＝75；seq 无缺号无重复。
