# 第二阶段统一快速链测试准备与归因报告

- 日期：2026-12-20
- 模式：消耗额度链
- 范围：B02、B03、B04、B05、B07、B08、B10、B12
- 统一任务：后端身份、名称、账号绑定、社团、链接导入、首次全量、候选状态、画师面板、通知、深链、平台账号管理
- 共享产品、共享测试、矩阵、配置和 dist 均未修改
- 未运行产品测试、L1/L2/L3、构建、生产服务或真实账号验证
- 未派其他席，未提交、未推送

## 交付物

- phase2-fast-unified-tests.patch
- phase2-fast-unified-obligations.csv
- report-astra-phase2-fast-unified-test-prep.md

CSV 保留有效矩阵的 2313 个唯一条款 ID、原始 seq、规则 ID、原始出处、后发依据、条件与负例、调用面、历史证据、限制、本轮结论和复验入口。来源覆盖按 source-coverage.csv 的 1187 条来源核对。原始 JSON 逐条出处校验发现 12 条复合规则 ID 是多个来源 ID 的正常合并表示，未把复合 ID 拆成重复业务义务。

## 本轮归因

### 1. 身份和标准名

- 标准名唯一重算入口在 src/server/identity/names.js:38-60，绑定写入在 src/server/identity/binding.js:84-184。
- 既有 89953 红态仍有效，涉及新增 P/D 账号重算、动态名称顺序、各站点用户名排序和写后回执。测试准备保留 562-account-standard-name.test.mjs、names.test.js、row-state.spec.js 和 source-manager.spec.js，增加了 Wiki 优先事实、数字 UID 无昵称补造负例。
- 账号当前显示名、历史名称、别名、证伪和旧名检索分开记录。账号 UID 不进入画师侧栏名称检索，既有 tests/integration/identity/names.test.js seq 550 负例保留。
- firstparty-discovery.js:22-33 会从可信主页反查一手站 UID。本轮增加了 B 站数字 UID 不生成数字显示名的断言。

### 2. 社团、合作归属和人工保护

- 社团标签经 link-credits.js 和 societies.js 保持独立身份，个人账号写入由 link-import.js 分流。
- 已有社团纠偏证据为 3/3 绿和 60 例 L1 绿。历史纯社团误写个人账号的红态已归因到旧链路，未重复制造红。
- 本轮增加了已确认社团经另一分类站入口不生成个人账号的负例，以及个人账号已自动写入后再由用户显式选择时人工保护和幂等断言。
- 472-03、473-02、D015 的边界在 CSV 中独立登记。无法核实主要作者时继续待核，不凭名字顺序、上传者或平台顺序指定，不把作品待核复制成每个画师的左侧异常。

### 3. 候选和通知

- candidate-review.js、candidate-reads.js 和 notification-domain.js 是候选状态、通知就绪和 A04 读面的唯一链路。
- S4 T0/T5/T10/T15 都是 74 条 pending，现有快照只有平台和数量，缺少逐候选证据、年龄和就绪状态。CSV 保留为观察和待补证，没有强绑或降数。
- 新测试覆盖已绑定账号、个人待核、否认后候选状态和重启边界。A04 读面只读，确认和否认继续走身份端点。
- 500、批量部分失败的英文内部码红态保留。测试要求中文提示、成功项保留、失败项可单独重试、防重复写。

### 4. 画师面板、计数和深链

- 增加了真实 identity-changed SSE 夹具接线。单独查看只允许一次目标瀑布流请求，其他画师身份变化可以触发面板重读，写入只发生在独占勾选端点。
- 增加了筛选后 Ctrl+A 仅作用于筛选结果、隐藏勾选保留、双计数正确且不产生额外写入的浏览器用例。
- 增加精确 #/artist/<正安全整数> 的单元负例。尾随路径、查询、零、负数、小数和超出安全整数都回到 home。
- 已有 1046 和 654 红态及整改后的定向材料作为历史输入，未把夹具绿态宣称为生产全绿。

### 5. 链接、目录和首次全量

- link-import.js:38-69 是链接导入、目录冲突、人工写入和重复导入的组合根。
- 增加同名目录占用后改用新目录名、原目录不变、重复请求幂等的测试。
- 增加混合目录两个不同首署作者保持 pending、没有抓取范围、没有预建账号的负例。
- 增加旧归属、改归属、归档和恢复期间迟到的 first_full_done 回写保护。只有当前有效账号且完整成功才可写完成位。
- 已保留 P 主页、作品、短链、Y/D 作品、Y MD5 和未知格式的既有可信证据与负例。真实外站可达性仍由平台验证门禁负责。

### 6. 平台账号管理

- 1096 的三字段白名单和无本地备注/人工改名控件由 tests/e2e/settings/52-account-fields.spec.js、账号仓储单元测试和平台集成测试覆盖。
- 1097 停用、凭据清除和作品保护继续沿用既有平台测试。
- 1098、1099 的浏览器辅助登录、加密保存、重登和统一入口保留为平台域复验项。X 真实校验已有一次 45 秒超时证据，本轮未重复请求，也没有用旧 loginState=valid 代替当前实测。
- 第四阶段账号菜单 3 红只在 CSV 中登记为依赖，未提前施工或混入测试补丁。

## 新增或更新测试

隔离副本内新增或更新 10 个测试/夹具文件，全部在本域范围内。

- tests/e2e/artist-panel/1046-live-identity.spec.js
- tests/e2e/artist-panel/3-verified-home-readonly.spec.js
- tests/e2e/artist-panel/510-filtered-selection.spec.js
- tests/e2e/artist-panel/835-identify-search.spec.js
- tests/e2e/fixtures/waterfall-env.js
- tests/integration/identity/25-mixed-folder-two-first-authors.test.mjs
- tests/integration/identity/544-first-full-ownership.test.mjs
- tests/integration/identity/562-account-name-evidence.test.mjs
- tests/integration/identity/835-import-identity-boundaries.test.mjs
- tests/unit/b03/1046-artist-hash.test.mjs

## L0 事实

隔离副本为 D:\tmp\r275-identity-ca2a8a49-d354-4c37-9dff-09121e0a5e22。

命令：

~~~powershell
node tools/validate.mjs l0 --path <本轮10个测试及夹具路径逗号列表>
~~~

实际结果：

~~~text
PASS git-diff-check
PASS git-diff-cached-check
PASS code-size — checked=10 limit=20000
PASS L0
~~~

隔离补丁检查：

~~~text
git apply --check --whitespace=error-all artifacts/B03/circle-y123-20261218/phase2-fast-unified-tests.patch
exit 0
SHA256 BC91863907D4E8CA2F19CDCC7B198DD6FDEB503F56071D6E76C2B46C4452107F
~~~

未执行 Node、E2E、构建或产品服务。测试补丁交 Group 独立红态。产品整改必须等 Group 红态后由同一 Astra 会话继续。
