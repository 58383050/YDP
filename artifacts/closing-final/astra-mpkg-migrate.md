# seq 549 否认并独立建档时同步迁移 .mpkg

2026-12-13，基线 `3cfbaca3d9233e62f511f18dc4983ea3e25a7397`，Node v24.21.0。本次通过临时 SQLite 库、临时图库、临时包根和本地 HTTP 路由验证。未修改生产数据库或生产文件，未执行历史补迁。

## 路径与事务

- `src/server/library/path-config.js:148–155,204` 提供持久化的独立包根。沿用改名、合并配置，未配置时跳过包联动。已配置但不可访问时整次失败。
- `src/server/library/package-link.js:11–38` 按图片相对目录和去掉最后扩展名的文件名寻找对应包。缺包不建空目录。只移动入选图片的 .mpkg，保留 old 层级。遇到目标同名包则报告冲突，保留两边内容。
- `src/server/library/split-folder.js:13,45–61` 使用图片最终相对路径规划包名。按父目录、子目录、包文件的顺序执行，随后更新 local_file。图片、旋转文件和包共用原有 applyOperation / undoOperations 日志，出错逆序撤回。
- [选择] 目标包沿用图片改名及去重结果，方便下一次仍能按同名找到。若保留旧包名，P 图片改署名后会失配。未配置包根时不猜测磁盘路径，以免触碰未登记的同名目录。

## 红态与绿态

`node --test tests/integration/identity/549-independent-files.test.mjs` 在仅改用例时为 9 tests / 5 pass / 4 fail。实现后为 9 tests / 9 pass / 0 fail。

| 用例行 | 实现前 | 实现后断言 |
|---|---|---|
| 57 | old 目标包 ENOENT | 创建画师目录及 old，包字节一致，原位置移除，顶层同名包和无关包保留 |
| 69 | 200 而预期 409 | 目标包冲突，双方包不变，图片与旋转文件复原，候选仍待审 |
| 84 | SQL 触发器观察到 moved=false | 触发器确认包已移动再主动中止，源包恢复，新建两级目录撤销，画师与候选回滚 |
| 164 | P 目标包 ENOENT | 已有包目录可复用，包随图片更名，原有 keep.mpkg 不变，复扫无未认领图片 |

## 验证

改动前后均运行下列命令。

```powershell
python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip
# PASS_PACKAGE_CHECKS_ONLY files=102 G=536 nonG=572
node tools/verify-batch-plan.mjs
# PASS V1–V7
node tools/verify-schedule.mjs
# PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B03
# PASS BATCH-TABLE B03
node tools/verify-readers.mjs
# PASS ZERO-READER keys=2161 → 2164
@(Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 -and $_.Extension -match '^\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$' }).Count
# CODE_COUNT=0
```

改动后 `git diff --check -- src tests` 无输出。`node tools/export-contract.mjs --seqs 549 --out "$env:TEMP/astra-mpkg-snapshot-$PID.json"` 输出 `SNAPSHOT modules=527 seq=380/1 missing=0 state=33`。

## 全仓回归

默认代理环境首跑 3367 项，3337 通过、29 失败、1 跳过。失败包括网络模拟和 seq 80 的 npm 子进程清理超时。仅在测试进程设置 NO_PROXY 后，831 两个文件与 835-declared-uid-conflict 共 15/15 通过。全量复跑结果如下。

```powershell
$env:NO_PROXY='*'
node --test --test-concurrency=6 --test-timeout=180000
# tests 3367 / pass 3366 / fail 0 / cancelled 0 / skipped 1 / duration_ms 272121.0481
```

两轮均遇到 `tests/integration/image/80-desktop-entry-jxl.test.mjs:114–124` 的 npm 进程树退出等待。核对本次 r275-jxl-npm-tXG6eW、r275-jxl-npm-G76q0Y 临时目录创建时间、进程启动时间、回环监听端口 14237、3134 和各自 /api/health 返回 db_corrupt 后，手动停止两个测试恢复子进程。首轮已超时，复跑在限时内完成。未停止生产服务。以上全量绿态包含清理协助，不代表该夹具能自动退出。

## 第 2—5 项自证

2. 模块化。package-link.js 的两个导出只规划包根联动。拆分通过函数调用消费计划，文件操作由原日志执行。无新增继承、模块级可变状态或跨域内部引用。两个源码和用例分别为 4090、3016、10859 B，CODE_COUNT=0。
3. 禁止补丁套补丁。沿用包根配置与单一根目录可用性检查，直接在现有拆分事务中执行，未增加事后修复或另一套撤销机制。
4. 禁止无对象校验。planSplitPackage 由 split-folder.js:53 调用。包根、源包及目标占用是图库校验不能保证的独立文件系统事实。未配置或无对应包时不创建目录。
5. 修改空间。包路径映射集中在 packageOf，图片改名、去重、层级和入库共用最终相对路径，不另写一份署名或 old 判断。
