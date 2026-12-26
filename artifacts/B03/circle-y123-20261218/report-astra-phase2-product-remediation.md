# 第二阶段身份与署名整改交接

基线 7562eb7 及既有未提交成果。对照 report-group-phase2-tests-red.md §3.2、前置清单、12 月 19 日裁定及两份旧拆分报告。仅改产品，未运行测试、构建、门禁、服务或迁图，未提交。下列行号相对 src。

- 537、538、548、549、472、497、1046。过去 splitFrom 绕过人工保护。server/identity/credit-import.js:33,82,158 在启动 splitLocal 与下载归属 creditOwner 遇手动账号迁出时只发待办，纯社团作品不自动迁。split-candidate.js:14,33,74,175 在用户明确拆分时重核原档、账号、候选和首署文件，复用 importCredit 事务。web/shell/BindingCandidateDialog.vue:24,67,112 复用通知确认和独立建档入口，保留走 confirm，拆分走 deny + createIndependentArtist。binding.js:274 复核留档。远端登记和侧栏唯一同名限制沿用 societies.js。
- 25、539、551、1098。之前把全部署名当成同等归属证据，多个 UID 又一律阻止收敛。server/identity/input-resolve.js:250 仅验证模式保留每个标签，discovery-requests.js:55 按 creditIndex 取首位个人。startup-discovery.js:184,378 完整轮取同站作品并汇合目录证据，startup-arbitration.js:28,36,103–171 逐 UID 核算独立作品，双有效不抢绑。后者也供 profile-discovery、firstparty-discovery 调用。candidate-reads.js:4,35、account-guard.js:25、artist-links.js:162、binding.js:232 将可证实仅参与的旧待办保留为素材，排除通知、人工确认和主页反查，允许后续真实首署证据。原始数据库行仍为 pending，统计时须区分可操作待办。
- 594。server/platform/adapters/gallery-booru.js:30 和 server/wiring/startup-identity.js:41 区分作品署名查证与 profileRequester 名字索引，只允许独署匹配进入 G/R34 名字桥。
- 551、549、835。server/identity/binding.js:104–125,361 和 split-candidate.js:193 统一同站上限与中文 409，供来源管理、候选确认、归档恢复、独立建档调用。web/artist-panel/SearchCandidates.vue:113 显示后端错误。未改勾选写入。

## 交 group 核验

1. 复跑红态清单与相邻绿态。549-general-circle-identity.test.mjs:78,96–97 将 addAccount 的数字返回值再取 .id，见 repository.js:179，前次在 90 行已失败。请核实测试取值，不改仓储接口。
2. 1098-startup-source-discovery.test.mjs:59,62,312 仍期望非首位 102 待确认。25-local-work-name-consensus.test.mjs:53、1098-cross-source-discovery.test.mjs:55–74 的合绘旧预期也需对照最新裁定。835 手动输入的多候选选择沿用原入口，未扩展链接导入。
3. 补验 1B 两按钮、重复扫描、过期候选和迁图回滚，Y 首位不一致继续查、3A 两候选选择及拒绝后的勾选、25-startup-throughput 跨站冲突、551/539 一手站多账号。完整轮会读取未绑定分类站全部本地作品，需观察大目录请求量。未进行实机或生产验证。