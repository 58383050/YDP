# B10 全量门禁既有失败归因与分批清单（SEQ=84 派单）

状态：**BLOCKED，未做任何归因**。11 项基线红一项都没有分类，本文件不能作为 0 fail 收口依据。

## 1. 阻塞事实

- 2026-11-28，本会话 `Bash`、`PowerShell`、`Glob`、`Grep` 多次调用（含间隔重试）均返回 `EUNKNOWN: unknown error, uv_spawn`；只有 `Read`／`Write` 可用。
- 因此不能列目录、搜索内容、运行测试或计算指纹。本会话运行测试 0 次。
- B10 M3 r6 独立审核报告未定位。按路径直读，以下均返回 `File does not exist`：
  - `artifacts/B10/review/` 下：`B10-m3-build-second-r6.md`、`B10-m3-build-second-r5.md`、`B10-m3-build-second-r2.md`、`B10-m3-build-second-r1.md`、`B10-m3-second-r6.md`、`B10-m3-review-r6.md`、`B10-m3-review-r1.md`、`B10-m3-build-r6.md`、`B10-m3-build-r1.md`、`B10-m3-build-review-r6.md`、`B10-m3-build-review-r1.md`
  - `artifacts/B10/m3/` 下：`review-r6.md`、`B10-m3-build-second-r6.md`、`B10-m3-review-r6.md`、`review/B10-m3-review-r6.md`、`build-report.md`、`report.md`
  - `artifacts/B10/` 下：`review-r6.md`、`m3-build-review-r6.md`、`m3-closeout.md`
- 同目录旧命名样例 `artifacts/B10/review/B10-m2-build-second-r3.md` 可读。
- 隔离日志路径未知。
- `HANDOFF.md` 只读了第 1—117 行，其中最新条目是 B10 M2 收口（02:17），未见 M3 r6 记录。

## 2. 11 项基线红逐条

无。用例名未取得。

## 3. 根因聚类

无。

## 4. 分批清单

无。

## 5. 续做所需

任一即可：

1. 恢复进程派生能力（新开会话或重启宿主后先跑一条 `node --version`）。
2. 仍只能 `Read` 时：给出 r6 报告与隔离日志的完整路径。这样可做静态取证（读用例、调用方、规则原件），但红态不能在本会话复现，须标「未实跑」。

续做顺序：读 r6 §全量门禁 → 读隔离日志 → 逐项读失败用例与直接调用方 → 回 `_intake` 的 `02`／`06`／`09` 原件 → 按「测试预期漂移／真实产品缺陷／环境前提」分类 → 聚类、定批次、最小文件全集、验收断言。
