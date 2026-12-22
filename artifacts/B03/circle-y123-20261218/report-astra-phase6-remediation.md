# R275 D018 第六阶段产品整改报告

- 执行席：codex/gpt-6.3-astra
- 阶段：第六阶段，06-01～06-03
- 执行日期：2026-12-20
- 依据：当前维护台账第六阶段、统一裁决第 16 项、`docs/change-impact-rules.md`

## 完成

### 06-01 真实桌面启动与检查期下载

- 启动完整性检查结果复用，避免启动阶段重复进行同一图库的全量 presence 扫描。
- 检查期间下载请求立即接受并显示等待状态，检查通过后继续执行，失败时返回失败提示且不完成 held click。
- 启动阶段让出事件循环，主页与静态模块可以在原件读取期间响应。
- 相关实现为 `src/server/library/routes.js`、`src/server/crawl/settlement.js`、`src/server/crawl/counters.js`、`src/server/crawl/scheduler.js`、`src/server/crawl/engine.js`。

### 06-02 端口、站点限流、观测与优先级

- 关轮页建立一次性事实上下文，避免每个 P 作品重复枚举任务和事件。
- 边界检查复用排队快照、账号和进度缓存，tier1 快速路径继续避免扫描排队任务。
- P Ajax detail 请求和 P 图片请求分别建立观测记录。
- 有真实排队任务时端口状态显示 `running`，不再错误显示 `idle`。
- 缺失 HTTP 状态码的网络错误按 `0` 记录。
- 保留同站口隔离、跨站共口独立计槽、G 300ms、R34 1000ms 全站共享约束、网络吞吐和封面/详情/勾选画师优先级行为。
- 相关实现为 `src/server/platform/port-pool.js`、`src/server/platform/http-get.js`、`src/server/crawl/port-observer-query.js`、`src/server/crawl/port-observer.js`、`src/server/crawl/scheduler.js`、`src/server/crawl/engine.js`。

### 06-03 本机监听与资源地址

- 动态已下载原图使用本机同源 `/api/preview/hd/:id?local=1` 地址。
- 真实本机监听、动态缓存图和已下载图地址负例均由受影响测试覆盖。
- 相关实现为 `src/web/waterfall/cover-api.js`。

### 测试契约修正

`tests/integration/crawl/221-pixiv-image-observation.test.mjs` 删除了与 06-02 新要求冲突的旧断言。专项测试继续验证 Ajax 与 image 分别观测。

## 受影响测试自测

使用 Node.js `v24.21.0`，Node 传递 143 个具体测试文件，没有传递目录。

- 文件清单：`artifacts/B03/circle-y123-20261218/phase6-astra-selftest-20261220-r2/test-files.txt`
- 数据目录：`artifacts/B03/circle-y123-20261218/phase6-astra-selftest-20261220-r2/data`
- 端口：`31248`
- 日志：`artifacts/B03/circle-y123-20261218/phase6-astra-selftest-20261220-r2/node-affected.log`
- 结果：`464 PASS / 0 FAIL / 1 SKIP`
- 文件数：`143`
- 退出码：`0`

SKIP 为 `504 real X cookie through encrypted storage and native worker`，由测试自身标记为 SKIP。该项未计入 PASS，也未将 SKIP 改写为通过。

覆盖范围包括 `tests/integration/crawl/`、`tests/integration/platform/`、`tests/integration/library/640*`、第六阶段 library/download 测试、`tests/unit/b11/44*`、`tests/unit/platform/` 以及相关本机地址、调度、限流、观测和结构负例。

## L0 门禁

命令为限定本轮直接修改文件的 L0 检查：

```text
node tools/validate.mjs l0 --evidence artifacts/B03/circle-y123-20261218/phase6-astra-l0-20261220 --path src/server/library/routes.js --path src/server/crawl/settlement.js --path src/server/crawl/counters.js --path src/server/platform/port-pool.js --path src/server/platform/http-get.js --path src/server/crawl/port-observer-query.js --path src/server/crawl/port-observer.js --path src/server/crawl/scheduler.js --path src/server/crawl/engine.js --path src/web/waterfall/cover-api.js --path tests/integration/crawl/221-pixiv-image-observation.test.mjs
```

结果为 PASS，退出码 `0`。

- 证据：`artifacts/B03/circle-y123-20261218/phase6-astra-l0-20261220/validation.json`
- `git diff --check`：PASS
- `git diff --cached --check`：PASS
- 代码大小：11 个文件均不超过 20 KB
- `verify-readers`：PASS，`ZERO-READER keys=2494`
- `scan-no-detail-shell`：PASS，`hits=0`

## 进行中

无。

## 阻塞

无。

## 待裁决

无。本轮未替用户裁决新增业务规则。

## WARNING

受影响测试有 1 个测试自身 SKIP，原因和测试名称已在上方记录。其余 464 个测试全部通过。

## 未验收

未执行全仓 L2/L3，也未以本轮结果替代最终全量验收矩阵审计。第六阶段本报告只记录本轮产品整改、受影响测试和 L0 证据。

## 未发布

本轮没有提交、推送、暂存或发布。没有启动或重启生产服务，没有修改 `.data/r275.db`。测试使用隔离数据目录、隔离端口和本轮新证据目录。
