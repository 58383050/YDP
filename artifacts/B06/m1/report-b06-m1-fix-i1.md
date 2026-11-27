# B06 M1 整改 I-1（1066 空响应不得转站）

## 1 判定表

| 结论 | 证据 | 说明（≤50 字） |
|---|---|---|
| B1 关闭：空响应不再当作确认下架 | src/server/download/card-resolver.js:41,43,48,50 | 200 无条目/无原图地址判 `empty`，不再落到 `gone` 换站 |
| 空响应停在原来源 | tests/integration/download/1066-empty-response-not-delisted.test.js:55 PASS | `hits=['P']`，任务数 0，请求报 `card_source_unavailable` |
| 确认下架仍换站（未误伤） | 同文件:62 PASS | `hits=['Y']`，`task.url=yande.re` |
| 正常响应不退化 | 同文件:70 PASS | `hits=['P']`，`task.url=pximg` |
| 三种终态可分辨 | 例 :55 拒绝／:62 Y 任务／:70 P 任务 | 空响应与确认下架观察结果不同（站点与任务均异） |
| 红态可复现 | D:/tmp/b06-fix-i1/red.txt：`:55` FAIL `Missing expected rejection` | 把 `empty` 改回 `gone` 即复现，恢复后绿 |
| 定向回归 | `node --test tests/unit/download tests/integration/download` → pass 117 / fail 0 | 无回归 |
| 全量 | `node --test` → tests 1626 / pass 1625 / fail 0 / skipped 1 | skip 为既有端口环境检查 |
| 体积 | CODE_FILES=750 CODE_COUNT=0 MAX=19992；改动件 4757 B / 3610 B | 均 ≤20000 B |
| 四校验器 | verify-batch-plan／schedule／batch-table B06／readers 末行均 PASS | gate 绿 |

## 2 三例对照原始输出

红态（`red.txt`，临时把三处 `'empty'` 改回 `'gone'`）：
```text
✖ 1066 空响应：停在原来源，不换站、不建任务 (276.5ms)
ℹ pass 2
ℹ fail 1
AssertionError [ERR_ASSERTION]: Missing expected rejection.
test at tests\integration\download\1066-empty-response-not-delisted.test.js:55:1
```

绿态（`green.txt`）：
```text
✔ 1066 空响应：停在原来源，不换站、不建任务 (191.5ms)
✔ 1066 确认下架：按有效源顺序换到下一站（与空响应可分辨） (153.2ms)
✔ 1066 正常响应：照常出原图任务（正例不退化） (160.4ms)
ℹ tests 3 / pass 3 / fail 0
```

三例对照：空响应→`hits=['P']` 且无任务；确认下架→`hits=['Y']`；正常→`hits=['P']` 且 `task.url` 为 P 原图。

## 3 自证最高要求 2—5

| 项 | 结论 | 依据 |
|---|---|---|
| 2 模块化 | 不违反 | 无新增模块/公开面；依赖仍 adapters→resolver 单向；无 `extends`；无模块级可变状态 |
| 3 禁止补丁套补丁 | 不违反 | 判定仍只在 `card-resolver.js` 一处，未加旁路、覆写或兼容层 |
| 4 无多余判定 | 不违反 | `empty` 分支有生产调用方与用例；同时删除原 `choice != null` 不可达判断 |
| 5 修改空间 | 不违反 | 口径只改 1 文件 4 行判定；三态各一处表示，未在其他文件复制 |

B06_M1_FIX_I1: DONE 1 / PARTIAL 0
