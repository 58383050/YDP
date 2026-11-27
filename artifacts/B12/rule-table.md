# B12 规则对照表

- 记录数：162
- 原文来源：`ledger/rules.jsonl`（派生自 `_intake/extracted/R275_D018/02_现行规则原件_已修正/`）
- 四列判定来源：`artifacts/B12/fill.json`
- 复跑：`node tools/export-batch-table.mjs B12`；校验：`node tools/verify-batch-table.mjs B12`
- 「原文」列由导出器逐字填入，不得手改；判定列只回答落点、判法、验法，不复述规则。
- 状态取值：已实现 / 待依赖（须在 fill.json 写 depends 数组） / 不符 / 未实现 / 不涉及。「已实现」须附 `文件:行` 或用例名；「不涉及」须附包内证据编号。

| 序号 | seq | 规则ID | 原件 | 条目 | 原文（逐字，字段换行以 `<br>` 表示） | 实现位置 | 验收计划 | 证据 | 状态 |
|---:|---:|---|---|---:|---|---|---|---|---|
| 1 | 829 | PF-001 | PF_CURRENT.json | 1 | feature: 已核验跨站画师身份统一归档<br>status: LOCKED<br>refs: Q1/Q2/Q3/Q74<br>note: 严格证据，人工绑定优先；旧同名捷径不生效 | （待填） | （待填） | （待填） | （待填） |
| 2 | 830 | PF-002 | PF_CURRENT.json | 2 | feature: Y主页证据提供画师主页链接<br>status: LOCKED<br>refs: Q3/Q74/Q5<br>note: 旧 web/artist-list.js:144 画师列表的P/Y/D主页链接确有点击直接打开行为；Q3/Q74仅规定身份证据可信度与核验，未明确要求保留画师列表中的“主页一键打开”。候选G-CAND-03，不把链接等同跨站自动身份确认。 【v6.88现行覆盖：原PENDING已经后发Locked结案，旧原因仅作历史记录。】 | （待填） | （待填） | （待填） | （待填） |
| 3 | 831 | PF-003 | PF_CURRENT.json | 3 | feature: P来源作者作品归属先核查UID<br>status: LOCKED<br>refs: Q1/Q2/Q74;Q324-Q327<br>note: 不得借来源错误关联其他画师 | （待填） | （待填） | （待填） | （待填） |
| 4 | 832 | PF-004 | PF_CURRENT.json | 4 | feature: 作者自动更名与原图同目录一致<br>status: LOCKED<br>refs: Q213/Q289/Q291/Q293;F08-PATH-01<br>note: 用户已有路径保护决定，重建数据库阶段不搬旧图 | （待填） | （待填） | （待填） | （待填） |
| 5 | 833 | PF-005 | PF_CURRENT.json | 5 | feature: 人工修正来源账号P UID与D标签<br>status: LOCKED<br>refs: Q1-Q3;S10-2-B<br>note: 只有经人工批准与明确证据才能形成有效关联 | （待填） | （待填） | （待填） | （待填） |
| 6 | 834 | PF-006 | PF_CURRENT.json | 6 | feature: 新增来源关联时人工填写核对证据<br>status: LOCKED<br>refs: Q1/Q2;S10-2-B<br>note: 审核证据与日志已锁；字数上限属实现细节 | （待填） | （待填） | （待填） | （待填） |
| 7 | 835 | PF-007 | PF_CURRENT.json | 7 | feature: P来源作者主页必须输入UID/主页而非作品PID<br>status: NO_GRILL<br>refs: Q1/Q2/Q74<br>note: 输入合法性和避免错误身份绑定的正确性要求 | （待填） | （待填） | （待填） | （待填） |
| 8 | 836 | PF-008 | PF_CURRENT.json | 8 | feature: 同平台多作者账号管理<br>status: LOCKED<br>refs: Q131/Q185;S08<br>note: 已有多账号冲突及手动绑定规则 | （待填） | （待填） | （待填） | （待填） |
| 9 | 837 | PF-009 | PF_CURRENT.json | 9 | feature: 账号视图只公开昵称和UID等字段<br>status: LOCKED<br>refs: S08-1-B<br>note: 不展示其他敏感配置 | （待填） | （待填） | （待填） | （待填） |
| 10 | 838 | PF-010 | PF_CURRENT.json | 10 | feature: 移除本地账号会话时安全处理<br>status: LOCKED<br>refs: S08-2-A<br>note: 不视作关闭原站账号 | （待填） | （待填） | （待填） | （待填） |
| 11 | 839 | PF-011 | PF_CURRENT.json | 11 | feature: P旧浏览器认证及统一登录入口<br>status: LOCKED<br>refs: S08-3-B<br>note: 只沿用已被确认可用的登录方式 | （待填） | （待填） | （待填） | （待填） |
| 12 | 840 | PF-012 | PF_CURRENT.json | 12 | feature: D源登录失效处理入口<br>status: LOCKED<br>refs: A02;S08-3-B<br>note: 按已有登录失效处理 | （待填） | （待填） | （待填） | （待填） |
| 13 | 841 | PF-013 | PF_CURRENT.json | 13 | feature: Y源独立登录入口<br>status: REMOVED<br>refs: S08 A02<br>note: 原决定仅P/D登录失效入口 | （待填） | （待填） | （待填） | （待填） |
| 14 | 842 | PF-014 | PF_CURRENT.json | 14 | feature: K源独立账号与403诊断<br>status: LOCKED<br>refs: S02-C;K 403实际阻碍<br>note: 不伪报K成功接入或403已解决 | （待填） | （待填） | （待填） | （待填） |
| 15 | 843 | PF-015 | PF_CURRENT.json | 15 | feature: 作者来源证据全列表/主页概览<br>status: LOCKED<br>refs: F01身份与主页证据;S10-2-B<br>note: app/artist_homepages.py与web/supplement-review.js:74-80、87-90有来源主页与证据明细；S10-2-B明确人工待办须能打开充分证据详情，Q3/Q74限制身份确认。属已定的证据可查看功能，不另问独立“全列表”。 | （待填） | （待填） | （待填） | （待填） |
| 16 | 844 | PF-016 | PF_CURRENT.json | 16 | feature: P/Y/D作品来源显示与标签分别取优先来源<br>status: LOCKED<br>refs: S03-2-C;Q310/Q311<br>note: 图片P>Y>D与标签Y>D>P分别保持 | （待填） | （待填） | （待填） | （待填） |
| 17 | 845 | PF-017 | PF_CURRENT.json | 17 | feature: 已知补充源后台自动核对<br>status: LOCKED<br>refs: S13-B;S10-2-B<br>note: 撤销手动按钮不影响自动补源 | （待填） | （待填） | （待填） | （待填） |
| 18 | 846 | PF-018 | PF_CURRENT.json | 18 | feature: 单画师手动补源按钮<br>status: REMOVED<br>refs: S13-B<br>note: 已明文取消，不能从其他入口复活 | （待填） | （待填） | （待填） | （待填） |
| 19 | 847 | PF-019 | PF_CURRENT.json | 19 | feature: 补源专门进度展示页面<br>status: REMOVED<br>refs: S10-1-C<br>note: 自动后台补源仍在 | （待填） | （待填） | （待填） | （待填） |
| 20 | 848 | PF-020 | PF_CURRENT.json | 20 | feature: 所有来源/身份待办统一人工核对<br>status: LOCKED<br>refs: S10-2-B;Q1/Q2<br>note: 所有人工确认只通过已有统一入口 | （待填） | （待填） | （待填） | （待填） |
| 21 | 849 | PF-021 | PF_CURRENT.json | 21 | feature: 人工来源核对“Y来源PID错误”处理<br>status: LOCKED<br>refs: S10-2-B;Q1/Q2/Q74<br>note: app/source_review.py:59 Y 来源 PID 错误 -> unlink；已有S10-2-B明确保留人工来源归属审核、拒绝及审计证据，不以旧按钮强制新增审批类型。 | （待填） | （待填） | （待填） | （待填） |
| 22 | 850 | PF-022 | PF_CURRENT.json | 22 | feature: 人工来源核对“Y标签错误”处理<br>status: LOCKED<br>refs: S10-2-B;Q1/Q2/Q74<br>note: app/source_review.py:59 Y 标签错误 -> block；和PF-021不同的是排除错误标签匹配。S10-2-B保留已有人工核对与拒绝，不将错误标签关联自动接受；不新增标签筛选。 | （待填） | （待填） | （待填） | （待填） |
| 23 | 851 | PF-023 | PF_CURRENT.json | 23 | feature: 人工来源核对“合作/多画师作品”处理<br>status: REMOVED<br>refs: GM-098—GM-113 全段合作／跨画师处理决定已统一撤销；S10-2-B保留普通来源身份争议人工审核<br>note: “合作／多画师作品”作为特殊的跨画师归属放行功能不得因旧source_review.py的work操作复活；普通来源身份冲突继续依现行审核处理，不创造跨画师自动归属。 | （待填） | （待填） | （待填） | （待填） |
| 24 | 852 | PF-024 | PF_CURRENT.json | 24 | feature: 人工来源核对“为画师另一账号”处理<br>status: LOCKED<br>refs: Q131;S10-2-B<br>note: 已有多账号和人工绑定优先 | （待填） | （待填） | （待填） | （待填） |
| 25 | 853 | PF-025 | PF_CURRENT.json | 25 | feature: 人工来源核对“暂不处理”并保留待办<br>status: LOCKED<br>refs: S10-2-B;N07/N16<br>note: 审核未完成不能自动视为通过/已处理 | （待填） | （待填） | （待填） | （待填） |
| 26 | 854 | PF-026 | PF_CURRENT.json | 26 | feature: 人工来源核对“其他，见备注”的自由说明<br>status: LOCKED<br>refs: S10-2-B<br>note: app/source_review.py:59、76-87 “其他，见备注”本身不直接批准，只存文字并保持待核；S10-2-B明确保留证据、备注、暂缓与日志。 | （待填） | （待填） | （待填） | （待填） |
| 27 | 855 | PF-027 | PF_CURRENT.json | 27 | feature: 补充来源缺失提醒可针对画师/来源延期<br>status: LOCKED<br>refs: N01—N19及S10-2-B确定通知与人工待办；尚未找到针对某画师/来源“提醒延期”独立授权<br>note: 与PF-028合并为一组候选：先讨论是否允许暂缓提醒，再从功能细节核对1/2/4个月周期；不得把两个子项当两道独立新题。 【v6.88现行覆盖：原PENDING已经后发Locked结案，旧原因仅作历史记录。】 | （待填） | （待填） | （待填） | （待填） |
| 28 | 856 | PF-028 | PF_CURRENT.json | 28 | feature: 补源提醒反复暂缓周期为1/2/4个月<br>status: LOCKED<br>refs: 与PF-027为同一旧能力的周期细节，无匹配的明确现行延期周期Locked<br>note: 已合并候选组，先不独立提问；提醒延期不得改变抓取、身份证据、未处理审核记录。 【v6.88现行覆盖：原PENDING已经后发Locked结案，旧原因仅作历史记录。】 | （待填） | （待填） | （待填） | （待填） |
| 29 | 857 | PF-029 | PF_CURRENT.json | 29 | feature: 补源提醒暂缓不会修改抓取判断<br>status: NO_GRILL<br>refs: Q1/Q2;S10-2-B<br>note: 保证提醒交互不篡改证据的安全不变量 | （待填） | （待填） | （待填） | （待填） |
| 30 | 858 | PF-030 | PF_CURRENT.json | 30 | feature: P补充源404失败进入现有人工账户审核<br>status: LOCKED<br>refs: S10-2-B;A04/A05<br>note: 用已有审核入口，无独立补丁页面 | （待填） | （待填） | （待填） | （待填） |
| 31 | 859 | PF-031 | PF_CURRENT.json | 31 | feature: Y/D补充源归属明确后合并同作品记录<br>status: LOCKED<br>refs: Q12/Q131;Q310-Q311<br>note: 跨站关联遵守身份与相似规则 | （待填） | （待填） | （待填） | （待填） |
| 32 | 860 | PF-032 | PF_CURRENT.json | 32 | feature: 历史全量手动重扫<br>status: LOCKED<br>refs: Q218;S09/S13<br>note: 与手动新一轮查新不是同一操作 | （待填） | （待填） | （待填） | （待填） |
| 33 | 861 | PF-033 | PF_CURRENT.json | 33 | feature: 再次全局手动新一轮查新<br>status: REMOVED<br>refs: S09-B<br>note: 重复旧入口均须不可触发 | （待填） | （待填） | （待填） | （待填） |
| 34 | 862 | PF-034 | PF_CURRENT.json | 34 | feature: 每日定时开始全局新轮查新<br>status: REMOVED<br>refs: S09-B<br>note: 常规启动增量抓取不受影响 | （待填） | （待填） | （待填） | （待填） |
| 35 | 863 | PF-035 | PF_CURRENT.json | 35 | feature: 启动时自动增量发现新作品<br>status: LOCKED<br>refs: Q48;S09-B<br>note: 仍为正常自动增量而非定时新轮次 | （待填） | （待填） | （待填） | （待填） |
| 36 | 864 | PF-036 | PF_CURRENT.json | 36 | feature: 前台当前所选画师优先<br>status: LOCKED<br>refs: Q188;F04<br>note: 不牺牲后台恢复 | （待填） | （待填） | （待填） | （待填） |
| 37 | 865 | PF-037 | PF_CURRENT.json | 37 | feature: 按源站和本地代理端口控制负载<br>status: NO_GRILL<br>refs: S06-B;F14<br>note: 运行保护手段，不需用户决定具体实现 | （待填） | （待填） | （待填） | （待填） |
| 38 | 866 | PF-038 | PF_CURRENT.json | 38 | feature: P作者作品全集校验并避免遗漏<br>status: LOCKED<br>refs: Q324-Q327;F04<br>note: 新旧作品准入及阶段门控已决定 | （待填） | （待填） | （待填） | （待填） |
| 39 | 867 | PF-039 | PF_CURRENT.json | 39 | feature: P多页真实尺寸逐页核验<br>status: LOCKED<br>refs: Q28;U00b;Q324<br>note: 尺寸缺失先缓入而非伪造 | （待填） | （待填） | （待填） | （待填） |
| 40 | 868 | PF-040 | PF_CURRENT.json | 40 | feature: Y老图历史扫描与本次结果去重<br>status: LOCKED<br>refs: Q18-Q20;Q324-Q327<br>note: 旧图不误作新图 | （待填） | （待填） | （待填） | （待填） |
| 41 | 869 | PF-041 | PF_CURRENT.json | 41 | feature: 抓取仅在身份/尺寸/相似处理完成后展示<br>status: LOCKED<br>refs: Q324-Q327<br>note: 拒绝不完整混入正式批次 | （待填） | （待填） | （待填） | （待填） |
| 42 | 870 | PF-042 | PF_CURRENT.json | 42 | feature: 页面切换时过期请求不得污染当前结果<br>status: NO_GRILL<br>refs: Q180;Q324-Q327<br>note: 正确性约束，保留行为无需问 | （待填） | （待填） | （待填） | （待填） |
| 43 | 871 | PF-043 | PF_CURRENT.json | 43 | feature: 网络暂时失败自动恢复当前页不用人工刷新<br>status: LOCKED<br>refs: Q50/Q76/Q280;S06<br>note: 错误恢复不等于全局手动新轮 | （待填） | （待填） | （待填） | （待填） |
| 44 | 872 | PF-044 | PF_CURRENT.json | 44 | feature: 分源429/超时/5xx区分自动重试<br>status: LOCKED<br>refs: Q76;Q280;S06-B<br>note: 不得绕过永久失效和身份冲突门控 | （待填） | （待填） | （待填） | （待填） |
| 45 | 873 | PF-045 | PF_CURRENT.json | 45 | feature: 已失败任务排队重试及断点恢复<br>status: LOCKED<br>refs: Q280;Q318<br>note: 新项目新任务有效，旧任务不迁移 | （待填） | （待填） | （待填） | （待填） |
| 46 | 874 | PF-046 | PF_CURRENT.json | 46 | feature: 任务超时/失败的用户友好原因<br>status: LOCKED<br>refs: S11-B;S04-A<br>note: 后台证据保留、入口合并 | （待填） | （待填） | （待填） | （待填） |
| 47 | 875 | PF-047 | PF_CURRENT.json | 47 | feature: 抓取首页/可见部分填充与异步加载<br>status: LOCKED<br>refs: Q138;Q211;F05<br>note: 可见先行与缓存规则 | （待填） | （待填） | （待填） | （待填） |
| 48 | 876 | PF-048 | PF_CURRENT.json | 48 | feature: 用户手动取消后台抓取任务<br>status: LOCKED<br>refs: GM-056／GM-316禁止正式下载人工暂停取消；GM-221禁止新增待执行历史全量重扫取消入口；S14-B任务合入仪表盘<br>note: 旧web/ui.js任务表通用按钮存在，但现行GM-056、GM-221、GM-316与S14-B已限制对应任务的取消/暂停，不能因旧通用按钮推导对所有任务获得人工取消权限；其他任务以各自已Locked行为为准。 | （待填） | （待填） | （待填） | （待填） |
| 49 | 877 | PF-049 | PF_CURRENT.json | 49 | feature: 后台持久任务列表和状态详情<br>status: LOCKED<br>refs: S14-B;S04-A<br>note: 并入抓取仪表盘 | （待填） | （待填） | （待填） | （待填） |
| 50 | 878 | PF-050 | PF_CURRENT.json | 50 | feature: 登录失效与访问受限区别于网络故障<br>status: LOCKED<br>refs: A02;S06-B<br>note: 不误重试/自动越权 | （待填） | （待填） | （待填） | （待填） |
| 51 | 879 | PF-051 | PF_CURRENT.json | 51 | feature: API作者ID或分页身份不一致暂停入流<br>status: LOCKED<br>refs: Q1-Q3;Q324-Q327<br>note: 排除串画师 | （待填） | （待填） | （待填） | （待填） |
| 52 | 880 | PF-052 | PF_CURRENT.json | 52 | feature: 重复PID/缓存冲突按作品源ID识别<br>status: LOCKED<br>refs: Q12;Q63/Q64<br>note: 作品身份强于纯文件名 | （待填） | （待填） | （待填） | （待填） |
| 53 | 881 | PF-053 | PF_CURRENT.json | 53 | feature: 图片同画师相似度比较及聚簇<br>status: LOCKED<br>refs: Q12;Q319;Q324<br>note: 相似簇最终排序依已定规则 | （待填） | （待填） | （待填） | （待填） |
| 54 | 882 | PF-054 | PF_CURRENT.json | 54 | feature: 多页图正确分离下载与状态<br>status: LOCKED<br>refs: Q28;Q63/Q64;Q77<br>note: 同PID不同页状态不可混 | （待填） | （待填） | （待填） | （待填） |
| 55 | 883 | PF-055 | PF_CURRENT.json | 55 | feature: 封面优先利用本地已有原图<br>status: LOCKED<br>refs: Q162;F08-B<br>note: 仅确认证据对应后原地复用 | （待填） | （待填） | （待填） | （待填） |
| 56 | 884 | PF-056 | PF_CURRENT.json | 56 | feature: 普通封面长期保留/损坏自动修复<br>status: LOCKED<br>refs: S07;Q139<br>note: 禁止例行全库/按画师手动清理 | （待填） | （待填） | （待填） | （待填） |
| 57 | 885 | PF-057 | PF_CURRENT.json | 57 | feature: 高清预览临时缓存容量自动淘汰<br>status: LOCKED<br>refs: Q38;S07<br>note: 与普通封面长期保存区分 | （待填） | （待填） | （待填） | （待填） |
| 58 | 886 | PF-058 | PF_CURRENT.json | 58 | feature: 多页原图预览尺寸和格式<br>status: LOCKED<br>refs: Q28;Q36;Q66<br>note: 动态作品排除Q67 | （待填） | （待填） | （待填） | （待填） |
| 59 | 887 | PF-059 | PF_CURRENT.json | 59 | feature: 点击封面顺时针90度旋转<br>status: LOCKED<br>refs: ROT-20261025<br>note: 用户本轮新Locked；四次归零 | （待填） | （待填） | （待填） | （待填） |
| 60 | 888 | PF-060 | PF_CURRENT.json | 60 | feature: 详情页顺时针90度旋转<br>status: LOCKED<br>refs: ROT-20261025<br>note: 同上，两处入口 | （待填） | （待填） | （待填） | （待填） |
| 61 | 889 | PF-061 | PF_CURRENT.json | 61 | feature: 旋转状态下载按当前角度输出<br>status: LOCKED<br>refs: ROT-20261025<br>note: 不只是屏幕旋转；必须在下载结果体现 | （待填） | （待填） | （待填） | （待填） |
| 62 | 890 | PF-062 | PF_CURRENT.json | 62 | feature: 旋转记录与对应作品/页号稳定关联<br>status: LOCKED<br>refs: ROT-20261025;Q289/Q291/Q293<br>note: 画师更名不丢对应角度；不误绑跨页 | （待填） | （待填） | （待填） | （待填） |
| 63 | 891 | PF-063 | PF_CURRENT.json | 63 | feature: 详情里点击来源作品ID跳转对应站点<br>status: LOCKED<br>refs: Q217;Q312-A<br>note: app/detail_tags.py:62-64 详情里点击来源作品ID可跳对应站点作品；GM-217只要求原有ID展示，不明确点击跳站；GM-128禁止新增独立ID检索，不等于禁止原有详情外链。与PF-064合并G-CAND-02。 【v6.88现行覆盖：原PENDING已经后发Locked结案，旧原因仅作历史记录。】 | （待填） | （待填） | （待填） | （待填） |
| 64 | 892 | PF-064 | PF_CURRENT.json | 64 | feature: 详情页点击标签跳到原站标签列表<br>status: LOCKED<br>refs: GM-244取消程序内标签筛选；GM-312要求旧实际标签展示位置；仍未明确点击标签跳到外部源站<br>note: 注意站外点击与程序内搜索不是同一操作，但旧版点击行为是否属于GM-312“展示方式”仍缺足够明确依据；保留候选，不抢先作结论。 【v6.88现行覆盖：原PENDING已经后发Locked结案，旧原因仅作历史记录。】 | （待填） | （待填） | （待填） | （待填） |
| 65 | 893 | PF-065 | PF_CURRENT.json | 65 | feature: 详情标签先显示原始标签后异步中文翻译<br>status: LOCKED<br>refs: Q312-A;Q310-Q311<br>note: app/detail_tags.py:28-52、67-104旧界面先展示原始标签、异步翻译，并避免指针按下中突变；GM-312-A明确旧标签展示方式沿用，GM-310/311固定标签来源。只做旧行为保真，不单独Grill。 | （待填） | （待填） | （待填） | （待填） |
| 66 | 894 | PF-066 | PF_CURRENT.json | 66 | feature: 选择或拖动标签文本时暂不刷新翻译<br>status: NO_GRILL<br>refs: Q312-A<br>note: 防止交互中断的稳定性行为，不是独立新功能 | （待填） | （待填） | （待填） | （待填） |
| 67 | 895 | PF-067 | PF_CURRENT.json | 67 | feature: 详情页面P/D/Y来源ID带前缀<br>status: LOCKED<br>refs: Q217<br>note: 展示真实来源与正确ID | （待填） | （待填） | （待填） | （待填） |
| 68 | 896 | PF-068 | PF_CURRENT.json | 68 | feature: D详情去重作者标签/错误同名<br>status: NO_GRILL<br>refs: Q1-Q3;Q312-A<br>note: 正确性和已有优先规则 | （待填） | （待填） | （待填） | （待填） |
| 69 | 897 | PF-069 | PF_CURRENT.json | 69 | feature: 缺失/损坏原图人工核验并补回<br>status: LOCKED<br>refs: Q163;Q268;Q273-Q278<br>note: 错图审核不能自动批准 | （待填） | （待填） | （待填） | （待填） |
| 70 | 898 | PF-070 | PF_CURRENT.json | 70 | feature: 缺失原图批量勾选下载<br>status: LOCKED<br>refs: Q273-Q278<br>note: 与普通瀑布流批量下载不同 | （待填） | （待填） | （待填） | （待填） |
| 71 | 899 | PF-071 | PF_CURRENT.json | 71 | feature: 普通瀑布流批量下载<br>status: REMOVED<br>refs: Q54<br>note: 已明确取消 | （待填） | （待填） | （待填） | （待填） |
| 72 | 900 | PF-072 | PF_CURRENT.json | 72 | feature: 原图自动下载或自动覆盖<br>status: REMOVED<br>refs: Q22;F08-PATH-01<br>note: 下载由用户明确发起，禁止误覆盖 | （待填） | （待填） | （待填） | （待填） |
| 73 | 901 | PF-073 | PF_CURRENT.json | 73 | feature: 新图仍存现用图库目录<br>status: LOCKED<br>refs: F08-PATH-01<br>note: 不建立另一套平行原图库 | （待填） | （待填） | （待填） | （待填） |
| 74 | 902 | PF-074 | PF_CURRENT.json | 74 | feature: 核验旧原图后原地复用<br>status: LOCKED<br>refs: COLD-START;F08-B<br>note: 不导入旧DB或缓存/下载历史 | （待填） | （待填） | （待填） | （待填） |
| 75 | 903 | PF-075 | PF_CURRENT.json | 75 | feature: 旋转结果误写/误覆盖已有原图防护<br>status: LOCKED<br>refs: ROT-20261025;F08-PATH-01<br>note: ROT-20261025要求封面/详情每次顺时针90°及按旋转结果下载；F08-B/F08-PATH-01明确不移动、不误覆盖旧原图。旧app/download_rotation.py:15-35会改写传入文件，仅作旧风险证据，不视为授权覆盖用户现有原图；不另问。 | （待填） | （待填） | （待填） | （待填） |
| 76 | 904 | PF-076 | PF_CURRENT.json | 76 | feature: 下载中/已排队/成功/失败等图片徽章<br>status: LOCKED<br>refs: Q77/Q202/Q285;B01-B02<br>note: 按真实状态，逐页对应 | （待填） | （待填） | （待填） | （待填） |
| 77 | 905 | PF-077 | PF_CURRENT.json | 77 | feature: 下载任务永久失败自动重试<br>status: LOCKED<br>refs: Q281/Q282/Q318<br>note: 已排队避免重复提交 | （待填） | （待填） | （待填） | （待填） |
| 78 | 906 | PF-078 | PF_CURRENT.json | 78 | feature: 原图下载失败不得静默退回浏览器下载<br>status: NO_GRILL<br>refs: F08-PATH-01;Q22/Q318<br>note: 防止违反既有原图路径和记录的正确性约束 | （待填） | （待填） | （待填） | （待填） |
| 79 | 907 | PF-079 | PF_CURRENT.json | 79 | feature: 手动操作将已下载作品重新下载<br>status: LOCKED<br>refs: Q287;Q63/Q64<br>note: 须遵守已拥有状态及人工确认规则 | （待填） | （待填） | （待填） | （待填） |
| 80 | 908 | PF-080 | PF_CURRENT.json | 80 | feature: 瀑布流初次打开加载与加载更多<br>status: LOCKED<br>refs: Q138;Q200;Q211<br>note: 已定入流和顺序 | （待填） | （待填） | （待填） | （待填） |
| 81 | 909 | PF-081 | PF_CURRENT.json | 81 | feature: 为多个浏览器标签页新增专门管理状态同步机制<br>status: REMOVED<br>refs: GM-180取消新增专门跨浏览器标签页状态同步；既有行为不擅自改动<br>note: 只撤销额外专门同步需求；不能解读为禁止浏览器自身正常行为或要求破坏已有状态。 | （待填） | （待填） | （待填） | （待填） |
| 82 | 910 | PF-082 | PF_CURRENT.json | 82 | feature: 相似簇整流完成时统一重排<br>status: LOCKED<br>refs: Q319/Q320;Q324<br>note: 旧临时置顶机制Q323撤销 | （待填） | （待填） | （待填） | （待填） |
| 83 | 911 | PF-083 | PF_CURRENT.json | 83 | feature: 可见区域封面优先和滑动占位<br>status: LOCKED<br>refs: Q138/Q211<br>note: 不再有手动缓存清理按钮 | （待填） | （待填） | （待填） | （待填） |
| 84 | 912 | PF-084 | PF_CURRENT.json | 84 | feature: 图片详情原图缩放与全屏查看<br>status: LOCKED<br>refs: Q36-Q39;FS019<br>note: 保留重要阅读功能 | （待填） | （待填） | （待填） | （待填） |
| 85 | 913 | PF-085 | PF_CURRENT.json | 85 | feature: 图片跨图切换与返回位置<br>status: LOCKED<br>refs: Q37/Q127;Q194<br>note: 已有图片详情导航规则 | （待填） | （待填） | （待填） | （待填） |
| 86 | 914 | PF-086 | PF_CURRENT.json | 86 | feature: 瀑布流同时有多种布局切换<br>status: LOCKED<br>refs: GM-116：保留旧项目既有列数／布局控制方式；旧上游有多个布局并不等于新版全部都须开启<br>note: 现行功能行为已有方向，布局细节仍属F17既有队列；不得把上游5种布局独立设成新业务题。 | （待填） | （待填） | （待填） | （待填） |
| 87 | 915 | PF-087 | PF_CURRENT.json | 87 | feature: 自动切换到热门/收藏/按标签作品流<br>status: REMOVED<br>refs: Q244;F05画师聚合<br>note: 不能把上游功能当成新版必须保留 | （待填） | （待填） | （待填） | （待填） |
| 88 | 916 | PF-088 | PF_CURRENT.json | 88 | feature: 按源站标签屏蔽成人内容<br>status: REMOVED<br>refs: Q82/Q244<br>note: 不再额外过滤正常合格成人作品 | （待填） | （待填） | （待填） | （待填） |
| 89 | 917 | PF-089 | PF_CURRENT.json | 89 | feature: 已展示图片来源平台筛选<br>status: LOCKED<br>refs: Q245<br>note: 按Q245已选范围执行，不重新选 | （待填） | （待填） | （待填） | （待填） |
| 90 | 918 | PF-090 | PF_CURRENT.json | 90 | feature: 画师列表按键批量勾选和快速定位<br>status: LOCKED<br>refs: Q191;F05<br>note: web/artist-list.js:164-166 有Ctrl+A当前列表选择及Shift多选；GM-191明确保留旧有多选而不新增复杂全选机制。保留旧实际能力，不再问快捷键。 | （待填） | （待填） | （待填） | （待填） |
| 91 | 919 | PF-091 | PF_CURRENT.json | 91 | feature: 页面新出现错误继续保留当前内容<br>status: LOCKED<br>refs: Q178-Q180;Q194<br>note: 错误恢复不清空当前有效展示 | （待填） | （待填） | （待填） | （待填） |
| 92 | 920 | PF-092 | PF_CURRENT.json | 92 | feature: 用户图片右键等操作后的提示位置<br>status: NO_GRILL<br>refs: UI-01—UI-08<br>note: 属于F17 UI-08既有交互/提示样式队列，用户暂缓UI审查；不是新的业务功能Grill点。 | （待填） | （待填） | （待填） | （待填） |
| 93 | 921 | PF-093 | PF_CURRENT.json | 93 | feature: 34类通知事件与右侧栏<br>status: LOCKED<br>refs: A01-A15;N01-N19<br>note: 保留原有优先级、生命周期 | （待填） | （待填） | （待填） | （待填） |
| 94 | 922 | PF-094 | PF_CURRENT.json | 94 | feature: 人工待办统一右侧栏<br>status: LOCKED<br>refs: S10-2-B<br>note: 不再单建人工审核专页 | （待填） | （待填） | （待填） | （待填） |
| 95 | 923 | PF-095 | PF_CURRENT.json | 95 | feature: 下载完成提示与本次成功历史<br>status: LOCKED<br>refs: Q318/B01/B02<br>note: 与抓取仪表盘不同 | （待填） | （待填） | （待填） | （待填） |
| 96 | 924 | PF-096 | PF_CURRENT.json | 96 | feature: 诊断日志保留但不建独立日志页<br>status: LOCKED<br>refs: S11-B<br>note: 不丢审核证据 | （待填） | （待填） | （待填） | （待填） |
| 97 | 925 | PF-097 | PF_CURRENT.json | 97 | feature: 临时失败自动重试不生成垃圾重复提醒<br>status: LOCKED<br>refs: N01/N13;S06<br>note: 状态合并、完成再更新 | （待填） | （待填） | （待填） | （待填） |
| 98 | 926 | PF-098 | PF_CURRENT.json | 98 | feature: 补源提醒与审核通知之间转换时保持未处理状态<br>status: LOCKED<br>refs: N16;S10-2-B<br>note: web/supplement-review.js:39-50仅过滤被暂缓的提醒；S10-2-B规定所有未决人工审核仍为待办且不能因隐藏提醒而视为通过；N规则已规定真实状态与证据留存。若采用PF-027提醒延期也不得更改审核状态。 | （待填） | （待填） | （待填） | （待填） |
| 99 | 927 | PF-099 | PF_CURRENT.json | 99 | feature: 前端异常后展示真实请求诊断<br>status: LOCKED<br>refs: S11-B<br>note: 不能泄露凭据 | （待填） | （待填） | （待填） | （待填） |
| 100 | 928 | PF-100 | PF_CURRENT.json | 100 | feature: 旧缓存或任务向新版DB迁移<br>status: REMOVED<br>refs: COLD-START<br>note: 旧数据一律不继承 | （待填） | （待填） | （待填） | （待填） |
| 101 | 929 | PF-101 | PF_CURRENT.json | 101 | feature: 新版管理数据自动备份<br>status: LOCKED<br>refs: Q157/Q249;A09-A13<br>note: 不等于迁移旧数据库 | （待填） | （待填） | （待填） | （待填） |
| 102 | 930 | PF-102 | PF_CURRENT.json | 102 | feature: 新版内自身备份恢复与预览<br>status: LOCKED<br>refs: Q257-Q261;Q328<br>note: 仅适用于新版自有数据，旧导入撤销 | （待填） | （待填） | （待填） | （待填） |
| 103 | 931 | PF-103 | PF_CURRENT.json | 103 | feature: 管理数据写入失败保护未保存更改<br>status: LOCKED<br>refs: Q181/Q182<br>note: 不得静默丢数据 | （待填） | （待填） | （待填） | （待填） |
| 104 | 932 | PF-104 | PF_CURRENT.json | 104 | feature: 旧补丁专用缓存清除开关与页面<br>status: REMOVED<br>refs: S07<br>note: 取消独立/手动清理 | （待填） | （待填） | （待填） | （待填） |
| 105 | 933 | PF-105 | PF_CURRENT.json | 105 | feature: 保存和恢复用户DPY历史标记<br>status: LOCKED<br>refs: Q40/Q45/Q46<br>note: 新版从零计算，但后续新标记仍按原规则 | （待填） | （待填） | （待填） | （待填） |
| 106 | 934 | PF-106 | PF_CURRENT.json | 106 | feature: 鼠标点击退出关闭自有浏览器/后端进程<br>status: LOCKED<br>refs: S12-A<br>note: 保护其它Chrome、代理及子进程 | （待填） | （待填） | （待填） | （待填） |
| 107 | 935 | PF-107 | PF_CURRENT.json | 107 | feature: 手动“重启当前瀑布流”独立按钮<br>status: REMOVED<br>refs: S12-A<br>note: 故障自动恢复不删除 | （待填） | （待填） | （待填） | （待填） |
| 108 | 936 | PF-108 | PF_CURRENT.json | 108 | feature: 网络自愈与多代理自动恢复<br>status: LOCKED<br>refs: S06-B;F14<br>note: 仅操作自有范围；K403真实阻碍 | （待填） | （待填） | （待填） | （待填） |
| 109 | 937 | PF-109 | PF_CURRENT.json | 109 | feature: 原图库文件夹不存在时区分暂时断开与删除<br>status: LOCKED<br>refs: Q61;Q143;Q251<br>note: 不擅自删图库或错误解绑作者 | （待填） | （待填） | （待填） | （待填） |
| 110 | 938 | PF-110 | PF_CURRENT.json | 110 | feature: 来源账号/画像数据由旧磁盘目录自动导入<br>status: REMOVED<br>refs: COLD-START;F08-B<br>note: 目录仅作待核原图线索 | （待填） | （待填） | （待填） | （待填） |
| 111 | 939 | PF-111 | PF_CURRENT.json | 111 | feature: 本地系统设置缓存与封面短期缓存分类<br>status: LOCKED<br>refs: S07;Q38<br>note: 适用不同生命周期 | （待填） | （待填） | （待填） | （待填） |
| 112 | 940 | PF-112 | PF_CURRENT.json | 112 | feature: 作品链接、作者主页或编号识别新画师并建立新管理记录<br>status: LOCKED<br>refs: FS004;GM-027/GM-059;Q1-Q3<br>note: 旧画师识别与入库属于已有旧功能组；不能把旧代码搜索步骤另外设为Grill。 | （待填） | （待填） | （待填） | （待填） |
| 113 | 941 | PF-113 | PF_CURRENT.json | 113 | feature: 多个可信P作者账号经核实属于同一位Y画师时允许合并入库<br>status: LOCKED<br>refs: GM-131/GM-185;F01身份人工绑定<br>note: 同画师多账号和冲突确认已有约束，强证据而非同名推断。 | （待填） | （待填） | （待填） | （待填） |
| 114 | 942 | PF-114 | PF_CURRENT.json | 114 | feature: 识别结果不确定或画师身份冲突时保持待核，不自动创建关联<br>status: LOCKED<br>refs: GM-073;Q1-Q3;S10-2-B<br>note: 不可根据名称、目录或单个作品冒认跨站作者。 | （待填） | （待填） | （待填） | （待填） |
| 115 | 943 | PF-115 | PF_CURRENT.json | 115 | feature: 新画师入库时创建既定现用图库内画师文件夹<br>status: LOCKED<br>refs: FS004;F08-PATH-01;GM-061/GM-143<br>note: 不迁移旧数据或移动已有原图，新图仍保存于既有图库。 | （待填） | （待填） | （待填） | （待填） |
| 116 | 944 | PF-116 | PF_CURRENT.json | 116 | feature: 画师列表沿用资源管理器式自然名称顺序<br>status: LOCKED<br>refs: FS003;F17 UI-04<br>note: GM-137已明确“画师列表保持旧项目实际排序”。app/artist_order.py:22-29 使用自然名称顺序；此前v6.36遗漏GM-137，直接结案。 | （待填） | （待填） | （待填） | （待填） |
| 117 | 945 | PF-117 | PF_CURRENT.json | 117 | feature: 人工停用的来源UID显示归档及复查入口<br>status: LOCKED<br>refs: GM-236—GM-241;S10-2-B<br>note: app/uid_review_ui.py:12-23已归档人工停用UID可查看并进入复查入口；GM-236—GM-241及S10-2-B已有人工归档/恢复审核规则。旧UI须不与已明确永久注销归档混淆，不新增独立题。 | （待填） | （待填） | （待填） | （待填） |
| 118 | 946 | PF-118 | PF_CURRENT.json | 118 | feature: P作品结构性无法处理时区分永久证据与暂时失败，恢复后取消失败标记<br>status: NO_GRILL<br>refs: GM-076/GM-280;GM-324—GM-329<br>note: 避免把临时失败误判为作品不存在，是正确性规则；暂不将技术失败状态机械转为独立功能。 | （待填） | （待填） | （待填） | （待填） |
| 119 | 947 | PF-119 | PF_CURRENT.json | 119 | feature: 相同发布作品必须进一步核对实际图片页，不能只凭作品链接合并不同图页<br>status: LOCKED<br>refs: GM-012/GM-028;GM-063/GM-064<br>note: 作品/页号与下载状态必须精确对应，避免错图和错误已拥有标记。 | （待填） | （待填） | （待填） | （待填） |
| 120 | 948 | PF-120 | PF_CURRENT.json | 120 | feature: 新增管理记录保存时发生持久存储异常不得假报成功<br>status: NO_GRILL<br>refs: GM-169/GM-181/GM-182<br>note: 旧代码包含数据错误恢复实现；功能层只是已有数据安全验收，不询问存储架构。 | （待填） | （待填） | （待填） | （待填） |
| 121 | 949 | PF-121 | PF_CURRENT.json | 121 | feature: Y来源歧义作者专门核对入口<br>status: LOCKED<br>refs: GM-073;S10-2-B;Q1-Q3<br>note: 已有待识别及人工统一核对；旧独立入口不构成新功能要求。 | （待填） | （待填） | （待填） | （待填） |
| 122 | 950 | FS002 | FS_CURRENT_EFFECTIVE.json | 1 | name: 瀑布流、等高不等宽图片卡片<br>decision: 业务能力已Locked保留或修改<br>links: Q199/Q200/Q319/Q323等 | （待填） | （待填） | （待填） | （待填） |
| 123 | 951 | FS003 | FS_CURRENT_EFFECTIVE.json | 2 | name: 画师选择、多选与筛选<br>decision: 业务能力已Locked保留或修改<br>links: 已归F05/F01的画师选择与筛选规则 | （待填） | （待填） | （待填） | （待填） |
| 124 | 952 | FS004 | FS_CURRENT_EFFECTIVE.json | 3 | name: 新画师名称/UID/链接查找与入库<br>decision: 业务能力已Locked保留或修改<br>links: F01已有账号识别与入库决策 | （待填） | （待填） | （待填） | （待填） |
| 125 | 953 | FS005 | FS_CURRENT_EFFECTIVE.json | 4 | name: 画师身份冲突与手动确认<br>decision: 业务能力已Locked保留或修改<br>links: Q1/Q2/Q3等 | （待填） | （待填） | （待填） | （待填） |
| 126 | 954 | FS006 | FS_CURRENT_EFFECTIVE.json | 5 | name: Pixiv登录和账号会话管理<br>decision: 业务能力已Locked保留或修改<br>links: A02仅P/D有登录入口；P已确定 | （待填） | （待填） | （待填） | （待填） |
| 127 | 955 | FS007 | FS_CURRENT_EFFECTIVE.json | 6 | name: Danbooru登录/失效处理入口<br>decision: 已Locked要求实现；旧包是否具备待核<br>links: A02要求D登录失效能点击进入对应界面 | （待填） | （待填） | （待填） | （待填） |
| 128 | 956 | FS008 | FS_CURRENT_EFFECTIVE.json | 7 | name: Yande.re登录入口<br>decision: 已Locked禁止新增<br>links: A02仅P/D | （待填） | （待填） | （待填） | （待填） |
| 129 | 957 | FS009 | FS_CURRENT_EFFECTIVE.json | 8 | name: 账号重命名、账号删除与登录浏览器<br>decision: S08已全部Locked；非Pixiv平台认证实施细节待实测，不再重问入口去留<br>links: S08-D拆分；S08-1-B取消备注；S08-2-A安全移除本地会话；S08-3-B整合账号登录入口且保留P旧浏览器认证能力。 | （待填） | （待填） | （待填） | （待填） |
| 130 | 958 | FS010 | FS_CURRENT_EFFECTIVE.json | 9 | name: Konachan(K)账号会话与作品来源<br>decision: S02-C Locked：正式启用K（实现前需403可用性验收）<br>links: S02-C (2026-10-25最新)：正式纳入K；P/Y/D优先级保留，K待单独确立 | （待填） | （待填） | （待填） | （待填） |
| 131 | 959 | FS011 | FS_CURRENT_EFFECTIVE.json | 10 | name: P/Y/D 作品来源与元数据选择<br>decision: 业务能力已Locked保留或修改<br>links: S03-2-C；显示P>Y>D、名称/标签Y>D>P旧顺序不变，新增源各维可调整；Q329-A。 | （待填） | （待填） | （待填） | （待填） |
| 132 | 960 | FS012 | FS_CURRENT_EFFECTIVE.json | 11 | name: 曾存在的G等其他补充来源入口<br>decision: 仅历史证据，非待保留功能<br>links: 现行不以G作为来源 | （待填） | （待填） | （待填） | （待填） |
| 133 | 961 | FS013 | FS_CURRENT_EFFECTIVE.json | 12 | name: 普通作品抓取/历史重扫<br>decision: 业务能力已Locked保留或修改<br>links: Q218/Q324/Q325-B/Q326/Q327 | （待填） | （待填） | （待填） | （待填） |
| 134 | 962 | FS014 | FS_CURRENT_EFFECTIVE.json | 13 | name: 后台任务队列、恢复与优先调度<br>decision: S14-B Locked：取消旧独立持久任务队列页面，保留队列核心并整合状态展示到抓取仪表盘<br>links: S14-B Locked：取消独立通用任务队列页面，逐任务状态/重试/恢复详情并入S04-A已保留抓取仪表盘。Q232/Q280/Q318及F08下载面板不变。 | （待填） | （待填） | （待填） | （待填） |
| 135 | 963 | FS015 | FS_CURRENT_EFFECTIVE.json | 14 | name: 全局抓取仪表盘/任务状态页面<br>decision: S04-A Locked：保留独立抓取仪表盘入口和集中任务状态功能<br>links: S04-A 已Locked：独立抓取仪表盘及现有可核实集中任务进度/失败统计继续保留；Q48/Q232/Q280、F13全部规则不变。 | （待填） | （待填） | （待填） | （待填） |
| 136 | 964 | FS016 | FS_CURRENT_EFFECTIVE.json | 15 | name: 每日定时查新调度<br>decision: S09-B Locked：移除每日06:00可选定时查新机制及其设置开关<br>links: S09-B（2026-10-25）；Q48启动时自动增量查新有效；Q157/Q249每日管理数据备份有效。 | （待填） | （待填） | （待填） | （待填） |
| 137 | 965 | FS017 | FS_CURRENT_EFFECTIVE.json | 16 | name: 新一轮检索/重新计算入口<br>decision: S09后发Locked：取消用户手动“新一轮检索/查新”入口及轮次重置动作<br>links: S09后发修订覆盖Q48手动刷新触发查新分支；单独已Locked的手动历史重扫保留。 | （待填） | （待填） | （待填） | （待填） |
| 138 | 966 | FS018 | FS_CURRENT_EFFECTIVE.json | 17 | name: 相似度检索、相似簇、重排<br>decision: 业务能力已Locked保留或修改<br>links: Q319/Q320/Q324/Q325等 | （待填） | （待填） | （待填） | （待填） |
| 139 | 967 | FS019 | FS_CURRENT_EFFECTIVE.json | 18 | name: 高清预览、放大与图片交互<br>decision: 业务能力已Locked保留或修改<br>links: F07已有相关Locked | （待填） | （待填） | （待填） | （待填） |
| 140 | 968 | FS020 | FS_CURRENT_EFFECTIVE.json | 19 | name: 叠图/并排/闪烁版本对照<br>decision: S05-D Locked：撤销独立图片版本对照及叠图/并排/闪烁等专用能力与入口<br>links: S05-D 最新Locked：移除完整可选版本对照工具；F06相似簇和F12 A06等必要人工审核保留，审核可查看必要图片而非重建独立对比工具。 | （待填） | （待填） | （待填） | （待填） |
| 141 | 969 | FS021 | FS_CURRENT_EFFECTIVE.json | 20 | name: 原图正式下载、失败永久重试<br>decision: 业务能力已Locked保留或修改<br>links: Q316/Q318、B01/B02 | （待填） | （待填） | （待填） | （待填） |
| 142 | 970 | FS022 | FS_CURRENT_EFFECTIVE.json | 21 | name: 独立下载面板与记录<br>decision: 业务能力已Locked保留或修改<br>links: Q318/B01/B02 | （待填） | （待填） | （待填） | （待填） |
| 143 | 971 | FS023 | FS_CURRENT_EFFECTIVE.json | 22 | name: 封面预取、缓存维护<br>decision: 缓存/自动维护保留；手动普通封面清理能力已按后发Locked撤销<br>links: Q313、B05等 | （待填） | （待填） | （待填） | （待填） |
| 144 | 972 | FS024 | FS_CURRENT_EFFECTIVE.json | 23 | name: 独立缓存维护页面<br>decision: S07 后发Locked：移除独立缓存页与入口；由后台自动检测并替换损坏普通封面<br>links: 缓存本身有Locked，页面形态未单独确定 | （待填） | （待填） | （待填） | （待填） |
| 145 | 973 | FS025 | FS_CURRENT_EFFECTIVE.json | 24 | name: DPY历史标记点设置和已看判断<br>decision: 业务能力已Locked保留或修改<br>links: Q40/Q46，Q323取消临时置顶 | （待填） | （待填） | （待填） | （待填） |
| 146 | 974 | FS026 | FS_CURRENT_EFFECTIVE.json | 25 | name: 数据备份、导入、迁移预览<br>decision: 业务能力已Locked保留或修改<br>links: Q257/Q259/Q261/Q328及A09/A11等 | （待填） | （待填） | （待填） | （待填） |
| 147 | 975 | FS027 | FS_CURRENT_EFFECTIVE.json | 26 | name: 缺失原图补回与错图人工审核<br>decision: 审核业务继续Locked；后发S10-2-B确定疑似错图等系统待审事项统一右侧审核入口<br>links: A06/Q268及补回规则；后发S10-2-B将待人工裁决入口统一汇入F13右侧边栏，保留已有人工审核与必要证据。 | （待填） | （待填） | （待填） | （待填） |
| 148 | 976 | FS028 | FS_CURRENT_EFFECTIVE.json | 27 | name: 右侧悬停提醒栏<br>decision: F13原通知全部Locked；后发S10-2-B增加统一人工审核待办入口职责<br>links: 34通知、N01—N19；后发S10-2-B将待人工裁决入口统一汇入F13右侧边栏，保留已有人工审核与必要证据。 | （待填） | （待填） | （待填） | （待填） |
| 149 | 977 | FS029 | FS_CURRENT_EFFECTIVE.json | 28 | name: 多来源补充及覆盖判定流程<br>decision: S10-1-C独立核对进度页撤销；S10-2-B右侧栏审核入口；S13-B单画师手动补源按钮撤销（均Locked）；后台自动来源核对保留<br>links: P/Y/D和同画师来源优先级、关联审查规则；S10-D（2026-10-25）只确认拆开审查；此前用户S10-C后又两次更改为D，C非生效决定。；最新S10-1-C撤销独立来源核对进度统计展示，不撤销S10-2人工审核。；后发S10-2-B将待人工裁决入口统一汇入F13右侧边栏，保留已有人工审核与必要证据。；S13-B最新Locked：单画师手动“检查此画师的补充源”按钮取消，自动补源、历史重扫、人工审核不变。 | （待填） | （待填） | （待填） | （待填） |
| 150 | 978 | FS030 | FS_CURRENT_EFFECTIVE.json | 29 | name: P来源作者冲突人工审核页面<br>decision: 审核业务已Locked保留；后发S10-2-B取消独立作者冲突主导航，统一右侧人工审核入口<br>links: A04相关人工待办、F01绑定证据；后发S10-2-B将待人工裁决入口统一汇入F13右侧边栏，保留已有人工审核与必要证据。 | （待填） | （待填） | （待填） | （待填） |
| 151 | 979 | FS031 | FS_CURRENT_EFFECTIVE.json | 30 | name: UID账号核对、Y作者待确认<br>decision: 后发S10-2-B Locked：UID/P账号/Y作者待审核统一右侧边栏入口<br>links: Q1—Q3身份可靠性约束；后发S10-2-B将待人工裁决入口统一汇入F13右侧边栏，保留已有人工审核与必要证据。 | （待填） | （待填） | （待填） | （待填） |
| 152 | 980 | FS032 | FS_CURRENT_EFFECTIVE.json | 31 | name: 为什么显示/为什么被拦截说明<br>decision: S01-C 已Locked：撤销用户-facing独立说明入口及查询页面<br>links: S01-C（最新用户决定，覆盖旧README原功能保留描述） | （待填） | （待填） | （待填） | （待填） |
| 153 | 981 | FS033 | FS_CURRENT_EFFECTIVE.json | 32 | name: 抓取结果/排除原因和审核证据<br>decision: S11-B Locked：后台抓取结果、排除原因、审核证据保留，取消独立技术日志/结果解释页面<br>links: F03/F15相关日志和证据规则 | （待填） | （待填） | （待填） | （待填） |
| 154 | 982 | FS034 | FS_CURRENT_EFFECTIVE.json | 33 | name: 程序代理、出口自动切换<br>decision: S06-B Locked：本应用级代理健康检测、合法线路验证及自动切换并入主程序<br>links: F14网络错误重试和平台登录规则 | （待填） | （待填） | （待填） | （待填） |
| 155 | 983 | FS035 | FS_CURRENT_EFFECTIVE.json | 34 | name: Network Guardian 独立路由组件<br>decision: S06-B Locked：取消独立Guardian进程/专页，仅将必要自愈能力并入主程序<br>links: 旧README称程序内网络控制 | （待填） | （待填） | （待填） | （待填） |
| 156 | 984 | FS036 | FS_CURRENT_EFFECTIVE.json | 35 | name: 浏览器启动器、后端常驻与重启入口<br>decision: S12完整退出前后端 Locked + S12-A取消旧手动重启按钮 Locked；仅内部自动故障恢复能力保留<br>links: S12后发用户明确：完整退出须关闭程序自有前端与后端，安全保留任务检查点；Q280意外结束与再次启动恢复照旧；最新S12-A已Locked：旧手动重启按钮取消，保留完整退出和Q280自动恢复。 | （待填） | （待填） | （待填） | （待填） |
| 157 | 985 | FS037 | FS_CURRENT_EFFECTIVE.json | 36 | name: 后台健康与断线恢复显示<br>decision: 业务能力已Locked保留或修改<br>links: A07/A08、Q280 | （待填） | （待填） | （待填） | （待填） |
| 158 | 986 | FS038 | FS_CURRENT_EFFECTIVE.json | 37 | name: 运行错误日志及前端异常采集<br>decision: S11-B Locked：运行错误及前端异常采集继续保留；不单独设技术日志浏览页面<br>links: F15故障日志基本规则 | （待填） | （待填） | （待填） | （待填） |
| 159 | 987 | FS039 | FS_CURRENT_EFFECTIVE.json | 38 | name: 开发诊断、补丁回放和Codex审核脚本<br>decision: 归工程维护不逐脚本Grill<br>links: 不等同于用户界面功能 | （待填） | （待填） | （待填） | （待填） |
| 160 | 988 | FS040 | FS_CURRENT_EFFECTIVE.json | 39 | name: 页面主题/深浅色及视觉风格<br>decision: G-CAND-114已Locked保留亮/暗主题手动切换；UI-08配色与具体视觉风格仍待决定；保留瀑布流整页全屏且取消独立界面语言切换另见G114<br>links: G-CAND-114 / F17-UI-02-FUNC-01；UI-08具体主题色板与视觉可访问性未决；PF-084图片详情全屏保留 | （待填） | （待填） | （待填） | （待填） |
| 161 | 989 | FS041 | FS_CURRENT_EFFECTIVE.json | 40 | name: 快捷键、鼠标悬停、浮层关闭策略<br>decision: G112隐藏导航、G113自动隐藏、G115六项直达、G116第六项S12完整退出均Locked；UI02布局仍未决定<br>links: G-CAND-91;G-CAND-112;G-CAND-113;G-CAND-114;G-CAND-115;F13;S12;G-CAND-116 | （待填） | （待填） | （待填） | （待填） |
| 162 | 990 | FS042 | FS_CURRENT_EFFECTIVE.json | 41 | name: 管理数据安全恢复、运行时备份检查<br>decision: 安全能力已Locked保留或修改<br>links: A09/A11/A12/A13/Q257—Q261 | （待填） | （待填） | （待填） | （待填） |

