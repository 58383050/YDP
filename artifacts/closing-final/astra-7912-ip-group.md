# 7912–7918 Pixiv 出口分组与选路核查

2026-12-13 · 执行记录 · seq 239，关联 92 / 1083 / 1098

已实现启动优选。实机发现 7913 和 7914 同节点、同公网出口。实机模拟分配取得 6 个独立出口，尚无第 7 个有效样本。未部署、未重启、未改正式选择组，未修改生产数据库。下述实测不构成七口上线验收。

## 原状与实机证据

- 原 `platform/clash-node.js` 仅 GET 当前选择并解析叶节点别名。`platform/network-health.js:8` 服务独立代理线路，未参与端口池排序。`platform/egress-ports.js` 区分站点归属，`platform/limits.js:13` 定义 7911–7918。`platform/authorization.js:67` 在已有 P 站端口凭据时先观测再核验。`platform/port-pool.js:90` 管理出口映射，原观测链按口序拒绝冲突，不扫描候选或切换节点。以上路径相对 src/server。
- `netstat -ano` 与 `Get-Process -Id 15940` 确认八个回环监听均由 verge-mihomo 提供。运行控制器 GET /proxies 显示 7911 只有 1 项，7912–7918 各 103 项，七口并集 103。7913、7914 的当前选择均为零基索引 13，叶别名相同。
- 对八个端口分别以全新代理连接请求既有公网回显，按第一个出现该 IP 的端口脱敏，结果为 `[7911,7912,7913,7913,7915,7916,7917,7918]`。只核对出口，未读取账号凭据。
- [选择] 保持 7911 不动并排除其出口，避免七口与固定口冲突。7911 无法核实时本次不提交切换。相比把 7911 一同重排，保留了其单项选择组。
- [选择] 使用配置的 P 站同源 `/favicon.ico` 完整 GET 时间，包含建立连接及读取响应。首页实测 403 challenge，图标实测 200。测速不携带 Cookie，不代替独立账号验证，不代表图片吞吐。沿用公网 IPv4 回显口径。相同延迟保留先测列表中的顺序。
- 运行池和本地缓存存在差异。临时内核加载完毕时有 5 个运行候选名未在缓存池匹配。隔离内核曾返回 DNS 解析超时，沿用运行配置的解析器及接口后复测仍有超时。未刷新订阅、未将失败当作有效延迟。
- 一次现用节点采样获得 6 个不同出口，延迟升序为 434、460、2298、2392、2400、2539 ms。另一次全池实测用真实控制器读组、将正式 select 注入空操作，临时内核在私有选择组执行切换。输出为 `names active remaining 103 6 97`、`private 0`、`dry 6 6`、`unchanged true`。该次模拟可分配 7912–7917，7918 无代表。其余 97 个未取得有效组合样本，不能断言全部离线或六个代表是全池绝对最快。

## 落点与验证

| 义务 | 实现位置 | 运行证据 |
|---|---|---|
| 239 全池、入选与排名 | src/server/platform/pixiv-node-ranking.js:4、15 | tests/unit/platform/239-pixiv-node-ranking.test.mjs，七口顺序、同 IP 最快、固定口、缺组、外部改选、观测接管 |
| 239 出口核验与测速 | src/server/platform/exit-ip.js:33、pixiv-node-probe.js:7、21、32、51 | tests/unit/platform/239-pixiv-node-probe.test.mjs，异常、私网、挑战、超时、同名只测一次 |
| 239 控制器和独立通道 | src/server/platform/clash-node.js:93、clash-probe-kernel.js:75、http-get.js:94 | tests/integration/platform/239-clash-probe-kernel.test.mjs，真实临时 Mihomo 同一监听切换本地 HTTP 上游，依次返回两个不同出口 |
| 239 正式口复核，保留 92 / 1083 / 1098 资格链 | src/server/main.js:310、crawl/port-observer.js:204、229 | tests/integration/crawl/239-pixiv-preference.test.mjs，漂移回滚、无代表不登记、单口复核不重排 |

[选择] 在原有启动资格窗执行一次。现用节点从正式端口只测不切，其余候选经本地 Clash Verge 块格式配置的文件缓存、回环临时内核和七个独立监听探测。默认取 Program Files 下 Clash Verge 的内核，可用 `R275_MIHOMO_BINARY` 指定位置。临时内核关闭 TUN，使用独立密钥，退出时释放临时目录。每次探测采用新隧道，单次请求上限 8 秒，临时内核上限 180 秒。与反复切换正式端口相比，避免使测速流量改变业务选路。未引入持续后台重排。节点或 NAT 在复核后再次变化仍需重新观测。

红态记录：优选模块不存在时单测报 ERR_MODULE_NOT_FOUND。接线前集成实测登记结果为 `[true,true,true,true]`，预期为 `[true,true,false,false]`。增加并发接管用例时也复现旧观测仍选择 7912。最终新增 8 条均通过。

## 门禁

```powershell
$env:NO_PROXY += ',www.pixiv.net'; node --test --test-concurrency=1 "tests/unit/platform/**/*.test.*" "tests/integration/platform/**/*.test.*" "tests/unit/crawl/port-observer*.test.js" "tests/integration/crawl/*port-observer*.test.js" "tests/integration/crawl/239-*.test.mjs" "tests/unit/b12/946-composition-ports.test.mjs"
```

首次平台回归 334 项中 332 通过、1 失败、1 跳过。环境 HTTPS_PROXY 使 refresh-challenge.test.js:46 的 MockAgent 未拦截到 Pixiv 请求。仅在测试进程的 NO_PROXY 加入 www.pixiv.net 后，单文件 3/3 通过。未放宽断言。

同一范围串行复跑 334 项，333 通过、0 失败、1 跳过，耗时 63115.9698 ms。八个实际监听都已被占用，原有「监听不过」用例无法构造。未跑全仓或浏览器验收。

| 命令或检查 | 实际结果 |
|---|---|
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | PASS_PACKAGE_CHECKS_ONLY，102 文件 |
| `node tools/verify-batch-plan.mjs` | PASS V1–V7 |
| `node tools/verify-schedule.mjs` | PASS SCHEDULE（55 项 / 1120 条 / 后发 19） |
| `node tools/verify-batch-table.mjs B04`，另核 B02 | PASS BATCH-TABLE B04、PASS BATCH-TABLE B02 |
| `node tools/verify-readers.mjs` | PASS ZERO-READER keys=2180 |
| src、tests 按钩子代码扩展名筛选超过 20000 B 的文件 | CODE_COUNT=0，最大 19926 B |
| `node tools/export-contract.mjs --out <临时文件> --seqs 239` | SNAPSHOT modules=533 seq=384/1 missing=0 state=33，按写入范围仅留摘要 |
| `git diff --check -- src tests` | 无输出 |

## 第 2–5 项自证

2. **模块化**。出口解析、控制器访问、临时内核生命周期、P 站采样、排名分配各自独立。观测器通过注入调用优选，再使用原有池接口。领域测试可脱离 UI，未新增继承和模块级可变状态。代码体积达标。
3. **禁止补丁套补丁**。公网 IPv4 判定从既有观测器移至共享函数，排名只有一个实现，实际出口仍由原登记链写入。没有迁移或修补数据库。
4. **不加无对象判定**。控制器、测速和排名均有正式调用方。只有实际测到的有效结果才参与分组，正式口复核处理真实存在的切换、漂移和占用风险。缺组时不虚构出口。
5. **修改空间**。口序取自 LIMITS，站点来自既有配置，回显地址由组合根传入。更换测速资源、修改分组排序或调整缓存读取分别只涉及对应模块。独立审核尚未执行。
