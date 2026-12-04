# CLOSING-11 独立二审 r2

范围为 B05 / seq 654。以 `artifacts/closing-11/review.md` 的 r1 问题池为基线，核查三项整改、其直接调用方与 `dist/web`。HEAD 为 `024798abdadb619a1b3a8edb1c76d019960018ff`。按相对路径排序并汇总逐文件 SHA-256，33 个候选源码和测试文件的指纹为 `374f2ca136d74f877fa83b8e69ef2c43644d8a3ea14c7b49431b0b5f57b191c9`，与施工报告一致。派单头机检 `OK artifacts/closing-11/dispatch-review-r2.md (11 lines)`。

## 独立门禁与构建

| 命令或检查 | 实测 |
| --- | --- |
| `node --test --test-concurrency=1` | 退出 0，2,664 项 / 2,663 通过 / 0 失败 / 1 跳过 / 0 取消，用时 506.375 秒。 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，102 文件、536 G、572 非 G，`zip_compared=true`。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05`，109 已实现、33 待依赖、2 不涉及、9 未实现。 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1887` |
| `Get-ChildItem src,tests -Recurse -File`，按钩子规定代码后缀统计 `Length -gt 20000` | `CODE_COUNT=0 CHECKED=1391`，最大文件 `src/server/identity/repository.js` 为 19,957 B。 |
| `git -c core.whitespace=cr-at-eol diff --check -- src tests` | 退出 0，无差异警告。 |
| `node node_modules/vite/bin/vite.js build --outDir D:/tmp/r275-closing11-review-r2-build` | 退出 0，755 模块，27.60 秒。HTML、JS、CSS 与送审 `dist/web` 逐字节相同。 |

产物 SHA-256 为 `index.html` `7978d292200a955593bef82f15b1e48a54b538b212a6bd71fe2876e65ff6b9d1`，`index-Dx9q_KY8.js` `f57d19e637a5c1d22d977b8ec5384f9b0afefdcac0cba0cfc70e7f152ab2b1e4`，`index-DaaAX0I-.css` `23845e1ac506a0454a244b29127b797a4d801717f8f10e6ef634cfa4d6a2f05d`。

```powershell
$env:R275_E2E_SCREENSHOTS = 'D:/tmp/r275-closing11-review-r2-screenshots'
$env:R275_E2E_WEB_ROOT = (Resolve-Path dist/web).Path
node node_modules/@playwright/test/cli.js test -c tests/closing-10.playwright.config.mjs --workers=2 --output=D:/tmp/r275-closing11-review-r2-e2e --reporter=line 654-closing-7-ux 262-source-ports 835-identify-search 669-search-sort 1098-pixiv-home-login 654-selection-rebuild-top exception-filter fast-scroll panel-shell source-manager sup-13-restart-search-empty
node --test --test-concurrency=1 tests/unit/migration/37-no-portable-autostart.test.js tests/unit/web/654-filename-sort.test.mjs tests/unit/web/artist-panel-model.test.js tests/unit/library/naming.test.js tests/integration/library/scanner.test.js tests/integration/library/renamer-core.test.js tests/integration/library/1030-y-rename-roundtrip.test.js tests/integration/download/736-conflict-name-rescan.test.js tests/integration/platform/654-port-login-timeout.test.mjs tests/integration/platform/262-port-accounts.test.mjs
```

Chrome **59 通过、0 失败**，用时约 1.3 分钟。Node 定向 **30 通过、0 失败**，用时 11.132 秒。附加构建与浏览器的临时文件在系统临时目录，仓库内审核输出为本报告。

## F-01 · Windows 名称排序

`src/server/artist-panel/name-order.js:14` 在 Windows 调用 `StrCmpLogicalW` 取得名称次序，`:65` 以全量名称快照合并相同请求。`src/server/artist-panel/routes.js:26` 把同一次全量画师和社团的排名随数据返回。`src/web/artist-panel/panel-model.js:66` 只应用后端排名，同日期时仍按此排名。只有完整面板读取计算排名，过滤查询继续走命中集。`669-search-sort.spec.js:47` 以真实组合根和实际 `dist/web` 对照本机 Windows 比较器。

独立用 Python `ctypes` 在三个临时目录中建立共 31 个子目录，对相对 PIDL 调用 `IShellFolder::CompareIDs(0, ...)`，同时调用 `StrCmpLogicalW`。把同名行传给实际 Node `createNameOrder` 和网页 `buildEntries` 两种排序入口。三组各为 7、12、12 个名称，覆盖连字符、前导零、中英日混排、下划线和标点，三组均得到 `native_equal=true name_equal=true date_equal=true`。r1 反例的四者次序一致。

```text
artist 2 | artist_2 | artist002 | artist02 | artist2 | artist-2 | artist10
```

异步接缝另在 Chrome 暂扣第一次完整面板响应，改名后触发第二次 `panel-changed` 读取，待新名可见后放行旧响应。最终 `PANEL_READS=2 LATE_OLD_NAME=absent CURRENT_NAME=visible`，对应 `src/web/main.js:131` 的响应归属判断。

## F-02 · `-数字` 画师名的建索引与反查

`src/server/library/scanner.js:27` 提供真实画师目录名，`src/server/library/naming.js:137` 先匹配完整画师名，再按已知目录解释末尾一次去重后缀。`src/server/library/repository.js:115` 通过原文件解析读取在盘作品的精确站点和作品号。目录改名、包目录链接和文件名事实沿用图库命名模块，复验包括 P/D 改名、同名冲突重扫和 Y 站数字标签保留。

独立用 `downloadFileName` 生成标准 P/D 文件名并用 `sharp` 写入有效 JPEG，在真实组合根上调用 `POST /api/library/rescan`。另放入一张只具去重名的子目录作品和一张不属于该目录的图片。随后在 Chrome 同一搜索框输入各作品号，命中项按回车。实际结果如下。

```text
SCAN updated=["artist-2/555 p0 artist-2.jpg","artist-2/D_888 artist-2.jpg","artist-2/album/D_890 artist-2-2.jpg"]
SCAN unattributed=["artist-2/album/D_891 somebody-2.jpg"]
LOOKUP pid555 HTTP 200 ["artist-2"]
LOOKUP did888 HTTP 200 ["artist-2"]
LOOKUP did890 HTTP 200 ["artist-2"]
LOOKUP pid888 HTTP 200 []
LOOKUP did891 HTTP 200 []
REMOTE=0 PAGE_ERROR=0
```

`654-closing-7-ux.spec.js:57` 另覆盖本地命中后保留在侧栏、同号 UID 隔离、Pixiv 和 Danbooru 未命中后用户提交及 Y 本地命中。`835-identify-search.spec.js` 的添加与关联流程、`654-selection-rebuild-top.spec.js` 的 seq 654 勾选回顶及 seq 669 筛选范围均通过。

## F-03 · 首读失败后的卡内恢复

`src/web/dashboard/PortAccount.vue:7` 至 `:14` 以在途状态显示读取中，失败时提供「重试读取」及错误消息。挂载和重试都走 `:32` 至 `:39`，并使用现有 `requestPortAccount` 接口。`262-source-ports-and-gallery-import.spec.js:85` 独立运行通过，生产组合根十卡读面和十卡操作隔离也通过。

额外在 Chrome 对原 7911 卡连续返回两次 GET 503，再允许读取及登录。两次失败后均观察到 `RETRY=true LOADING=0`，恢复请求严格为 `GET → GET → GET → POST → GET`，卡片保持折叠，成功显示账号，`PAGE_ERROR=0`。未接触实机 7911 线路或真实账号。

## 改动及直接消费方核查

1. 三项 r1 反例在最终产物的独立复验均闭合。SUP-13 改动限于测试夹具，在启动前为已登记下载文件补齐画师目录事实，原重启断言保留并通过。
2. `createNameOrder` 的导出仅由侧栏路由使用，输出交给 `buildEntries`。图库解析按站点读作品事实，账号恢复由单卡组件经现有 API 管理。独立生成的归属快照 `modules=465 seq=274/4 missing=0 state=23` 与施工快照 SHA-256 相同。`panel-name-order` 对应路由实例闭包，`panelRead` 位于应用实例装配闭包，未发现新增继承、内部字段跨层读写或未登记模块级可变状态。
3. 原生排序权威在服务端，浏览器按名次消费。图库扫描和改名共用解析，端口重试复用现行 GET，未见重复权威或覆盖链。
4. `nameRank`、`createNameOrder`、账号重试均有真实调用方，故障分支由返回 503 的测试实际驱动。
5. 名称排序、图库命名和卡片状态的修改点分别集中在对应模块。名称排名和故障状态无需持久化，未新增迁移。

## 结论

F-01、F-02、F-03 均闭合。独立门禁通过，在本轮差异及直接消费方中未发现新增阻断。收尾复算的 33 文件指纹和三个构建文件的 SHA-256 与送审时一致。仅写本报告，未提交。

CLOSING11_AUDIT_R2: PASS
