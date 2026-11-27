# B05 方案全量二审 r4（收口闸）

审核对象：当前 `construction-plan.md` 全文 773 行，及规则表、范围变更提案、变更整改实物。仓库只读；临时程序与本报告仅在 `D:/tmp/b05_plan_second_r4/`。本轮重新读取全部 153 条规则及方案，逐组重判。原二审 r1 仅用于提取 S01—S13 和观察项的问题；一审文档仅核候选身份，不以任何审核结论证明本轮合格。

本报告的 PASS 是**方案能推出施工与可运行验收的结论**，不表示 B05 产品、M1 或任何未施工里程碑已通过验收。

## 1. 候选开工／收工复算

命令口径：Python `Path.read_bytes()`、`hashlib.sha256()`；源码 manifest 按 `src`＋`tests` 全文件相对路径升序，每行 `sha256[:16] + 空格 + size:8d + 两空格 + path`，LF 连接且末尾一个 LF。另在收工执行 `Get-FileHash -Algorithm SHA256` 交叉核对。

| 对象 | 开工B／收工B | 开工 SHA-256（收工相同） |
|---|---:|---|
| `artifacts/B05/construction-plan.md` | 144652 / 144652 | `ac78309efbd778e660d7cde1176eb7c52b54a3648eb6c69a254cc9783f044227` |
| `artifacts/B05/rule-table.md` | 102100 / 102100 | `b43b7d961d16f09359ee074e0946f806f139a249805485ec2045fa384ac70195` |
| `artifacts/B05/plan-change-r1.md` | 14358 / 14358 | `a0c2ec68cb7abfe5f3c2e19376db0c0121b79c913dc33517ac8f1e5c2a893331` |
| `artifacts/B05/plan-change-fix-r1.md` | 7237 / 7237 | `eaec93750f9faf140a33bee7d683b529bce1bff09b5043d7cc7df9024facc19d` |

提案派单值 13437 B／`9A25C5AFC311FB4E…` 与当前提案不同。当前实物 14358 B／`a0c2ec68…`，整改 §1/§4/§6 已记载提案同步；候选身份核对见 `plan-change-review-r2.md:13-15,27,59`，其记录的三个当前指纹与本席实算相符。此处只用该文档确认对象身份，不取其判定作为证据。

```text
MANIFEST_OPEN/CLOSE FILE=375 BYTES=24853
SHA256=a4e8754e25e5ece025690162b70a813310c43156923795ef3c74376c67df6162
MANIFEST_BYTE_IDENTICAL=True
GIT_STATUS_BYTE_IDENTICAL=True BYTES=119633
FOUR_OBJECTS_BYTE_FINGERPRINT_IDENTICAL=True
```

开收工 git 状态逐字节相同，不把既有工作区的改动归为本席修改。开工四对象原始字节另存 `.open` 副本；本席没有向仓库写文件。

## 2. C1—C10 全量重判

### C1 义务覆盖：PASS

判法：`python -B D:/tmp/b05_plan_second_r4/check.py`，分别解析 §7 数据表、规则表 seq、§1.1 八子项范围和 §9 六里程碑范围；核行宽、重复、交集和双向差集。不是用文档自报数作计数。

实际输出：

```text
S7 ROWS=153 UNIQUE=153 DUPLICATES=0 SHORT=0
S7_MINUS_TABLE=[] TABLE_MINUS_S7=[]
B05-01 DECLARED=53 ACTUAL=53
B05-02 DECLARED=35 ACTUAL=35
B05-03 DECLARED=18 ACTUAL=18
B05-04 DECLARED=15 ACTUAL=15
B05-05 DECLARED=15 ACTUAL=15
B05-06 DECLARED=11 ACTUAL=11
B05-07 DECLARED=3 ACTUAL=3
B05-08 DECLARED=3 ACTUAL=3
SUBITEM_UNION=153 OVERLAP=0 S7_DIFF=[]
M1 DECLARED=39 ACTUAL=39
M2 DECLARED=25 ACTUAL=25
M3 DECLARED=41 ACTUAL=41
M4 DECLARED=18 ACTUAL=18
M5 DECLARED=28 ACTUAL=28
M6 DECLARED=2 ACTUAL=2
MILESTONE_UNION=153 OVERLAP=0 S7_MINUS_M=[] M_MINUS_S7=[]
```

位置：方案 L27—36、L319—471、L526—538。结论：覆盖与分段成立；引用／汇总行仍逐行保留，没有靠合并行减数。

### C2 规则原文一致：PASS（153 条全判）

判法有两层：① 机检规则表原文与 `ledger/rules.jsonl`，并逐个回查 `02_现行规则原件_已修正/` 相应 JSON 记录；② 本席逐条阅读原文与方案四列，判断义务切分、跟随关系、负向范围和未实现登记。字面相等检查不代替语义判断。

实际输出：

```text
TABLE_VS_LEDGER EXACT=153/153 MISMATCH=[]
LEDGER_VS_02_RECORD EXACT=153/153 MISMATCH=[]
SEMANTIC_NOTES=153 MISSING=[] EXTRA=[]
```

完整原文与方案并排产物：`all-153-source-plan.txt`。本席逐行判断如下；“一致”表示方案承接了义务，或如实把不能施工的义务留为缺口及去向，**不表示已有实现证据**。

| seq | 原件记录（ledger行） | 方案行 | 语义重判：一致；独立核对内容 |
|---|---|---:|---|
| 2 | `G_CURRENT_EFFECTIVE_CLEAN.json[2]` (`ledger/rules.jsonl:2`) | 319 | 来源 ID、标签只通向原站；无内部搜索或额外展示区。 |
| 4 | `G_CURRENT_EFFECTIVE_CLEAN.json[4]` (`ledger/rules.jsonl:4`) | 320 | 黑名单仅隐藏；名单操作、默认不屏蔽、单源标签均保留。 |
| 5 | `G_CURRENT_EFFECTIVE_CLEAN.json[5]` (`ledger/rules.jsonl:5`) | 321 | 只取消多图 URL 清单；单图及备份边界保留。 |
| 6 | `G_CURRENT_EFFECTIVE_CLEAN.json[6]` (`ledger/rules.jsonl:6`) | 322 | 只取消专门标签文本导出；展示、外链、黑名单名单操作保留。 |
| 14 | `G_CURRENT_EFFECTIVE_CLEAN.json[14]` (`ledger/rules.jsonl:14`) | 323 | 收藏、星标、集中浏览列为缺席验收。 |
| 15 | `G_CURRENT_EFFECTIVE_CLEAN.json[15]` (`ledger/rules.jsonl:15`) | 324 | 无随机浏览入口，不扩大成算法禁令。 |
| 17 | `G_CURRENT_EFFECTIVE_CLEAN.json[17]` (`ledger/rules.jsonl:17`) | 325 | 无构图筛选，比例展示仍有落点。 |
| 18 | `G_CURRENT_EFFECTIVE_CLEAN.json[18]` (`ledger/rules.jsonl:18`) | 326 | 无日期区间筛选；发布时间排序继续。 |
| 19 | `G_CURRENT_EFFECTIVE_CLEAN.json[19]` (`ledger/rules.jsonl:19`) | 327 | 格式筛选缺席；原始格式规则未改。 |
| 20 | `G_CURRENT_EFFECTIVE_CLEAN.json[20]` (`ledger/rules.jsonl:20`) | 328 | 无文件大小筛选。 |
| 21 | `G_CURRENT_EFFECTIVE_CLEAN.json[21]` (`ledger/rules.jsonl:21`) | 329 | 无分辨率浏览筛选；准入复用 B02。 |
| 22 | `G_CURRENT_EFFECTIVE_CLEAN.json[22]` (`ledger/rules.jsonl:22`) | 330 | 无站点评分筛选。 |
| 24 | `G_CURRENT_EFFECTIVE_CLEAN.json[24]` (`ledger/rules.jsonl:24`) | 331 | 跟随 696 定位原图，未新增 FS。 |
| 25 | `G_CURRENT_EFFECTIVE_CLEAN.json[25]` (`ledger/rules.jsonl:25`) | 332 | 无独立 EXIF 模块。 |
| 32 | `G_CURRENT_EFFECTIVE_CLEAN.json[32]` (`ledger/rules.jsonl:32`) | 333 | 无一键复制来源 URL，合法外链保留。 |
| 36 | `G_CURRENT_EFFECTIVE_CLEAN.json[36]` (`ledger/rules.jsonl:36`) | 334 | 无外部图片程序打开入口；内置预览、定位继续。 |
| 38 | `G_CURRENT_EFFECTIVE_CLEAN.json[38]` (`ledger/rules.jsonl:38`) | 335 | 无复制本地路径入口。 |
| 41 | `G_CURRENT_EFFECTIVE_CLEAN.json[41]` (`ledger/rules.jsonl:41`) | 336 | 冻结原件运行复现与真实输入、映射、触发、缓存、异常和四态验收均安排；其他文本须先证实存在。 |
| 42 | `G_CURRENT_EFFECTIVE_CLEAN.json[42]` (`ledger/rules.jsonl:42`) | 337 | 无手动低资源模式，虚拟渲染保留。 |
| 43 | `G_CURRENT_EFFECTIVE_CLEAN.json[43]` (`ledger/rules.jsonl:43`) | 338 | 无同 PID 独立连续浏览模式；当前顺序导航继续。 |
| 47 | `G_CURRENT_EFFECTIVE_CLEAN.json[47]` (`ledger/rules.jsonl:47`) | 339 | 无最近浏览历史；位置恢复及 DPY 仍有落点。 |
| 48 | `G_CURRENT_EFFECTIVE_CLEAN.json[48]` (`ledger/rules.jsonl:48`) | 340 | 无自动轮播，手动导航继续。 |
| 51 | `G_CURRENT_EFFECTIVE_CLEAN.json[51]` (`ledger/rules.jsonl:51`) | 341 | 无用户纠错词典；翻译实际可用仍须验。 |
| 57 | `G_CURRENT_EFFECTIVE_CLEAN.json[57]` (`ledger/rules.jsonl:57`) | 342 | 无预览像素复制。 |
| 75 | `G_CURRENT_EFFECTIVE_CLEAN.json[75]` (`ledger/rules.jsonl:75`) | 343 | 重启不恢复未关闭预览，浏览位置另行恢复。 |
| 85 | `G_CURRENT_EFFECTIVE_CLEAN.json[85]` (`ledger/rules.jsonl:85`) | 344 | 侧栏三种选择操作明确补齐；键位配置持久化；瀑布流不多选。 |
| 106 | `G_CURRENT_EFFECTIVE_CLEAN.json[106]` (`ledger/rules.jsonl:106`) | 345 | 滚动显隐、聚焦保护及状态隔离；历史阈值只作参考。 |
| 107 | `G_CURRENT_EFFECTIVE_CLEAN.json[107]` (`ledger/rules.jsonl:107`) | 346 | 主题和整页全屏保留，语言切换取消；全屏错误处理归组件契约验收。 |
| 108 | `G_CURRENT_EFFECTIVE_CLEAN.json[108]` (`ledger/rules.jsonl:108`) | 347 | 七项顺序和右下角单一控件；枚举未核实部分如实留缺口。 |
| 109 | `G_CURRENT_EFFECTIVE_CLEAN.json[109]` (`ledger/rules.jsonl:109`) | 348 | 确认、取消、Esc、防重入在 B05；执行本体明确 B10/1105。 |
| 110 | `G_CURRENT_EFFECTIVE_CLEAN.json[110]` (`ledger/rules.jsonl:110`) | 349 | 单顶栏左信息右七入口，窄屏局部滚动。 |
| 111 | `G_CURRENT_EFFECTIVE_CLEAN.json[111]` (`ledger/rules.jsonl:111`) | 350 | 可编辑页码及当前视图合法跳页；不复用源站 page。 |
| 112 | `G_CURRENT_EFFECTIVE_CLEAN.json[112]` (`ledger/rules.jsonl:112`) | 351 | 筛后已发布稳定序列连续分页，不混淆抓取批次。 |
| 113 | `G_CURRENT_EFFECTIVE_CLEAN.json[113]` (`ledger/rules.jsonl:113`) | 352 | 固定 40，不可配置；末页不足容量正常。 |
| 114 | `G_CURRENT_EFFECTIVE_CLEAN.json[114]` (`ledger/rules.jsonl:114`) | 353 | 受控读取、真实末页、未知态及原子提交；取消失败保旧页。 |
| 115 | `G_CURRENT_EFFECTIVE_CLEAN.json[115]` (`ledger/rules.jsonl:115`) | 354 | 冻结成员顺序页映射；显式刷新原子替换；失败保旧快照。 |
| 116 | `G_CURRENT_EFFECTIVE_CLEAN.json[116]` (`ledger/rules.jsonl:116`) | 355 | 真实焦点内上下翻页、左右编辑；不扩展为全局键。 |
| 117 | `G_CURRENT_EFFECTIVE_CLEAN.json[117]` (`ledger/rules.jsonl:117`) | 356 | 十进制正整数、临时空白、非法不提交、长数安全。 |
| 118 | `G_CURRENT_EFFECTIVE_CLEAN.json[118]` (`ledger/rules.jsonl:118`) | 357 | Esc/失焦仅丢未提交草稿；已提交请求不被隐式取消。 |
| 124 | `G_CURRENT_EFFECTIVE_CLEAN.json[124]` (`ledger/rules.jsonl:124`) | 358 | 交接范围登记与无 V5 依赖验收，不借此取消合法功能。 |
| 125 | `G_CURRENT_EFFECTIVE_CLEAN.json[125]` (`ledger/rules.jsonl:125`) | 359 | 目录与原字节交接核对，无权改原工程实现。 |
| 128 | `G_CURRENT_EFFECTIVE_CLEAN.json[128]` (`ledger/rules.jsonl:128`) | 360 | 恢复最后明确生效主题；首次默认由后发 521 补齐。 |
| 130 | `G_CURRENT_EFFECTIVE_CLEAN.json[130]` (`ledger/rules.jsonl:130`) | 361 | S04 直达只导航，四内部页签不上全局顶栏。 |
| 456 | `G_CURRENT_EFFECTIVE_CLEAN.json[456]` (`ledger/rules.jsonl:456`) | 362 | 下载与 S04 相邻；完整左右次序由 458 确定。 |
| 457 | `G_CURRENT_EFFECTIVE_CLEAN.json[457]` (`ledger/rules.jsonl:457`) | 363 | 七项单行、仅右快捷区横滚，不删项或塞更多菜单。 |
| 458 | `G_CURRENT_EFFECTIVE_CLEAN.json[458]` (`ledger/rules.jsonl:458`) | 364 | 唯一全序常量：画师、下载、S04、主题、全屏、设置、退出。 |
| 459 | `G_CURRENT_EFFECTIVE_CLEAN.json[459]` (`ledger/rules.jsonl:459`) | 365 | 真实溢出方向渐隐，尽头消失，不占槽或吞事件。 |
| 460 | `G_CURRENT_EFFECTIVE_CLEAN.json[460]` (`ledger/rules.jsonl:460`) | 366 | 滑动结束后按按钮边界吸附，不模拟点击；新增动画沿既有规则。 |
| 461 | `G_CURRENT_EFFECTIVE_CLEAN.json[461]` (`ledger/rules.jsonl:461`) | 367 | 正常来源 hover 轻微高亮；故障、待确认专色优先。 |
| 462 | `G_CURRENT_EFFECTIVE_CLEAN.json[462]` (`ledger/rules.jsonl:462`) | 368 | 重新显示回首，持续显示期间不反复归零。 |
| 463 | `G_CURRENT_EFFECTIVE_CLEAN.json[463]` (`ledger/rules.jsonl:463`) | 369 | 按住较 hover 加深、松开恢复，不改布局或覆盖故障态。 |
| 464 | `G_CURRENT_EFFECTIVE_CLEAN.json[464]` (`ledger/rules.jsonl:464`) | 370 | 无持续 selected 字段或外观；瞬时反馈及真实业务态保留。 |
| 521 | `G_CURRENT_EFFECTIVE_CLEAN.json[521]` (`ledger/rules.jsonl:521`) | 371 | 唯一默认 light；有效深色偏好不被覆盖，无首次向导。 |
| 640 | `GM_F05.json[1]` (`ledger/rules.jsonl:640`) | 372 | 两条真实建档入口调用同一 setSelection，不用零生产调用方 registerArtist。 |
| 641 | `GM_F05.json[2]` (`ledger/rules.jsonl:641`) | 373 | 两个独立谓词，不把下载排除等同 DPY 边界；不虚构枚举。 |
| 642 | `GM_F05.json[3]` (`ledger/rules.jsonl:642`) | 374 | 实际原站日期完整适配器到唯一写库增量；禁以入库日期替代。 |
| 643 | `GM_F05.json[4]` (`ledger/rules.jsonl:643`) | 375 | 取最终展示来源 P>Y>D 的时间，不跨源混合。 |
| 644 | `GM_F05.json[5]` (`ledger/rules.jsonl:644`) | 376 | 取消缺日期假设，不新增排序机制；失败交异常机制。 |
| 645 | `GM_F05.json[6]` (`ledger/rules.jsonl:645`) | 377 | 删除有明确可辨识态，不丢历史。 |
| 646 | `GM_F05.json[7]` (`ledger/rules.jsonl:646`) | 378 | 多页作品一页一卡、下载状态逐页。 |
| 647 | `GM_F05.json[8]` (`ledger/rules.jsonl:647`) | 379 | p0/p1 连续，遇相似簇按 676 优先。 |
| 648 | `GM_F05.json[9]` (`ledger/rules.jsonl:648`) | 380 | 筛选模式重启持久化，与页码分账。 |
| 649 | `GM_F05.json[10]` (`ledger/rules.jsonl:649`) | 381 | 既有 artist_selection 持久化消费，不复制事实。 |
| 650 | `GM_F05.json[11]` (`ledger/rules.jsonl:650`) | 382 | 普通更新保锚点，整轮重排另按 688。 |
| 651 | `GM_F05.json[12]` (`ledger/rules.jsonl:651`) | 383 | 恢复附近，不额外要求强制精确定位。 |
| 652 | `GM_F05.json[13]` (`ledger/rules.jsonl:652`) | 384 | 角标立即更新，不强制重算全流筛选。 |
| 653 | `GM_F05.json[14]` (`ledger/rules.jsonl:653`) | 385 | 主动切模式回顶，UI 用例明确。 |
| 654 | `GM_F05.json[15]` (`ledger/rules.jsonl:654`) | 386 | 手动改画师范围回顶。 |
| 655 | `GM_F05.json[16]` (`ledger/rules.jsonl:655`) | 387 | 清晰封面，无额外模糊罩。 |
| 656 | `GM_F05.json[17]` (`ledger/rules.jsonl:656`) | 388 | 固有比例，不裁成统一方图。 |
| 657 | `GM_F05.json[18]` (`ledger/rules.jsonl:657`) | 389 | 无新版本标志。 |
| 658 | `GM_F05.json[19]` (`ledger/rules.jsonl:658`) | 390 | 无独立 P/Y/D 作品 ID 检索。 |
| 659 | `GM_F05.json[20]` (`ledger/rules.jsonl:659`) | 391 | 补扫旧作正常时间序，不置顶。 |
| 660 | `GM_F05.json[21]` (`ledger/rules.jsonl:660`) | 392 | 画师列表原排序保留，不由本批重排。 |
| 661 | `GM_F05.json[22]` (`ledger/rules.jsonl:661`) | 393 | 启动及预填充不被全部数据加载阻塞。 |
| 662 | `GM_F05.json[23]` (`ledger/rules.jsonl:662`) | 394 | 不造复杂全选控件；85 的键盘选择行为有独立责任。 |
| 663 | `GM_F05.json[24]` (`ledger/rules.jsonl:663`) | 395 | F5 必须验旧版真实行为；方案未另立产品恢复策略，浏览器原生说明不替代实测。 |
| 664 | `GM_F05.json[25]` (`ledger/rules.jsonl:664`) | 396 | DOM 仅附近窗口；封面网络和后台处理不中断。 |
| 665 | `GM_F05.json[26]` (`ledger/rules.jsonl:665`) | 397 | 无年月跳转控件。 |
| 666 | `GM_F05.json[27]` (`ledger/rules.jsonl:666`) | 398 | 平台内作品 ID 稳定序，跨平台同时间 P>Y>D。 |
| 667 | `GM_F05.json[28]` (`ledger/rules.jsonl:667`) | 399 | 全局发布时间旧到新，再来源与作品 ID；唯一比较器。 |
| 668 | `GM_F05.json[29]` (`ledger/rules.jsonl:668`) | 400 | 沿既有来源 ID 展示，不新增平台角标或字段。 |
| 669 | `GM_F05.json[30]` (`ledger/rules.jsonl:669`) | 401 | 搜索只筛画师列表，不改勾选和作品范围。 |
| 670 | `GM_F05.json[31]` (`ledger/rules.jsonl:670`) | 402 | 不建正向标签筛选，合法筛选保留。 |
| 671 | `GM_F05.json[32]` (`ledger/rules.jsonl:671`) | 403 | 不建平台单筛，维持混合展示。 |
| 672 | `GM_F05.json[33]` (`ledger/rules.jsonl:672`) | 404 | 普通更新保位；主动筛选回顶及整轮重排例外各有主落点。 |
| 673 | `GM_F05.json[34]` (`ledger/rules.jsonl:673`) | 405 | 跟随 646/647，逐页展示下载，不整组一键下。 |
| 674 | `GM_F05.json[35]` (`ledger/rules.jsonl:674`) | 406 | 漏抓补录不置顶；DPY 边界独立，不掌管置顶。 |
| 675 | `GM_F06.json[1]` (`ledger/rules.jsonl:675`) | 407 | 相似比较限定同画师。 |
| 676 | `GM_F06.json[2]` (`ledger/rules.jsonl:676`) | 408 | 簇优先于同 PID 连续排序。 |
| 677 | `GM_F06.json[3]` (`ledger/rules.jsonl:677`) | 409 | 默认展开，无额外点击门槛。 |
| 678 | `GM_F06.json[4]` (`ledger/rules.jsonl:678`) | 410 | 合格新图时间定位，旧图不拖错位。 |
| 679 | `GM_F06.json[5]` (`ledger/rules.jsonl:679`) | 411 | 多个合格新图取最新为簇基准。 |
| 680 | `GM_F06.json[6]` (`ledger/rules.jsonl:680`) | 412 | 无手工拆合簇工具。 |
| 681 | `GM_F06.json[7]` (`ledger/rules.jsonl:681`) | 413 | 质量覆盖算法未取得时明记缺口去向；不把无阈值自测当算法交付。 |
| 682 | `GM_F06.json[8]` (`ledger/rules.jsonl:682`) | 414 | 展开且无冗余组别标志。 |
| 683 | `GM_F06.json[9]` (`ledger/rules.jsonl:683`) | 415 | 进入即启动；封面执行 B06 分段登记，不以可见 DOM 限制后台。 |
| 684 | `GM_F06.json[10]` (`ledger/rules.jsonl:684`) | 416 | 逐组实时保存更新，整轮完成提示经单一信号及 B08 渲染。 |
| 685 | `GM_F06.json[11]` (`ledger/rules.jsonl:685`) | 417 | 两端身份、逐对结果、状态和恢复读面完整；旧旧复用、新旧及新新逐对。 |
| 686 | `GM_F06.json[12]` (`ledger/rules.jsonl:686`) | 418 | 后台持续；前台加载下载排列检索高优先，池语义不重写。 |
| 687 | `GM_F06.json[13]` (`ledger/rules.jsonl:687`) | 419 | 未重开页面仍续跑；持久整轮及逐对事实可复用。 |
| 688 | `GM_F06.json[14]` (`ledger/rules.jsonl:688`) | 420 | 计算期不搬卡片，整轮真正完成全流重排且不保锚点。 |
| 689 | `GM_F06.json[15]` (`ledger/rules.jsonl:689`) | 421 | 完成与实际重排合一通知，部分入流不冒充完成；呈现归 B08。 |
| 690 | `GM_F07.json[1]` (`ledger/rules.jsonl:690`) | 422 | 单击卡片打开内部大图。 |
| 691 | `GM_F07.json[2]` (`ledger/rules.jsonl:691`) | 423 | 后台高清取得成功再替换预览。 |
| 692 | `GM_F07.json[3]` (`ledger/rules.jsonl:692`) | 424 | 前后导航消费当前实际筛选排序。 |
| 693 | `GM_F07.json[4]` (`ledger/rules.jsonl:693`) | 425 | 有限容量自动淘汰，与长期封面缓存分开。 |
| 694 | `GM_F07.json[5]` (`ledger/rules.jsonl:694`) | 426 | 预取下一张高清。 |
| 695 | `GM_F07.json[6]` (`ledger/rules.jsonl:695`) | 427 | 排除动画类，静态 WebP 正常；非增加格式筛选开关。 |
| 696 | `GM_F07.json[7]` (`ledger/rules.jsonl:696`) | 428 | 卡片定位本地原图，路径单点、spawn 数组参数。 |
| 697 | `GM_F07.json[8]` (`ledger/rules.jsonl:697`) | 429 | 单一列数控制，布局选择明确不造第二套。 |
| 698 | `GM_F07.json[9]` (`ledger/rules.jsonl:698`) | 430 | 既有键鼠操作保留，不添新键。 |
| 699 | `GM_F07.json[10]` (`ledger/rules.jsonl:699`) | 431 | 只下载当前图、不自动下一张；下载执行有 B06 接缝。 |
| 700 | `GM_F07.json[11]` (`ledger/rules.jsonl:700`) | 432 | 关闭预览沿原返回位置，不强制最后预览图或回顶。 |
| 701 | `GM_F07.json[12]` (`ledger/rules.jsonl:701`) | 433 | 沿原放大缩小交互。 |
| 702 | `GM_F07.json[13]` (`ledger/rules.jsonl:702`) | 434 | 优先本地完整原图。 |
| 703 | `GM_F07.json[14]` (`ledger/rules.jsonl:703`) | 435 | 同一容量淘汰实现，无手动清理。 |
| 704 | `GM_F07.json[15]` (`ledger/rules.jsonl:704`) | 436 | 已获取正式原图内容复用；B06 真消费者未接时不得预认生产链。 |
| 705 | `GM_F07.json[16]` (`ledger/rules.jsonl:705`) | 437 | 在途同原图请求共享，不重复网络；正式下载归 B06。 |
| 706 | `GM_F07.json[17]` (`ledger/rules.jsonl:706`) | 438 | 关预览不终止本批获取；正式保存到 1an 归 B06。 |
| 707 | `GM_F07.json[18]` (`ledger/rules.jsonl:707`) | 439 | 打开时冻结导航，后台不改当次，下次用最新。 |
| 751 | `GM_F10.json[1]` (`ledger/rules.jsonl:751`) | 440 | DPY 人工边界，不自动标记已看。 |
| 752 | `GM_F10.json[2]` (`ledger/rules.jsonl:752`) | 441 | 右键确认设置，各勾选画师分别计算，不凭滚动。 |
| 753 | `GM_F10.json[3]` (`ledger/rules.jsonl:753`) | 442 | 多画师独立成败，成功保留失败可重试。 |
| 754 | `GM_F10.json[4]` (`ledger/rules.jsonl:754`) | 443 | 确认前置，不增撤销。 |
| 755 | `GM_F10.json[5]` (`ledger/rules.jsonl:755`) | 444 | 输出边界供补扫候选消费，跨批登记不代改 B04。 |
| 756 | `GM_F10.json[6]` (`ledger/rules.jsonl:756`) | 445 | 合格补回可突破指定筛选；准入尺寸只用 B02。 |
| 757 | `GM_F10.json[7]` (`ledger/rules.jsonl:757`) | 446 | 人工改标记不立即强制过滤当前图。 |
| 758 | `GM_F10.json[8]` (`ledger/rules.jsonl:758`) | 447 | 未完成计算状态可重启恢复。 |
| 759 | `GM_F10.json[9]` (`ledger/rules.jsonl:759`) | 448 | 新请求允许，协调防旧计算覆盖新决定。 |
| 760 | `GM_F10.json[10]` (`ledger/rules.jsonl:760`) | 449 | 同画师同平台多账号共一套边界。 |
| 761 | `GM_F10.json[11]` (`ledger/rules.jsonl:761`) | 450 | 全部绑定账号成功才完成平台更新。 |
| 991 | `UI_CHOICES_EFFECTIVE.json[1]` (`ledger/rules.jsonl:991`) | 451 | decision_ref 实指 106，无独立实现。 |
| 992 | `UI_CHOICES_EFFECTIVE.json[2]` (`ledger/rules.jsonl:992`) | 452 | decision_ref 实指 107，无语言切换复活。 |
| 993 | `UI_CHOICES_EFFECTIVE.json[3]` (`ledger/rules.jsonl:993`) | 453 | decision_ref 实指 108；后发七项覆盖旧六项数量。 |
| 994 | `UI_CHOICES_EFFECTIVE.json[4]` (`ledger/rules.jsonl:994`) | 454 | decision_ref 实指 109，S12 执行归属一致。 |
| 995 | `UI_CHOICES_EFFECTIVE.json[5]` (`ledger/rules.jsonl:995`) | 455 | decision_ref 实指 110；部分后发状态由被引行承担。 |
| 996 | `UI_CHOICES_EFFECTIVE.json[6]` (`ledger/rules.jsonl:996`) | 456 | decision_ref 实指 111。 |
| 997 | `UI_CHOICES_EFFECTIVE.json[7]` (`ledger/rules.jsonl:997`) | 457 | decision_ref 实指 112。 |
| 998 | `UI_CHOICES_EFFECTIVE.json[8]` (`ledger/rules.jsonl:998`) | 458 | decision_ref 实指 113。 |
| 999 | `UI_CHOICES_EFFECTIVE.json[9]` (`ledger/rules.jsonl:999`) | 459 | decision_ref 实指 114。 |
| 1000 | `UI_CHOICES_EFFECTIVE.json[10]` (`ledger/rules.jsonl:1000`) | 460 | decision_ref 实指 115。 |
| 1001 | `UI_CHOICES_EFFECTIVE.json[11]` (`ledger/rules.jsonl:1001`) | 461 | decision_ref 实指 116。 |
| 1002 | `UI_CHOICES_EFFECTIVE.json[12]` (`ledger/rules.jsonl:1002`) | 462 | decision_ref 实指 117。 |
| 1003 | `UI_CHOICES_EFFECTIVE.json[13]` (`ledger/rules.jsonl:1003`) | 463 | decision_ref 实指 118。 |
| 1012 | `UI_CHOICES_EFFECTIVE.json[22]` (`ledger/rules.jsonl:1012`) | 464 | 实指 128，首次默认由 521 后发补齐。 |
| 1014 | `UI_CHOICES_EFFECTIVE.json[24]` (`ledger/rules.jsonl:1014`) | 465 | 实指 130，S04 入口不重写。 |
| 1034 | `GENERAL_LOCKED.json[6]` (`ledger/rules.jsonl:1034`) | 466 | 逐页事实跟随 646/647/673；保存不等于新增另登记。 |
| 1040 | `GENERAL_LOCKED.json[12]` (`ledger/rules.jsonl:1040`) | 467 | 既有标签位置、来源 Y>D>P 单源事实均有安排；运行还原不得由静态文本代替。 |
| 1041 | `GENERAL_LOCKED.json[13]` (`ledger/rules.jsonl:1041`) | 468 | 跟随 688/689；右侧通知渲染 B08，无第二弹窗。 |
| 1068 | `DOMAIN_LOCKED.json[3]` (`ledger/rules.jsonl:1068`) | 469 | 跟随重排、通知、普通保位各主行，不独立造依赖。 |
| 1069 | `DOMAIN_LOCKED.json[4]` (`ledger/rules.jsonl:1069`) | 470 | 正常排序和 DPY 分责跟随 674/659/751—761。 |
| 1073 | `DOMAIN_LOCKED.json[8]` (`ledger/rules.jsonl:1073`) | 471 | 筛选记忆、附近恢复、普通保位、渲染分层逐项跟随。 |

重点原文与落点实指：

- seq 41 原件要求“先做旧翻译行为实机复现”；方案 L336、L527 明确冻结原件运行复现、真实输入／映射／触发／缓存／异常和四态测试，不用静态源码代替。
- seq 108 原件要求实际枚举“不能猜测映射”；L270、L601、L747、L765 不预置三态，未落实部分登记缺口。seq 641、648、653 两谓词／持久化／回顶分别保留。seq 662 的“不新增全选画师复杂控制”未被解释为取消 seq 85 的键盘选择操作。
- seq 685 原文逐字为“复用已完成旧旧配对；新图须与每张旧图逐一配对，新图之间也要互相配对”。L417 和 L194 的四字段／恢复读面能承接；未把逐作品布尔偷换成逐对事实。
- seq 681 的“沿用现有综合质量、覆盖等算法”没有允许实现来源时，L413、L504 明记缺口及去向，不自造算法、不凭 `qualityGate` 或“无用户阈值”测试认领算法完成。
- seq 109／704／705／706 拆出 B05 自有行为与 B10／B06 执行段，未把未来调用面当生产证据。

### C3 落点可运行性：PASS（方案层）

判法：解析每行落点、缩写映射、服务端清单、前端 22 文件和测试预算表；对当前既有文件查真实路径和锚点。未来文件按 §3.1／§6.1 职责边界审查，不要求未施工文件已经存在。

实际输出（`python -B .../paths.py`）：

```text
S7_WW_ALIASES=20 UNRESOLVED=[] UNDECLARED=[]
S7_SERVER_ALIASES_PATHS=18 UNRESOLVED_OR_UNDECLARED=[]
S7_LANDING_EMPTY=[] S7_TEST_EMPTY=[]
REGISTERED_PATHS=47 EXISTING=11 FUTURE=36
S7_TEST_FILES=32 UNDECLARED_TEST_FILES=[]
EXISTING_REFERENCES=28 MISSING=[]
```

`REGISTERED_PATHS=47`＝21 服务端代码＋3 SQL＋1 JSON＋22 前端；未来 36 条是声明中的待建文件。测试另逐件列在预算附表。通配符／登记型落点另由对应职责表和被引 seq 定位。

当前锚点实查原文：

```text
src/server/main.js:279 const routes = [
src/server/main.js:309 ...createPlatformRoutes(...)
src/server/main.js:270 const crawlStartup = createCrawlStartup({
src/server/main.js:348 .then(() => crawlStartup.register())
src/server/main.js:349 ...then(() => crawlStartup.register());
src/web/App.vue:14 <SourceButtons v-else :accounts="accounts" :refresh="refresh" />
src/web/shell/AppBar.vue:2 <v-app-bar app flat dense color="appBar">
src/web/shell/store.js:9 const uiState = Vue.observable({
src/web/shell/theme.js:22 export function createVuetify() {
src/web/main.js:34 vuetify: createVuetify(),
src/web/shell/tokens.json:22 "layout": {
src/server/identity/binding.js:188 export function denyCandidate(...)
src/server/crawl/task-routes.js:11 const TASK_SPLIT_RATIO = 'task_split_ratio';
src/server/crawl/task-routes.js:60 const value = Number(body?.value);
src/server/artist-panel/stream.js:17 export const CRAWL_CHANGED = 'crawl-changed';
src/web/artist-panel/SourceButtons.vue:25 @contextmenu.prevent="openMenu(item)"
src/web/artist-panel/PanelList.vue:9 data-testid="panel-list"
```

`main.js` 的工厂名裸搜索另会命中 import；方案要求的装配调用行可区分，不把 import 算成生产构造。计划中的 engine、主题 bootstrap、侧栏多选补齐均明确是待施工责任，并未声称当前源码已交付。路径笔误 `platform/works/adapters/*` 归观察项 N1；实际路径及职责可唯一确定为 `platform/adapters/*`，不是丢了施工文件。

### C4 待依赖与未实现：PASS

判法：逐条读 §7 涉依赖行、§10.4 全部条目、§14.1 和 §18；核自有行为、预定用例、目标 seq、归属和契约是否形成。依 `BATCH_PLAN.md:210-219`，没有生产调用链／契约时必须未实现并给去向。

| 条目（含跟随行） | 本批证据如何形成 | 目标与执行边界 | 本轮认定 |
|---|---|---|---|
| 689／1041／1068，及 684 完成提示 | `SIM/RUN:singleSignal`；`689 单一合并信号` | @B08，810／1045—1059，F13 渲染本体；L586／651 | 信号可独立交付；渲染为依赖预期，未形成契约时只能未实现登记，不预支 |
| 704／705／706 | 既有预览链内唯一缓存／在途共享／关闭不终止；三个对应测试 | @B06，708—739，正式下载与保存；L587／650 | 本批缓存行为与正式下载分段；未来正式下载读面不能充当当前调用方 |
| REQ-D019-1／4 | 两处按钮、唯一角度状态、下载时角度附着；断言 7／8 | @B06，89，自动选档／落盘／rot；L588 | 自动选档及落盘未交付，不由 UI 测试代认 |
| 683 封面获取执行 | `startOnEnter`、`683 进入即启动` | @B06，740—750，封面缓存存储；L589 | 编排与存储分段；cover 未成链如实未实现及去向 |
| 109／994 | `requestSafeExit` 确认、取消、Esc、防重入；109 用例 | @B10，1105，S12 本体；L590／770 | 入口不能代认退出执行；1105 归 B10 已从账核实 |
| 755／756 | 边界输出、补回突破指定筛选；755、756 用例 | B04 补扫消费／B02 尺寸准入既有职责 | 引用关系登记，不伪装成待依赖来豁免本批行为 |
| 108，关联 641／648／653 | 两谓词、持久化、回顶各有用例 | 允许来源的实际枚举尚待取得；L601／747／765 | 未落实义务留缺口及去向，不猜映射 |
| 681 | 允许算法来源、输入输出与判定证据；L413／504 | receipts／open-deferred 记录缺口和后续去向 | 不能取得算法时不判已实现；负向阈值用例只证明负向段 |
| 124／125 | 目录枚举与 handoff-check | 登记型，不进待依赖 | 证据对象与状态分支正确 |

方案 L585 原文：“尚未形成契约者不预列待依赖，登记『未实现』及去向”；L592：“方案阶段一律保持『未实现』不预支”。所以表内目标批未来执行体没有被当成已经成立的文件／函数契约。实施回填时仍须把真实运行链和实际文件／函数补到证据中；本轮未将角色名视为已存在符号。
### C5 单一实现：PASS

判法：全文核 §3.1—§4 的事实所有权、§7 每行主落点、§8 算法和 §13 负向清单；扫描当前源码的写路径与消费链，区分“本批未来新增事实”和“他批已有事实”。

实跑命令与摘录原文：

```text
rg -n 'INSERT.*artist_selection|DELETE.*artist_selection|UPDATE.*artist_selection' src
src/server/identity/repository.js:229 INSERT OR IGNORE INTO artist_selection ...
src/server/identity/repository.js:230 DELETE FROM artist_selection WHERE artist_id = ?
src/server/identity/repository.js:253 DELETE FROM artist_selection WHERE artist_id = ?

rg -n '(INSERT.*work_source|UPDATE.*posted_at)' src
src/server/platform/works/admission.js:49 INSERT INTO work_source (..., posted_at) ...
src/server/platform/works/admission.js:117 UPDATE work_source SET posted_at = ? WHERE id = ?

rg -n 'compareWorks|PAGE_SIZE\s*=|applyBlacklist|excludeDownloaded|onlyUndownloaded' src/server/waterfall
src/server/waterfall/paging.js:6 export const PAGE_SIZE = 40;
src/server/waterfall/filter.js:12 export function applyBlacklist(cards, blacklist) {
src/server/waterfall/filter.js:29 export function excludeDownloaded(card) {
src/server/waterfall/filter.js:35 export function onlyUndownloaded(card) {
src/server/waterfall/sort-key.js:55 export function compareWorks(a, b) {
src/server/waterfall/view.js:7 import { ... compareWorks } from './sort-key.js';
src/server/waterfall/view.js:33 .sort((x, y) => compareWorks(x.key, y.key))

rg -n 'similarity_pair|similarity_cluster|listPairFacts|shareForDownload|inFlightShare|hd-cache' src tests
[无命中；这些是本方案尚待施工的部分]
```

上段 SQL／函数行是长行的相关部分，完整搜索输出已在工具记录；不是伪称执行了示例省略号。repository L253 属移除画师的清理，不是第二处“首次收录默认勾选”判定，也没有第二个表写者。

重点逐项：

- **640**：实读 `library/routes.js` 创建 scanner、rescan handler 调 `scan`（L47—49），`scanner.js:86 → identity/repository.js:241-245 → setSelection:228`；另 `identity/routes.js:34-39 → binding.js:188-206 → repo.setSelection`。两个真实生产入口调用同一写者。`rg registerArtist src` 仅定义，没有生产调用；方案 L372 明确不得以它为落点。
- **521／128**：当前 `shell/theme.js:22-28` 仍有默认 `dark:false`；方案 L112—113、L286 的施工动作是把它改成接收 bootstrap 已解析布尔，默认只由 `theme-state.js#initialDark` 判一次；不在入口再判默认。未来文件缺席不是方案失效，不把当前未施工状态误当设计中的第二实现。
- **685**：B04 `engine.js:102-107` 仅写 `workId/source/sourcePid/coverOk/similarityOk`；`task-event-repository.js:51-60` 按单 `source:sourcePid` 留最新。方案 L146／181／194／207／417／608 明确逐对事实另属 017 的既有 `_member` 职责扩展，四字段齐、唯一写者 `SIM/REPO`、唯一恢复读面 `listPairFacts(roundId)`。全文所有 `similarity_pair` 命中均为“不另建”或未采纳的替代项，没有第二张表。
- **693／703／704—706**：唯一 HD 容量／淘汰／在途共享在 `preview/cache.js`，不复制 B02 的响应缓存，也不复制 B06 长期封面存储；`platform/cache-governor.js` 在组合根是平台缓存职责。未来 B06 额外路由明确“本批不建”，不是第二缓存。
- **808**：实读 `ledger/rules.jsonl`，GM-277 是“只取消当前筛选可见已选项；提供独立‘清空所有选择’功能”，不能把它类推成 HD 缓存规则。本方案 662 不新增复杂全选控制，85 只补既有侧栏选择职责；未重建另一个选择存储。
- 排序／筛选／分页／冻结各有唯一职责模块（方案 L165—168），下载状态只读 `local_file`；`posted_at` 与入库时间不混同；旋转只有 `rotationState`。

### C6 无多余公开面：PASS

判法：逐个读 §3.1 21 件服务端代码、§6.1 22 件前端的“被谁调用／职责”，逐个读 §5.1 端点与 §13 不预置清单；对新增登记查真实 import 与启动调用。未把“测试读者存在”当生产调用链。

实际输出：

```text
IMPORT_CONSUMERS src/server/crawl/startup.js ["src/server/main.js:43"]
IMPORT_CONSUMERS tests/integration/waterfall/_waterfall-fixture.js
["tests/integration/waterfall/prefs-restart.test.js:9",
 "tests/integration/waterfall/routes.test.js:7",
 "tests/integration/waterfall/sort-key.test.js:4",
 "tests/integration/waterfall/view.test.js:6"]

node tools/verify-readers.mjs
扫描产出面 src .js 117 文件 / 消费面 src .js+.vue 161 文件 / tests .js 195 文件
产出键路径 856 条 / 唯一属性名 518 个
判定：ZERO_READER 0 / TEST_ONLY 89 / 通过 767
PASS ZERO-READER keys=856
```

`TEST_ONLY 89` 是现有扫描器的全仓结果，不证明这些键均有生产调用。本轮另读真实调用：startup 构造 L270 与 listen 启动链 L333／348—349；fixture 仅被四件集成测试消费，不进入产品依赖图。两件新增登记均非为未来预建的公开面。

方案 L226 的原文性质是“登记（本批不建）”；`qualityGate` 只列缺口及禁止凭符号自证；无 HD 缓存表／快照表／第二偏好端点／枚举猜测开关。主题初值、偏好校验、页码合法性均各有用户需求，不对 B02 尺寸和 B04 发布门槛再造一套校验。

### C7 修改空间：PASS

判法：全文交叉核“唯一权威”列表、22 文件职责、§7、§12 影响面与实际 scope diff。重复出现的文档索引不是多个运行期定义；有矛盾的描述列观察，不把其藏掉。

实际输出：

```text
SERVER_MODULE_ROWS={"crawl": 1, "dpy": 4, "preview": 3, "similarity": 4, "waterfall": 9} TOTAL=21
FOUR_NEW_DOMAINS=20
S7_SERVER_ALIASES_PATHS=18 UNRESOLVED_OR_UNDECLARED=[]
REVERSE_IMPORT ['src/server/waterfall'] HITS=0
REVERSE_IMPORT ['src/web'] HITS=0
PLAN_TOKEN SEVEN_ENTRIES LINES [166,253,347,349,361,362,364,623,757,759]
PLAN_TOKEN cardGapPx LINES [305,480,609]
```

调用方向在 L167 是 `web → API → routes → 服务/纯函数 → repository → db`；域内为 `routes→cache→hd` 与 `routes→computation→纯 marker`。实际反向 import 扫描为 0。未来 UI 文件未施工，不冒充已检查其最终 import 图。

七入口只在 `topbar-model.js` 定义，`TopBarActions` 消费；8px 只在 `tokens.waterfall.cardGapPx` 定义；页尺寸只在服务端 `paging.js`；旋转两处按钮共一状态。排序修改只牵比较器和对应断言，DPY 协调只牵 computation，缓存容量只牵 cache（L615—627）。新 startup 保留完整启动编排职责，组合根只构造和触发；fixture 只装配播种，无搬运命名空间或覆写层。

### C8 20 KB 预算与预拆：PASS

判法：解析 §6.1、§14.2 按功能拆后预算及六件补齐表、测试／fixture 表，再加入 §3.1 startup 的实测预算；核每一代码文件都有预算，无预算重复冲突或超限。`.sql`／`.json` 按实际 hook 白名单确认，而不是擅改阈值。

实际输出：

```text
BUDGET CODE_FILES=78 MAX=11000 OVER_20000=0
MISSING_BUDGET=[]
CODE_FILES=357 COUNT_GT20K=0 MAX_BYTES=19906
CURRENT_ALL_FILES_OVER_20000=[('src/server/pinyin-table.json', 266981)]
CURRENT_CODE_OVER_20000=[]
```

78＝服务端代码 21＋前端 22＋测试／fixture 35。预算最大 11000 B；前端逐件相加 132200 B，与“约132 KB”相符。既有 `proof.js` 和出网白名单测试为接线既有项，不伪装成缺预算的新文件。hook `LIMIT=20000` 且代码后缀为指定 12 种；SQL／JSON 走 `*) continue`，没有压缩、代码生成、绕钩子或调阈值的方案。

完整逐件预算见本报告附表；每件均 ≤20000。startup 折回实际超限，预拆依据见变更专项。原整块 WaterfallPage／TopBar／PreviewDialog／waterfall-model／服务端 view／runner／marker 在 L659—665 已按职责拆开，不以“先产出超限再修”作为计划。

### C9 视觉基线：PASS

判法：重新读取冻结原件 L63 `prepareStyle`、L64 `ydStyle`、L66 `customStyle` 全文，对方案 §6.3／§8／P12 中的类、间距、圆角和配色取值逐项比对；读取 seq1065 的后发原文。

本席从冻结原件取得的实际片段：

```text
L63 #enter-masonry ... border-radius:6px ... #ff758c ... #ff7eb3
L64 img.preview ... border-radius:5px
L64 .mm-masonry{--gap: 24;--col-width: 240}
L64 .mm-masonry__item ... grid-row-end:span var(--img-proportional-height, 240)
L66 .posts-image-card{margin-bottom:8px}
L66 .justified-container ... gap:8px
L66 .posts-image-card:hover .posts-image-actions{opacity:1;visibility:visible}
L66 .virtual-waterfall>[data-index] ... border-radius:4px
L66 .theme--light .v-app-bar ... background:#f6f8fc!important
L66 .theme--light ... background-color:#c2e7ff ... color:#1a73e8
L66 html:has(#app.theme--dark){background:#121212}
```

精确色值实扫（不把带 alpha 色当无 alpha 色）：

```text
#BA68C8 []
#FF80AB []
#ba68c833 [66]
#ba68c8b3 [66]
#1a73e8 [66]
#c2e7ff [66]
```

方案 L114／L303／L306 明确 L1348—1365 仅作记录、不取其不在三个块内的两色；L305／L480／L609 只采 L66 的 8px，说明依 seq1065 后发覆盖，不采 L64 24px。既有来源按钮的红紫故障态由本行后发 Locked 要求保留，未当作新增 waterfall 配色。hover 动作条、右键单菜单、预览键鼠分别有原件定位及计划运行断言。未发现新增设计语言、独立色板或间距刻度；未来计算样式和运行 UI 尚待施工验收。

### C10 负向清单：PASS

判法：全文逐项扫描功能名，按其上下文区分“不建／替代方案未采用／组件实际职责”；与 §7 全部甲族行和 §13 对照。再核当前规则表判定状态与代码／账目是否在本次只读审核期间变化。

实际输出与原文：

```text
RULE_TABLE DATA_ROWS=153 PENDING_CELLS=612/612 NON_PENDING_SEQ=[]
FILL_EXISTS=False
PLAN_NEGATIVE_CANCELED_COMPONENT_LINE=
| `CardContextMenu.vue` | 右键菜单（DPY 标记／下载／新标签打开）；单一 v-menu | 5600 | 组件内 | 同上 |
PLAN_SHARED_EXTRA_ENDPOINT=
| 登记（本批不建） | `/api/waterfall/hd-cache/:workId` | @B06 | ...本批仅登记依赖、不预置公开面、不新建第二缓存... |
```

组件职责不含收藏；继承 `.posts-image-checkbox` 样式类不等于恢复多选，seq85 与 §13 明确瀑布流严格单选／无批量下载；不恢复第二列数控件、语言切换、用户阈值、DPY 撤销、缓存清理、手工新一轮或多图导出。L634—639 负向清单与对应 seq 一致。规则表保留全待填，无 B05 fill.json；审核前后 git 状态字节相同。当前项目已有 M1 施工，不对整个仓库强加早期“src/tests 必须仍为施工前 de68…”的时点判据。

补充结构校验实际末行（本轮自己运行，均 exit=0）：

```text
node tools/verify-batch-plan.mjs       → PASS V1–V7
node tools/verify-schedule.mjs         → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B05   → PASS BATCH-TABLE B05
node tools/verify-readers.mjs          → PASS ZERO-READER keys=856
```
## 3. 变更专项五问

| 问题 | 本席重新取得的证据 | 结论 |
|---|---|---|
| 两条登记有无职责／预算／调用方／组合根预拆四要素 | startup：方案 L142／159，提案 §3.1；真实 main 构造／启动触发，依赖全部注入。fixture：L719，提案 §3.2；临时真库＋工厂装配＋seed，四件真实 import；不进产品组合根，未来按装配／播种功能边界拆 | 齐全 |
| 预算是否与实测逐字节一致 | `Path.read_bytes()`：startup 1317，fixture 4631；分别与 L142、L719 数值完全一致，余量 18683／15369 | 一致 |
| L161 合计是否与表内行数一致 | 逐行计数 waterfall9＋crawl1＋similarity4＋dpy4＋preview3＝21；另 SQL3／JSON1 不混入代码文件数 | 一致 |
| L16“四域＝20 文件”是否仍真 | 四新域 9＋4＋4＋3＝20；新增项在既有 crawl 域，L161 已明确分列 | 仍真 |
| 153 覆盖／六里程碑是否不变 | C1 完整输出；另将当前文本反向撤回四处申报，重建文件恰匹配给定 143224 B 原指纹 | 保持 |

折回是本席自己写的 `fold.py`：从当前 startup 的 `register` 函数体提取真实语句，改用组合根已有绑定，内联替换工厂构造；合并 scope 导入，删除 startup 导入与派单指定的两行折回说明；其余生产语句保留。不是照抄提案的结果数字。

实际命令与输出：

```text
python -B D:/tmp/b05_plan_second_r4/fold.py
ORIG_MAIN=19906
STARTUP=1317
FOLDED_MAIN=20056
OVER_20K=56
SYNTAX_OK
BUDGET_VS_ACTUAL src/server/crawl/startup.js EXPECTED=1317 ACTUAL=1317 MATCH=True
BUDGET_VS_ACTUAL tests/integration/waterfall/_waterfall-fixture.js EXPECTED=4631 ACTUAL=4631 MATCH=True
OLD_20684 construction-plan.md HITS=0
OLD_20684 plan-change-r1.md HITS=0
OLD_20684 plan-change-fix-r1.md HITS=0
FOLD_BODY_FROM_ACTUAL_STARTUP=True
```

折回产物只在 `D:/tmp/b05_plan_second_r4/folded-main.mjs`，并实际执行 `node --check`。这仅证明折回字节和语法，不把它当产品运行验收。

申报与实物额外核对：将新增 startup 行、折回说明段、fixture 行删除，并把 L161 还原为提案／整改所载改前句；重建结果：

```text
REVERSE_FOUR_DECLARED_EDITS BYTES=143224
SHA256=484d5c4b9a28d89a9afe5a732cbb8318fcd5a79a1de034cc2bdf8a72ebffe606
MATCH_BASELINE=True
```

与当前 144652 B 的差为 +1428 B。完整差异 `scope-diff.txt` 有 3 个 unified-diff 区块，承载四处申报编辑（模块行、量化注、合计句、fixture 行）；没有额外变更 §7／§9 或隐增端点／表／迁移号。该比较只用已知基线指纹校验变更范围，不用该基线的审核结论证明当前方案合格。

## 4. A 组 S01—S13 逐条重新判定

“仍闭合”是本席对当前全文和源文件重新取证后的结果，不引用旧轮判定。

| 项 | 当前问题重新核什么 | 当前独立证据 | 重判 |
|---|---|---|---|
| S01 | seq41 旧翻译运行复现及前置调查是否漏掉 | L336／L527 明确运行复现、真实输入、映射、触发、缓存、异常；M2 单列 `old-translation-repro.md`；原件 41 全文已读 | 仍闭合 |
| S02 | 是否擅定严格／宽松三态 | L270／L601／L747／L765 不预置枚举；641／648／653 单独保留；实际枚举缺证留缺口 | 仍闭合 |
| S03 | 日期是否仅在末端 INSERT 伪闭环 | L119／L123 登记 adapters→recordFetcher→backfill→admission 完整增量，L374 来源响应起跑测试；当前 backfill P 构造仍无日期，计划不得把比较器单测当全链完成 | 仍闭合（方案责任完整，未预认现码全绿） |
| S04 | 侧栏多选、键位是否无真实补齐责任 | 当前 PanelList L34 只是转发；L121／L344 明确补三种操作与事件接线；L117／L139／L222 将 hotkeys 纳入既有偏好校验／持久化 | 仍闭合 |
| S05 | engine 注入缝有无生产装配责任 | 当前 main L230—234 尚未构造 engine；方案 L107／L180／L505／L649 明确组合根既有工厂、注入、启动触发及 cover @B06 未实现登记；不以 fixture 为生产 | 仍闭合 |
| S06 | 逐作品回执能否承载逐对复用 | 已实读 engine L102—107／task-event L51—60；方案 L181→L194／L417：work_id、peer_work_id、pair_result、pair_state 和 listPairFacts(roundId) 齐全，成员与配对行区分，无 similarity_pair 第二表，两条用例实指 | 仍闭合 |
| S07 | 681 算法是否凭名字自证 | 原文 GM-085 已读；L413／L504 明确未取得允许算法来源则缺口及去向，负向阈值用例不证明算法实现 | 仍闭合 |
| S08 | 待依赖是否有自有证据、归属、具体目标，未契约是否如实未实现 | L585—592 五组逐项区分；1105 账属 B10 已核；未来文件／函数未成契约时不预列待依赖 | 仍闭合 |
| S09 | 无消费方 HD 公开端点是否预建 | L226 明确“登记（本批不建）”，L587／L650 写 B06 真消费者接线时再建；现码扫描无该路由 | 仍闭合 |
| S10 | 七入口常量、DPY、预览是否双权威或互调 | L166／L167／L281／L623 常量唯一、两链单向；当前反向 import 扫描 0；职责散文残留见 N3 | 仍闭合 |
| S11 | 全部新代码文件是否逐件预算与预拆 | 本席解析 78 项，MAX11000／超限0／漏预算0；新增 startup1317、fixture4631 实测相符；按功能预拆边界明确 | 仍闭合 |
| S12 | 是否扩大视觉取值源 | 实读 L63／64／66；计划 L114／L303／L306 排除主题定义额外两色；8px 单一权威及不采24px理由明确 | 仍闭合 |
| S13 | 收藏是否在组件职责复活 | L269 菜单只有 DPY／下载／新标签打开；L322 与 L634 对收藏缺席验收一致 | 仍闭合 |

十组因本次变更是否回退：本轮 C1—C10 均重新判为 PASS。变更加的是已有真实消费者的两条文件登记，数量、预算与责任可核，没有改变业务规则、依赖条件或验收断言。以上不是拿前次十组结论作前提。

## 5. 观察项（不计阻断）

本轮用四处编辑逆向重建出的基线作文本比较，N1—N9 涉及的段落没有落入变更区；再按当前全文判断其实际影响。

| 编号 | 是否恶化 | 当前事实及影响 |
|---|---|---|
| B05-N1 | 否 | L119 路径写成 `platform/works/adapters/*`，真实为 `platform/adapters/*`；完整链与具体文件可唯一定位，C3 明列该笔误，没有把它报成所有路径字面均正确 |
| B05-N2 | 否 | L394 的“662 无新增全选”用例名易与 85 混淆；L121／L344 明确当前筛选 Ctrl+A／Shift／Ctrl 行为和真实 UI 断言，不缺功能 |
| B05-N3 | 否 | L149 调用方列仍列纯 marker 为 repository 调用方；L147／148／167 已明确 computation→纯 marker 的方向。应把描述统一，当前未增加反向产品调用设计 |
| B05-N4 | 否 | L18 对“高清缓存与正式下载共享归 B06”概述过宽；L436—438／L587 明确 B05 缓存与 B06 下载执行分段 |
| B05-N5 | 否 | L765 枚举影响概述未逐字列“切换回顶”；L385 已给完整义务与用例，未漏掉 653 |
| B05-N6 | 否 | L558—565 通用目录没有单列旧翻译复现文件；L336／L527 已明确文件及内容 |
| B05-N7 | 否 | L119 只写适配器输出侧的转换权威，未给具体符号名；当前实际 `platform/adapters/yandere.js:22` 为 `toPostedAtMs`，其他适配器调用它。方案没有再设第二转换点 |
| B05-N8 | 否 | L204“不新增实现”与 L116／L372 补一条调用有字面张力；实际是复用唯一写者，并未取消补调用责任 |
| B05-N9 | 无悬空、未恶化 | L181 实指 L194 的四字段和唯一恢复读面，L417 两个用例同步；不是空的“登记件”指针 |
| B05-N10（新增记录） | 非功能变化 | L159 的 `ORIG_MAIN=19888` 是变更前注释快照；当前19906。删除两行折回说明后折回值仍精确20056、超56；建议快照显式带时点，或只列两个不变量 |
| B05-N11（派单身份记录） | 已核清 | 派单提案13437／9A25…是更新前值；当前14358／a0c2…与整改同步和变更一审候选身份相符。四对象本轮开收工均未变化 |
| B05-N12（计数表述） | 计数说明仍可更清楚 | L681“32件测试＋夹具”应分别说清32件§7命名测试、另1件后发测试及2件fixture，总35个预算项。表内35件齐全，无预算遗漏 |
| B05-N13（既有 gate 口径） | 不归因本次变更 | L69／L725 的全文件 size 命令会命中既有266981B的pinyin-table.json；12后缀代码检查为0。方案审核不以此宣称本批已收口，施工 gate 必须说明数据文件与代码面口径 |

其余散文残留：L479 仍并列 left/top 与 Grid，而 P2 已定单一 Grid；L303 概述写不带 alpha 的紫色简称，后半及 L306 明确不得取该值。均应统一表达，未形成新增业务实现或新配色来源。

## 6. 五项最高要求逐项认定

以下原文从当前 `AGENTS.md` 顶部直接读取，而非从审核报告转录：

> 1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**（原件 `_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv` 536 行 G-CAND；工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4）。勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行（见「收口判据」第二段），**不作为单批收口条件**——已实测：在功能未长齐时逐批复判，同一行会被后续批次反复推翻，判据永远补不完。

> 2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（用户 2026-11-10 定，是本条的机检落地，不是外部限制）：`.git/hooks/pre-commit` `LIMIT=20000`，凡 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 超限即拒绝提交。超限只能**按功能边界拆分**；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。钩子原话「Split by feature before committing. Do not compress or generate around this limit.」

> 3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。

> 4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。

> 5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

| 最高要求 | 本轮认定 | 本席依据 |
|---|---|---|
| 1 功能完整 | 满足方案审核要求 | 153条逐行覆盖、逐条语义对照、验法及未来生产接线齐；未实现段、依赖段不预支，归属和去向明确；接收6项／后发2项逐行有落点和断言；不要求本阶段终局勾满G行 |
| 2 模块化 | 满足方案审核要求 | 单向职责、领域纯逻辑可脱离UI；78件逐个预算均≤20000；startup折回超56的实测支持按功能边界保留；无压缩生成或钩子例外 |
| 3 禁止补丁套补丁 | 满足方案审核要求 | 640唯一写者、521唯一初值、685唯一逐对事实、693唯一HD缓存；不另建表／写路径／兼容旁路；新登记是明确既有职责，不是装饰性补丁层 |
| 4 禁止无对象判定 | 满足方案审核要求 | 两件新登记都有真实调用方；未来下载额外公开路由不预建；算法缺证与未知页数不伪造；尺寸和发布门槛不重写 |
| 5 修改空间 | 满足方案审核要求 | 常量、排序、冻结、角度及缓存事实单点；组合根只装配触发；小改动影响面在§12限于其职责和测试；观察项如实列出，无隐藏的第二产品定义 |

五项同时成立，限定为本轮当前字节的施工方案设计判定。

## 7. 本席没验证到的

- 未运行尚不存在的 M2—M6 产品测试、浏览器 UI、冻结脚本实机复现、真实站点或生产数据；未 build／安装依赖／写 dist。当前部分 M1 代码不是本轮施工验收对象，未用本报告替代它的两审。
- 未验证将来 017／018 的实际 SQL、相似算法效果、HD缓存性能和最终UI计算样式；方案目前只安排这些实现和证据。四校验器是结构证据，不代替上述运行验收。
- 未取得允许的综合质量／覆盖算法实现，以及禁读旧工程中的状态枚举；已核方案对这些缺口不预认完成。未读取禁读目录、旧工程、旧补丁链或 `pre-redo-2026-11-03`。
- 能证明本席本轮开收工四对象／源码manifest／git状态相同，不能证明本席开工前从未短暂修改过账目。当前规则表612个判定单元全待填、B05 fill不存在。
- node --check 的折回件只是临时语法与字节验证，不证明折回后的运行行为经过全量集成测试；该件未写回产品。

附表A：完整代码预算（单位B，每件≤20000；来自本席解析结果）

| 文件 | 预算B |
|---|---:|
| `src/server/crawl/startup.js` | 1317 |
| `src/server/dpy/computation.js` | 4500 |
| `src/server/dpy/marker.js` | 8000 |
| `src/server/dpy/repository.js` | 5000 |
| `src/server/dpy/routes.js` | 3500 |
| `src/server/preview/cache.js` | 7100 |
| `src/server/preview/hd.js` | 6800 |
| `src/server/preview/routes.js` | 4200 |
| `src/server/similarity/cluster.js` | 6000 |
| `src/server/similarity/pairing.js` | 4500 |
| `src/server/similarity/repository.js` | 5500 |
| `src/server/similarity/runner.js` | 9000 |
| `src/server/waterfall/filter.js` | 5000 |
| `src/server/waterfall/paging.js` | 4500 |
| `src/server/waterfall/prefs.js` | 5200 |
| `src/server/waterfall/repository.js` | 7000 |
| `src/server/waterfall/reveal.js` | 3400 |
| `src/server/waterfall/routes.js` | 7600 |
| `src/server/waterfall/snapshot.js` | 5000 |
| `src/server/waterfall/sort-key.js` | 4500 |
| `src/server/waterfall/view.js` | 5500 |
| `src/web/waterfall/BlacklistModal.vue` | 6200 |
| `src/web/waterfall/CardActions.vue` | 6100 |
| `src/web/waterfall/CardContextMenu.vue` | 5600 |
| `src/web/waterfall/PageInput.vue` | 7200 |
| `src/web/waterfall/PreviewDialog.vue` | 9000 |
| `src/web/waterfall/PreviewImage.vue` | 8000 |
| `src/web/waterfall/PreviewToolbar.vue` | 7100 |
| `src/web/waterfall/TopBar.vue` | 7000 |
| `src/web/waterfall/TopBarActions.vue` | 8100 |
| `src/web/waterfall/ViewFilterControl.vue` | 4600 |
| `src/web/waterfall/WaterfallCard.vue` | 9000 |
| `src/web/waterfall/WaterfallMasonry.vue` | 8200 |
| `src/web/waterfall/WaterfallPage.vue` | 9200 |
| `src/web/waterfall/external-links.js` | 2600 |
| `src/web/waterfall/hotkeys.js` | 4100 |
| `src/web/waterfall/layout-model.js` | 3600 |
| `src/web/waterfall/page-input-model.js` | 5100 |
| `src/web/waterfall/preview-model.js` | 5200 |
| `src/web/waterfall/tag-cn.js` | 3100 |
| `src/web/waterfall/theme-state.js` | 2600 |
| `src/web/waterfall/topbar-model.js` | 4600 |
| `src/web/waterfall/waterfall-model.js` | 6000 |
| `tests/e2e/fixtures/waterfall-env.js` | 6400 |
| `tests/e2e/waterfall/blacklist.spec.js` | 11000 |
| `tests/e2e/waterfall/cluster.spec.js` | 11000 |
| `tests/e2e/waterfall/contextmenu.spec.js` | 11000 |
| `tests/e2e/waterfall/page-input.spec.js` | 11000 |
| `tests/e2e/waterfall/panel-list.spec.js` | 11000 |
| `tests/e2e/waterfall/preview.spec.js` | 11000 |
| `tests/e2e/waterfall/rotate-download.spec.js` | 11000 |
| `tests/e2e/waterfall/source-buttons.spec.js` | 11000 |
| `tests/e2e/waterfall/tag-display.spec.js` | 11000 |
| `tests/e2e/waterfall/theme.spec.js` | 11000 |
| `tests/e2e/waterfall/topbar.spec.js` | 11000 |
| `tests/e2e/waterfall/waterfall.spec.js` | 11000 |
| `tests/integration/waterfall/_waterfall-fixture.js` | 4631 |
| `tests/integration/waterfall/binding.test.js` | 11000 |
| `tests/integration/waterfall/dpy-markers.test.js` | 11000 |
| `tests/integration/waterfall/hd-fetch.test.js` | 11000 |
| `tests/integration/waterfall/prefs-restart.test.js` | 11000 |
| `tests/integration/waterfall/preview-cache.test.js` | 11000 |
| `tests/integration/waterfall/routes.test.js` | 11000 |
| `tests/integration/waterfall/similarity-round.test.js` | 11000 |
| `tests/integration/waterfall/sort-key.test.js` | 11000 |
| `tests/integration/waterfall/view.test.js` | 11000 |
| `tests/unit/waterfall/cluster.test.js` | 9000 |
| `tests/unit/waterfall/external-links.test.js` | 9000 |
| `tests/unit/waterfall/filter.test.js` | 9000 |
| `tests/unit/waterfall/hotkeys.test.js` | 9000 |
| `tests/unit/waterfall/layout-model.test.js` | 9000 |
| `tests/unit/waterfall/page-input-model.test.js` | 9000 |
| `tests/unit/waterfall/paging.test.js` | 9000 |
| `tests/unit/waterfall/preview-model.test.js` | 9000 |
| `tests/unit/waterfall/single-representation.test.js` | 9000 |
| `tests/unit/waterfall/sort-key.test.js` | 9000 |
| `tests/unit/waterfall/tag-cn.test.js` | 9000 |
| `tests/unit/waterfall/topbar-model.test.js` | 9000 |

附表B：本轮复算程序与证据路径

- `D:/tmp/b05_plan_second_r4/check.py`／`check-output.txt`：覆盖、原文字面与源记录一致性、预算、状态、体积。
- `paths.py`／`path-and-scope-output.txt`：文件索引、别名、当前锚点、两件真实 import。
- `fold.py`／`fold-output.txt`／`folded-main.mjs`：从真实 register 函数体独立折回及语法检查。
- `all-153-source-plan.txt`／`semantic-notes.txt`：153条原文与落点并排、本席逐条语义认定。
- `scope-base-reconstructed.md`／`scope-diff.txt`：撤回四处登记后与143224B基线指纹相同，差异三组、四处编辑。
- `objects-open.json`／`objects-close.json`／`manifest-open.txt`／`manifest-close.txt`／`git-status-open.txt`／`git-status-close.txt`：本轮守恒记录。

收工复算：四对象 SHA-256 与开工一致；源码 manifest 及 git 状态字节均一致。报告未修改任何受审文件。

SECOND_REVIEW: PASS/0