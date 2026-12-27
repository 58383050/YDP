# R275 第二阶段构建与真实实机验收报告（Group 主执行席）

## 0. 范围与边界

- 本单为第二阶段构建与真实实机验收合并单，按用户最新批准流程执行。
- 范围：生产构建、真实桌面快捷方式启动、T+0/5/10/15 四轮实机取证、T+10 独立只读孙代理、最终报告汇总。
- 不修改产品代码/测试/配置/运行库、不提交推送、不清理工作树、不执行全量门禁。
- 与全量门禁并行运行；本单不关闭或干预该门禁。

## 1. 基线与并行改动

- HEAD：7562eb7ad8bd2603e9f48775c1e3053e56bb06ea。
- 未提交差异：82 文件，SHA256 90f456b8c4046ebda1e61b5e90db098f4dd5eddef561cfab463ee28389adc418。
- 工作树含既有并行任务改动，本单未清理或混入；共享证据目录 artifacts/B03/circle-y123-20261218/phase2-live/。
- 已知并行历史改动继续保护；本单新增文件仅限证据目录、最终报告与 dist 构建输出。

## 2. 生产构建

- 命令：npm.cmd run build。
- 结果：exit 0，耗时 20691 ms。
- 构建产物：index-CA6IG7O6.css 829443 B；index-Cl-yUp4z.js 722791 B。
- 证据：phase2-live/build.log、phase2-live/build-result.json、phase2-live/dist-after-build.json。

## 3. 真实桌面启动与首屏

- 快捷方式：C:\Users\24964\Desktop\启动瀑布流.lnk → D:\program files\tools\codeg-YDP\启动R275.bat，工作目录仓库根。
- 构建前 3001 端口无监听（health 连接拒绝）。
- 启动阶段事实：首次快捷方式启动产生实例 PID 25424，随即结束（实际使用 Stop-Process -Force，未按有序退出执行，记为流程偏差）；随后通过同一桌面快捷方式重新启动。
- 最终服务进程：PID 26324，src\server\main.js --desktop，创建时间 2026-12-19 12:37:49.913。
- 监听：127.0.0.1:3001，/api/health HTTP 200 {"status":"ok"}。
- 首屏：DOM 完整，正文含 40 Posts/Page 与「加载更多」；独立无头 Chrome 冷加载（page.goto 到正文可读）耗时 8957 ms。此时截图 phase2-live/firstscreen-recheck.png 与滚动后 phase2-live/secondscreen.png 显示卡片布局可读，但封面区域为灰色占位、img=0。
- 口径说明：双击快捷方式到 HTTP 200 与到首屏可读的精确毫秒值未单独落盘（缺测）；8957 ms 是浏览器冷加载到正文可读的耗时，不等同于双击到首屏耗时。
- 补充只读核验（13:59，非四轮采样）：页面等待 12 s 后 20 个 img 元素、21 个 /api/cover 响应均 200、无 requestfailed；截图 phase2-live/cover-check-current.png 显示缩略图实际可见，首卡带「✘ 下载失败」角标；证据 phase2-live/cover-check-current.log。即封面最终可渲染，但不在 8957 ms 可读时刻已经可见。

## 4. 四轮实机采样

- 采样脚本：phase2-live/snapshot-current.ps1。
- 原始快照内部时间：T0.json 12:38:44.881、T5.json 12:42:50.024、T10.json 12:47:49.939、T15.json 12:52:49.930。
- 相对启动时间（12:37:49.913）：T0 为启动后 55.0 s；T0→T5 245.1 s；T5→T10 299.9 s；T10→T15 300.0 s。
- 对比数据：phase2-live/compare-T0-T5-T10-T15.jsonl；汇总表：phase2-live/phase2-live-table.json。
- 300 秒窗口内 P Ajax/图片分算、R34 全站合计等归一化证据：phase2-live/build-derived-summary.mjs、phase2-live/phase2-live-derived-summary.json、phase2-live/utilization-15m.json。

### 4.1 队列与封面

| 维度 | T0 | T5 | T10 | T15 |
|---|---:|---:|---:|---:|
| crawl done | 488 | 488 | 488 | 488 |
| crawl failed_retryable | 404 | 612 | 501 | 598 |
| crawl queued | 2333 | 1868 | 1749 | 1593 |
| crawl running | 37 | 294 | 519 | 579 |
| rescan queued | 911 | 909 | 822 | 766 |
| rescan running | 3 | 5 | 92 | 148 |
| download completed | 8 | 8 | 8 | 8 |
| download running | 0 | 1 | 1 | 1 |
| cover | 189636 | 189656 | 189688 | 189726 |
| binding_pending | 74 | 74 | 74 | 74 |

- binding_candidate pending 保持 74，无消减。
- crawl_task done 始终 488，failed_retryable 波动；T15 running 增至 579，yielding 5。
- download_task 无新增完成；T5 起 running=1 至 T15 仍在运行。
- rescan_queue queued 持续下降（911→766），running 上升（3→148），有实际推进。
- cover 增量：T0→T5 +20，T5→T10 +32，T10→T15 +38，合计 +90。
- artist_profile 增量：D-gen2 33600→35200（+1600），Y-gen3 9321→10009（+688），G-gen3 123→125（+2）；profileErrors 四轮均为空。

### 4.2 P Ajax 与图片分算

- P Ajax starts：T0 216、T5 278、T10 864、T15 876；ok：210、278、856、872；4xx：0、0、2、4；network_error：6、0、0、0。
- P image starts：四轮均为 0；port_observation 中 P 源仅观测到 ajax，无 image 记录。
- P Ajax 理论间隔 1600 ms；近 15 分钟窗口 P 六口利用率 63.1%–70.8%，相邻发起最小间隔均为 1600 ms，中位 1660–1753 ms。

### 4.3 R34 全站合计

- R34 starts：T0 135、T5 177、T10 198、T15 216；ok：134、177、197、216。
- 近 15 分钟窗口 R34 合计 594 starts / 592 ok / 0 个 429 / 2 个错误，利用率 71.7%，中位间隔 1029 ms，最小 999 ms（理论 1000 ms）。
- 详细原始观测见 phase2-live/phase2-live-derived-summary.json 与 phase2-live/utilization-15m.json。

### 4.4 相邻发起间隔与积压

- 近 15 分钟只读窗口：phase2-live/interval-window-latest15m.json；利用率计算：phase2-live/utilization-15m.json。
- 各口最小间隔均贴合理论值：P 1600 ms、D 800 ms、G 299–300 ms、R34 999 ms、TWITTER 3000 ms、ARTSTATION 1499 ms、BILIBILI 1500 ms。
- 窗口内最大发起间隔约 61.8–64.1 s（多数口），存在明显空窗；同时 T15 快照显示 Y 四口排队 324 而近 300 秒窗口无新发起，属「有积压且未满速」现象，需主控/整改归因。
- 本窗口 P 与各活跃口均无 429。

### 4.5 CPU/进程/内存

- Python 子进程数：T0 39，T5 75，T10 75，T15 55。
- Node 主线程占用：T5 92%、T10 96%、T15 98%（单核百分比口径），持续高负载。
- 并行全量门禁在本单四轮采样期间处于运行态；未单独隔离测量其 CPU/IO 数值，记为缺测。
- 具体进程与内存证据见 T0.json/T5.json/T10.json/T15.json。

### 4.6 本地 HTTP

- /api/health HTTP 200，10 次取样 2.8–1208.4 ms；首个样本含冷启动因素。
- 证据：phase2-live/http-local-latency.json。

## 5. T+10 独立孙代理

- 派单：phase2-live/dispatch-group-phase2-live-t10-validated.md。
- Magpie provider：group/group，high，sandbox danger-full-access。
- 真实 session id：01a28ca1-e30f-7333-a5a1-16ab88aee515。
- PID：27092、39312（phase2-live/magpie-group-phase2-live-t10-pid.json）。
- 日志：phase2-live/magpie-group-phase2-live-t10.log；报告：phase2-live/report-group-phase2-live-t10.md（8220 B）。
- 结束事件：一次性进程等待返回，taskExit=0。
- 孙代理只读核查，未整改、未派下级、未作验收判定；父席已按结束事件收取。
- 孙代理客观发现：SKEB 大量 4xx；Y 四口排队相同但请求分布不均（窗口 ok 0–173）；G:8000 延迟高于 G:7897；7907/7897/8377 等 isolation=unknown；/api/artist/list、/api/work/list not_found，/api/waterfall/page 非 2xx；全端口无 429、无冷却。

## 6. 并行全量门禁

- 独立门禁与本单并行运行；本单不启动、不干预、未等待其最终判定。
- 采样期间门禁负载构成环境背景，未单独隔离；主控应结合门禁最终报告判断整体状态。

## 7. 客观异常与未决项

- crawl_task.done 四轮无增长，failed_retryable 波动；T15 running 仍在增长。
- download_task.running=1 从 T5 起未见完成。
- binding_candidate.pending=74 未消减。
- Y 有排队且近 300 秒无发起；多个端口窗口内存在约 62 s 空窗；网络正常时积压未满速现象据实登记。
- SKEB 大量 4xx；P 7915/7916 在 15 分钟窗口内出现 4xx（43/32）。
- 13:59 封面核验截图首卡显示「✘ 下载失败」角标，与 T0 快照 download_task 存在 failed=1 一致。
- 启动阶段首次快捷方式实例 PID 25424 被 Stop-Process -Force 结束（未有序退出）；第二次快捷方式启动成功。
- 双击到 HTTP 200 与双击到首屏可读的精确耗时缺测；8957 ms 仅为正文可读时刻，该时刻封面仍为灰色占位，约 12 s 后封面可正常显示。
- 并行门禁 CPU/IO 负载未单独量化。
- 早期无头探针在首实例上 20 s 超时（probe-firstscreen.log），最终实例 DOM 检查通过。

## 8. 判定边界

- 本报告不把 HTTP 200、退出 0、构建成功或历史数据当作实机 PASS。
- 不执行整改、不派新代理、不启动第二次验收链。
- 实机四轮证据与孙代理核查均为客观事实；整体通过状态需结合独立全量门禁最终结论与主控裁决。



