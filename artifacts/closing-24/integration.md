# CLOSING-24 提交与推送核验

B02 · seq 1098 · 审核依据 [review-r4.md](review-r4.md)，`CLOSING24_AUDIT_R4: PASS`。

## 候选与提交边界

| 核验对象 | 代码文件 | r3 算法 SHA-256 |
| --- | ---: | --- |
| 当前候选，逐文件按正斜杠路径排序，LF 串接路径、字节数和 SHA-256 | 1427 | `c1e5b852661196e5d5adee2ed08ed9083c952a35620ee544004a24b335829f6c` |
| `HEAD` 加 r4 审核点名五个文件的完整当前内容 | 1420 | `97735fa417ea0670a5617654ef58f82e623b8034ecc2824e62bc3efe439e11b1` |
| 上一行加 Y 适配器 `sample_url → coverUrl` 单个依赖块 | 1420 | `34a5e4c2667317648a6f75c9b4206004c3d1e19b3a999b5ed2c57d72df0678e6` |

r4 点名五个文件为 `src/server/cover/fetcher.js`、`src/server/image/format.js`、`src/server/crawl/engine.js`、`tests/integration/cover/1098-y-cover-original-body-timeout.test.mjs` 和 `tests/integration/crawl/1033-connected-pairs.test.mjs`。当前候选另有 37 个 `src/tests` 代码文件相对五文件方案存在字节差异。五文件之内也有混合归属，`engine.js` 还有启动任务唤醒和抓取事件发布，`fetcher.js` 还有 D/Y 出口注入。提取全部五文件只是验证该边界能否独立运行，实际工作区和索引均保持原状。

## 实测隔离与必要依赖

以 `git archive --format=tar HEAD src tests package.json` 导出基线到 `D:/tmp/closing24-integration-64ad0dd1`，只覆盖上述五个文件。使用项目已有依赖，在临时目录运行：

```powershell
node --test --test-concurrency=1 --test-reporter=tap tests/integration/cover/1098-y-cover-original-body-timeout.test.mjs tests/integration/crawl/1033-connected-pairs.test.mjs
```

- 五文件方案实际 **5 通过、8 失败，退出 1**。七格封面回环及父用例失败。F-02 只读到了 `original.jpg 200 timeout 0`，缺少应先取得的 `sample.jpg 200`。原因是 HEAD 版 `src/server/platform/adapters/yandere.js` 未投影 `sample_url`，而当前 `fetcher.js` 以 `work.coverUrl` 取得样图地址。日志 `isolation.tap`。
- 仅在临时副本叠加 [Y 适配器样图字段](../../src/server/platform/adapters/yandere.js#L98)，原命令实际 **13 通过、0 失败，退出 0**。日志 `minimal-sample.tap`。该依赖块有 closing-24 原审核的直接证据。这组测试只证明所列回环与连通路径可隔离运行，未获得针对该指纹的独立验收。
- r4 的 916 位独立验收使用 [生产启动接线](../../src/server/main.js#L427) 及 [发现完成观察点](prove-isolation.mjs#L46)。五文件与最小样图依赖方案的基线没有 `src/server/wiring/startup-identity.js`、`src/server/identity/startup-discovery.js`、`src/server/identity/identity-events.js` 或 `src/server/identity/fetch-scope.js`。这些文件当前均未跟踪。纳入启动接线还牵涉混合差异的 `main.js`、`startup.js`、`rounds.js`、`wiring/crawl-engine.js` 及身份仓储和平台授权等前置。closing-22 的 `review-r6.md` 末行为 FAIL，当前 `review-r7.md` 有定向和结构复核，文件未落独立终态 PASS。CLOSING-24 r4 对合并工作树的消费验证不能证明这些前置文件已逐项审核可提交，也没有覆盖上述最小拆分指纹的报告。

## Git 与远端

- 当前分支 `main`。本地 HEAD、本地 `main`、缓存的 `origin/main` 均为 `4967394509cd78ddbaed279062ec895e0530ac03`。`git diff --cached --quiet` 退出 0，索引无改动。相关生产差异的 `git diff --check` 退出 0。派单校验 `OK artifacts/closing-24/dispatch-integrate.md (11 lines)`。
- 两次运行 `git ls-remote --exit-code origin refs/heads/main` 均未返回远端引用。第二次退出 128，实际错误为 `Failed to connect to github.com:443 after 30 ms: Could not connect to server`。缓存引用不足以证明实时远端一致。
- 提交树缺少可迁移的独立审核证据，实时远端核验也受阻。未暂存、未提交、未推送。其他 closing、截图和日志保留在工作树。

CLOSING24_INTEGRATION: BLOCKED
