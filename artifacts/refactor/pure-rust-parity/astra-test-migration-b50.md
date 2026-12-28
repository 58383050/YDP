# B50 · effective 与 ledger 行为转化

2026-12-28，基线 56586780。**部分完成，未运行行为测试，未验收，未发布。**

## 范围与证据口径

[B42](astra-test-migration-b42.md) 的 11 份复核表中，Review 为“仍仅规则”的 635 条按 OriginalLedgerTest 分组。无模块前缀的 ledger 106 条及 effective:: 196 条共 302 条，按 EA 去重。其余 333 条属于 B49。本轮保留原始来源校验，没有改写历史通过状态。

|模块|直接行为断言|部分条件有断言|交接 CLI|仍未转|治理待核|总计|
|---|---:|---:|---:|---:|---:|---:|
|ledger|0|0|106|0|0|106|
|effective|68|65|14|47|2|196|
|合计|68|65|120|47|2|302|

“直接”和“部分”表示已写入可编译场景的范围。一个场景可覆盖多项义务。“交接 CLI”只证明有针对候选交接文件的输入输出断言。部分 ledger 行另有产品场景，仍按交接统计。不能由一致性校验推断历史访谈已执行、旧版通过或应用功能完成。

- [ledger 1](astra-b50/ledger-1.csv)、[ledger 2](astra-b50/ledger-2.csv) 保留 seq、规则 ID、旧测试名、场景及边界。
- [effective 1](astra-b50/effective-1.csv)、[2](astra-b50/effective-2.csv)、[3](astra-b50/effective-3.csv)、[4](astra-b50/effective-4.csv) 同口径列出全部 EA。按 Status 和 Boundary 可定位剩余条件。
- [场景索引](astra-b50/cases.csv) 列出 B50 的 52 个测试及引用的 B49 的 12 个测试。后者不计入本轮新增。
- [45 个 Rust 路径及字节数](scope-b50.txt) 按本系列清单格式记录。与 B49 共同涉及 cache.rs、gallery/manage.rs、manage/drawer.rs、manage/results.rs 和 results/arrivals.rs，字节数为检查时整个文件的值。未修改三个 rules 模块、diagnostics 或 B51 清单内路径。另追加[维护台账](../../B03/circle-y123-20261218/pending-user-requirements-20261219.md)，报告和证据位于本文件及 astra-b50/。

## 入口与反例

|范围|可观察结果及反例|
|---|---|
|交接|handoff-diff 对两个目录的 rules.jsonl 与禁问表作只读比较，逐段返回变化、缺失与身份错位。测试同时破坏多段、保留旧摘要、丢失禁问、调换顺序、冒填通过，并检查退出码与候选文件未改。|
|仪表盘|headless 在 checkpoint 间接受隔离 SQLite 变更，验证目标失去再恢复、失败重试、5 秒生命周期、悬停、筛选及历史详情。egui 绘制帧核对加入、补位和指针命中。|
|身份与来源|侧栏管理、编号链接、悬停和按下取消、优先级显式保存、翻译选取、展示来源筛选。作品错链、社团冲突裁决与撤销会校验旧状态，过期决策不得落库。|
|账号与抓取|review health 经回环 HTTP 比较 Pixiv 主页与 API。错误身份、挑战页、冷却和并发人工更改不得误恢复。review archive ID probe 对成功恢复的原账号重新启用全历史抓取，检查下轮回到增量。同站新增账号可纳入旧 DPY 外作品且不移标。启动场景阻塞 HTTP 回包期间继续翻页及打开详情，重启不得重放已关闭批次。|
|图库与原图|设置页手动发现顶层目录，排除嵌套、社团和已知目录。独立建号建空目录，冲突时保留原件并报告警告。定向清理普通封面、本地按需补回、定位原图、预览复用、重叠批次和确认后入库均有独立反例。|
|设置与恢复|偏好包受准入来源顺序约束，非法包不得部分写入。另覆盖导入预览替换、日志过滤与清理、重启后取回失败标记、跳过及单独重试。|

## 未闭合范围

- 47 条未转包含 Pixiv 八端口共享槽、公平调度、独立详情和离页 LIFO，画师行精确深链、社团混排与锚定菜单，目录移除、清理、改名和切换，重扫 FIFO、导入让行、登录恢复、浏览器生命周期与断线等。部分入口涉及禁改的 B51 transfer、route、runtime、crawl、storage 和 artists 模块。现有原生桌面回放也不能证明浏览器断线、监听和启动行为。
- 65 条部分覆盖仍需逐行补齐。来源选择器尚未覆盖逐行入口。账号恢复仅覆盖 Pixiv 主动探测与下一轮抓取，缺定时巡检和自动发起。图库发现须手动触发，独立建号之外的导入路径未全覆盖。可疑图片目前依赖已存在的待审记录和可解码候选，缺异常自动入队、非图像处理、临时文件清理及完整批次联动。原图定位仅检查 headless 请求路径，未启动资源管理器实测。
- 两条治理待核为 EA-LAT-M06-04 和 EA-LAT-GATE。全量、构建、实机、发布门禁均未执行。不得以静态结果销账。

## 静态验证

构建目录 D:/tmp/r275-astra-b50/target。测试设计使用临时 sample.db、独立 originals 和动态回环端口，未触碰生产数据库或服务。

- [cargo check --tests](astra-b50/check-b50.txt) 通过，使用 native/Cargo.toml、locked、offline。
- [native-l0](astra-b50/native-l0-b50.txt) 对[检查时全包清单](astra-b50/package.txt) 347/347 OK。B50 最大代码文件 gallery/manage.rs 为 19,968 字节。
- [node tools/validate.mjs l0 路径证据](astra-b50/l0/validation.json) 记录本批路径检查。Rust 字节限制以 native-l0 为准。目录中其余 check-*、native-l0-* 为迭代记录。

未运行 cargo test、release、全量或行为用例。SQLite 查询、绘制帧、HTTP 时序与 Windows 文件系统行为仍需隔离实测。
