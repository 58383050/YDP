B11_M1_RED_FIX_R3: PASS

# B11 M1 用例整改 r3（F-02 重设计 + W-01 补覆盖）

- 范围：只写 `tests/**` 与本文件；`src/`、`artifacts/B11/fill.json`、`artifacts/B11/rule-table.md` 未改。
- 开工指纹：`FILE=1234 BYTES=87924 SHA=b7d95df0053f39e1e3b06781df346b2bfef35d270e7ce74336cad853abe421ac`。
- 收工指纹：`FILE=1234 BYTES=87924 SHA=97e286d064969b12fdf1abd9f6fe78d4778c32c10b7dec0cc7743d931c3e10aa`。
- 隔离副本：`D:/tmp/b11-m1-f02-r3-mut`、`D:/tmp/b11-m1-w01-r3-mut`；只复制 `src/`、`tests/`、`package.json`，`node_modules` 以 junction 指向工作区依赖；工作区无变异残留。

## 交付

| 项 | 用例文件:行 | 新判据 | 变异点 | 变异后末行 | 结果 |
|---|---|---|---|---|---|
| F-02 | `tests/integration/b11/16-no-library-scale.test.mjs:15`、`:16`、`:36`、`:42`；`tests/helper/b11-surface-scan.mjs:110` | 从真实 `createRoutes()` 返回的**全部路由**出发，对真实 `createHandler()` 的 GET JSON 响应形状递归查找数值型作品/画师/图源/图库总量字段与 `bySource`/`byArtist` 分组；不枚举路径字符串。`CRAWL_METRICS` 只豁免既有抓取进度/诊断端点，且这些端点的存在、KPI 键集合、`checkedStat`/`retainedCount` 仍作正向断言 | `D:/tmp/b11-m1-f02-r3-mut/src/server/http/routes.js:123` 注入 `GET /api/library/overview`，返回 `{bySource:[{source:'P',count:1},{source:'Y',count:1}],byArtist:[{artist:55,total:2}]}` | `# tests 1 / # pass 0 / # fail 1` | 关闭 |
| F-02 旁路 1 | 同上 | 同一响应形状，路径改为 `/api/library/stats` | `D:/tmp/b11-m1-f02-r3-mut/src/server/http/routes.js:123` | `# tests 1 / # pass 0 / # fail 1` | 关闭 |
| F-02 旁路 2 | 同上 | 同一响应形状，路径改为 `/api/library/summary` | `D:/tmp/b11-m1-f02-r3-mut/src/server/http/routes.js:123` | `# tests 1 / # pass 0 / # fail 1` | 关闭 |
| W-01 | `tests/integration/b11/81-no-rights-fields.test.mjs:13`—`:16` | 原件第 534 行五项逐一成组：许可类型/版权、再分发或商用条件、署名要求、来源证明，以及不重新加入 G-CAND-59 否决的原图旁侧 JSON/TXT 元数据文件；对真实迁移后 SQLite 对象名、SQL、列名及路由、前端键、下载落盘代码同步扫描 | `D:/tmp/b11-m1-w01-r3-mut/src/server/db/migrations/034_copyright.sql:1` 注入 `ALTER TABLE work ADD COLUMN copyright_type TEXT;` | `# tests 1 / # pass 0 / # fail 1` | 关闭 |

F-02 的三条变异失败信息均为 `任何真实 GET 路由都不得以响应形状返回图库数量／规模聚合`，并列出 `$.bySource[0].count`、`$.byArtist[0].total` 等具体字段；W-01 的失败信息为 `数据库对象定义 work 不得含权利族 licenseType`。恢复工作区字节后重新实跑均为绿态。

## 验证

```text
node --test --test-concurrency=1 --test-reporter=tap tests/unit/b11/*.test.mjs tests/integration/b11/*.test.mjs tests/helper/b11-surface-scan.mjs
# tests 11 / # pass 11 / # fail 0

node --test --test-concurrency=1 --test-reporter=tap
# tests 2236 / # pass 2235 / # fail 0 / # skipped 1

node tools/export-contract.mjs --seqs 7,8,16,28,33,40,44,78,81,82 --out artifacts/B11/m1-contract-snapshot-r2.json
SNAPSHOT modules=434 seq=221/10 missing=0 state=19 out=artifacts/B11/m1-contract-snapshot-r2.json

CODE_COUNT=0
```

三个改动文件长度分别为 6129 B、4466 B、3691 B，均 ≤ 20000 B。

## 最高要求表态

- **2 模块化**：共用扫描器只加“装配真实组合根并读取 JSON 响应”的只读能力，不含产品逻辑；两个 seq 用例仍各自只守一个规则，依赖只指向现有导出 `createRoutes`／`createHandler`／`listenFree`。无新增 `extends`、无模块级可变状态、无深引用内部字段。
- **3 禁止补丁套补丁**：删除旧的路由名字白名单判据，改为真实登记面与真实响应形状的唯一断言；没有覆写、兼容层、旁路或后置迁移。
- **4 禁止给不存在的东西加判定**：没有新增产品公开面或测试钩子；只读探测真实已登记路由，参数占位符只用于触发真实路由匹配，不为测试假设新增端点。
- **5 必须留下良好的修改空间**：路径名变化不再牵动断言；共用扫描的 HTTP 装配集中一处，seq 16 与 seq 81 各自持有自己的规则正则，后续单个 seq 变更不会波及其他 seq。

B11_M1_RED_FIX_R3: closed=2/2 missing=0
