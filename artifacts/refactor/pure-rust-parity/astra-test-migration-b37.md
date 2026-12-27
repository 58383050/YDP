# B37 后续业务与 UI 契约迁移

基线为 main 的 3654bf5e。[B36 修正后实测](group-rust-b36-ea661-20261228/rust-results.json) 3,156/3,156。B37 新增 24 个测试，静态验证通过，行为待 Group。后续义务尚未全部完成语义核对，未验收、未发布。

## 范围与证据

- [逐条契约](astra-b37/contracts.csv) 列出来源、seq 或后发编号、可观察结果、Rust 文件行号和测试名。测试用独立临时库、合成图片、临时凭证库及回环服务。SQL 仅用于输入，断言读取 CLI、公开授权接口、画面、文件和实际请求。未修改产品。
- [后发裁决](astra-b37/later.csv) 对照有效矩阵的 47 条 EA-LAT。B_IndexRow 指 astra-bNN/ea-index.csv 的批号和含表头记录序号，FirstReference 仅列首个既有关联。B34 的 1,900 行、B35 的 153 行和 B36 的 260 行去重后对应 2,313 项。16 条后发项首个关联为 ledger 规则。本次 24 个测试关联 14 条后发及 8 条数字 EA，另含无单独 EA 的补充场景。关联只代表具体断言范围。
- [文档对照](astra-b37/docs.csv) 包含全部 14 份文档。[新增测试分域](astra-b37/later-tests.csv) 以 2026-12-21 的 aa203ffa 为辅助切点，核对到 3654bf5e 新增的 61 份 test/spec。RelatedOnly 仅列相关入口。VerifyFurther 保留尚待验证部分。
- [文件索引起页](astra-b37/inventory-01.csv) 至 [末页](astra-b37/inventory-11.csv) 收录 tests/ 全部 1,540 文件。1,345 份含行首 test 或 it 声明，共 4,399 个候选行，另有 114 张基准图、81 份其他输入和辅助文件。动态表、包装函数、跳过项和声明行无法等同于运行用例数。
- EARefCount 按有效矩阵原文的完整路径匹配，740 个文件命中。DirectRef 检查 B37 前 Rust 源码与历批 supplement 清单的直接路径，21 个文件命中。B37 列为本批主来源。三者均空的 585 份测试文件见 [review-01](astra-b37/review-01.csv)、[02](astra-b37/review-02.csv)、[03](astra-b37/review-03.csv)、[04](astra-b37/review-04.csv)。其中新增 53、修改 134、存量 398。418 份可从文件名前缀查找候选 seq。直接引用和序号都不能证明语义覆盖，不能把 585 当作遗漏数。未逐个完成这些文件及所有历史裁决附件的独立义务拆解。

## 行为边界

| B37 编号 | 新增检查 | 仍需验证 |
| --- | --- | --- |
| 01–02、21–24 | 跨站多页按真实尺寸选择版本，8 种来源集合，尺寸补齐、已存页与删除，JPEG、WebP 及表情、文字、裁剪、镜像的双向判定 | 分镜使用已关联输入。自动回链、历史 MD5 回补、下载去重与速度对照另核 |
| 03–05、10 | 新站跨页逐卡核对、重复发现、水位、手动及日备包独立恢复 | 抓取首次标记和导入拆分全路径 |
| 06–07、11 | B04 乱序、跨画师、恢复与复发，详情合并大图及缺封面操作 | 旧错误折叠、不可用任务路由、角标几何、general 隐藏和社团色 |
| 08–09 | 17 个有凭证协议的站点轮换账号、拒绝错协议与回放，S 无适配器沿用原负例 | 使用合成授权结果。真实隔离登录窗口、OAuth 回调、协议内容解析和健康探测未验证 |
| 12–14 | 三站 7 种失败集合逐站重试，命中即停，同像素稳定代表与仅确定同图移动 | 未访问外站，未核不同长宽比的真实相似簇 |
| 15–20 | 502 与连续故障、429 期限、双口准入、P 五分钟窗口 | Windows 命令行长度限制下按口分别跑模拟时间序列，另测八口同步波次。未测实际吞吐、节点切换与进程池 |

时钟预期取现行 tests/unit/platform/821-start-rate.test.mjs、tests/integration/platform/phase6-performance-baseline.test.mjs 和 2026-12-23 的 a227732d。G 每口 400 ms，R34 每口 1,000 ms，Bilibili 每口 3,000 ms。EA-LAT-M06-02 中仍有 G 300 ms 和 R34 全站表述，docs/site-rate-limits.md 仍写 R34 全站与 Bilibili 1,500 ms。保留差异，未改裁决或产品。

## 静态检查与交接

- [清单](scope-b37.txt) 282 项，较 B36 新增 9 个 Rust 文件、4 个已有文件大小变化。按清单同步全部 native 文件，并核对 [37 份只读输入](astra-b37/readonly-inputs.txt)，工作区哈希与 B36 清单一致。构建目录 D:/tmp/r275-astra-b37/target。
- [首轮检查](astra-b37/check.txt) 后补充像素契约。[模块定位错误](astra-b37/check-module.txt) 已修正，显式指定集成测试子模块路径。[最终 cargo check --tests](astra-b37/check-final.txt) 使用 --locked --offline -j 4，退出 0。
- [最终 native-l0](astra-b37/native-l0-final.txt) 282/282 OK，复用 B31 工具。[最终仓库 L0](astra-b37/l0-final/validation.json) 逐条 --path，PASS。通用尺寸 checked=0，Rust 最大 19,804 B，本批变动 Rust 最大 6,500 B。既有 Cargo.lock 和指定追加台账超过 20,000 B，未新增超限文件。
- 预计 Group 共 3,180 项，parity 增 19，review_misc 增 3，pairs_pixels 增 2。未运行行为测试或全量门禁。先核对新增 24 项，再按 later-tests 与 review 表补核，保留实机启动、前景延迟、Mihomo、真实授权及跨日 24 小时等验收要求。
