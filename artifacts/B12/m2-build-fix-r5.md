# B12 M2 整改 r5（终局二审 r4 四条阻断）

BATCH=B12；SEQ=832,884,907,945。判据＝项目最高要求五项（原文见 `AGENTS.md`「最高要求」）。

## 需扩范围（按派单要求停下）

需扩范围：`src/server/db/migrations/034_deferred_force.sql:1` + 为什么清单内文件无法承载：
seq 907 的 `force` 是跨进程重启必须存在的 SQLite 行事实；`download_deferred` 表在
`src/server/db/migrations/029_download_deferred.sql:3` 定义，当前 schema 版本由
`src/server/db.js:29,83` 从迁移文件枚举决定。`src/server/download/repository.js` 只能读写
已存在的列，不能在允许清单内安全新增 schema 事实；把列创建塞进 repository 会成为运行时
后置迁移／补丁，违反最高要求第 3 项。实测移除该迁移文件后：

```
node --test --test-concurrency=1 --test-reporter=tap tests/integration/b12/907-restart-force.test.mjs tests/integration/b12/907-deferred-force.test.mjs
# tests 2 / # pass 0 / # fail 2
error: expected true, actual undefined  (repo.getDeferred(...).force)
```

按派单「若发现必须动清单外文件：报告里写『需扩范围：文件:行 + 为什么清单内文件无法承载』
然后停下」，本轮在此停下，不把技术出口 3—7 冒充已完成。

## 阻断复现前置（原文探针）

四个报告指名探针从 `D:/tmp/b12-m2-r4-second/variant` 原样复制进工作区，SHA-256 前 12 位：
`832-missing-source=7BFEF9D52CDF`、`884-import-hit=D33F601F218B`、
`907-restart-force=C5A5E79B8CF4`、`945-real-panel=2BE4F48CC9D7`。
修复前联合红态（r4 报告与上一轮实测均为 `# tests 4 / # pass 0 / # fail 4`）：

```
node --test --test-concurrency=1 --test-reporter=tap <四探针>
not ok 1 - 884 ...
not ok 2 - 907 ...
not ok 3 - 945 ...
not ok 4 - 832 ...
# tests 4 / # pass 0 / # fail 4
```

## seq 832 · F-01 第二个旧目录事先缺失时的半批搬移

### 阻断复现

报告实测：`tests/unit/b12/832-missing-source.test.mjs` 在第二个画师旧目录保存前已缺失、
目标空闲时输出 `ENOENT ... scandir ... other-old`，库中首个画师 `name=旧名 stored=旧名`，
磁盘 `dirs=["occupied-target","新标准名"] oldPathExists=false`，`not ok 4`。
本轮修复前联合红态同路；修复后该探针单跑末行 `# tests 1 / # pass 1 / # fail 0`。

### 动到的文件:行与根因

- `src/server/http/routes.js:89`：把名称序写入、当前名回退与全部目录搬移包进同一个
  `withTransaction(db, commitRenames)`；任一画师失败时数据库随事务回滚，不再留下
  「库回滚、盘已搬」。
- `src/server/library/renamer.js:179`：`applyNameOrderRenames` 对已成功项按同批旧名逆序
  `doRename` 收复。旧名来自调用方读到的 `artist_folder.rel_path`，不是第二条判定规则；
  `doRename` 自身的 catch 仍负责当前失败项的目录收复。
- 未改 `src/server/library/routes.js`（已恢复到 r4 候选原字节）；`createRenamer` 的
  `transaction`／`applyNameOrder` 注入不再需要。

### 用例与绿态

- `tests/unit/b12/832-missing-source.test.mjs`：报告探针，第二个旧目录事先缺失。
- `tests/unit/b12/832-name-order-atomic.test.mjs`：第二个目标占用反例。
- `tests/unit/b12/832-name-order-renames-folder.test.mjs`：正常批量改名。
- `tests/unit/b12/832-auto-rename-keeps-original-directory.test.mjs`：自动改名保留原图目录。

```
node --test --test-concurrency=1 --test-reporter=tap tests/unit/b12/832-missing-source.test.mjs tests/unit/b12/832-name-order-atomic.test.mjs tests/unit/b12/832-name-order-renames-folder.test.mjs tests/unit/b12/832-auto-rename-keeps-original-directory.test.mjs
# {"error":"ENOENT: no such file or directory, scandir '...\\other-old'","name":"旧名","stored":"旧名","dirs":["occupied-target","旧名"],"oldPathExists":true}
# tests 4 / # pass 4 / # fail 0
```

### 反证点

目标占用与旧目录缺失两条反例都能独立转绿；缺源失败后首画师目录、库名与图片字节均留在旧名，
新标准名目录不存在；目标占用时两个画师的目录、库名与字节均不被触碰。

## seq 884 · F-02 导入等待期把健康缓存也判成不可用

### 阻断复现

报告实测：正常生成封面后进入导入等待，再 GET 同一封面 →
`importPending=true http=404 fullyDecodes=false sourceFetches=1`，`not ok 1`；
只回退生成器则 `http=200 fullyDecodes=true sourceFetches=1`。本轮修复前联合红态同路。

### 动到的文件:行与根因

- `src/server/cover/generator.js:196`：导入等待分支先同步占位，随后调用既有
  `readUsableCache`（`:55`）做统一整像素可用性判定；命中即撤销占位并返回 200，
  未命中才返回 `cover_unavailable`。占位先于 `await` 避免重复入队，原来「等待即不可用」
  跳过缓存才是根因；没有新增第二套缓存判定。

### 用例与绿态

- `tests/integration/b12/884-import-hit.test.mjs`：报告探针，导入等待期健康缓存命中。
- `tests/integration/b12/884-corrupt-cover-rebuilds.test.mjs`：损坏缓存重建反例。
- `tests/integration/import/783-cover-drain.test.js`：相邻回归，等待期不得吞掉在途封面。

```
node --test --test-concurrency=1 --test-reporter=tap tests/integration/b12/884-import-hit.test.mjs tests/integration/b12/884-corrupt-cover-rebuilds.test.mjs tests/integration/import/783-cover-drain.test.js
# {"importPending":true,"http":200,"fullyDecodes":true,"sourceFetches":1}
# tests 4 / # pass 4 / # fail 0
```

### 反证点

健康缓存命中时 `sourceFetches` 仍为 1，证明等待期没有新抓取；
IDAT 损坏用例仍重建并完整解码；783 证明等待期占位只阻止新生成，不改变在途任务时序。

## seq 907 · F-03 重启后持久等待记录丢失 force

### 阻断复现

报告实测：新实例消费等待记录后 `waiting=false tasks=1 originalIntact=true`（期望 2），
`not ok 2`。本轮持久 `force` 修好后业务断言输出：

```
node --test --test-concurrency=1 --test-reporter=tap tests/integration/b12/907-restart-force.test.mjs
# {"waiting":false,"tasks":2,"originalIntact":true}
# tests 1 / # pass 1 / # fail 0
```

### 动到的文件:行与根因

- `src/server/download/repository.js:250,281,302`：`holdDeferred` 持久化 `force`，
  `getDeferred/listDeferred` 返回同一事实；工厂内存 `forced` Set 已从
  `src/server/download/deferred-request.js` 删除，重试直接消费持久等待行。
- `src/server/download/service.js:147,180,225`：把卡的 `force` 带入任务准入，
  `!unit.force` 继续保护原图不被误覆盖；这是既有 force 意图的落点，不是新判定。
- `src/server/download/deferred-request.js:8,42` 与 `src/server/download/domain.js:126`：
  `stop()` 清理本轮新增的延迟定时句柄；`tests/integration/b12/907-restart-force.test.mjs`
  的 `t.after` 调用它，使同一探针从文件级 `not ok` 变为 `# fail 0`。
- `src/server/db/migrations/034_deferred_force.sql:1`：清单外，见开头「需扩范围」。

### 用例与绿态

- `tests/integration/b12/907-restart-force.test.mjs`：报告探针，两个生产下载域实例、
  真实 429、SQLite 与原图字节。
- `tests/integration/b12/907-deferred-force.test.mjs`：同实例 429 后恢复。
- `tests/unit/b12/907-ui-redownload-entry.test.mjs`：人工入口显式 force、自动路径不带 force。

业务断言已绿；但持久列迁移越界，按派单停下，不把本地全绿冒充最终交付。

### 反证点

重启后 `tasks=2` 证明 `force` 未被普通 `local_complete` 吞掉；`originalIntact=true`
证明 GM-287 原图保护仍成立；同实例 429 恢复用例保持绿。

## seq 945 · F-04 人工停用账号在来源管理里显示「正常」、无复查按钮

### 阻断复现

报告实测：人工停用 94501 得 `identity=active health=disabled displayed=正常 review=0`；
永久注销已归档对照 94502 得 `identity=archived health=active displayed=已归档 review=1`，
其端点回 `checked=0`。本轮修复后同一探针输出：

```
# {"94501":{"identity":"active","health":"disabled","review":1,"displayed":"已归档"},"94502":{"identity":"archived","health":"active","review":0,"displayed":"已归档"},...}
```

### 动到的文件:行与根因

- `src/web/artist-panel/SourceManagerModal.vue:26,38,132`：状态文案与复查按钮改用
  `isReviewable(account)`；该函数以健康 `disabled` 为唯一资格，与后端
  `src/server/http/routes.js:187` 同源。永久注销归档健康非 disabled，仍显示「已归档」
  但不发复查；`pending_archive` 仍走既有 PATCH 恢复。
- `src/server/http/routes.js:112,176`：复查对象、状态节流与单账号复查入口都读健康域；
  恢复决策由健康域写回，仅当身份仍归档才经 `applyAccountChange` 取消归档，不直写 active。
- `src/server/main.js:82,348` 提供 `publishPanel` 供 945 复查结果复用既有面板事件。

### 用例与绿态

- `tests/integration/b12/945-real-panel.test.mjs`：报告探针，真实停用 POST + GET 后交生产 SFC 渲染。
- `tests/integration/b12/945-archived-account-review.test.mjs`：复查分流与永久注销保持。
- `tests/unit/b12/945-ui-review-entry.test.mjs`：两条前端渲染反例。

```
node --test --test-concurrency=1 --test-reporter=tap tests/integration/b12/945-real-panel.test.mjs tests/unit/b12/945-ui-review-entry.test.mjs tests/integration/b12/945-archived-account-review.test.mjs
# tests 4 / # pass 4 / # fail 0
```

### 反证点

人工停用 94501 显示「已归档」且 `review=1`；永久注销 94502 显示「已归档」但
`review=0`，端点 `checked=0`，身份保持 archived；pending 账号仍走原 PATCH。

## 技术出口（因越界按派单停下，未全量执行）

| # | 命令 | 结果 |
|---:|---|---|
| 1 | 四条报告探针联合 | 修复前 `# fail 4`；修复后 832/884/945 单跑绿，907 业务断言绿但需越界迁移文件 |
| 1a | 832 四条定向 | `# tests 4 / # pass 4 / # fail 0` |
| 1b | 884 三条定向（含 783 回归） | `# tests 4 / # pass 4 / # fail 0` |
| 1c | 945 三条定向 | `# tests 4 / # pass 4 / # fail 0` |
| 1d | `907-restart-force` 单跑（保留越界迁移时） | `# tests 1 / # pass 1 / # fail 0` |
| 2—7 | B12 全域、全量、`npm run build`、体积、四校验器、export-contract | 越界裁定前不执行，不以部分出口充当完成 |

## 结构声明与最高要求表态

- 未新增 `extends`；未登记模块级可变状态；复查节流的 `@state-holder` 仍在原装配闭包内。
- 无兼容层：832 名称序仍由 `identity/names.js` 唯一枚举，884 仍只有 `readUsableCache`
  一个可用性判定，945 复查资格前后端同读健康 `disabled`。
- 因 `034_deferred_force.sql` 越界且尚未获裁定，本轮不能声明最终满足最高要求第 3—5 项；
  已实现的三 seq 仅作为待裁定候选证据，不充当完成结论。

seq=3/4 gate=FAIL
