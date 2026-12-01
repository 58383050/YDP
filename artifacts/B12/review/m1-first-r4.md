B12_M1_FIRST_R4: FAIL

# B12 M1 整改后一审 r4（增量：43 行账实对齐 + 4 条阻断闭合）

## 1. 范围与取证

- 范围：`artifacts/B12/m1-guards-fix-r3.md` §A 的 43 行（880、884—887、889—912、914—917、921—930）逐行判；另判 §B 六条（888/913/839/862/878/849）、§C（833/945）、§D（832）、918、920、账目两载体。
- 不判：971 的 FS023×GM_F09（`rulings.md` R-01 已裁）、NO_GRILL 十行口径、其余 20 份守卫的断言强度。
- 取证：43 行全量核 `id`／`loc`／`ev` 存在性（脚本解析 §A 表后逐条 `fs.existsSync`）；正文抽读 15 行（880、886、896、902、906、909、910、916、924、926、927、928、897、893、917）；§B 六份用例各单跑一次；`rg` 复跑 §D/§C 两条；两份账目载体逐行比对。
- 未跑全量 `node --test`、build、四校验器（派单 §5 明确不在本轮范围）。

## 2. §A 43 行判定

| seq | id 对 | 义务段对 | 实现/证据对 | 判定 |
|---|---|---|---|---|
| 880 | PF-052 ✓ | feature+note 一致 | `content-key.js:5,9`／`download/repository.js:26,205` 存在；728 断言摘要唯一、726 断言同字节跨路径共享／不同版本分立，承担「作品身份强于纯文件名」 | PASS（W-01） |
| 884 | PF-056 ✓ | 一致 | 741 长期缓存跨重启＋写盘失败回滚；743 无全站清空路由、按画师清理（R-01 取 GM 侧） | PASS |
| 885 | PF-057 ✓ | 一致 | 69 容量上限持久化、缩小安全淘汰 LRU、非法值 400；791 失效预览不写盘 | PASS |
| 886 | PF-058 ✓ | 一致 | `preview.spec.js:225` 无独立多页模式、`preview-model.test.js:70` 单页/多页身份、`preview.spec.js:107` 原图实际像素；`cover/fetcher.js:56-67` 尺寸/格式与动图排除 | PASS（W-02） |
| 887 | PF-059 ✓ | 一致 | `rotate-download.spec.js:18,63,142` 实时 +90°／多页各自角度；`rotation-model.test.js:11` 唯一写入口 | PASS |
| 889 | PF-061 ✓ | 一致 | `rotation-model.test.js:25` 点击瞬间读实时角度；`738-redownload-tier-angle-rot.test.js:13` 落盘带 angle 与 .rot | PASS |
| 890 | PF-062 ✓ | 一致 | `naming.test.js`「566 旋转记录随改名同步更新」；`rotate-download.spec.js:63` 角度按卡片身份、p0/p1 分立 | PASS |
| 891 | PF-063 ✓ | 一致 | `external-links.test.js:38` 作品页按来源行取路径；`tag-display.spec.js:178` 作品 ID 外链 | PASS |
| 892 | PF-064 ✓ | 一致 | `external-links.test.js:52,59` 标签页按站别；`tag-display.spec.js:164` 点击标签走平台标签列表 | PASS |
| 893 | PF-065 ✓ | 一致 | `tag-display.spec.js:34,45` 原文恒显、译名并列 | PASS |
| 894 | PF-066 ✓ | 一致 | `tag-display.spec.js:52` 选文不跳变、`:70` 迟到译表不改写已选文本 | PASS |
| 895 | PF-067 ✓ | 一致 | `726-display-row-single-point.test.js:1` 展示 ID 与三类外链取服务端可用行；`tag-display.spec.js:178` | PASS |
| 896 | PF-068 ✓ | 一致 | `726-display-row` 同源两行只取可用行；`tag-display.spec.js:133` 无纠错词典、`:197` 无标签导出 | PASS |
| 897 | PF-069 ✓ | 一致 | `798-pending-confirm.test.js:12,24` 非图像字节待确认、确认前库内无成功记录；`800` 重启恢复 | PASS |
| 898 | PF-070 ✓ | 一致 | `809-restore-composite-download.test.js:1` 复合身份批量入队；`798` 逐条确认 | PASS |
| 899 | PF-071 ✓ | 一致 | `712-no-batch-download.test.js:1` 批量拒绝不落任务；`712-single-batch-gate.test.js:1` 无批量词汇 | PASS |
| 900 | PF-072 ✓ | 一致 | `708-explicit-click-only.test.js:1` 浏览不建任务；`722` 无自动损坏处理公开面 | PASS |
| 901 | PF-073 ✓ | 一致 | `path-config.test.js` 迁移后路径指向新目录；`769` 备份目录随图库 | PASS |
| 902 | PF-074 ✓ | 一致 | `721-real-original-skip.test.js:1` 已有真实原文件跳过建任务（不导入索引）；`517` 离线不误判缺图 | PASS |
| 903 | PF-075 ✓ | 一致 | `738-redownload-tier-angle-rot.test.js:13` 原图字节不变；`738-deleted-redownload.test.js:1` 删除/恢复只改状态 | PASS |
| 904 | PF-076 ✓ | 一致 | `736-per-card-status.test.js:7` p0/p1 状态各异；`726-shared-status-consumers`＋`726-badge-source-split` | PASS |
| 905 | PF-077 ✓ | 一致 | `714-continuous-retry.test.js:6` 自动重试；`728-queue-dedupe.test.js:1` 在队不重复建任务；`725` 仅自动重试 | PASS |
| 906 | PF-078 ✓ | 一致 | `708-frontend-download-wiring.test.js:10,35` 下载入口仅提交 `/api/download/request`、失败按真实响应回执；`1066` 不换站 | PASS（W-03） |
| 907 | PF-079 ✓ | 一致 | `738-deleted-redownload.test.js:1` 主动重下清删除标记；`738-redownload-tier-angle-rot.test.js:13` | PASS |
| 908 | PF-080 ✓ | 一致 | `paging.spec.js` 首屏 40＋更多 45；`684-baseline-entry-points.test.js:1` 基线入口 | PASS |
| 909 | PF-081 ✓ | 一致 | `1041-stream-wiring.test.js:60` 事件表恰八类＋open（无额外同步事件）；`684-shared-cursor-broadcast` 既有行为 | PASS（W-04） |
| 910 | PF-082 ✓ | 一致 | `684-round-complete-once.test.js` 完成只重排一次、重复 completeRound 不再推进；`1053` A01 入既有重要区位次 | PASS |
| 911 | PF-083 ✓ | 一致 | `746-visible-priority-and-pool-tier.test.js:1` visible→imminent→rest 顺序；`744` 占位与已加载同构 | PASS |
| 912 | PF-084 ✓ | 一致 | `preview.spec.js:1` 打开预览；`preview-keys.spec.js:1` 四档缩放与键位 | PASS |
| 914 | PF-086 ✓ | 一致 | `532-display-prefs.spec.js:1` 保存偏好即时重排、显示尺寸；`84-preference-package.spec.js:1` 偏好包 | PASS |
| 915 | PF-087 ✓ | 一致 | `918-no-auto-stream-switch.test.mjs:26-40` 枚举真实路由无 hot/favorite/tag-stream；`waterfall.spec.js` 无收藏/随机入口 | PASS |
| 916 | PF-088 ✓ | 一致 | **证据不承担义务**：`blacklist.spec.js:19-295` 九条全为用户黑名单 CRUD；`admission.spec.js:17` 唯一用例为相似轮不发请求；均未断言「按源站标签成人过滤缺席／不额外过滤合格成人作品」 | **FAIL** |
| 917 | PF-089 ✓ | 一致 | `920-source-platform-filter.test.mjs:10-19` 真实路由无来源选择入口、ViewFilterControl 只严格/宽松与已选来源；`1068-keep-position` 保位 | PASS |
| 921 | PF-093 ✓ | 一致 | `1055` 未读生命周期、`1056` 分区排序、`1057` 状态变更重未读 | PASS |
| 922 | PF-094 ✓ | 一致 | `1045-archive-pending-dialog`＋`1046-binding-candidate-entry`＋`1045-pending-archive-entry`：侧栏汇总卡与入口，无独立审核页 | PASS |
| 923 | PF-095 ✓ | 一致 | `718-completed-history.test.js:1` 完成移出运行面板、本次运行历史；`739-session-history.test.js:1` | PASS |
| 924 | PF-096 ✓ | 一致 | **证据不承担义务**：`40-no-sleep-prevention.test.mjs:9`（睡眠）、`db.test.js:115-137`（迁移）、`routes-m4.test.js:7-30`（hash 路由）均非「诊断日志保留／不建独立日志页／不丢审核证据」 | **FAIL** |
| 925 | PF-097 ✓ | 一致 | `1057:43` 状态变更重未读；`714` 重试；`1048-crawl-failure-provider` 抓取失败卡 | PASS |
| 926 | PF-098 ✓ | 一致 | `1-snooze-endpoint.test.js` 暂缓落库、期内不推进；`review.test.js:73` 暂不处理留待办并计数 | PASS |
| 927 | PF-099 ✓ | 一致 | **证据不承担义务**：`81-no-rights-fields.test.mjs:36`（权利字段）、`routes-m4.test.js:7`（hash 路由）、`review-workbench-failure.spec.js:30`（写请求失败反馈）——无前端异常诊断链、无凭据不外泄断言 | **FAIL** |
| 928 | PF-100 ✓ | 一致 | **证据不承担义务**：`517-offline-startup-presence.test.js:13,31`（图库目录迁移）、`769-backup-dir-config.test.js:10`（备份目录配置）；loc `migration/preflight.js` 亦为目录迁移，均非「旧缓存/任务不入新库、旧数据一律不继承」 | **FAIL** |
| 929 | PF-101 ✓ | 一致 | `768-daily-at-most-once.test.js:1` 同日至多一份；`781-daily-manual-same-coverage.test.js:1` 同生成器同覆盖 | PASS |
| 930 | PF-102 ✓ | 一致 | `773-corrupt-recovery-mode.test.js:76` recovery/pending-restore；`781:12,31-35` 可单独完整恢复 | PASS |

统计：`id` 43/43 与 `ledger/BATCH_PLAN.csv` 一致；`loc` 43/43 与两份载体逐字一致且文件全部存在；`ev` 文件全部存在（894/915/917 三行报告多出的括注未进载体，见 W-05）。

## 3. §B 六条证据修正

| seq | 新 ev | 文件存在 | 单跑末行 | 判定 |
|---|---|---|---|---|
| 888 | `tests/integration/b12/888-preview-detail-rotates.test.mjs:8,30-40` | ✓（原 `tests/unit/b12` 路径已不存在） | `EXIT=0`，`# tests 1 / # pass 1 / # fail 0` | PASS |
| 913 | `tests/integration/b12/913-cross-image-navigation-preserves-position.test.mjs:8,26-27,40-55` | ✓ | `EXIT=0`，`1 / 1 / 0` | PASS |
| 839 | `tests/integration/b12/839-legacy-p-auth-entry.test.mjs:19,25-40` | ✓（账目已连新守卫） | `EXIT=0`，`1 / 1 / 0` | PASS |
| 862 | `tests/integration/b12/862-no-daily-global-round.test.mjs:26,61-73` | ✓ | `EXIT=0`，`1 / 1 / 0` | PASS |
| 878 | `tests/unit/b12/878-login-fault-vs-network.test.mjs:122-157,185-208` | ✓ | `EXIT=0`，`2 / 2 / 0` | PASS |
| 849 | `tests/integration/attribution/decisions-correct.test.js:79-96` | ✓；`fill.json`／`rule-table.md` 的 `.loc` 已无 `reminder-type-negative.js` | `EXIT=0`，`4 / 4 / 0` | PASS |

## 4. §C 833 / 945

- **833（PF-005）**：`未实现` 成立。`src/server/attribution/confirm.js:77-93`（`confirmArtistLabel`）与 `:159-173`（`confirmAccountBinding`）在无证据时仍 `setItemStatus(..., 'resolved')` 并写绑定，与「确认证据闸」相反；`owed=B12-DEBT-01`，`debt.md` 具名条目写明缺口位置与将来验收（真库＋真审核 HTTP 缺证据保持 open、不写归属）。PASS。
- **945（PF-117）**：`未实现` 成立。`rg -n 'checkArchivedAccounts' src tests` 仅 `src/server/account-health/probe-runner.js:100,125`（定义/返回）与 `tests/integration/account-health/runner-core.test.js:163`（测试直调），组合根无接线；`owed=B12-DEBT-03`，条目写明「真进程触发复查并写回状态流转」的验收条件。PASS。
- 两行 `depends` 均未误写 `@Bxx`（本批自身缺口，不是待依赖），与 `debt.md` §一一致。

## 5. §D 832

- `rg -n '\brenameArtistFolder\b' src` → 仅 `src/server/library/renamer.js:36`（注释）、`:124`（定义）、`:311`（公开返回），无生产调用；`未实现` 成立，`owed=B12-DEBT-02` 在 `debt.md` §一，最小改动点写明为 `src/server/http/routes.js:85-89` 的 `onNameOrder` 回调经 `library.renamer.renameArtistFolder` 触发，且明确「须另立施工单」，本单未动 `src/`（`src/` 最新 mtime 仍为 2026/11/28）。PASS。

## 6. 918 / 920

- **918（PF-090）**：账目 `ev` 已改为 `tests/e2e/artist-panel/selection.spec.js:62,97`（Ctrl+A 全选当前结果、Ctrl+点击单项）＋`tests/e2e/artist-panel/fast-scroll.spec.js:1`（快速定位滑块），并注明 B12 的 `918-no-auto-stream-switch` 实测对象是 915／PF-087、不作本行证据。`loc` 的 `PanelList.vue:122,131`／`FastScroll.vue:2` 存在。判定 PASS（锚点瑕疵见 W-06）。
- **920（PF-092）**：原件 `PF_CURRENT.json` 为 `status=NO_GRILL`（UI-01—UI-08 待用户裁决），账目记 `未实现`，`gap` 明写「原件 NO_GRILL 未决，不得自行宣布可测口径」并说明 `920-source-platform-filter` 实测对象是 917／PF-089。状态与原件一致。PASS。

## 7. 账目两载体

- `fill.json`：162 行＝**147 已实现／2 待依赖／13 未实现**。
- `rule-table.md`：162 行（162 个唯一 seq）＝**147 已实现／2 待依赖／13 未实现**。
- 逐行比对：162 行状态零差异；本次改动的 43 行＋832/833/839/849/862/878/888/913/918/920/945 共 54 行，`id/loc/plan/ev/status` 两载体零差异。守恒成立。
- 830／842 `depends=["@B02"]` 未变（不在本轮改动面）。

## 8. 阻断与观察

**FAIL-01 seq 916（PF-088）证据不承担义务。**
位置：`artifacts/B12/rule-table.md:99`、`artifacts/B12/fill.json:632`（ev 列）。
复现：`tests/e2e/waterfall/blacklist.spec.js` 九条用例（`:19,81,129,223,240,254,267,281,295`）全为用户黑名单读取/添加/删除/剪贴板导入；`tests/e2e/waterfall/admission.spec.js:17` 唯一用例为「封面未就位不发相似轮请求」。无一条断言「按源站标签的成人内容过滤缺席」或「合格成人作品不被额外过滤」。
与本轮整改的关联：该行属本轮 43 行重排，`loc` 已换到 `BlacklistModal.vue`／`waterfall/filter.js`，但 `ev` 仍取黑名单 UI 与相似轮准入，未换到该义务的行为面（现存可用面：`tests/unit/waterfall/filter.test.js:12` 断言「不擅自加成人过滤：名单外的任何标签不因语义被过滤」）。

**FAIL-02 seq 924（PF-096）证据不承担义务。**
位置：`artifacts/B12/rule-table.md:107`、`artifacts/B12/fill.json:689`。
复现：`tests/unit/b11/40-no-sleep-prevention.test.mjs:9`（下载期间不阻止闲置睡眠）、`tests/integration/server/db.test.js:115-137`（迁移建表/可重复/唯一约束）、`tests/unit/web/routes-m4.test.js:7-30`（`#/dashboard/task/:id` 解析）。三条均不触及「诊断日志保留」「不建独立日志页」「不丢审核证据」。
与本轮整改的关联：`loc`（`logs/routes.js:1`、`error-report.js:3`）已是 PF-096 的实现面，但 `ev` 未同步换到日志域（现存可用面：`tests/integration/logs/logs-domain.test.js`「825-2 日志清理不影响长期管理记录」「827 GET /api/logs 可搜索」、`tests/e2e/dashboard/logs-modal.spec.js`）。

**FAIL-03 seq 927（PF-099）证据不承担义务。**
位置：`artifacts/B12/rule-table.md:110`、`artifacts/B12/fill.json:710`。
复现：`tests/integration/b11/81-no-rights-fields.test.mjs:36`（作品面无许可/再分发/署名/来源证明字段）、`tests/unit/web/routes-m4.test.js:7`（hash 路由）、`tests/e2e/review-workbench-failure.spec.js:30`（审核台写请求失败的 UI 反馈）。无一条从「前端异常」触发诊断展示，也无一条断言凭据不外泄。
与本轮整改的关联：`loc`（`error-report.js:3`、`logs/routes.js:1`、`NotificationSidebar.vue:39`）是 PF-099 实现面，`ev` 仍借用相邻域的用例（现存可用面：`tests/integration/logs/logs-domain.test.js`「1104 前端异常采集→传输→脱敏→持久化链」「826 反例：Cookie/Basic/Proxy-Authorization 两处 0 命中原始凭据」）。

**FAIL-04 seq 928（PF-100）证据不承担义务。**
位置：`artifacts/B12/rule-table.md:111`、`artifacts/B12/fill.json:717`。
复现：`tests/integration/migration/517-offline-startup-presence.test.js:13,31`（图库根离线不误判缺图、启动核查接线）、`tests/integration/backup/769-backup-dir-config.test.js:10`（默认备份目录与自定义目录）。两条均属 B07 图库迁移/备份目录，不涉及「旧缓存或任务向新版 DB 迁移已撤销」「旧数据一律不继承」；`loc` 指向的 `src/server/migration/preflight.js:1` 亦为目录迁移预检。
与本轮整改的关联：该行属 43 行重排，`loc/ev` 被对齐到「迁移」字样的邻近实现，但义务是旧数据不继承（冷启动不导入）（现存可用面：`tests/integration/misc-search/526-batch-persist.test.js:114-132` 断言旧状态文件 `.yande_state.json` 原样保留、不被读取或导入）。

**WARNING（不阻断）**

- W-01 880：`ev` 断言的是内容摘要身份（同字节跨路径共享、不同版本分立），未直接断言「按作品源 ID」键；`feature` 的「源 ID」与 `note` 的「作品身份强于纯文件名」只落实了后者。
- W-02 886：Q67 动图排除未在 `ev` 中，实际覆盖在 `tests/integration/image/80-static-formats-chain.test.js:130-141`（APNG/动画 JXL 全链排除），建议补锚。
- W-03 906：`ev` 未直接断言「无 `window.open`／`<a download>` 浏览器回退」，只证明下载入口走 `/api/download/request` 且失败如实回执。
- W-04 909：缺席性证据来自 `1041-stream-wiring.test.js:60` 的「事件表恰八类＋open」，没有一条显式「无跨标签同步端点」的路由枚举。
- W-05 894/915/917：报告 `ev` 多出括注（`:70`、「反证见同类自查」），两份载体未收录；载体间一致，仅报告与载体文本有差。
- W-06 918：`fast-scroll.spec.js:1` 是注释行，实际用例在 `:74`，锚点应改为 `:74`。
- W-07 927／924 的 `loc` 与 `ev` 分属不同域（loc 对、ev 错），建议一并修正，避免二次串位。

## 9. 结论

- 43 行中 39 行 id／义务段／实现／证据四项对齐；4 行（916、924、927、928）`ev` 仍指到其它规则的行为面，属「证据不成立」，按派单 §2 判 FAIL。
- §B 6/6、§C 2/2、§D 1/1、918、920 全部成立；两份账目载体 162 行守恒且逐行一致。
- 本轮未发现产品源码改动（`src/` 最新 mtime 2026/11/28 20:05:16），FAIL 均为记账证据问题，不是运行失败。

A=39/43 B=6 FAIL=4
