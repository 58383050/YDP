判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**（原件 `_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv` 536 行 G-CAND；工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4）。勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行（见「收口判据」第二段），**不作为单批收口条件**——已实测：在功能未长齐时逐批复判，同一行会被后续批次反复推翻，判据永远补不完。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**四个子条（用户 2026-11-16 定，自即日起适用于新派单与审核；存量代码不豁免——按「存量重审两段制」执行：①登记审＝M3 方案二审 PASS 后启动的只读盘点，产出四清单［深引用/单一职责存疑/extends/未登记全局可变状态］，不阻断在途施工；②整改审＝M3 施工收口后按登记账逐项出整改方案、走两审落码。已 PASS 方案不因判据变更而失格，但存量整改方案须另走两审）**：
   - **依赖接口不依赖实现**：模块间只认导出的函数签名与事件契约；消费方不得深引用对方内部路径、不得读写对方内部字段。判定＝审核席核对 import/调用面（不为此新建机检工具，守 2026-11-03「不解析散文」裁定）。
   - **单一职责**：一个模块的全部输出只归属一个问题——移走该问题则全部输出一起失效（共灭）；需「还…还…顺手…」才算完即为屎山信号，须按功能边界拆分。判定＝**审核席读代码的导出面与全部调用方**，逐个回答「移走这个问题，哪些输出一起失效」（审核席在当轮范围内判；用户 2026-11-20 裁定：主控与机检只报候选信号，不作通过或否决结论）；`tools/export-contract.mjs` 的归属快照只作检索索引，不作判据；不以导出个数、句中有无「还」、动词个数为据，不由用户判。
   - **组合优先于继承**：新代码不得新增 `extends`；复用一律函数注入、事件、组合根装配（如 `createRoutes(deps)`）。
   - **状态纪律**：全局/模块级可变状态只允许**代码内 `@state-holder` 登记在案**的持有者（现存豁免名单：`store.js`、`panel-stream.js`；新增未登记即违规）；新逻辑优先纯函数——输入→输出、不碰外部。判定＝审核席对照 `tools/export-contract.mjs` 快照里的状态持有者清单，核对全部读写方；登记与代码不一致即违规。
   **单文件上限 20 KB**（用户 2026-11-10 定，是本条的机检落地，不是外部限制，**与上述四子条并列、不得因四子条增删而弱化**）：`.git/hooks/pre-commit` `LIMIT=20000`，凡 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 超限即拒绝提交。超限只能**按功能边界拆分**；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。钩子原话「Split by feature before committing. Do not compress or generate around this limit.」
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。
功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。审核 PASS 需五项同时成立。
# B12 M4：Y/D `source` 回链解析 + Pixiv 画师 UID 解析

BATCH=B12
SEQ=940,831
MUTATE=artifacts/B12/m4-source-backlink.md

允许写：`artifacts/B12/m4-source-backlink.md`（唯一报告）及本条所需 `src/`、`tests/`；其余目录只读；允许执行测试与校验命令取证，不提交。**不要**动 `artifacts/B12/fill.json`、`rule-table.md`、`debt.md`、`rulings.md`、`review/`。

## 裁决依据

`artifacts/B12/rulings.md` 的 **R-10**（用户 2026-11-30 给的兼容格式表）。表里每一类都要落，逐类有用例。

## 一、Y／D 回链 → PID（`src/server/platform/works/admission.js`）

现只认 `/artworks/<pid>`（含 `/en/`）与 `pximg …/<pid>_pN`。逐类补齐：

1. **语言段作品页**：`/ja/`、`/zh-cn/`、`/zh-tw/` 等任意语言段，不得只列白名单里的 `en`；
2. **旧式作品页**：`member_illust.php?illust_id=<pid>`，`illust_id` 可在任意参数位置，`mode` 等其它参数不影响；
3. **旧图片域名**：`i2.pixiv.net`、`img12.pixiv.net` 等 `i*`／`img*` 数字变体，路径 `/img-original/…`、`/img/<旧目录>/…`；
4. **CDN 带哈希文件名**：`<pid>-<hash>_p<N>.<ext>`；
5. **CDN 缩略图与尺寸变体**：`img-original`／`img-master`／`img-thumb`，`/c/540x540_70/` 前缀，`_master1200`／`_square1200`／`_custom1200` 后缀。

口径：

- 按 **URL 结构**解析（host + pathname + search），查询参数或片段不得干扰 CDN 页号提取；
- 作品页只给 PID，页号保持待定；CDN 的 `_pN` 给页号；缩略图仍按缩略图处理（不得当原图）；
- 假域名（`example.invalid/pixiv.net/artworks/123`）与非 Pixiv host 一律取不到 PID；判定以 host 为准；
- 同一 PID 的多条回链只产生一次归同，不重复建 work。

## 二、Pixiv 画师 UID（`src/server/platform/profile.js`）

1. 本地化主页：`/<lang>/users/<uid>`（`en` 只是一例）；
2. 旧式主页：`member.php?id=<uid>`；
3. 回归：`/users/<uid>`、通用测试形态 `/profile/<platform>/<uid>` 保持；
4. 假域名（`example.invalid/www.pixiv.net/users/18026`）与非 Pixiv host 取不到 UID；
5. 解析只提取身份：成功解析不等于账号健康，不得改任何状态；连接失败／超时／challenge 仍归「暂时无法判断」；
6. `member.php?id=` 取到 UID 后，后续核对走 P 画师接口（不因解析成功直接判 present）。

## 三、验收（必须走真实读取入口）

1. Y 与 D 各用一条真实形态的 `source` 回链，走准入函数（真实 SQLite 事务），验证并入对应 P work；原始 `source` 仍可回查（`origin_url` 保留原串，不被改写）；
2. 每类格式各有单测；两类负例（假域名、非 Pixiv host）各有断言；
3. 画师 UID：`/en/users/<uid>`、`member.php?id=`、`/users/<uid>` 各有用例；假域名负例一条；
4. 页号口径单独断言：作品页 → 页号 NULL；`_p2` CDN → `p2`；缩略图 → 按缩略图处理。

## 四、明确不在本单

「拿 Pixiv PID 主动回 Y 搜 `source:`」不在本单范围（用户原文为条件句）。若要做，另立单并验「带语言段作品页」「带哈希 CDN」两类漏搜（`D:/program files/tools/codex-yande-pixiv/vendor/waterfall/yande_import.py:145`）；本单不得顺手加这条搜索。

## 五、技术出口

1. 逐类红→绿（红态来自被测代码行为，如旧正则不匹配该格式）；
2. 定向 gate：相关单测 + `tests/unit/b12/**` + `tests/integration/b12/**` 0 fail；
3. 全量 `node --test` 一次，末 6 行照录；
4. `CODE_COUNT=0`；四校验器 PASS；`export-contract --seqs 940,831` → `missing=0`；
5. 单文件 ≤20000 B（`admission.js`、`profile.js` 现均较小，仍按功能边界预拆）。

## 六、交付

`artifacts/B12/m4-source-backlink.md`：§1 Y/D 回链逐类（格式／落点／红／绿）；§2 画师 UID 逐类；§3 真实读取入口证据；§4 页号口径与负例；§5 技术出口表；§6 最高要求五条表态；末行 `seq=2/2 gate=<PASS|FAIL>`。
## 七、R-10 补充（同日第二轮实测，与 §一／§二 并列生效）

裁决原文见 `artifacts/B12/rulings.md` 的「R-10 补充」。必补：

**Pixiv 短链（按可信跳转目标取数字身份，只在允许出网并拿到最终 URL 的入口）**

1. `www.pixiv.net/i/<PID>` → PID；`www.pixiv.net/u/<UID>` → UID；`pixiv.me/<用户名>` → 跳转后 UID（用户名可变，不作身份）；
2. `/<语言>/users/<UID>/illustrations` 等画师子页 → UID；
3. 跳转失败、非可信 host（`pixiv.net`／`www.pixiv.net`／`pixiv.me` 之外）→ 未知，不判不存在。

**历史图片文件名**

4. `<PID>_big_pN.jpg` → PID + 页号；
5. 无页号形态 `<PID>.png`／`_m`／`_s`／`_64x64`／`_master1200` → PID，**页号待定**；
6. `<PID>_ugoira0.jpg`／`<PID>_ugoira600x600.zip` → PID；静态页号仍待核，下载不得因此套用动图规则。

**Y／D 站点别名**

7. Y：`/post/view/<YID>`、`/post/show?id=<YID>`、`/post/show/<YID>/<尾段>` → YID；
8. D：`/post/show/<DID>/<标题>` → DID（旧项目只认无标题版）。

**Yande 图片直链（仅当入口允许粘贴图片直链）**

9. `/image/`、`/jpeg/`、`/sample/`、`/post/show?md5=<MD5>`：从可信路径取 MD5 再反查并核对；文件名里的数字只作线索。

**负例与未知保留**

10. `illust/123`、`user/123` 裸路径实测 404，不得当有效形态；
11. `safebooru.donmai.us` 同一 DID 未验证，列待核；
12. 格式未识别／重定向失败／网络异常一律「未知」，不得产出 not-found 或 absent（与 R-07 一致）。

验收：每类各有断言，另加两组负例（假 host、裸简写路径）与一组「未识别格式不得判不存在」。
