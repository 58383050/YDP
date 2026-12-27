# gallery-dl 抓图重构 · 2026-12-15

执行记录。测试使用内存数据库，不连接生产库。

## 交付边界

**部分完成，未验收，不建议直接重启生产。** 默认站点已接入 Python 提取器。本机 Python 3.10.3、Node v24.21.0，未安装 gallery-dl。安装受 WinError 10013 阻断。缺失时正式提取报告 gallery_unavailable，不能抓取这些目录。未导入生产 Cookie、未执行生产数据库迁移、未重启服务、未改动真实文件夹。未完成真实站点全量覆盖、吞吐量、图片清晰度和实包验收。未提交或推送。

## 抓图与元数据

- [选择] 采用 Python 库迭代器与 Node 子进程通信。相比先写一份图片或一次性读完整 JSON，按行读取便于检查中断并避免重复落图。src/server/platform/gallery-worker.py:12 调用 gallery_dl.extractor.find，消费 Message.Url，忽略 Directory，拒绝未解析的队列。输入通过 stdin 传递。src/server/platform/gallery-process.js:7 管理 -B、-u、退出状态、结束标记和 180 秒空闲超时。中途错误不提交半份目录。Node 仍需在内存中保留该次目录的作品集合。
- src/server/wiring/platform-clients.js:12 按已登记域装配。src/server/platform/gallery-catalog.js:27 按 URL 和出口合并在途请求，结束即移除。同站重复 ID 的相同图片只保留一条，不同原图冲突整批拒绝。单图查询严格匹配 ID，拒绝样图、预览图和非图片。只对提取器交出的行判完整，无法据此证明远端无漏项。
- src/server/platform/adapters/yandere.js:87、danbooru.js:64、konachan.js 负责 Yande.re、Danbooru、Konachan 和已登记的 Sakugabooru。目录与 id 查询由提取器提供原图地址，保留原站 source 回链、MD5、时间、尺寸和标签。Danbooru 数字 UID 先解析站内画师名。逐 PID 的 pixiv: 关联、身份核实和有限目录抽样仍使用原生站点 API，避免每条反链都启动 Python。其它未配置的自定义实例仍按原协议访问。扩展站点仍须通过既有来源登记与启用流程，未宣称任意 gallery-dl 站点可直接使用。
- src/server/platform/adapters/pixiv.js:101 走用户 artworks。按作者、作品、页号和总页数核对。src/server/platform/works/record-fetcher.js:61 与 platform/refresh.js:107 共用提取结果。单页从本次结果取尺寸，多页从 Pixiv pages 接口核实各页尺寸，不复制首图尺寸。Pixiv 封面与正式下载仍使用已授权 Web 连接。gallery-dl 的 Pixiv 授权独立配置，未把现有 Web 登录当作 OAuth，未核实多账号 OAuth 与端口的对应关系。
- src/server/platform/works/metadata.js:101 仅在同源复访未给分类时保留仍然存在的标签分类。原有 admission、版本、封面、相似度、发布和瀑布流路径继续工作。未另建表，未改变相似度阈值。src/server/platform/failure.js 将依赖缺失视作暂时失败。Python 内部 HTTP 不经过 Node http-get，现有逐 HTTP 观测不覆盖这些内部请求。

## 名称、画质与出口

- [选择] 优先级为 YWiki、Y、其余来源配置顺序，默认 D、P。相较全量强制改名，已纳管文件夹继续在原有 UID 核验和搬盘事务中处理。src/server/identity/names.js:12、binding.js:130、repository.js、source-names.js 共同处理来源名、绑定、改判、解绑、归档、恢复及目录证据。只在真实目录相符时保存 folder_name。新下载由 src/server/download/domain.js:81 读取权威名。
- src/server/download/naming.js:5 与 library/naming.js:31 生成 yande.re 作品号 画师名 标签.扩展名，画师名不重复，P 保留 PID 和页号，D 保留 D_ 前缀。清洗 Windows 控制字符、保留名和尾部点空格。[选择] 标签只按完整词加入至 240 个 UTF-16 码元，给冲突编号留空间。不会截断权威名称本身，极长画师名或总路径仍可能超限。完整标签继续由元数据保存。
- 正式传输和原图尺寸准入沿用 download/source-selection.js、size-admission.js。无新增打包器。现有 library/package-link.js 用图片同目录、同主干名称定位用户的 .mpkg，已有包随改名流程移动。测试中的包为夹具，未解码或评价用户的实际包。
- 不新开端口。platform/pixiv-node-ranking.js:5 已按 GCP 东京、首尔、其余实测延迟排序，去除保留 IP 与重复出口，核验不通过再选。提取继承获授代理，D 和 Y 仍分别使用专用口 7907 和 8377。没有对这两个固定口另做自动切换，未实测它们的地域。

## 安装与复验

package.json 提供 gallery:install 和 gallery:check，requirements-gallery.txt 固定 gallery-dl 1.32.22，来源登记于 sources/SOURCE_RECORD.json。使用默认 Python 时在仓库执行以下命令。指定解释器时用 R275_PYTHON 所指的可执行文件运行同样的 pip 和模块命令。R275_GALLERY_CONFIG 可指定本机私有的 gallery-dl JSON 配置，Pixiv 需要有效授权。不要把凭据加入仓库。

    npm.cmd run gallery:install
    npm.cmd run gallery:check
    node --test tests/integration/platform/594-gallery-process.test.mjs

实际尝试默认镜像、官方 PyPI 和本机缓存，未取得可安装包。npm.cmd run gallery:install -- --target .tmp-gallery-python --retries 1 --disable-pip-version-check 返回 WinError 10013。gallery:check 返回 No module named gallery_dl。Python AST 解析通过，直接调用 extractGallery 得到 gallery_unavailable。真实回环用例在依赖就绪后通过本地 Moebooru HTTP 夹具调用 Python，当前明确跳过。

## 用例、覆盖和改动清单

本轮补充 src/server/download/service.js:159。先由可信归属确定归档目录，其次使用已纳管画师目录，没有目录时才按权威名创建。1030-selected-y-tags-chain.test.js:68 首跑 1 fail，实际 Y_Authority/yande.re 910 Y_Authority banana_oekaki blue_archive halo.jpg，预期目录为 Audit。修正后 1 pass，文件名仍含 Y_Authority。防止旧目录核验搬盘前同一人出现两套目录。

| 覆盖 | 实现与证据 | 已验证范围 |
|---|---|---|
| 135、203、221、239 | platform/gallery-catalog.js、works/record-fetcher.js、135-gallery-engine.test.mjs、221-ypd-dictionary.test.mjs、row13-cross-source.test.js、works-admission.test.js | 注入提取结果经工厂入库，Y/D 反链归并、页号、独立作品、错误 ID、原图冲突、并发合并与失败后释放。按现有 admission 和 221 用例修正两处旧反向归并预期，未修改归并实现 |
| 594、604 | gallery-process.js、gallery-worker.py、platform/refresh.js、594-gallery-process.test.mjs、604-gallery-tag-facts.test.mjs | 缺解释器失败、多页缺页拒绝、单页免详情请求与同源分类保留。真实 Python 提取用例跳过 |
| 25、541、562、1098 | identity/names.js、source-names.js、541-gallery-bound-name.test.mjs、562-gallery-names.test.mjs、1098-batch-rename-y-name.test.mjs | Y 优先、撤销与恢复、旧现用名、目录证据。25-folder-discovery.test.mjs 有既有在途修改，仅局部通过，下节列出缺口 |
| 472、473、708、1030、1066 | download/domain.js、service.js、naming.js、472-coop-waterfall.test.mjs、708-card-payload.test.js、1030-selected-y-tags-chain.test.js、1030-tags-chain-e2e.test.js、1066-pixiv-unknown-size.test.js | 合作作品、正式下载路径、标签来源、真实 JPEG 夹具、流式传输与页号 |

另调整 tests/unit/download 下 1030-site-naming.test.js、1030-yandere-tags-naming.test.js、1066-streaming-transfer.test.js、r1-r7-fixes.test.js 的文件名预期。tests/integration/b12/946-success-window-original-port.test.mjs、download/1066-pixiv-unknown-size.test.js、closing29/1098-f01-instance-download-chain.test.mjs 补齐仓储夹具。后两组曾因模拟库没有 getFolder 失败，保留正式库同一接口。

## 红绿记录与限制

最初新用例 4 项全红。后续错号与旧现用名 8 项中 2 项红，并发与缺解释器 9 项中 2 项红、1 项跳过，标签保留 9 项中 1 项红，长标签 3 项中 1 项红。首次专项 726 tests / 724 pass / 0 fail / 2 skipped，耗时 42717.1515 ms。此处统计的是测试耗时，不能据此声称抓图提速。

两次全仓命令 node --test --test-concurrency=4 与 node --test --test-timeout=45000 --test-concurrency=6 均在 image 77 之后长时间无输出，手动中断。未定位阻塞用例。中断前 946 和 1098 的失败已在专项复测。node --test --test-timeout=15000 tests/integration/identity/25-folder-discovery.test.mjs 为 22 tests / 18 pass / 4 fail，涉及 cached profile 两例、former Y/D occupied 和 settled P starts D。另外 159 人重查 normal、busy、cross 在全仓记录中失败，未单独确认根因。没有以夹具或删除断言掩盖这些缺口。

## 最终专项与结构校验

    node --test --test-concurrency=4 --test-timeout=45000 "tests/unit/download/*.test.*" "tests/integration/download/*.test.*" "tests/unit/platform/*.test.*" "tests/integration/platform/*.test.*" "tests/unit/identity/*.test.*" "tests/unit/library/*.test.*" "tests/integration/similarity/*.test.*" "tests/unit/similarity/*.test.*" tests/integration/b12/946-success-window-original-port.test.mjs tests/integration/identity/472-coop-waterfall.test.mjs tests/integration/b04/221-ypd-dictionary.test.mjs tests/integration/identity/541-gallery-bound-name.test.mjs tests/integration/identity/1098-batch-rename-y-name.test.mjs tests/integration/closing29/1098-f01-instance-download-chain.test.mjs

    tests 731 / pass 729 / fail 0 / cancelled 0 / skipped 2 / todo 0 / duration_ms 42953.5606

跳过的两项分别是 594 真实提取器回环和 r5 B1 全部候选端口被占用场景。专项日志位于本机 .tmp-gallery-validated.log。上游 v1.32.22 的 extractor/message.py、extractor/common.py、extractor/pixiv.py、extractor/moebooru.py 与 config.py 已静态核对消息三元组、初始化、零起始 num、count、标签查询与 strict 配置入口。受限作品可能不产出 URL，Booru 提取器也可能跳过没有文件 URL 的条目。空目录不能证明远端确实无作品。

| 命令或范围 | 实际输出 |
|---|---|
| python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip | PASS_PACKAGE_CHECKS_ONLY，102 文件，536 G |
| node tools/verify-batch-plan.mjs | PASS V1–V7 |
| node tools/verify-schedule.mjs | PASS SCHEDULE（55 项 / 1120 条 / 后发 19） |
| node tools/verify-batch-table.mjs B04 | PASS BATCH-TABLE B04 |
| node tools/verify-readers.mjs | PASS ZERO-READER keys=2234 |
| src、tests、tools 递归扫描指定代码扩展名，Length > 20000 | CODE_COUNT=0 |
| git -c core.whitespace=cr-at-eol diff --check -- src tests package.json sources | 无输出 |
| node tools/export-contract.mjs --out artifacts/closing-final/astra-gallerydl-core-contract-delivery.json --seqs 25,135,203,221,239,472,473,541,562,594,604,708,946,1030,1066,1098 | SNAPSHOT modules=546 seq=412/16 missing=0 state=34 |

归属快照仅供检索。未判定终局矩阵，未获得独立审核 PASS。上线前仍需解决安装、真实授权与账号对应、各站出口实测、全仓失败和卡住问题，再核对真实作品数、下载字节及实包。现在不能确认抓取完整率、图片清晰度与速度指标。

## 第 2—5 项自证

2. **模块化**。Python 只迭代提取器，Node 进程模块处理通信，目录模块检查作品和页，适配器提供原有站点接口，下载准入确定落盘路径。工厂注入异步迭代器可脱离 UI 验证。新增在途 Map 在工厂实例内，完成和失败均释放，无新增模块级可变状态或继承。单文件体积检查通过。独立审核仍应复核导出面和调用方。
3. **禁止补丁套补丁**。已接入目录失败时直接报告，未隐式二次切回原生目录。仍需的原生身份、反链及单页尺寸查询各有调用职责。归并与相似度复用既有实现，存量目录继续走核验搬盘，无生产迁移或后置修复。
4. **禁止无对象校验**。错号、同页冲突、缺页、样图、中途终止及解释器缺失均有对应失败路径。目录查询只在已解析的下载请求使用，模拟仓储同步实现真实接口。零读者校验通过，真实引擎运行证据仍缺失。
5. **修改空间**。名称排序在 resolveStandardName 集中，文件名由 downloadFileName 生成，已有目录从库中读取，站点装配由 platform-clients 负责。提取协议、名称优先级和归档路径可以分别修改和测试。新增站点若输出不同的元数据，仍须增加适配和准入用例。
