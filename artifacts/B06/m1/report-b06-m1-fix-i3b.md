# B06 M1 整改 I-3b 报告（页键正则三处重复收敛）

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：功能完整／模块化（四子条＋单文件 20 KB）／禁止补丁套补丁／禁止给不存在的东西加判定／必须留下良好的修改空间。详见 `AGENTS.md`。

## §1 判定表

| 处 | 结论 | 证据＝文件:行（前→后） | 一句话理由 |
|---|---|---|---|
| `preview/hd.js` | 收敛 | `hd.js:109-112`（前）→ `hd.js:8,121`（后） | 选页索引改用唯一权威；缺省单页落 0 留在调用点 |
| `waterfall/repository.js` | 收敛 | `repository.js:130`（前）→ `repository.js:11,131`（后） | 本地文件页号对齐同一权威；null 语义不变 |
| `waterfall/sort-key.js` | 收敛 | `sort-key.js:45-47`（前）→ `sort-key.js:7,47-48`（后） | 页号秩改引同一权威；尾秩缺省留在调用点 |

三处是同一事实（`p<n>` 串→序号），差异只在缺省：0／null／尾秩——解析唯一化，缺省留调用点；
`page-key.js:1-3` 注释同步改为全仓唯一解释处，并登记五个消费方。

## §2 Gate

| 项 | 末行／结果 |
|---|---|
| 红态 | `node --test tests/unit/download/711-page-key-authority.test.js` → FAIL，恰好列 `hd.js`／`repository.js`／`sort-key.js` 三处（新增扫描用例先行） |
| 定向 | 下载＋瀑布＋预览 unit/integration：`tests 338 / pass 338 / fail 0` |
| 全量 | `node --test` → `tests 1630 / pass 1629 / fail 0 / skipped 1`（I-3c 复跑同值；原记 1516/1515 系窄 glob，已订正） |
| 复扫 | `rg -n '\^p\(\d\+\)\$' src` → 仅 `src/server/download/page-key.js:5` |
| 体积 | 12 后缀扫描 `CODE_FILES=755 OVER=0 MAX=19992`（`pinyin-table.json`／`tag-cn.json` 为数据表，不在钩子扩展集） |
| 校验器 | `PASS V1–V7`／`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`／`PASS BATCH-TABLE B06`／`PASS ZERO-READER keys=1326` |

## §3 备注

- `repository` 旧式对非 `p<n>` 串产 `NaN`（与 null 两义）；`page_key` 只由 `platform/works/admission.js:243,198,204` 写 `p<N>` 或 NULL，该形状不可达，收敛后顺带去掉不可达分支（最高要求 4）。已加 `tests/unit/waterfall/sort-key.test.js` 尾秩断言（空串／`p`／`pX`）。
- 新增边 `waterfall|preview → download/page-key.js`（叶子纯函数、无 import）；与既有 `download/card-resolver.js:7 → waterfall/sort-key.js` 在域级构成双向。运行时无环；页键模块是否迁中立层由主控裁定，本单未动。

B06_M1_FIX_I3B: DONE 3 / PARTIAL 0
