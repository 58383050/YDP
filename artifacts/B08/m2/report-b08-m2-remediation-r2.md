# B08 M2 二审 r2 整改报告

| 阻断 | 实现位置 | 回归证据 | 行为 |
|---|---|---|---|
| F04 · seq 1 | src/web/artist-panel/SourceReminders.vue:48; src/web/artist-panel/SourceReminders.vue:54; src/web/artist-panel/SourceReminders.vue:74 | tests/unit/web/1-source-reminder-snooze-ui.test.js:87; tests/unit/web/1-source-reminder-snooze-ui.test.js:107 | 销毁先失效在途 GET 并清理计时器。晚到 POST 回执保持 GET 次数为 1、计时器为 0。到期读取遇短暂失败时每 5 秒重取，恢复后在原视图重显。 |
| F05 · seq 1103 | src/server/attribution/review.js:100 | tests/integration/notifications/1103-review-open-provider.test.js:32 | 重复拒绝返回 HTTP 409 `item_resolved`。审计仍只有原拒绝，工作台显示的撤销指向原裁决，撤销后回到 `open`。 |
| F06 · seq 1103 | src/web/review/ReviewWorkbench.vue:122; src/web/review/ReviewWorkbench.vue:223; src/web/review/AccountFaultDetail.vue:2 | tests/integration/notifications/1103-account-fault-evidence.test.js:63; tests/e2e/account-buttons-interaction.spec.js:232; tests/e2e/account-buttons-interaction.spec.js:258 | 从持久故障的共享标识获得主页故障账号，工作台调用既有账号动作。行内动作和探活事件由既有 `panel-changed` 推进通知 revision，已打开详情随之重取。工作台收到成功回执也重读持久事实。 |

F04 和 F05 新增三条回归的红态实跑为 7 通过、3 失败。F06 用真实 HTTP 和 SQLite 集成验证行内端点、持久事件、生产 SSE 分发、Vue 观察器及工作台按钮。

## 实跑门禁

- `npm run build` exit 0，725 modules transformed。
- 二审 r2 §3 的 544 项定向集及新增 4 项同跑。`node --test --test-concurrency=1 --test-reporter=tap` 输出 `# tests 548`、`# pass 548`、`# fail 0`。三份直接整改测试文件另跑 12 通过、0 失败。
- 四校验器末行为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B08`、`PASS ZERO-READER keys=1724`。
- 归属快照 `contract-snapshot-remediation-r2.json`，`modules=417 seq=186/12 missing=0 state=16`。
- 扫描 1097 个代码文件，`CODE_COUNT=0`。`main.js` 19,430 B，`store.js` 17,275 B，`ReviewWorkbench.vue` 19,274 B，`AccountFaultDetail.vue` 654 B。`fill.json` 的 seq 1、1103 位置信息与回归证据已更新，文件为 UTF-8 无 BOM。

- Playwright seq 184 用系统 Chrome 的安装路径及 M3 隔离服务器实跑，3 通过、0 失败。真实入口用例读到已播种证据，使用既有顶栏按钮关闭画师浮层后点击工作台「正常」，核实原端点回执已生效、详情转为「已解决」。不存在的共享标识仍显示未找到并可返回列表。

## 项目最高要求第 2–5 项施工自查

2. 模块化。`AccountFaultDetail.vue` 专责呈现持久故障证据，由工作台注入同一记录。工作台负责详情路由、请求和动作，使用 store 已导出的通知 revision。实例内维护读写与计时状态。体积通过，零新增 `extends`，零新增未登记模块级可变状态。
3. 禁止补丁套补丁。拒绝继续使用原决策和撤销链。账号正常／停用继续使用原账号动作端点与持久记录，全部刷新从原详情接口取事实。
4. 禁止无用判定、校验。重复拒绝守卫处理双页面和无回执重交可达路径。暂缓回执生命周期检查与定时重试均有回归用例，账号处置仅展示在原端点确实能处置的主页故障上。
5. 保留修改空间。账号动作、持久故障证据与到期判据沿原有领域入口。详情展示从工作台拆出，新增浏览器用例和 Node 用例消费同一行为契约。

B08_M2_R2_REMEDIATION: F04/F05/F06 定向验证通过，待独立复审。
