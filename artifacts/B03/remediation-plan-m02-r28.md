# M2 整改方案 r28（候选改后全文 + 既有职责两文件）

> 形态：整文件覆盖候选（沿用 r27 形态：一次性交「单一自包含、直接可施工」的合并稿全文，不继续增加 delta）。
> 必要工程验证：在按本文件 §4 全文重建的镜像里跑
> `node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"`，核对 `fail = 0`。
> 这是本地必要工程验证，不是唯一验收条件，也不替代逐条回原件的审核；最终结论由一审 / 二审按程序给出。
> 镜像：`D:/tmp/r28-mirror`（从 `D:/tmp/r27-mirror` 逐字节复制后改码，57 个文件、无新增文件、恰 2 个文件变化）；
> 仓库 `src/`、`tests/` 一个字节未改（§5.3 基线哈希可核）。
> 本版为 **r28 初版**：只提交理解、实现思路、原要求逐字副本、初版产物与真实自测情况，不自行宣布审核结论；
> 等待 Codex 的理解 / 方案审核意见后再展开后续修正。

判据 = 项目最高要求（五项原文照抄，逐条适用）：

1. **功能完整**：本批规则逐条落地且可验证，不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

## 0. 原要求逐字副本（保留原文，不以假设替换）

以下为本次派单「判据 / 任务 / 背景 / SR27-B01 阻断内容 / REQUIRED_CHANGES / 修法要求 / 输入 / 输出」的逐字副本；委派元信息（kind / nonce / 角色 profile）属实现者常驻角色配置，不是产品要求，不在本副本内重述。

```
判据 = 项目最高要求（五项原文照抄）：
1. 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖。
2. 模块化：依赖单向，职责分层，领域可脱离 UI 测试。
3. 禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. 禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. 必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

任务：基于 r27 候选出 r28 修订版，闭合二审阻断 SR27-B01（改动面极小）。

## 背景

- r27 已闭合 SR26-B01（移除画师即清除其改名任务，clearForArtist 唯一权威实现，removal.js:28 事务提交后调用，routes.js 组合根注入）；一审 PASS、二审确认闭合并裁定候选面扩大合理。
- r27 二审 FAIL 唯一阻断：

**SR27-B01（二审原文要点）**：`folder_gone` 已不可达，违反最高要求第 4 项。位置：候选 renamer.js:245。当前产品中目录登记只经 removal.removeArtist 删除，r27 在该同步流程返回前清除对应 pendingRename；事务失败则登记回滚、任务保留。因此：移除成功→重试及排队回调在入口返回 no_pending_rename；移除失败→登记仍存在；仅磁盘目录消失未确认移除→数据库 folder 仍存在。当前调用链不能形成「任务仍待重试、登记已不存在」的状态。保留该分支正是对上层已保证的不变量重复判定，不能因代码原已存在而推迟到 B04。

**REQUIRED_CHANGES（二审原文）**：在既有 retryPendingRename 内删除不可达的 folder_gone 分支，保留失败终态闸门及确认移除时的显式清理。不得通过绕过移除流程、直接删登记来制造其可达性。候选修改后重走一审、二审。

## 修法要求

1. 删除 renamer.js retryPendingRename 内 folder_gone 分支（现 :244–248 五行）。删除后 `repo.getFolder` 若无其他读取方，一并收敛，不留死变量；失败闸门（:242 读 :133 写各一处）与 clearForArtist 显式清理逐字不动。
2. 测试同步收敛：检索全测试套中构造 folder_gone 状态的用例（如绕过移除流程直接删登记再断言 folder_gone 的），逐个说明处置——若该用例构造的是产品不可达状态，改为断言现有真实行为或删除，并在报告登记处置理由；不得为保旧用例新增绕过路径。
3. r27 的两条 SR26-B01 回归用例与全量既有用例不得改动判定语义。
4. 不新建文件；改动面预期：renamer.js 删 5 行上下、测试文件局部收敛，其余四候选文件哈希不变。
5. 每项改法自证不违反第 2—5 项，报告末尾逐条表态。

## 输入

- r27 镜像（已过一审，二审仅此 1 条阻断）：D:/tmp/r27-mirror/（57 文件）。
- r27 方案文档：D:/program files/tools/codeg-YDP/artifacts/B03/remediation-plan-m02-r27.md（121170 B，ef452319…552）。
- 仓库基线只读，不得改动。

## 输出

1. 方案文档 D:/program files/tools/codeg-YDP/artifacts/B03/remediation-plan-m02-r28.md：§3 候选文件字节数+SHA256（未改文件照列）、§4 代码块（与镜像逐字节一致）、修订记录（r27→r28 增量与 folder_gone 测试处置说明）、五项逐条自证。
2. 镜像 D:/tmp/r28-mirror/ 落盘。
3. 全量 node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js" 通过；报告给测试数。
4. 报告：改动面清单（文件:行）、folder_gone 相关用例处置表、五项逐条表态。
```

## 1. 我对原要求的理解与实现思路（首轮）

### 1.1 现场核对（实际读取，不假设继承隐藏记忆）

- 读 `AGENTS.md`（五项原文、权威顺序、协作纪律）、`artifacts/B03/remediation-plan-m02-r27.md`（§0 原要求副本、§3 哈希、§4 全文、§5 实跑、§6 表态）、`D:/tmp/r27-mirror/` 全部 57 文件。
- r27 镜像 6 个候选文件字节数 + SHA256 与 r27 方案 §3.1 / §3.2 **逐行一致**（`naming.js` 4435 / `d1bccc5b…1a71`、`scanner.js` 4442 / `bae42239…3bf0`、`renamer.js` 19242 / `a97d1e93…6234`、`renamer.test.js` 56850 / `170a7c91…c31a`、`removal.js` 1854 / `e3e30542…8212`、`routes.js` 3690 / `8b9d40b5…fc23c`）。
- 仓库基线四文件哈希与 r27 §5.4 逐字一致，只读未改动（§5.3）。
- r27 二审反馈在派单内以「二审原文要点 / REQUIRED_CHANGES 原文」逐字给出；`artifacts/B03/` 下检索 `SR27-B01` **无独立报告文件**（仅 r27 方案文档命中 `folder_gone` 的历史叙述），故本版 feedback 来源如实登记为派单正文，不虚构报告路径。
- r25 / r26 / r27 镜像各 57 文件；`D:/tmp/r28-mirror` 接手前不存在。

### 1.2 理解

- 目标：基于 r27 出 r28，**只**闭合二审唯一阻断 SR27-B01，改动面极小。
- SR27-B01 不是「缺功能」，而是「多了一个不可达分支」：它对上层已保证的不变量（移除成功 → pending 已被 clearForArtist 清空；移除失败 → 登记回滚仍在）重复判定，违反第 4 项「不写不可达分支、不对上层已保证的不变量重复校验」。修法性质是**删除**，不是补功能、不是加兼容层。
- 边界：只删 `retryPendingRename` 内不可达分支；失败终态闸门（`renamer.js:242` 读 / `:133` 写各一处）与 `clearForArtist` 显式清理逐字不动；不得绕过移除流程 / 直接删登记来制造其可达性；不新建文件；其余四候选文件哈希不变；两条 SR26-B01 回归用例与全量既有用例判定语义不变。
- 验证口径：全量 `node --test` 通过 + 树比对（恰 2 文件变化、57 文件、无新增 / 缺失）+ §4 代码块回读逐字节比对 + 仓库基线零改动 + `failed` 写 / 读单点复核。本版不自宣 PASS，由主控按 §5 组织一审 / 二审。

### 1.3 实现思路

1. **代码**：从 r27 镜像逐字节复制出 r28 镜像；在 `renamer.js` 的 `retryPendingRename` 内删除 `if (!folder) { … }` 不可达分支；其余语句（含 `:242` 闸门、`:244` 取登记、`:249`–`:272` 重试主体、`clearForArtist`）逐字不动。
2. **测试**：全测试套实际检索构造 `folder_gone` 状态的用例，逐个登记处置；只收敛一处引用已删除分支的陈旧注释；零断言改动（§2.3 处置表）。
3. **文档 / 镜像**：生成器从模板注入 6 文件字节数 + SHA256 全值、§4 全文代码块、真实测试输出摘录、树比对与基线复核；§4 每个代码块回读与镜像逐字节比对。

### 1.4 待核实项（如实报告，不自行裁定、不以假设替换原文）

- **行号 / 行数口径不一致（关键）**：派单修法要求 1 写「删除 … folder_gone 分支（现 :244–248 五行）」。现场 r27 `renamer.js` 实为：`:244` 是 `const folder = repo.getFolder(job.artistId);`（取登记），`:245`–`:248` 才是 `if (!folder) { … }` 四行不可达分支，而 `:254` 是 `folderRelPath: folder.rel_path`——**仍读取 `:244` 的结果**。若按字面把 `:244` 一并删掉，`retryPendingRename` 会在 `:254` 对 `undefined.rel_path` 抛 TypeError，后台改名重试功能回归（违反第 1 项功能完整），且这不是「删分支」而是「删掉仍被使用的读取」。因此本初版按二审 REQUIRED_CHANGES 原文「删除不可达的 folder_gone 分支」与二审定位「位置：候选 renamer.js:245」，删除 `:245`–`:248` 四行、保留 `:244`：`repo.getFolder` 仍有其他读取方（`renamer.js:208`、`removal.js:22` 及测试多处），本处 `folder` 仍有 `:254` 一个活读取方，不构成死变量，故不符合「若无其他读取方，一并收敛」的前提，符合「不留死变量」。派单「删 5 行上下」为约数（本版实删 4 行 + 测试注释 1 行替换）。此口径差异如实登记，**请 Codex 审核确认**；未确认前不自行改动 `:244`、不改动 `:254`。
  - [选择] 保留 `:244` 的 `const folder = repo.getFolder(job.artistId);`。理由：`:254` 的 `doRename` 需要当前登记路径，该读取真实可达且必要；删除会破坏改名重试。替代方案：把 `folderRelPath` 存进 `pendingRename` 任务对象后删 `:244`——该方案改动任务结构、把同一事实（目录登记路径）在 DB 与任务对象重复表示（违反第 5 项）、扩面到 `renameArtistFolder` 的登记点，故不取。
- **folder_gone 用例数**：派单预期可能存在「绕过移除流程直接删登记再断言 folder_gone」的用例；全测试套实检索结果为 **0 个**（§2.3 证据），故无「改为断言现有真实行为或删除」的对象；测试文件收敛仅 1 行注释文字。**请 Codex 审核确认**。
- 方案不作通过条件；工程选择已标 `[选择]` 并写理由与替代方案；按裁定原文收窄，不写宽一档。

## 2. 修订记录（r27 → r28 增量）

### 2.1 增量清单（r27 已过一审、二审仅 SR27-B01 一条阻断）

| 文件 | r27 字节 / SHA256 | r28 字节 / SHA256 | 改动 |
|---|---|---|---|
| `src/server/library/renamer.js` | 19242 / `a97d1e93…6234` | 19133 / `827ca350…6f68` | 删 `retryPendingRename` 内 `:245`–`:248` 四行不可达 `folder_gone` 分支；`:244`、`:242` 闸门、`:133` 写入、`clearForArtist` 逐字不动 |
| `tests/integration/library/renamer.test.js` | 56850 / `170a7c91…c31a` | 56843 / `d48a7184…5f1a` | `:933` 注释收敛 1 行（去掉对已删除分支的引用）；**零断言、零判定语义改动** |
| 其余四候选文件 | 见 §3 | 见 §3（哈希不变） | 逐字未动 |

改动面 = 2 个既有文件、1 个产品文件净删 4 行、1 个测试文件 1 行注释替换；不新建文件；`naming.js` / `scanner.js` / `removal.js` / `routes.js` 哈希不变（§3、§5.2）。

### 2.2 REQUIRED_CHANGES 逐条落地

1. **在既有 retryPendingRename 内删除不可达的 folder_gone 分支**：删除 `if (!folder) { pendingRename = null; return { retried: false, reason: 'folder_gone' }; }` 四行；`retryPendingRename` 其余语句逐字不动。删除后产品代码中 `folder_gone` 字面量命中 0 处（§5.4）。
2. **保留失败终态闸门**：`if (job.failed) return { retried: false, reason: 'pending_failed' };`（`:242` 读）与 `pendingRename = { ...pendingRename, failed: true, error: err.message };`（`:133` 写）逐字不动，写 / 读仍各一处（§5.4）。
3. **保留确认移除时的显式清理**：`clearForArtist`（`renamer.js` 闭包定义 + 公开面）、`removal.js:28` 的 `renamer.clearForArtist(artistId)`、`routes.js` 组合根注入逐字不动；「任务随移除被清除」仍由这一处权威实现承担。
4. **不得通过绕过移除流程、直接删登记来制造其可达性**：未新增任何绕过路径；`repo.deleteFolder` 仍只在 `removal.js` 的 `cleanups` 内被调用；测试套 0 个此类构造、未为保旧用例补绕过路径（§2.3）。
5. **候选修改后重走一审、二审**：本版只交付初版与实跑证据，不自宣 PASS、不改原要求 / 不改既有测试判定 / 不伪造证据；由主控按工程 §5 组织一审 / 二审。

### 2.3 folder_gone 相关用例处置表

检索范围：`D:/tmp/r28-mirror`（= r27 全量 57 文件）下 `tests/` 全部测试文件与夹具；检索词 `folder_gone`、`repo.deleteFolder`、`DELETE FROM artist_folder`、`db.prepare('DELETE`、`retryPendingRename`、`pending()`、`no_pending_rename`、`pending_failed`、`getFolder`。

| # | 检索对象 / 位置 | 是否构造 folder_gone 状态 | 处置 | 处置理由（如实登记） |
|---|---|---|---|---|
| 1 | 全测试套 `folder_gone` 字面量断言 | 否：0 处断言；r27 全镜像仅 2 处命中——`renamer.js:247` 分支本体与 `renamer.test.js:933` 注释 | 无需改断言 / 删除用例 | 产品不可达状态，测试套从未断言该返回值；无「改为断言现有真实行为」的对象 |
| 2 | 全测试套「绕过移除流程直接删登记」构造（`repo.deleteFolder` / `DELETE FROM artist_folder` / 直接 SQL 删登记） | 否：0 处；`repo.deleteFolder` 仅出现在 `src/server/library/removal.js:13` 的 `cleanups` 内（产品确认移除流程） | 无需处置；不新增绕过路径 | 不存在构造该状态的用例；按 REQUIRED_CHANGES 不得制造其可达性 |
| 3 | `tests/integration/library/renamer.test.js:933` 注释「…位于 folder_gone 之前，」 | 非用例（注释文字） | **收敛 1 行**为「…拦住直接重试，」 | 该注释引用 r28 已删除的分支，留在测试套内会误导；仅注释文字，零断言、零判定语义改动；修订记录在本 §2 与最终报告登记 |
| 4 | r27 两条 SR26-B01 回归用例（`:939` GM-061/seq 570、`:1006` GM-175/seq 581） | 否：走真实移除流程 `services.removal.removeArtist({ confirmed: true })`，断言 `pending:null` 与 `no_pending_rename` | **逐字不动** | 修法要求 3；其断言正是「确认移除后任务随移除被清除」的现有真实行为，删除分支后仍成立（§5.1 两条仍 PASS） |
| 5 | 全量其余既有用例（591 后台重试 / 失败终态闸门 5 例 / 移除域 6 例 / 身份域 / 服务器域 / 纯函数域） | 否 | **逐字不动** | 修法要求 3；无用例构造不可达状态；全量实跑 151/151 PASS（§5.1） |

**结论**：需「改为断言现有真实行为或删除」的用例 **0 个**；未为保旧用例新增绕过路径；测试文件改动仅第 3 行 1 行注释，判定语义零变化。r25 / r26 测试文件全量检索 `folder_gone` 亦为 0 命中，佐证该分支从未有过对应测试。

### 2.4 未改动与不扩面

- 4 个候选文件哈希不变（`naming.js` / `scanner.js` / `removal.js` / `routes.js`，§3）。
- 镜像 57 文件、恰 2 文件变化、无新增 / 缺失文件（§5.2）。
- `failed` 状态写入 / 读取仍各一处（§5.4）；`clearForArtist` 仍是「按画师清除改名任务」唯一权威实现；`cleanups` 仍 2 项、`cleanupCount()` 仍 2。
- r19 至 r27 全部闭合项一律不回退：SR26-B01（移除收尾）、SR25-B01（失败终态统一闸门）、`UndoFailure` 三入口上抛、`runBackgroundRetry` 唯一后台实现、`mergeArtistFolders` 全文、既有全部测试（§5.1 / §5.5）。
- 仓库 `src/`、`tests/` 一个字节未改（§5.3）。

## 3. 候选文件清单（字节数 + SHA256 全值）

逐字节读自 `D:/tmp/r28-mirror`（LF、无 BOM）；未改动文件照列 r27 原值以便逐字核对。

| 文件 | 字节 | SHA256 | 状态 |
|---|---|---|---|
| `src/server/library/naming.js` | 4435 | `d1bccc5b76194da2a653c1834557528ee605df4616f0dfa0667ce20478131a71` | 未改（哈希同 r27） |
| `src/server/library/scanner.js` | 4442 | `bae42239faced66be48e3239eb81e73b239d3bfc2ea54565361c5344b7bc13f0` | 未改（哈希同 r27） |
| `src/server/library/renamer.js` | 19133 | `827ca350b8bc10e41ac0a8b9403f32c9cc803cc30d9307b1a22fbbdd291f6f68` | 已改（删 4 行不可达分支） |
| `tests/integration/library/renamer.test.js` | 56843 | `d48a7184bf58e31c5672fad56d31a25d0f8d51e46593bf3c22e81da9710e5f1a` | 已改（注释收敛 1 行） |
| `src/server/library/removal.js` | 1854 | `e3e30542f1e79f7d494e9b49cc7d84d98e5ad0b2c068f9dd9c98ac0018648212` | 未改（哈希同 r27） |
| `src/server/library/routes.js` | 3690 | `8b9d40b523dc0f058802ba8a5f5b82d8c759baee407ef80dac47ffb2aaafc23c` | 未改（哈希同 r27） |

> 未改动四文件哈希与 r27 §3.1 / §3.2 完全相同：`d1bccc5b…1a71` / `bae42239…3bf0` / `e3e30542…8212` / `8b9d40b5…fc23c`。改动仅 `renamer.js`（19242 → 19133）与 `renamer.test.js`（56850 → 56843）。

## 4. 文件改后全文

> 下列每个代码块内容 = `D:/tmp/r28-mirror/` 对应文件的完整字节（LF、无 BOM）；围栏本身不属于文件。生成器已把代码块回读与镜像逐字节比对，全部一致（§5.2）。

### 4.1 src/server/library/naming.js

````js
// 本地命名纯函数（方案 §2.5 / §11「改本地目录名/图片名规则只动 naming.js」）。
// 落地依据（seq 566/592/565/593）：
//   - 592：界面显示来源原名，本地目录名做非法字符替换，替换表可核、映射可追溯。
//   - 566：文件名含旧名/旧别名→标准名；无画师名→追加；旋转记录随改名同步。
//   - 565/593：冲突命名保留原始编号、页码与格式；不覆盖、不丢图。
// 真实数据约定（用户 2026-11-04 授权的 D:\1an 只读样本）：
//   目录名＝画师名；图片名＝「<作品编号>[ p<页码>] <画师名>.<格式>」；
//   旋转记录＝同名「.rot」边车文件；「_name_history.md」等非图片文件不参与。
// [选择] notes[3](6)：非法字符取最小可用替换集，不自行扩充完整替换表。

// Windows 目录/文件名非法字符的最小替换集；键唯一出处，映射可核。
export const ILLEGAL_CHAR_MAP = Object.freeze({
  '<': '_', '>': '_', ':': '_', '"': '_', '/': '_',
  '|': '_', '?': '_', '*': '_', '\\': '_',
});

const IMAGE_NAME = /^([A-Za-z]?_?\d+)(?: p(\d+))?(?: (.+))?\.([A-Za-z0-9]+)$/;
const IMAGE_EXT = /\.(?:jpe?g|png|gif|webp|bmp)$/i;

// 图片文件识别的唯一出处：用于把「看起来是图片但无法可靠归属」的文件（573）
// 与元数据文件（如 _name_history.md）区分开。
export function isImageFileName(name) {
  return IMAGE_EXT.test(name);
}

// 592：来源原名 → 本地目录名。返回替换明细，使「原名与本地名映射」可追溯；
// 调用方展示时取 sourceName，文件系统取 localName，二者不混用。
export function toFolderName(sourceName) {
  const name = String(sourceName);
  const replacements = [];
  let localName = '';
  for (let i = 0; i < name.length; i += 1) {
    const ch = name[i];
    const mapped = ILLEGAL_CHAR_MAP[ch];
    if (mapped === undefined) {
      localName += ch;
    } else {
      replacements.push({ from: ch, to: mapped, at: i });
      localName += mapped;
    }
  }
  return { sourceName: name, localName, replacements };
}

export function isRotationSidecar(fileName) {
  return fileName.endsWith('.rot');
}

export function rotationSidecarOf(fileName) {
  return `${fileName}.rot`;
}

// 解析图片名；无法可靠解析返回 null（573 归属不确定分支）。
// 旋转记录边车不是图片，返回 null，由调用方按「随图片改名」单独处理。
export function parseImageName(fileName) {
  if (isRotationSidecar(fileName)) return null;
  const m = IMAGE_NAME.exec(fileName);
  if (!m) return null;
  const [, work, page, artist, ext] = m;
  return {
    work,
    page: page === undefined ? null : Number(page),
    artist: artist ?? null,
    ext,
    stem: fileName.slice(0, -(ext.length + 1)),
  };
}

// 同名冲突时以「原名 + -N」构造唯一名（N 递增），不覆盖既有文件。
// 编号、页码、格式都在原名里，因而一并保留。
export function dedupeName(name, taken) {
  if (!taken.has(name)) return name;
  const dot = name.lastIndexOf('.');
  const stem = dot > 0 ? name.slice(0, dot) : name;
  const ext = dot > 0 ? name.slice(dot) : '';
  let n = 1;
  while (taken.has(`${stem}-${n}${ext}`)) n += 1;
  return `${stem}-${n}${ext}`;
}

// 566：文件名中的画师名替换/追加。返回新文件名；返回 null 表示「其他文件不动」。
// standardName 为来源标准名；本地文件名取其合法本地名（与 592 同一映射）。
export function replaceArtistName(fileName, { oldNames = [], standardName }) {
  const parsed = parseImageName(fileName);
  if (!parsed) return null;
  const { localName } = toFolderName(standardName);
  const olds = new Set(oldNames.map((n) => String(n)));
  olds.add(String(standardName));
  if (parsed.artist === null) {
    return `${parsed.stem} ${localName}.${parsed.ext}`;
  }
  if (!olds.has(parsed.artist)) {
    return null;
  }
  if (parsed.artist === localName) return null;
  const head = `${parsed.work}${parsed.page !== null ? ` p${parsed.page}` : ''}`;
  return `${head} ${localName}.${parsed.ext}`;
}

// 记录内相对路径的唯一拼接处：空段表示「画师目录顶层」，不产生双斜杠。
// 只拼接、不做规范化——盘上名字原样写入记录，两者始终对应。
export function rel(...parts) {
  return parts.filter((part) => part !== '').join('/');
}
````

### 4.2 src/server/library/scanner.js

````js
// 文件夹级同步、启动/手动扫描、路径不可用冻结（方案 §2.5；seq 571/572/573/574/575/577）。
// notes[4]：本地扫描与核查时机 = 574/575/585/586；本文件只做「扫描时」的文件夹级与文件级同步，
// 不注册任何文件系统监听（575(2)），不在浏览/卡片渲染路径发起检查（585(2)）。
// §3.3：新画师文件夹建档只经 identity/repository.js#ensureArtistFromFolder；
//        文件夹缺席后的清除只经 library/removal.js（唯一删除入口）。
import fs from 'node:fs';
import path from 'node:path';
import { parseImageName, isRotationSidecar, isImageFileName, rel } from './naming.js';

// 目录枚举的唯一出处：图库根下的画师目录与画师目录下的一层子目录都走这里。
export function listSubdirs(fsOps, dir) {
  return fsOps
    .readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();
}

function listFileNames(fsOps, dir) {
  return fsOps
    .readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => e.name)
    .sort();
}

export function createScanner({ repo, identityRepo, pathConfig, removal, fsOps = fs }) {
  // 一个目录内的文件级同步；relDir 为该目录在记录中的相对路径。
  function scanDir(dir, relDir, artistId, result) {
    for (const name of listFileNames(fsOps, dir)) {
      if (isRotationSidecar(name)) continue;
      const relPath = rel(relDir, name);
      const parsed = parseImageName(name);
      // 573：无法可靠归属的图片 → 不记录、不移动、不改名、不入瀑布流，只进人工核对清单。
      // 非图片元数据文件（如 _name_history.md）不列入。
      if (parsed === null) {
        if (isImageFileName(name)) result.unattributed.push(relPath);
        continue;
      }
      // 572：可靠匹配 = 文件名中的画师名与目录名（＝画师名＝真值）一致。
      // 子目录是按名分组的容器，不是画师身份，故子目录内文件仍与画师目录名比对。
      if (parsed.artist === null || parsed.artist !== relDir.split('/')[0]) {
        result.unattributed.push(relPath);
        continue;
      }
      const existing = repo.getFile(artistId, relPath);
      repo.upsertFile({
        artistId,
        relPath,
        present: existing ? existing.present : 1,
        owned: 1,
      });
      result.updated.push(relPath);
    }
  }

  function scanFolderFiles(root, folder, result) {
    const topDir = path.join(root, folder.rel_path);
    const artistId = folder.artist_id;
    scanDir(topDir, folder.rel_path, artistId, result);
    // D019:36：一层子目录本身不产生图库记录、不是展示单位；只有其内文件入库。
    for (const sub of listSubdirs(fsOps, topDir)) {
      scanDir(path.join(topDir, sub), rel(folder.rel_path, sub), artistId, result);
    }
  }

  function scan() {
    const status = pathConfig.status();
    // 577：库路径不可访问 → 冻结同步，不触发批量删除，不报「画师已删除」。
    if (!status.pathAvailable) {
      return {
        reason: 'path_unavailable', frozen: true,
        added: [], removedFolders: [], unattributed: [], updated: [],
      };
    }
    const root = status.root;
    const folderNames = listSubdirs(fsOps, root);
    const onDisk = new Set(folderNames);
    const result = {
      reason: 'ok', frozen: false,
      added: [], removedFolders: [], unattributed: [], updated: [],
    };
    for (const name of folderNames) {
      let folder = repo.findFolderByRelPath(name);
      if (!folder) {
        // 571：新文件夹 → 收录、初始勾选、身份未确认保持待识别不抓取。
        const artistId = identityRepo.ensureArtistFromFolder(name);
        repo.upsertFolder({ artistId, relPath: name });
        folder = { artist_id: artistId, rel_path: name };
        result.added.push(name);
      }
      scanFolderFiles(root, folder, result);
    }
    // 574/570/583：文件夹级移除在本次扫描确认盘上缺席后同步清除（确认＝盘上核实缺席）。
    for (const folder of repo.listFolders()) {
      if (!onDisk.has(folder.rel_path)) {
        removal.removeArtist({ artistId: folder.artist_id, confirmed: true });
        result.removedFolders.push(folder.rel_path);
      }
    }
    return result;
  }

  return { scan };
}
````

### 4.3 src/server/library/renamer.js

````js
// 改名、合并、失败分支（方案 §2.5；seq 565/567/589/590/591/593）。
// notes[4]：本地改名（目录名＋图片名＋路径同步）在 565/566/567/589/590/591/592/593 共用一个实现点。
// 标准名由调用方传入（身份域标准名的唯一权威实现是 identity/names.js，本域不改写身份表）。
import fs from 'node:fs';
import path from 'node:path';
import { badRequest } from '../errors.js';
import { listSubdirs } from './scanner.js';
import {
  toFolderName, parseImageName, replaceArtistName, dedupeName,
  isRotationSidecar, rotationSidecarOf, rel,
} from './naming.js';

// [选择] notes[3](5)：改名失败重试取内置有界重试，不暴露为用户可配。
const MAX_RENAME_RETRIES = 3;

// 一层子目录的分组枚举：'' 表示画师目录顶层。D019:36 子目录只作容器，不单独成组记录。
function groupsOf(fsOps, dir) {
  return ['', ...listSubdirs(fsOps, dir)];
}

function groupDir(dir, group) {
  return group === '' ? dir : path.join(dir, group);
}

function fileNamesIn(fsOps, dir) {
  return new Set(
    fsOps.readdirSync(dir, { withFileTypes: true }).filter((e) => e.isFile()).map((e) => e.name),
  );
}

function removeIfEmpty(fsOps, dir) {
  if (fsOps.readdirSync(dir).length === 0) fsOps.rmdirSync(dir);
}

// 回退失败的单一权威信号：undoMoves 内任一步失败统一包成此类型，携带首个错误；
// 改名 / 合并的失败收敛处只认这一个类型，识别到即原样上抛，不做清理、不返回伪报结果。
class UndoFailure extends Error {
  constructor(cause) {
    super(`undo_failed: ${cause.message}`);
    this.name = 'UndoFailure';
    this.cause = cause;
  }
}

// 改名 / 合并流程唯一的回退实现：把 moves 的前 count 项按逆序搬回原位，并重建 dirs 中的来源目录。
// 两类触发点共用同一份 moves 与同一套语义：
//   - moveAll 移动中断：count 为已完成前缀，dirs 为空（来源目录此时尚未删除）；
//   - moveAll 完成后的失败（改名 / 合并皆然）：count 为全部，dirs 为搬移前枚举到的来源目录
//     集合（含空子目录；改名为旧目录各组、合并为各来源各组）。
// dirs 先以 recursive mkdir 重建（空目录也回到原位），逐文件搬回时其父目录必已存在。
// 任一步失败即统一抛 UndoFailure（携带首个错误），不吞掉后谎报「已回退」。
function undoMoves(fsOps, moves, count, dirs = []) {
  try {
    for (const dir of dirs) fsOps.mkdirSync(dir, { recursive: true });
    for (let i = count - 1; i >= 0; i -= 1) {
      fsOps.renameSync(moves[i].to, moves[i].from);
    }
  } catch (cause) {
    throw new UndoFailure(cause);
  }
}

// 逐文件移动 + 失败即回退已移动项（565(4) [选择](10)）。
// 任一时刻每张图片都在盘上且内容逐字节一致。
function moveAll(fsOps, moves) {
  let done = 0;
  try {
    for (const m of moves) {
      fsOps.renameSync(m.from, m.to);
      done += 1;
    }
  } catch (err) {
    undoMoves(fsOps, moves, done);
    throw err;
  }
}

// 目录内改名计划：图片按 566 替换/追加画师名，其他文件保持原名（566(4)）；
// .rot 旋转记录随主文件同步改名（566(3)）；同名冲突按 565/593 [选择](10) 去重。
// 只处理文件：一层子目录由调用方按组逐文件规划（D019:42）。
function filePlan(fsOps, dir, { standardName, oldNames, taken }) {
  const entries = fsOps.readdirSync(dir, { withFileTypes: true });
  const present = new Set(entries.map((e) => e.name));
  const plan = [];
  for (const e of entries) {
    if (!e.isFile()) continue;
    if (isRotationSidecar(e.name)) continue;
    const parsed = parseImageName(e.name);
    let to = parsed ? replaceArtistName(e.name, { oldNames, standardName }) : null;
    if (to === null) to = e.name;
    // 565/593 [选择](10)：同名冲突以原始编号＋页码＋格式构造唯一名（新名去重），
    // 保留画师名替换结果，不覆盖既有文件。
    if (taken.has(to)) to = dedupeName(to, taken);
    taken.add(to);
    plan.push({ from: e.name, to });
    if (present.has(rotationSidecarOf(e.name))) {
      const sidecarTo = dedupeName(rotationSidecarOf(to), taken);
      taken.add(sidecarTo);
      plan.push({ from: rotationSidecarOf(e.name), to: sidecarTo });
    }
  }
  return plan;
}

// doRename 专用：源目录各组各自规划；新目标目录为空，占用名从空集起，按组独立。
function planSource(fsOps, srcDir, { standardName, oldNames }) {
  const out = [];
  for (const group of groupsOf(fsOps, srcDir)) {
    const fromDir = groupDir(srcDir, group);
    const taken = new Set();
    for (const p of filePlan(fsOps, fromDir, { standardName, oldNames, taken })) {
      out.push({ group, ...p });
    }
  }
  return out;
}

export function createRenamer({ repo, pathConfig, fsOps = fs, schedule = (fn) => setTimeout(fn, 0) }) {
  let pendingRename = null;

  function root() {
    return pathConfig.root();
  }

  // 后台重试的异常接收边界：定时器责任层承接 retryPendingRename 逃逸的异常（UndoFailure 等），
  // 收敛为可观察的失败终态——错误写入 pending 可见、不再排队重试、任务仍留在 pending 不丢；
  // 不伪报成功、不重新吞成 continueOnOldDir:true 普通重试结果；默认调度（setTimeout）下进程存活。
  // 前台调用（renameArtistFolder / retryPendingRename 直接调用）语义不变，异常仍上抛给调用方。
  function runBackgroundRetry() {
    try {
      return retryPendingRename();
    } catch (err) {
      pendingRename = { ...pendingRename, failed: true, error: err.message };
    }
  }

  // 567 [选择](11) / 589 / 593：先建新名再切换，失败保留原名。
  function doRename({ artistId, folderRelPath, newFolderName, standardName, oldNames }) {
    const oldDir = path.join(root(), folderRelPath);
    const newDir = path.join(root(), newFolderName);
    if (newDir === oldDir) return { renamed: false, files: [], from: folderRelPath, to: newFolderName };
    if (fsOps.existsSync(newDir)) throw new Error('target_folder_exists');
    // 失败收复共用的状态：moves / oldDirs / moveCompleted 在 try 内填充，catch 按同一份状态收复。
    const moves = [];
    let oldDirs = [];
    let moveCompleted = false;
    // 目标目录是否由本次调用自建：只有自建且为空，收复时才允许删除；非自建 / 非空一律保留。
    let createdNewDir = false;
    try {
      // 目标目录创建及其后的枚举纳入本次收复范围：mkdirSync 之后任一失败（含一次性枚举故障）
      // 都进同一 catch，走既有失败语义，不为枚举失败另建第二套回退。
      fsOps.mkdirSync(newDir);
      createdNewDir = true;
      const groups = groupsOf(fsOps, oldDir);
      // 改名失败回退时按此重建旧目录（含一层空子目录），与合并回退的 sourceDirs 同一口径。
      oldDirs = groups.map((g) => groupDir(oldDir, g));
      // 每组在目标侧先建同名目录：空子目录随改名一并保留（D019:42 同一结构口径）。
      for (const group of groups) {
        const toDir = groupDir(newDir, group);
        if (group !== '') fsOps.mkdirSync(toDir);
      }
      for (const p of planSource(fsOps, oldDir, { standardName, oldNames })) {
        moves.push({
          from: path.join(groupDir(oldDir, p.group), p.from),
          to: path.join(groupDir(newDir, p.group), p.to),
          oldRel: rel(folderRelPath, p.group, p.from),
          newRel: rel(newFolderName, p.group, p.to),
        });
      }
      moveAll(fsOps, moves);
      moveCompleted = true;
      // 旧目录各组此时已空；先删子目录再删顶层，完成「切换」。
      for (const group of groups) {
        if (group !== '') removeIfEmpty(fsOps, groupDir(oldDir, group));
      }
      fsOps.rmdirSync(oldDir);
      // 593(3)：记录中的路径同步更新。
      repo.transaction(() => {
        repo.setFolderRelPath(artistId, newFolderName);
        for (const m of moves) {
          const f = repo.getFile(artistId, m.oldRel);
          if (f) repo.setFileRelPath(f.id, m.newRel);
        }
      });
      return { renamed: true, files: moves.length, from: folderRelPath, to: newFolderName };
    } catch (err) {
      // 与合并路径同契约：回退失败（UndoFailure）原样上抛，不清理、不收敛为普通重试结果。
      if (err instanceof UndoFailure) throw err;
      // 搬移完成后的失败（删旧目录 / repo.transaction）：按 moves 逆序把文件搬回旧目录、
      // 重建旧目录（含一层空子目录），文件系统回到改名前的「仍是原名」状态后，
      // continueOnOldDir:true 的承诺才成立；回退自身失败抛 UndoFailure 原样上抛（不清理、不返回）。
      if (moveCompleted) undoMoves(fsOps, moves, moves.length, oldDirs);
      if (createdNewDir && fsOps.existsSync(newDir)) {
        // 失败收敛为「仍是原名」：仅清掉本次自建且已空的目标目录（非空 / 非自建一律保留）。
        for (const group of listSubdirs(fsOps, newDir)) {
          try { removeIfEmpty(fsOps, groupDir(newDir, group)); } catch { /* 非空则保留 */ }
        }
        try { fsOps.rmdirSync(newDir); } catch { /* 非空则保留，由重试/人工处理 */ }
      }
      throw err;
    }
  }

  // 590/591：改名期间暂停保存，成功后自动恢复；失败继续旧目录并后台有界重试。
  function renameArtistFolder({ artistId, standardName, oldNames = [] }) {
    if (!Number.isInteger(artistId) || artistId <= 0) throw badRequest('invalid_artist_id');
    if (typeof standardName !== 'string' || standardName === '') throw badRequest('standard_name_required');
    const folder = repo.getFolder(artistId);
    if (!folder) throw badRequest('artist_folder_not_found');
    const { localName: newFolderName } = toFolderName(standardName);
    const { gate } = pathConfig;
    gate.pause('rename');
    try {
      const result = doRename({
        artistId,
        folderRelPath: folder.rel_path,
        newFolderName,
        standardName,
        oldNames,
      });
      pendingRename = null;
      return { ok: true, ...result };
    } catch (err) {
      // 与合并路径同契约：回退失败信号原样上抛，不收成 continueOnOldDir:true 的普通重试结果。
      if (err instanceof UndoFailure) throw err;
      // 591：改名失败 → 继续用旧目录，登记待重试；不中断后续操作。
      pendingRename = { artistId, standardName, oldNames, attempts: 0 };
      schedule(() => runBackgroundRetry());
      return { ok: false, continueOnOldDir: true, pending: true, error: err.message };
    } finally {
      gate.resume('rename');
    }
  }

  // 591(2)(3)：后台有界重试；成功后切到新目录，已下载文件按 593 迁移/改名。
  function retryPendingRename() {
    if (!pendingRename) return { retried: false, reason: 'no_pending_rename' };
    const job = pendingRename;
    // 失败终态是重试职责的统一闸门：后台回调（runBackgroundRetry）与直接重试都经此入口，
    // 见到失败终态即不执行、不排队、不清空，返回值如实反映「任务处于失败终态」，
    // 不返回 continueOnOldDir:true 的普通重试结果；失败任务与 error 原因保留，不因后续回调清空。
    if (job.failed) return { retried: false, reason: 'pending_failed' };
    job.attempts += 1;
    const folder = repo.getFolder(job.artistId);
    const { localName: newFolderName } = toFolderName(job.standardName);
    pathConfig.gate.pause('rename');
    try {
      const result = doRename({
        artistId: job.artistId,
        folderRelPath: folder.rel_path,
        newFolderName,
        standardName: job.standardName,
        oldNames: job.oldNames,
      });
      pendingRename = null;
      return { ok: true, attempts: job.attempts, ...result };
    } catch (err) {
      // 与合并路径同契约：回退失败信号原样上抛，不收成 continueOnOldDir:true 的普通重试结果。
      if (err instanceof UndoFailure) throw err;
      if (job.attempts >= MAX_RENAME_RETRIES) {
        pendingRename = null;
        return { ok: false, exhausted: true, attempts: job.attempts, continueOnOldDir: true, error: err.message };
      }
      schedule(() => runBackgroundRetry());
      return { ok: false, attempts: job.attempts, continueOnOldDir: true, error: err.message };
    } finally {
      pathConfig.gate.resume('rename');
    }
  }

  // 565：同一画师多文件夹合并；按目标组维护内存占用名集合，全来源规划完再统一移动。
  // D019:42：来源存在的一层子目录（含空目录）在目标侧保留结构；组内文件一律走标准名替换
  //   与唯一名去重（565/GM-006、D019:33），不保留内部旧画师名。
  // D019:43：同名文件保留两份；规划期占用对后续来源可见，不得覆盖。
  function mergeArtistFolders({ artistId, sourceFolders, standardName, oldNames = [] }) {
    if (!Number.isInteger(artistId) || artistId <= 0) throw badRequest('invalid_artist_id');
    if (!Array.isArray(sourceFolders) || sourceFolders.length < 2) throw badRequest('source_folders_required');
    const { localName: targetName } = toFolderName(standardName);
    const targetDir = path.join(root(), targetName);
    const isTargetSource = sourceFolders.includes(targetName);
    if (fsOps.existsSync(targetDir) && !fsOps.statSync(targetDir).isDirectory()) {
      throw new Error('target_is_not_directory');
    }
    const createdTarget = !fsOps.existsSync(targetDir);
    if (createdTarget) fsOps.mkdirSync(targetDir);
    const allMoves = [];
    const relUpdates = [];
    const createdGroups = [];
    // 合并前枚举到的来源目录（含无文件的空子目录）：完成后失败时按此重建，回到合并前状态。
    const sourceDirs = [];
    let moveCompleted = false;
    // 目标本身即在来源中时不被移动，其文件（含子目录内）不改名、不与自己冲突。
    const merged = sourceFolders.filter((folder) => folder !== targetName);
    try {
      // 目标组的占用名集合：初始为磁盘已有名，filePlan 每次产出即写入同一集合；
      // 所有来源共用它，后续来源能看到先前来源尚未落盘的规划名，覆盖不可能发生。
      const takenByGroup = new Map();
      const takenFor = (group) => {
        if (!takenByGroup.has(group)) {
          const dstGroup = groupDir(targetDir, group);
          takenByGroup.set(group, fsOps.existsSync(dstGroup) ? fileNamesIn(fsOps, dstGroup) : new Set());
        }
        return takenByGroup.get(group);
      };
      // 来源存在、目标侧尚不存在的子目录：规划完统一建，空目录也随结构保留（D019:42）。
      const groupsToCreate = new Set();
      for (const folder of merged) {
        const srcDir = path.join(root(), folder);
        for (const group of groupsOf(fsOps, srcDir)) {
          const srcGroup = groupDir(srcDir, group);
          sourceDirs.push(srcGroup);
          const dstGroup = groupDir(targetDir, group);
          if (group !== '') {
            if (fsOps.existsSync(dstGroup)) {
              if (!fsOps.statSync(dstGroup).isDirectory()) throw new Error('target_group_is_not_directory');
            } else {
              groupsToCreate.add(group);
            }
          }
          for (const p of filePlan(fsOps, srcGroup, { standardName, oldNames, taken: takenFor(group) })) {
            allMoves.push({ from: path.join(srcGroup, p.from), to: path.join(dstGroup, p.to) });
            relUpdates.push({ oldRel: rel(folder, group, p.from), newRel: rel(targetName, group, p.to) });
          }
        }
      }
      for (const group of groupsToCreate) {
        fsOps.mkdirSync(groupDir(targetDir, group));
        createdGroups.push(group);
      }
      moveAll(fsOps, allMoves);
      moveCompleted = true;
      // 源目录各组此时已空；先删空子目录，再删顶层目录。
      for (const folder of merged) {
        const srcDir = path.join(root(), folder);
        for (const sub of listSubdirs(fsOps, srcDir)) removeIfEmpty(fsOps, groupDir(srcDir, sub));
        removeIfEmpty(fsOps, srcDir);
      }
      repo.transaction(() => {
        repo.setFolderRelPath(artistId, targetName);
        for (const u of relUpdates) {
          const f = repo.getFile(artistId, u.oldRel);
          if (f) repo.setFileRelPath(f.id, u.newRel);
        }
      });
      return { ok: true, moved: relUpdates.length, target: targetName, isTargetSource, conflicts: [] };
    } catch (err) {
      // moveAll 内部回退失败：undoMoves 抛 UndoFailure，此处识别后原样上抛，不做
      // createdGroups / createdTarget 清理、不返回 moved:0；与外层回退失败路径同语义、同一信号。
      if (err instanceof UndoFailure) throw err;
      // moveAll 之后的失败（删源目录 / repo.transaction）：按 allMoves 逆序把文件搬回原位、
      // 重建被删的源目录（含空子目录），文件系统回到合并前状态。回退自身失败抛 UndoFailure 原样上抛，
      // 不会走到下方 return 报 moved:0。moveAll 内部失败已由其自身回退，moveCompleted 为 false。
      if (moveCompleted) undoMoves(fsOps, allMoves, allMoves.length, sourceDirs);
      // createdGroups / createdTarget 两处清理不再各自用空 catch 吞错：清理异常捕获后进同一权威错误通道，
      // 首个清理失败成为返回 error；undoMoves 自身失败已在上方原样上抛（优先于清理、不会伪报 moved:0）；
      // 收复全程无异常时 error 仍为触发失败的 err，回退成功路径行为不变。
      let firstFailure = null;
      const cleanup = (fn) => {
        try { fn(); } catch (e) { if (!firstFailure) firstFailure = e; }
      };
      for (const group of createdGroups) {
        cleanup(() => removeIfEmpty(fsOps, groupDir(targetDir, group)));
      }
      if (createdTarget && fsOps.existsSync(targetDir) && fsOps.readdirSync(targetDir).length === 0) {
        cleanup(() => fsOps.rmdirSync(targetDir));
      }
      return { ok: false, moved: 0, error: (firstFailure ?? err).message };
    }
  }

  // 570/581：移除收尾按画师清除其关联改名任务（含失败终态）；其他画师的任务不受影响。
  // 对象已确认移除后任务无承载，故此处不读 failed、不触碰失败闸门——失败终态的写入与读取
  // 仍各只有一处（runBackgroundRetry 写、retryPendingRename 入口读）。
  function clearForArtist(artistId) {
    if (pendingRename && pendingRename.artistId === artistId) pendingRename = null;
  }

  return {
    renameArtistFolder,
    retryPendingRename,
    mergeArtistFolders,
    clearForArtist,
    pending: () => (pendingRename ? { ...pendingRename } : null),
  };
}
````

### 4.4 tests/integration/library/renamer.test.js

````js
// 改名 / 合并 / 失败分支集成用例：临时图库目录上的真实文件 I/O。
// 夹具先经真实 API（scanner.scan）建立画师与登记，再调用 renamer 域用例函数。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { libraryFixture, makeFolder, listTree, manualScheduler } from './_fixture.js';

const A = Buffer.from([1, 2, 3, 4, 5]);
const B = Buffer.from([6, 7, 8, 9, 10]);
const C = Buffer.from([11, 12, 13, 14, 15]);

function hashSet(root) {
  return listTree(root).map((f) => f.hash).sort();
}

test('565 同一画师多文件夹可安全合并，保留不同图片及原始编号/页码/格式，失败注入不丢图', (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  makeFolder(libraryRoot, '旧名', {
    '144510338 p0 旧名.jpg': A,
    '150385156 p0 旧名.jpg': B,
    '150385156 p0 旧名.jpg.rot': '90',
    '_name_history.md': '# 历史',
  });
  services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  // 同一画师的第二个文件夹（历史遗留/旧别名目录）：含不同图片 + 一个同名副本。
  makeFolder(libraryRoot, '旧名_副本', {
    '160000000 p1 旧名_副本.png': C,
    '144510338 p0 旧名.jpg': A,
  });
  const sourceHashes = [
    ...hashSet(path.join(libraryRoot, '旧名')),
    ...hashSet(path.join(libraryRoot, '旧名_副本')),
  ].sort();

  const r = services.renamer.mergeArtistFolders({
    artistId,
    sourceFolders: ['旧名', '旧名_副本'],
    standardName: '标准名',
    oldNames: ['旧名', '旧名_副本'],
  });
  assert.equal(r.ok, true);
  const target = path.join(libraryRoot, '标准名');
  assert.equal(fs.existsSync(target), true);
  assert.equal(fs.existsSync(path.join(libraryRoot, '旧名')), false);
  assert.equal(fs.existsSync(path.join(libraryRoot, '旧名_副本')), false);
  // (1)(2) 合并前后不同图片一张不少、逐字节一致
  assert.deepEqual(hashSet(target), sourceHashes);
  const names = listTree(target).map((f) => f.rel.split('/').pop());
  // (3) 文件夹名与图片名中的画师名同步改为标准名，编号/页码/格式保留
  assert.ok(names.includes('144510338 p0 标准名.jpg'));
  assert.ok(names.includes('160000000 p1 标准名.png'));
  assert.ok(names.includes('150385156 p0 标准名.jpg.rot'));
  // 同名冲突不覆盖：两个 144510338 p0 各有唯一名
  assert.equal(names.filter((n) => n.startsWith('144510338 p0')).length, 2);
  // (4) 其他文件字节不变
  assert.equal(fs.readFileSync(path.join(target, '_name_history.md'), 'utf8'), '# 历史');
});

test('565 合并失败或中断时图片不丢失、不损坏（失败注入，回退已移动项）', (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  makeFolder(libraryRoot, '旧名', {
    '144510338 p0 旧名.jpg': A,
    '150385156 p0 旧名.jpg': B,
  });
  services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  makeFolder(libraryRoot, '旧名_副本', { '160000000 p1 旧名_副本.png': C });
  const before = [
    ...hashSet(path.join(libraryRoot, '旧名')),
    ...hashSet(path.join(libraryRoot, '旧名_副本')),
  ].sort();
  // 失败注入：目标目录内预先占用一个目标文件名为目录，renameSync 抛错。
  fs.mkdirSync(path.join(libraryRoot, '标准名'), { recursive: true });
  fs.mkdirSync(path.join(libraryRoot, '标准名', '144510338 p0 标准名.jpg'));

  const r = services.renamer.mergeArtistFolders({
    artistId,
    sourceFolders: ['旧名', '旧名_副本'],
    standardName: '标准名',
    oldNames: ['旧名', '旧名_副本'],
  });
  assert.equal(r.ok, false);
  // 任一时刻每张在案图片均可取得且内容逐字节一致
  const after = [
    ...hashSet(path.join(libraryRoot, '旧名')),
    ...hashSet(path.join(libraryRoot, '旧名_副本')),
  ].sort();
  assert.deepEqual(after, before);
});

test('567 自动标准名与既有文件夹名不同时执行安全重命名，允许覆盖人工命名', (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  makeFolder(libraryRoot, '人工命名', {
    '144510338 p0 人工命名.jpg': A,
    '150385156 p0 人工命名.jpg': B,
  });
  services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  const before = hashSet(path.join(libraryRoot, '人工命名'));
  // (1) 覆盖人工命名，执行重命名
  const r = services.renamer.renameArtistFolder({
    artistId,
    standardName: '标准名',
    oldNames: ['人工命名'],
  });
  assert.equal(r.ok, true);
  assert.equal(r.renamed, true);
  // (2) 不会同时存在新旧两个都可用而内容不完整的目录
  assert.equal(fs.existsSync(path.join(libraryRoot, '人工命名')), false);
  assert.equal(fs.existsSync(path.join(libraryRoot, '标准名')), true);
  assert.deepEqual(hashSet(path.join(libraryRoot, '标准名')), before);
  // (3) 下载路径与记录同步
  assert.equal(services.repo.getFolder(artistId).rel_path, '标准名');
});

test('589 标准名变化时原文件夹自动改名为新名，图片随之保留并改名，后续下载落新目录', (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  makeFolder(libraryRoot, '旧名', {
    '144510338 p0 旧名.jpg': A,
    '150385156 p0 旧名.jpg': B,
    '150385156 p0 旧名.jpg.rot': '90',
  });
  services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  const r = services.renamer.renameArtistFolder({ artistId, standardName: '新名', oldNames: ['旧名'] });
  assert.equal(r.ok, true);
  const names = listTree(path.join(libraryRoot, '新名')).map((f) => f.rel.split('/').pop());
  assert.ok(names.includes('144510338 p0 新名.jpg'), '目录内图片保留并按 593 同步改名');
  assert.ok(names.includes('150385156 p0 新名.jpg.rot'), '旋转记录随改名同步');
  // (3) 后续下载落到新目录：登记路径指向新目录
  assert.equal(services.repo.getFolder(artistId).rel_path, '新名');
  const rows = services.repo.listFiles(artistId);
  assert.ok(rows.length > 0);
  assert.ok(rows.every((f) => f.rel_path.startsWith('新名/')), '记录中的路径同步更新');
});

test('590 改名期间短暂暂停保存，改名成功后自动恢复，暂停窗口不产生写旧目录的新文件', (t) => {
  const sched = manualScheduler();
  const { libraryRoot, services } = libraryFixture(t, { schedule: sched.schedule });
  makeFolder(libraryRoot, '旧名', { '144510338 p0 旧名.jpg': A });
  services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  const r = services.renamer.renameArtistFolder({ artistId, standardName: '新名', oldNames: ['旧名'] });
  assert.equal(r.ok, true);
  // (1) 改名期间暂停：闸门历史出现 pause('rename')
  const actions = services.pathConfig.gate.history().filter((h) => h.reason === 'rename').map((h) => h.action);
  assert.deepEqual(actions, ['pause', 'resume']);
  // (2) 成功后自动恢复，无需用户操作
  assert.equal(services.pathConfig.status().paused, false);
  // (3) 暂停窗口内不产生写旧目录的新文件：旧目录已收敛删除，无半写/残留
  assert.equal(fs.existsSync(path.join(libraryRoot, '旧名')), false);
  assert.equal(listTree(path.join(libraryRoot, '新名')).length, 1);
  assert.equal(sched.size, 0, '成功不安排重试');
});

test('591 改名失败继续旧目录下载、后台有界重试、成功后切新目录并迁移', (t) => {
  const sched = manualScheduler();
  const { libraryRoot, services } = libraryFixture(t, { schedule: sched.schedule });
  makeFolder(libraryRoot, '旧名', { '144510338 p0 旧名.jpg': A, '150385156 p0 旧名.jpg': B });
  services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  const before = hashSet(path.join(libraryRoot, '旧名'));
  // 制造失败：目标目录已存在
  fs.mkdirSync(path.join(libraryRoot, '新名'));
  const fail = services.renamer.renameArtistFolder({ artistId, standardName: '新名', oldNames: ['旧名'] });
  assert.equal(fail.ok, false);
  assert.equal(fail.continueOnOldDir, true, '(1) 继续用旧目录正常下载，不中断');
  assert.equal(fail.pending, true);
  assert.equal(services.pathConfig.status().paused, false, '失败后闸门已恢复，不阻塞');
  assert.deepEqual(hashSet(path.join(libraryRoot, '旧名')), before, '旧目录图片不丢');
  // (2) 后台按重试策略自动重试：调度队列登记一次
  assert.equal(sched.size, 1);
  // 清除障碍，触发后台重试
  fs.rmdirSync(path.join(libraryRoot, '新名'));
  sched.flush();
  // (3) 重试成功后切到新目录，已下载文件按 593 迁移/改名
  assert.equal(services.renamer.pending(), null);
  assert.equal(services.repo.getFolder(artistId).rel_path, '新名');
  assert.equal(fs.existsSync(path.join(libraryRoot, '旧名')), false);
  assert.deepEqual(hashSet(path.join(libraryRoot, '新名')), before);
});

test('591 改名失败重试为内置有界重试，耗尽后收敛终止、不留悬挂任务', (t) => {
  const sched = manualScheduler();
  const { libraryRoot, services } = libraryFixture(t, { schedule: sched.schedule });
  makeFolder(libraryRoot, '旧名', { '144510338 p0 旧名.jpg': A });
  services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  fs.mkdirSync(path.join(libraryRoot, '新名')); // 持续障碍
  const fail = services.renamer.renameArtistFolder({ artistId, standardName: '新名', oldNames: ['旧名'] });
  assert.equal(fail.ok, false);
  sched.flush(); // 反复触发直至重试耗尽
  assert.equal(services.renamer.pending(), null, '收敛终止，无悬挂任务');
  assert.equal(services.repo.getFolder(artistId).rel_path, '旧名', '仍用旧目录');
  assert.equal(services.pathConfig.status().paused, false);
});

test('593 目录名与已有图片名同步替换，保留编号/格式/内容并同步路径，同名冲突不覆盖不丢图', (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  makeFolder(libraryRoot, '旧名', {
    '144510338 p0 旧名.jpg': A,
    '150385156 p2 旧名.png': B,
    // 同名冲突样本：不同内容的同编号文件（来自另一来源，合并进同目录）
    '144510338 p0 旧名-1.jpg': C,
  });
  services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  const before = hashSet(path.join(libraryRoot, '旧名'));
  const r = services.renamer.renameArtistFolder({ artistId, standardName: '标准名', oldNames: ['旧名'] });
  assert.equal(r.ok, true);
  const target = path.join(libraryRoot, '标准名');
  const names = listTree(target).map((f) => f.rel.split('/').pop());
  // (1)(2) 目录名与图片名同步替换；编号、格式与内容不变
  assert.ok(names.includes('144510338 p0 标准名.jpg'), '编号 p0 与 jpg 格式保留');
  assert.ok(names.includes('150385156 p2 标准名.png'), '编号 p2 与 png 格式保留');
  assert.deepEqual(hashSet(target), before);
  // (3) 记录中的路径同步更新
  assert.ok(services.repo.listFiles(artistId).every((f) => f.rel_path.startsWith('标准名/')));
  // (4) 同名冲突沿用 565 路线：不覆盖既有文件、不丢图
  const p0 = names.filter((n) => n.startsWith('144510338 p0'));
  assert.equal(p0.length, 2);
  assert.equal(new Set(p0).size, 2);
});

test('D019:36 一层子目录本身不产生记录，其内文件按画师目录名入库', (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  makeFolder(libraryRoot, '画师甲', {
    '150385156 p0 画师甲.jpg': A,
    '144510338 p0 组.jpg': B,
  });
  makeFolder(libraryRoot, '画师甲/组', { '160000000 p0 画师甲.png': C });
  const r = services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  // 子目录不是画师、不是展示单位：画师数仍为 1
  assert.equal(services.repo.listFolders().length, 1);
  const rows = services.repo.listFiles(artistId).map((f) => f.rel_path).sort();
  assert.deepEqual(rows, [
    '画师甲/150385156 p0 画师甲.jpg',
    '画师甲/组/160000000 p0 画师甲.png',
  ]);
  // 子目录内文件仍按画师目录名校验，不按子目录名校验
  assert.ok(r.unattributed.includes('画师甲/144510338 p0 组.jpg'));
});

test('D019:42 合并时只在一侧存在的一层子目录保留结构、内部文件改标准名，空目录也保留', (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  makeFolder(libraryRoot, '旧名', { '144510338 p0 旧名.jpg': A });
  makeFolder(libraryRoot, '旧名/空组', {});
  services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  makeFolder(libraryRoot, '旧名_副本', { '160000000 p1 旧名_副本.png': C });
  makeFolder(libraryRoot, '旧名_副本/有图组', { '170000000 p0 旧名_副本.jpg': B });

  const r = services.renamer.mergeArtistFolders({
    artistId,
    sourceFolders: ['旧名', '旧名_副本'],
    standardName: '标准名',
    oldNames: ['旧名', '旧名_副本'],
  });
  assert.equal(r.ok, true);
  const target = path.join(libraryRoot, '标准名');
  assert.equal(fs.existsSync(path.join(target, '空组')), true, '空子目录随合并保留');
  assert.deepEqual(fs.readdirSync(path.join(target, '空组')), [], '空子目录保持为空');
  assert.equal(fs.existsSync(path.join(target, '有图组')), true, '非空子目录按名并入');
  assert.equal(fs.existsSync(path.join(target, '有图组', '170000000 p0 标准名.jpg')), true, '一侧子目录保留、内部文件改标准名');
  assert.equal(fs.existsSync(path.join(target, '有图组', '170000000 p0 旧名_副本.jpg')), false, '子目录内无旧画师名残留');
  assert.equal(fs.existsSync(path.join(libraryRoot, '旧名')), false);
  assert.equal(fs.existsSync(path.join(libraryRoot, '旧名_副本')), false);
});

test('D019:42 两侧都有的同名子目录按文件并入同一组，同名冲突不覆盖不丢图', (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  makeFolder(libraryRoot, '旧名', {
    '144510338 p0 旧名.jpg': A,
    '150385156 p0 旧名.png': B,
  });
  makeFolder(libraryRoot, '旧名/组', { '144510338 p0 旧名.jpg': B });
  services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  makeFolder(libraryRoot, '旧名_副本', { '160000000 p1 旧名_副本.png': C });
  makeFolder(libraryRoot, '旧名_副本/组', { '144510338 p0 旧名.jpg': C });
  const before = [
    ...hashSet(path.join(libraryRoot, '旧名')),
    ...hashSet(path.join(libraryRoot, '旧名_副本')),
  ].sort();

  const r = services.renamer.mergeArtistFolders({
    artistId,
    sourceFolders: ['旧名', '旧名_副本'],
    standardName: '标准名',
    oldNames: ['旧名', '旧名_副本'],
  });
  assert.equal(r.ok, true);
  const target = path.join(libraryRoot, '标准名');
  assert.equal(fs.existsSync(path.join(target, '组')), true);
  // 同名同编号文件各保留一份，内容逐字节一致，整体一张不少
  const names = fs.readdirSync(path.join(target, '组')).sort();
  assert.equal(names.length, 2);
  assert.equal(new Set(names).size, 2);
  assert.deepEqual(hashSet(target), before);
});

test('D019:42 目标目录本身也是来源之一时其文件不改名、不与自己冲突加后缀', (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  makeFolder(libraryRoot, '标准名', {
    '144510338 p0 标准名.jpg': A,
    '2 p0 标准名.jpg': B,
  });
  services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  makeFolder(libraryRoot, '旧名', { '150385156 p0 旧名.jpg': C });

  const r = services.renamer.mergeArtistFolders({
    artistId,
    sourceFolders: ['标准名', '旧名'],
    standardName: '标准名',
    oldNames: ['旧名'],
  });
  assert.equal(r.ok, true);
  assert.equal(r.isTargetSource, true);
  assert.deepEqual(fs.readdirSync(path.join(libraryRoot, '标准名')).sort(), [
    '144510338 p0 标准名.jpg',
    '150385156 p0 标准名.jpg',
    '2 p0 标准名.jpg',
  ]);
  assert.equal(fs.existsSync(path.join(libraryRoot, '旧名')), false);
});

test('D019:43 多来源同名子目录同名文件各保留一份，规划期占用可见、无字节覆盖', (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  const X = Buffer.from([1, 2, 3]);
  const Y = Buffer.from([9, 8, 7]);
  makeFolder(libraryRoot, '旧名', { '150385156 p0 旧名.jpg': A });
  makeFolder(libraryRoot, '旧名/组', { '144510338 p0 旧名.jpg': X });
  services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  // 目标侧同名子目录预先存在（为空），使两侧同名子目录都走逐文件并入。
  makeFolder(libraryRoot, '标准名/组', {});
  // 第二来源的同名子目录内是同名文件、不同字节（一审同款探针数据）。
  makeFolder(libraryRoot, '旧名_副本', { '160000000 p1 旧名_副本.png': C });
  makeFolder(libraryRoot, '旧名_副本/组', { '144510338 p0 旧名.jpg': Y });
  const before = [
    ...hashSet(path.join(libraryRoot, '旧名')),
    ...hashSet(path.join(libraryRoot, '旧名_副本')),
  ].sort();

  const r = services.renamer.mergeArtistFolders({
    artistId,
    sourceFolders: ['旧名', '旧名_副本'],
    standardName: '标准名',
    oldNames: ['旧名', '旧名_副本'],
  });
  assert.equal(r.ok, true);
  const group = path.join(libraryRoot, '标准名', '组');
  const names = fs.readdirSync(group).sort();
  assert.equal(names.length, 2, '同名文件两份都保留');
  assert.equal(new Set(names).size, 2, '以去重后缀区分，不覆盖');
  assert.ok(names.every((n) => n.startsWith('144510338 p0 标准名')), '组内文件改标准名');
  const bytes = names.map((n) => fs.readFileSync(path.join(group, n)));
  assert.ok(bytes.some((b) => b.equals(X)), '字节 [1,2,3] 保留');
  assert.ok(bytes.some((b) => b.equals(Y)), '字节 [9,8,7] 保留');
  assert.deepEqual(hashSet(path.join(libraryRoot, '标准名')), before, '整体一张不少、逐字节一致');
});

test('D019:42 一侧独有子目录内文件改标准名、子目录结构保留', (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  makeFolder(libraryRoot, '旧名', { '144510338 p0 旧名.jpg': A });
  makeFolder(libraryRoot, '旧名/精选组', {
    '150385156 p0 旧名.jpg': B,
    '2 p0 旧名.jpg': C,
  });
  services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  makeFolder(libraryRoot, '旧名_副本', { '160000000 p1 旧名_副本.png': A });

  const r = services.renamer.mergeArtistFolders({
    artistId,
    sourceFolders: ['旧名', '旧名_副本'],
    standardName: '标准名',
    oldNames: ['旧名', '旧名_副本'],
  });
  assert.equal(r.ok, true);
  const target = path.join(libraryRoot, '标准名');
  assert.equal(fs.existsSync(path.join(target, '精选组')), true, '一侧独有子目录结构保留');
  const names = fs.readdirSync(path.join(target, '精选组')).sort();
  assert.deepEqual(names, ['150385156 p0 标准名.jpg', '2 p0 标准名.jpg'], '内部文件改标准名');
  assert.ok(names.every((n) => !n.includes('旧名')), '子目录内无旧画师名残留');
});

// ---- GM-006 / seq 565「安全合并」+ GM-293 / seq 593「同步路径」：完成后失败的权威回退 ----
// 三条用例覆盖 moveAll 之后的三个失败触发点：真实 SQLite UNIQUE(artist_id, rel_path) 冲突、
// repo.transaction 注入异常、删源目录阶段失败。r20 代码在三条上均残留半态，须 FAIL。
// 夹具只经真实 API 建立；唯一注入是运行时替换 services.repo 方法 / fs.rmdirSync，产品代码不含测试开关。

function makeMergeSources(libraryRoot, services) {
  makeFolder(libraryRoot, '旧名', { '144510338 p0 旧名.jpg': A });
  makeFolder(libraryRoot, '旧名/有图组', { '150385156 p0 旧名.jpg': B });
  makeFolder(libraryRoot, '旧名/空组', {});
  services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  makeFolder(libraryRoot, '旧名_副本', { '160000000 p1 旧名_副本.png': C });
  return artistId;
}

function assertRollbackRestored(libraryRoot, services, artistId, beforeFiles) {
  const after = [
    ...listTree(path.join(libraryRoot, '旧名')),
    ...listTree(path.join(libraryRoot, '旧名_副本')),
  ];
  assert.deepEqual(after, beforeFiles, '来源文件树完整如初（含子目录）、逐字节一致');
  for (const d of ['旧名', '旧名/有图组', '旧名/空组', '旧名_副本']) {
    assert.equal(fs.statSync(path.join(libraryRoot, d)).isDirectory(), true, `来源目录 ${d} 已重建`);
  }
  assert.deepEqual(fs.readdirSync(path.join(libraryRoot, '旧名/空组')), [], '空子目录按原样保留为空');
  assert.equal(fs.existsSync(path.join(libraryRoot, '标准名')), false, '目标无本次合并产物');
  assert.equal(services.repo.getFolder(artistId).rel_path, '旧名', '目录记录仍为旧路径');
  assert.ok(services.repo.getFile(artistId, '旧名/144510338 p0 旧名.jpg'), '文件记录仍为旧路径');
  assert.ok(services.repo.getFile(artistId, '旧名/有图组/150385156 p0 旧名.jpg'), '子目录文件记录仍为旧路径');
}

test('GM-006/seq 565 真实 UNIQUE 冲突致 repo.transaction 失败后权威回退，文件系统与记录回到合并前', (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  const artistId = makeMergeSources(libraryRoot, services);
  const before = [
    ...listTree(path.join(libraryRoot, '旧名')),
    ...listTree(path.join(libraryRoot, '旧名_副本')),
  ];
  // 预登记冲突路径：该 rel_path 与本次合并将写入的 newRel 相同，但盘上无名（不参与 takenFor 去重）；
  // repo.transaction 内 setFileRelPath 触发真实 SQLite UNIQUE(artist_id, rel_path) 冲突，事务 ROLLBACK。
  services.repo.upsertFile({ artistId, relPath: '标准名/144510338 p0 标准名.jpg', present: 0, owned: 0 });

  const r = services.renamer.mergeArtistFolders({
    artistId,
    sourceFolders: ['旧名', '旧名_副本'],
    standardName: '标准名',
    oldNames: ['旧名', '旧名_副本'],
  });
  assert.equal(r.ok, false, '返回 ok:false');
  assertRollbackRestored(libraryRoot, services, artistId, before);
  assert.ok(services.repo.getFile(artistId, '标准名/144510338 p0 标准名.jpg'), '预登记冲突行未被误删');
});

test('GM-006/seq 565 repo.transaction 注入异常致失败后权威回退，文件系统与记录回到合并前', (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  const artistId = makeMergeSources(libraryRoot, services);
  const before = [
    ...listTree(path.join(libraryRoot, '旧名')),
    ...listTree(path.join(libraryRoot, '旧名_副本')),
  ];
  // 向 repo.transaction 注入异常：事务内真实写入照常执行，随后抛错使 withTransaction ROLLBACK。
  const realTransaction = services.repo.transaction;
  services.repo.transaction = (fn) => realTransaction.call(services.repo, () => {
    fn();
    throw new Error('injected_transaction_failure');
  });
  let r;
  try {
    r = services.renamer.mergeArtistFolders({
      artistId,
      sourceFolders: ['旧名', '旧名_副本'],
      standardName: '标准名',
      oldNames: ['旧名', '旧名_副本'],
    });
  } finally {
    services.repo.transaction = realTransaction;
  }
  assert.equal(r.ok, false, '返回 ok:false');
  assertRollbackRestored(libraryRoot, services, artistId, before);
});

test('GM-006/seq 565 删源目录阶段失败后权威回退，文件系统与记录回到合并前', (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  const artistId = makeMergeSources(libraryRoot, services);
  const before = [
    ...listTree(path.join(libraryRoot, '旧名')),
    ...listTree(path.join(libraryRoot, '旧名_副本')),
  ];
  // 删源目录阶段注入失败：子目录已删、顶层删除抛错 → 部分删除的半态也必须被同一次回退收复。
  const realRmdirSync = fs.rmdirSync;
  const blocked = path.join(libraryRoot, '旧名');
  fs.rmdirSync = (dir, ...rest) => {
    if (dir === blocked) throw new Error('injected_rmdir_failure');
    return realRmdirSync(dir, ...rest);
  };
  let r;
  try {
    r = services.renamer.mergeArtistFolders({
      artistId,
      sourceFolders: ['旧名', '旧名_副本'],
      standardName: '标准名',
      oldNames: ['旧名', '旧名_副本'],
    });
  } finally {
    fs.rmdirSync = realRmdirSync;
  }
  assert.equal(r.ok, false, '返回 ok:false');
  assertRollbackRestored(libraryRoot, services, artistId, before);
});

// ---- GM-006 / seq 565 双故障：失败收复的清理异常不再被空 catch 吞掉 ----
// 事务失败 + 目标目录删除失败同时发生：undoMoves 成功，清理失败必须进入返回 error 的同一
// 权威错误通道（含 injected_cleanup_failure）；来源树完整、目标残留目录如实保留、调用方可知情。

test('GM-006/seq 565 双故障（事务失败 + 目标目录清理失败）清理异常不吞、返回 error 可见清理失败、目标残留如实暴露', (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  const artistId = makeMergeSources(libraryRoot, services);
  const before = [
    ...listTree(path.join(libraryRoot, '旧名')),
    ...listTree(path.join(libraryRoot, '旧名_副本')),
  ];
  const target = path.join(libraryRoot, '标准名');
  // 注入一：repo.transaction 抛 injected_transaction_failure，触发 moveAll 完成后的失败收复。
  // 事务失败后才让注入二生效，保证删源目录阶段用的是真实 rmdirSync，双故障只落在「事务 + 清理」两处。
  const realTransaction = services.repo.transaction;
  let transactionFailed = false;
  services.repo.transaction = (fn) => realTransaction.call(services.repo, () => {
    fn();
    transactionFailed = true;
    throw new Error('injected_transaction_failure');
  });
  // 注入二：本次新建的 createdTarget 删除时抛 injected_cleanup_failure。
  const realRmdirSync = fs.rmdirSync;
  fs.rmdirSync = (dir, ...rest) => {
    if (transactionFailed && dir === target) throw new Error('injected_cleanup_failure');
    return realRmdirSync(dir, ...rest);
  };
  let r;
  try {
    r = services.renamer.mergeArtistFolders({
      artistId,
      sourceFolders: ['旧名', '旧名_副本'],
      standardName: '标准名',
      oldNames: ['旧名', '旧名_副本'],
    });
  } finally {
    services.repo.transaction = realTransaction;
    fs.rmdirSync = realRmdirSync;
  }
  assert.equal(r.ok, false, '返回 ok:false 语义不变');
  // 收复序列里首个失败是清理失败，必须经同一权威错误通道进入返回 error，不再被原事务错误掩盖。
  assert.match(r.error, /injected_cleanup_failure/, '清理失败可见于返回 error，不再被空 catch 吞掉');
  const after = [
    ...listTree(path.join(libraryRoot, '旧名')),
    ...listTree(path.join(libraryRoot, '旧名_副本')),
  ];
  assert.deepEqual(after, before, '来源文件树完整如初（含子目录）、逐字节一致');
  for (const d of ['旧名', '旧名/有图组', '旧名/空组', '旧名_副本']) {
    assert.equal(fs.statSync(path.join(libraryRoot, d)).isDirectory(), true, `来源目录 ${d} 已重建`);
  }
  assert.deepEqual(fs.readdirSync(path.join(libraryRoot, '旧名/空组')), [], '空子目录按原样保留为空');
  assert.equal(services.repo.getFolder(artistId).rel_path, '旧名', '目录记录仍为旧路径');
  assert.ok(services.repo.getFile(artistId, '旧名/144510338 p0 旧名.jpg'), '文件记录仍为旧路径');
  // 删除失败 → 残留目录如实保留（不静默删除），调用方由 error 知悉需人工处理。
  assert.equal(fs.existsSync(target), true, '目标残留目录如实暴露、不静默删除');
  assert.deepEqual(fs.readdirSync(target), [], '残留目录内无本次合并产物（文件已回退）');
});

// ---- GM-006 / seq 565：正向移动失败 + moveAll 内部回退失败 → 原样上抛 UndoFailure ----
// 两条回退路径同语义：moveAll 内部回退失败与外层回退失败都抛同一个 UndoFailure，调用方
// 收到上抛异常，而不是 ok:false / moved:0 的伪报；清理不执行、残留半态如实留给调用方处置。

test('GM-006/seq 565 正向移动失败且 moveAll 内部回退失败时原样上抛 UndoFailure，不返回 ok:false/moved:0', (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  const artistId = makeMergeSources(libraryRoot, services);
  const target = path.join(libraryRoot, '标准名');
  const realRenameSync = fs.renameSync;
  let forwardMoves = 0;
  fs.renameSync = (from, to) => {
    // 回退方向（目标 → 来源）注入回退失败：undoMoves 抛 UndoFailure。
    if (from.startsWith(target + path.sep)) throw new Error('injected_moveAll_undo_failure');
    // 正向移动先放行第一张，第二张注入失败，使 moveAll 带着已完成前缀进入回退。
    if (to.startsWith(target + path.sep)) {
      forwardMoves += 1;
      if (forwardMoves === 2) throw new Error('injected_forward_move_failure');
    }
    return realRenameSync(from, to);
  };
  try {
    assert.throws(
      () => services.renamer.mergeArtistFolders({
        artistId,
        sourceFolders: ['旧名', '旧名_副本'],
        standardName: '标准名',
        oldNames: ['旧名', '旧名_副本'],
      }),
      (e) => e instanceof Error
        && e.name === 'UndoFailure'
        && /injected_moveAll_undo_failure/.test(String(e.cause && e.cause.message)),
      '调用方收到上抛的 UndoFailure（携带回退失败原因），而非 ok:false/moved:0 返回',
    );
    // 上抛路径不执行 createdGroups 清理：空组目录如实保留，调用方由异常知悉残留半态。
    assert.equal(fs.existsSync(path.join(target, '有图组')), true, '回退失败上抛路径不执行 createdGroups 清理');
    assert.equal(fs.existsSync(path.join(target, '空组')), true, '回退失败上抛路径不执行 createdGroups 清理');
    assert.equal(fs.existsSync(path.join(target, '144510338 p0 标准名.jpg')), true, '首张已移动文件如实留在目标，不伪报 moved:0');
  } finally {
    fs.renameSync = realRenameSync;
  }
});

// ---- GM-291/seq 591 + GM-293/seq 593：改名完成后的权威回退与回退失败上抛 ----
// 与合并路径同一权威回退：doRename 搬移成功后的失败（删旧目录 / repo.transaction）按 moves
// 逆序把文件搬回旧目录、重建一层空子目录，旧目录恢复可用后 continueOnOldDir:true 的承诺才成立；
// 回退自身失败（UndoFailure）在首次改名与后台重试两个入口都原样上抛，不收成普通重试结果。
// 夹具只经真实 API 建立；唯一注入是运行时替换 repo.transaction / fs.renameSync（均在 finally 还原）。

test('GM-291/seq 591 改名遇真实 UNIQUE 冲突致事务失败后权威回退，旧目录真实可用、continueOnOldDir 承诺成立', (t) => {
  const sched = manualScheduler();
  const { libraryRoot, services } = libraryFixture(t, { schedule: sched.schedule });
  makeFolder(libraryRoot, '旧名', { '144510338 p0 旧名.jpg': A });
  makeFolder(libraryRoot, '旧名/有图组', { '150385156 p0 旧名.jpg': B });
  makeFolder(libraryRoot, '旧名/空组', {});
  services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  const before = listTree(path.join(libraryRoot, '旧名'));
  // 预登记冲突路径：与本次改名将写入的 newRel 相同、盘上无名（不参与规划去重）；
  // repo.transaction 内 setFileRelPath 触发真实 SQLite UNIQUE(artist_id, rel_path) 冲突，事务 ROLLBACK。
  services.repo.upsertFile({ artistId, relPath: '新名/144510338 p0 新名.jpg', present: 0, owned: 0 });

  const r = services.renamer.renameArtistFolder({ artistId, standardName: '新名', oldNames: ['旧名'] });
  assert.equal(r.ok, false, '返回 ok:false（普通重试结果，语义不变）');
  assert.equal(r.continueOnOldDir, true, 'continueOnOldDir:true 承诺（GM-291/seq 591）');
  assert.equal(r.pending, true, '登记后台待重试');
  // 承诺为真的前提：旧目录真实存在、文件已搬回、含一层子目录结构完整
  assert.equal(fs.existsSync(path.join(libraryRoot, '旧名')), true, '旧目录恢复存在');
  assert.deepEqual(listTree(path.join(libraryRoot, '旧名')), before, '旧目录文件树完整如初（含子目录）、逐字节一致');
  assert.deepEqual(fs.readdirSync(path.join(libraryRoot, '旧名/空组')), [], '一层空子目录按原样保留为空');
  assert.equal(fs.existsSync(path.join(libraryRoot, '新名')), false, '新目录无残留，后台重试不会撞 target_folder_exists');
  assert.equal(services.repo.getFolder(artistId).rel_path, '旧名', '目录记录仍为旧路径');
  assert.ok(services.repo.getFile(artistId, '旧名/144510338 p0 旧名.jpg'), '文件记录仍为旧路径');
  assert.ok(services.repo.getFile(artistId, '新名/144510338 p0 新名.jpg'), '预登记冲突行未被误删（事务 ROLLBACK）');
  assert.equal(sched.size, 1, '后台自动重试已排队');
  assert.equal(services.pathConfig.status().paused, false, '失败后闸门已恢复，不阻塞后续下载');
});

test('GM-291/seq 591 改名链回退失败原样上抛 UndoFailure，不收成 continueOnOldDir:true 普通重试结果', (t) => {
  // 注入器：repo.transaction 在真实写入后抛错以触发「搬移完成后」的权威回退；
  // fs.renameSync 只在回退方向（新目录 → 旧目录）抛错使 undoMoves 失败，正向 moveAll 放行。
  function install(services, libraryRoot) {
    const newDir = path.join(libraryRoot, '新名');
    const realTransaction = services.repo.transaction;
    const realRenameSync = fs.renameSync;
    services.repo.transaction = (fn) => realTransaction.call(services.repo, () => {
      fn();
      throw new Error('injected_transaction_failure');
    });
    fs.renameSync = (from, to) => {
      if (from.startsWith(newDir + path.sep)) throw new Error('injected_rename_undo_failure');
      return realRenameSync(from, to);
    };
    return () => {
      services.repo.transaction = realTransaction;
      fs.renameSync = realRenameSync;
    };
  }
  const isUndoFailure = (e) => e instanceof Error
    && e.name === 'UndoFailure'
    && /injected_rename_undo_failure/.test(String(e.cause && e.cause.message));

  // [1] 首次改名入口：完成后回退失败 → assert.throws 收到上抛的 UndoFailure，不返回 continueOnOldDir:true。
  {
    const sched = manualScheduler();
    const { libraryRoot, services } = libraryFixture(t, { schedule: sched.schedule });
    makeFolder(libraryRoot, '旧名', { '144510338 p0 旧名.jpg': A });
    services.scanner.scan();
    const artistId = services.repo.listFolders()[0].artist_id;
    const restore = install(services, libraryRoot);
    try {
      assert.throws(
        () => services.renamer.renameArtistFolder({ artistId, standardName: '新名', oldNames: ['旧名'] }),
        isUndoFailure,
        '调用方收到上抛的 UndoFailure（携带回退失败原因），而非 continueOnOldDir:true 返回',
      );
      assert.equal(services.renamer.pending(), null, '回退失败不登记待重试');
      assert.equal(sched.size, 0, '回退失败不安排后台重试');
      assert.equal(services.pathConfig.status().paused, false, 'finally 仍恢复闸门');
    } finally {
      restore();
    }
  }

  // [2] 后台重试入口同契约：先制造一次普通失败登记 pending，再让重试落到「完成后回退失败」。
  {
    const sched = manualScheduler();
    const { libraryRoot, services } = libraryFixture(t, { schedule: sched.schedule });
    makeFolder(libraryRoot, '旧名', { '144510338 p0 旧名.jpg': A });
    services.scanner.scan();
    const artistId = services.repo.listFolders()[0].artist_id;
    // 普通失败（目标目录已存在）：登记 pendingRename + 排队一次后台重试。
    fs.mkdirSync(path.join(libraryRoot, '新名'));
    const first = services.renamer.renameArtistFolder({ artistId, standardName: '新名', oldNames: ['旧名'] });
    assert.equal(first.ok, false);
    assert.equal(first.continueOnOldDir, true);
    // 清除障碍，使后台重试能走到「搬移完成后」。
    fs.rmdirSync(path.join(libraryRoot, '新名'));
    const restore = install(services, libraryRoot);
    try {
      // 后台回调已新增异常接收边界（runBackgroundRetry）：经调度器触发会收敛为失败终态而非上抛。
      // 本用例验证的「三入口上抛语义」是 retryPendingRename 直接调用时的契约，故改为直接调用；
      // assert.throws 断言式与验证目标逐字不变，后台边界的新行为由本版新增用例 (a) 覆盖。
      assert.throws(
        () => services.renamer.retryPendingRename(),
        isUndoFailure,
        'retryPendingRename 回退失败同样上抛 UndoFailure，非 continueOnOldDir:true 返回',
      );
      assert.equal(services.pathConfig.status().paused, false, 'finally 仍恢复闸门');
    } finally {
      restore();
    }
  }
});

// ---- GM-291/seq 591 + GM-289/seq 589：后台重试异常接收边界 + 一次性枚举失败的收复 ----
// (a) 默认调度（setTimeout）下后台定时器回调是异常的最终责任层：本版由后台回调承接逃逸的
//     UndoFailure，收敛为「错误可见、pending/队列一致、后台重试停止但任务不丢」的失败终态，
//     不伪报成功、不收成 continueOnOldDir:true。测试内等价断言：调用后台回调不抛未捕获异常。
// (b) 首次 groupsOf 枚举一次性失败（EBUSY 后恢复）：收复须删掉本次自建且为空的目标目录，
//     旧目录完好、障碍消除后重试成功、扫描不新增第二个画师。
// 两用例在上一轮代码上均须 FAIL；夹具只经真实 API 建立，注入均为运行时方法替换（finally 还原）。

test('GM-291/seq 591 默认调度后台重试回退失败：后台回调不抛未捕获异常、失败可观察、pending 一致', (t) => {
  const captured = [];
  const { libraryRoot, services } = libraryFixture(t, { schedule: (fn) => captured.push(fn) });
  makeFolder(libraryRoot, '旧名', { '144510338 p0 旧名.jpg': A });
  services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  // 制造普通失败，登记后台待重试（默认调度场景的测试内等价：捕获其后台回调）。
  fs.mkdirSync(path.join(libraryRoot, '新名'));
  const first = services.renamer.renameArtistFolder({ artistId, standardName: '新名', oldNames: ['旧名'] });
  assert.equal(first.ok, false);
  assert.equal(first.continueOnOldDir, true, '普通失败仍继续旧目录下载');
  fs.rmdirSync(path.join(libraryRoot, '新名'));

  const newDir = path.join(libraryRoot, '新名');
  const realTransaction = services.repo.transaction;
  const realRenameSync = fs.renameSync;
  // 注入：搬移完成后 repo.transaction 失败、回退（undoMoves）失败 → UndoFailure。
  services.repo.transaction = (fn) => realTransaction.call(services.repo, () => {
    fn();
    throw new Error('injected_transaction_failure');
  });
  fs.renameSync = (from, to) => {
    if (from.startsWith(newDir + path.sep)) throw new Error('injected_rename_undo_failure');
    return realRenameSync(from, to);
  };
  try {
    assert.equal(captured.length, 1, '后台重试已排队一次');
    // 测试内等价断言：调用后台回调不抛出未捕获异常（上一轮代码上 UndoFailure 直接逃逸）。
    assert.doesNotThrow(
      () => captured[0](),
      '后台回调承接 UndoFailure，不逃逸终止默认调度下的进程',
    );
    // 失败可观察（不静默）、N-02 pending 残留收敛、后台重试停止但任务不丢。
    const pending = services.renamer.pending();
    assert.ok(pending, '任务不丢：pending 仍可观察');
    assert.equal(pending.failed, true, '失败终态可观察');
    assert.match(String(pending.error), /injected_rename_undo_failure/, '回退失败原因可见，不静默');
    assert.equal(captured.length, 1, '后台重试停止：未再排队新重试');
    assert.equal(services.pathConfig.status().paused, false, 'finally 仍恢复闸门，不阻塞后续下载');
  } finally {
    services.repo.transaction = realTransaction;
    fs.renameSync = realRenameSync;
  }
});

test('GM-291/seq 591 一次性枚举失败收复后无自建空目标残留，故障消除后重试成功、扫描不新增画师', (t) => {
  const sched = manualScheduler();
  const { libraryRoot, services } = libraryFixture(t, { schedule: sched.schedule });
  makeFolder(libraryRoot, '旧名', { '144510338 p0 旧名.jpg': A });
  services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  const oldDir = path.join(libraryRoot, '旧名');
  const newDir = path.join(libraryRoot, '新名');
  const before = listTree(oldDir);
  const beforeHashes = hashSet(oldDir);
  // 一次性故障：仅对旧目录的首次 readdirSync（groupsOf 枚举）注入 EBUSY，随后立即恢复。
  const realReaddirSync = fs.readdirSync;
  let injected = false;
  fs.readdirSync = (dir, ...rest) => {
    if (dir === oldDir && !injected) {
      injected = true;
      const e = new Error('probe_enumeration_EBUSY');
      e.code = 'EBUSY';
      throw e;
    }
    return realReaddirSync(dir, ...rest);
  };
  let first;
  try {
    first = services.renamer.renameArtistFolder({ artistId, standardName: '新名', oldNames: ['旧名'] });
  } finally {
    fs.readdirSync = realReaddirSync;
  }
  assert.equal(first.ok, false, '首次枚举失败为普通失败');
  assert.equal(first.continueOnOldDir, true, '继续旧目录下载');
  assert.match(String(first.error), /probe_enumeration_EBUSY/, '失败原因可见');
  // 收复：本次自建且为空的目标目录被删除，旧目录完好、记录仍为旧路径。
  assert.equal(fs.existsSync(newDir), false, '收复删除本次自建且为空的目标目录，无残留');
  assert.deepEqual(listTree(oldDir), before, '旧目录文件树完好、逐字节一致');
  assert.equal(services.repo.getFolder(artistId).rel_path, '旧名', '目录记录仍为旧路径');
  // 一次性故障已消失，后台重试成功；扫描不产生第二个画师。
  assert.equal(sched.size, 1, '后台重试已排队一次');
  sched.flush();
  assert.equal(services.renamer.pending(), null, '重试成功后收敛终止');
  assert.equal(services.repo.getFolder(artistId).rel_path, '新名', '切到新目录');
  assert.equal(fs.existsSync(oldDir), false, '旧目录已收敛删除');
  assert.deepEqual(hashSet(newDir), beforeHashes, '图片逐字节保留并同步改名');
  const scan = services.scanner.scan();
  assert.equal(services.repo.listFolders().length, 1, '扫描不新增第二个画师');
  assert.deepEqual(scan.added, [], '扫描无新增文件夹');
});

// ---- GM-291/seq 591 + GM-293/seq 593：失败终态是重试职责的统一闸门 ----
// 上一轮失败终态（pendingRename.failed===true）只有写入、无执行路径消费：已排队的旧回调仍把
// 失败终态当普通任务继续执行 / 排队 / 耗尽清空。本版在 retryPendingRename 入口单点拦截失败终态：
// 后台回调（runBackgroundRetry）与直接重试都经此闸门，见到即不执行、不排队、不清空，返回值如实
// 反映「任务处于失败终态」；失败任务与 error 原因保留，不因后续回调清空。
// (a) 默认调度等价：预建障碍连续两次改名排队两个回调 → 清障碍 → 注入事务失败 + 回退失败 → flush 全部。
// (b) 失败终态下直接调 retryPendingRename：返回值如实反映、不重排队、终态与失败原因保留。
// 两用例在上一轮代码上均须 FAIL；夹具只经真实 API 建立，注入均为运行时方法替换（finally 还原）。

test('GM-291/seq 591 失败终态为重试职责统一闸门：默认调度等价下后续回调不清空、不重排、任务与失败原因保留', (t) => {
  const captured = [];
  let scheduled = 0;
  const { libraryRoot, services } = libraryFixture(t, {
    schedule: (fn) => { scheduled += 1; captured.push(fn); },
  });
  makeFolder(libraryRoot, '旧名', { '144510338 p0 旧名.jpg': A });
  services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  // 预建障碍（目标目录已存在）：连续两次改名各排队一个后台回调。
  fs.mkdirSync(path.join(libraryRoot, '新名'));
  const first = services.renamer.renameArtistFolder({ artistId, standardName: '新名', oldNames: ['旧名'] });
  const second = services.renamer.renameArtistFolder({ artistId, standardName: '新名', oldNames: ['旧名'] });
  assert.equal(first.ok, false);
  assert.equal(first.continueOnOldDir, true, '首次普通失败继续旧目录');
  assert.equal(second.ok, false);
  assert.equal(second.continueOnOldDir, true, '第二次普通失败继续旧目录');
  assert.equal(scheduled, 2, '两次改名各排队一个后台回调');
  assert.equal(captured.length, 2);
  // 清障碍后注入：搬移完成后 repo.transaction 失败、回退（undoMoves）失败 → UndoFailure。
  fs.rmdirSync(path.join(libraryRoot, '新名'));
  const newDir = path.join(libraryRoot, '新名');
  const realTransaction = services.repo.transaction;
  const realRenameSync = fs.renameSync;
  services.repo.transaction = (fn) => realTransaction.call(services.repo, () => {
    fn();
    throw new Error('injected_transaction_failure');
  });
  fs.renameSync = (from, to) => {
    if (from.startsWith(newDir + path.sep)) throw new Error('injected_rename_undo_failure');
    return realRenameSync(from, to);
  };
  try {
    // flush 全部回调（含运行期新排队的）：后台回调是异常最终责任层，不逃逸未捕获异常。
    assert.doesNotThrow(() => {
      let guard = 0;
      while (captured.length && guard < 32) { captured.shift()(); guard += 1; }
    }, '后台回调全部承接，默认调度等价下不逃逸未捕获异常');
    // 失败终态保留：未被后续回调清空（上一轮代码上 PENDING=null）。
    const pending = services.renamer.pending();
    assert.ok(pending, '失败终态保留：pending 非 null');
    assert.equal(pending.failed, true, '失败终态保留：failed:true');
    assert.match(String(pending.error), /injected_rename_undo_failure/, '失败原因可见，不静默');
    // 失败终态不被重新排队：排队总数仍为 2（上一轮代码上后续回调会再排 1 个）。
    assert.equal(scheduled, 2, '失败终态不被重新排队：排队总数仍为 2');
    // 数据库记录仍旧路径（事务从未成功，回退未伪造成功）。
    assert.equal(services.repo.getFolder(artistId).rel_path, '旧名', '数据库记录仍旧路径');
    assert.equal(services.pathConfig.status().paused, false, 'finally 仍恢复闸门');
  } finally {
    services.repo.transaction = realTransaction;
    fs.renameSync = realRenameSync;
  }
});

test('GM-293/seq 593 失败终态直接重试：返回如实反映失败终态、不重排队、终态与失败原因保留', (t) => {
  const sched = manualScheduler();
  const { libraryRoot, services } = libraryFixture(t, { schedule: sched.schedule });
  makeFolder(libraryRoot, '旧名', { '144510338 p0 旧名.jpg': A });
  services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  // 先制造一次普通失败登记 pending（目标目录已存在），排队一次后台重试。
  fs.mkdirSync(path.join(libraryRoot, '新名'));
  const first = services.renamer.renameArtistFolder({ artistId, standardName: '新名', oldNames: ['旧名'] });
  assert.equal(first.ok, false);
  assert.equal(first.continueOnOldDir, true);
  // 清障碍，注入事务失败 + 回退失败，flush 后台回调 → 失败终态。
  fs.rmdirSync(path.join(libraryRoot, '新名'));
  const newDir = path.join(libraryRoot, '新名');
  const realTransaction = services.repo.transaction;
  const realRenameSync = fs.renameSync;
  services.repo.transaction = (fn) => realTransaction.call(services.repo, () => {
    fn();
    throw new Error('injected_transaction_failure');
  });
  fs.renameSync = (from, to) => {
    if (from.startsWith(newDir + path.sep)) throw new Error('injected_rename_undo_failure');
    return realRenameSync(from, to);
  };
  try {
    assert.equal(sched.size, 1, '后台重试已排队一次');
    sched.flush();
    const terminal = services.renamer.pending();
    assert.ok(terminal, '失败终态已建立');
    assert.equal(terminal.failed, true);
    assert.match(String(terminal.error), /injected_rename_undo_failure/);
    const terminalAttempts = terminal.attempts;
    assert.equal(sched.size, 0, '失败终态下无待执行回调');
    // 对失败终态直接重试。
    const next = services.renamer.retryPendingRename();
    // 返回值如实反映失败终态：非 ok、非 continueOnOldDir:true 普通失败。
    assert.equal(next.retried, false, '返回 retried:false');
    assert.equal(next.reason, 'pending_failed', 'reason 如实反映失败终态');
    assert.notEqual(next.ok, true, '不伪报 ok');
    assert.notEqual(next.continueOnOldDir, true, '不返回 continueOnOldDir:true 普通重试结果');
    // 不重新排队。
    assert.equal(sched.size, 0, '不重新排队');
    // 终态与失败原因保留，attempts 不被当作普通任务递增。
    const after = services.renamer.pending();
    assert.ok(after, '终态保留：pending 非 null');
    assert.equal(after.failed, true, '终态保留：failed:true');
    assert.equal(after.error, terminal.error, '失败原因保留');
    assert.equal(after.attempts, terminalAttempts, '失败终态不被当作普通任务递增 attempts');
    assert.equal(services.repo.getFolder(artistId).rel_path, '旧名', '数据库记录仍旧路径');
  } finally {
    services.repo.transaction = realTransaction;
    fs.renameSync = realRenameSync;
  }
});

// ---- GM-061/seq 570 + GM-175/seq 581：确认移除后按画师清除失败改名任务，其他画师不受影响 ----
// r26 回归：renamer.js 的失败终态闸门（if (job.failed) return pending_failed）拦住直接重试，
// 且既有确认移除流程不清理闭包中的改名任务；画师移除后其失败改名任务永久滞留（pending 仍在、
// reason=pending_failed）。r27 修法落在既有职责：移除收尾显式调用 renamer.clearForArtist(artistId)，
// 对象仍存在时失败终态及原因原样保留（后台回调 / 直接重试的失败闸门语义不变）。
// 两用例在 r26 代码上均须 FAIL；夹具只经真实 API 建立，注入均为运行时方法替换（finally 还原）。

test('GM-061/seq 570 确认移除画师后其失败改名任务随移除被清除，直接重试不再滞留、其他画师不受影响', (t) => {
  const sched = manualScheduler();
  const { libraryRoot, identityRepo, services } = libraryFixture(t, { schedule: sched.schedule });
  // 1. 经真实扫描建立 Old 与另一画师 Other。
  makeFolder(libraryRoot, 'Old', { '123 p0 Old.jpg': A });
  makeFolder(libraryRoot, 'Other', { '456 p0 Other.jpg': B });
  services.scanner.scan();
  const artistId = services.repo.findFolderByRelPath('Old').artist_id;
  const otherId = services.repo.findFolderByRelPath('Other').artist_id;
  const otherFilesBefore = services.repo.listFiles(otherId);
  const otherTreeBefore = listTree(path.join(libraryRoot, 'Other'));
  // 2. 预建 New 制造普通失败，登记一次后台重试。
  const newDir = path.join(libraryRoot, 'New');
  fs.mkdirSync(newDir);
  const first = services.renamer.renameArtistFolder({ artistId, standardName: 'New', oldNames: ['Old'] });
  assert.equal(first.ok, false);
  assert.equal(first.continueOnOldDir, true);
  assert.equal(sched.size, 1, '后台重试已排队一次');
  // 3. 清除障碍，注入事务失败及回退方向移动失败，运行后台回调，建立 failed:true 终态。
  fs.rmdirSync(newDir);
  const realTransaction = services.repo.transaction;
  const realRenameSync = fs.renameSync;
  services.repo.transaction = (fn) => realTransaction.call(services.repo, () => {
    fn();
    throw new Error('injected_transaction_failure');
  });
  fs.renameSync = (from, to) => {
    if (from.startsWith(newDir + path.sep)) throw new Error('injected_rename_undo_failure');
    return realRenameSync(from, to);
  };
  try {
    sched.flush();
    const terminal = services.renamer.pending();
    assert.ok(terminal, '失败终态已建立，任务不丢');
    assert.equal(terminal.failed, true);
    assert.match(String(terminal.error), /injected_rename_undo_failure/, '失败原因可见');
    // 对象仍存在：失败闸门语义保留，直接重试不执行 / 不排队 / 不清空。
    assert.deepEqual(
      services.renamer.retryPendingRename(),
      { retried: false, reason: 'pending_failed' },
      '对象仍存在时保留失败终态及原因',
    );
    assert.equal(services.renamer.pending().failed, true, '直接重试未清空失败终态');
    assert.equal(sched.size, 0, '失败终态下无待执行回调');
  } finally {
    services.repo.transaction = realTransaction;
    fs.renameSync = realRenameSync;
  }
  // 4. 故障注入已还原；Old 此时为空，实际移除并调用既有确认移除流程，再直接重试。
  assert.deepEqual(listTree(path.join(libraryRoot, 'Old')), [], 'Old 目录此时已为空');
  fs.rmdirSync(path.join(libraryRoot, 'Old'));
  const removed = services.removal.removeArtist({ artistId, confirmed: true });
  assert.equal(removed.removed, true);
  // 任务随移除被清除（不依赖直接重试才清理）。
  assert.equal(services.renamer.pending(), null, '移除收尾已清除该画师的失败改名任务');
  const retry = services.renamer.retryPendingRename();
  assert.deepEqual(retry, { retried: false, reason: 'no_pending_rename' }, '直接重试不再返回 pending_failed 滞留');
  assert.equal(sched.size, 0, '未重新排队');
  // 其他画师不受影响：登记、图片、身份记录原样。
  assert.equal(services.repo.getFolder(artistId), null);
  assert.equal(identityRepo.getArtist(artistId), null);
  assert.notEqual(services.repo.getFolder(otherId), null);
  assert.deepEqual(services.repo.listFiles(otherId), otherFilesBefore);
  assert.notEqual(identityRepo.getArtist(otherId), null);
  assert.deepEqual(listTree(path.join(libraryRoot, 'Other')), otherTreeBefore);
});

test('GM-175/seq 581 移除收尾按画师隔离：移除他画师不清除本画师任务，只清除被移除画师的任务', (t) => {
  const sched = manualScheduler();
  const { libraryRoot, services } = libraryFixture(t, { schedule: sched.schedule });
  makeFolder(libraryRoot, 'Old', { '123 p0 Old.jpg': A });
  makeFolder(libraryRoot, 'Other', { '456 p0 Other.jpg': B });
  services.scanner.scan();
  const artistId = services.repo.findFolderByRelPath('Old').artist_id;
  const otherId = services.repo.findFolderByRelPath('Other').artist_id;
  // 预建障碍：为 Old 登记一个普通待重试任务（非失败终态），后台回调不 flush，任务保持在 pending。
  const newDir = path.join(libraryRoot, 'New');
  fs.mkdirSync(newDir);
  const first = services.renamer.renameArtistFolder({ artistId, standardName: 'New', oldNames: ['Old'] });
  assert.equal(first.ok, false);
  assert.equal(first.continueOnOldDir, true);
  assert.equal(services.renamer.pending().artistId, artistId, '任务归属 Old');
  assert.equal(sched.size, 1, '后台重试回调已排队但未执行');
  fs.rmdirSync(newDir);
  // 移除 Other（其他画师）：Old 的改名任务不受影响，继续保留。
  const removedOther = services.removal.removeArtist({ artistId: otherId, confirmed: true });
  assert.equal(removedOther.removed, true);
  assert.equal(services.renamer.pending().artistId, artistId, '移除他画师不终止本画师任务');
  // 移除 Old（任务所属画师）：任务随移除被清除。
  const removedOld = services.removal.removeArtist({ artistId, confirmed: true });
  assert.equal(removedOld.removed, true);
  assert.equal(services.renamer.pending(), null, '只清除被移除画师的关联任务');
  assert.equal(sched.size, 1, '移除未额外排队');
});
````

### 4.5 src/server/library/removal.js

````js
// 画师移除编排（方案 §2.5 / §3.2 纪律 2「移除只经 library/removal.js」；seq 570/576/581/582/583/584）。
// 用户已在盘上移除整个人物文件夹；本域只清在册记录，绝不删除任何本地正式原图文件
//（576(2)/582(3)/587）。封面缓存、下载记录、相似关系、任务终止的执行证据分别在 B06/B05/B04，
// 本批只裁「范围限于该画师」与「可重入」。
import { badRequest } from '../errors.js';

export function createRemoval({ repo, identityRepo, renamer }) {
  // §3.3 显式数组：域间只调用对方导出的 clearForArtist；B04/B05/B06 建好后各自加一行，不引入事件总线。
  const cleanups = [
    (artistId) => identityRepo.clearForArtist(artistId),
    (artistId) => {
      repo.deleteFilesForArtist(artistId);
      repo.deleteFolder(artistId);
    },
  ];

  function removeArtist({ artistId, confirmed }) {
    if (!Number.isInteger(artistId) || artistId <= 0) throw badRequest('invalid_artist_id');
    // 583(3)：未确认前不提前移除。
    if (confirmed !== true) return { removed: false, reason: 'not_confirmed' };
    // 582(4)：清理可重入，重复移除不报错。
    if (!repo.getFolder(artistId)) return { removed: false, reason: 'already_removed' };
    repo.transaction(() => {
      for (const cleanup of cleanups) cleanup(artistId);
    });
    // 570/581：确认移除后的显式收尾——按画师清除其关联改名任务（含失败终态），不留悬挂；
    // 只作用于该画师，其他画师的任务继续。改名任务生命周期的权威实现在 renamer 闭包，本域只调用其公开面。
    renamer.clearForArtist(artistId);
    return { removed: true, artistId, cleanups: cleanups.length };
  }

  return {
    removeArtist,
    cleanupCount: () => cleanups.length,
  };
}
````

### 4.6 src/server/library/routes.js

````js
// /api/library* 路由与库域装配（方案 §2.5 / §5.1）。
// 组合点放在本文件：§2.5 的 9 个库域文件之外不再新建 services.js，main.js 只注入 db / 路径 / 调度。
// 裁定三：本域无任何网络逻辑；GET 只读本地记录，写端点只改本地库与本地文件。
import fs from 'node:fs';
import { badRequest, notFound } from '../errors.js';
import { createLibraryRepository } from './repository.js';
import { createPathConfig } from './path-config.js';
import { createScanner } from './scanner.js';
import { createRenamer } from './renamer.js';
import { createPresence } from './presence.js';
import { createRemoval } from './removal.js';
import { applyRepairPlan } from './repair.js';

// 库域唯一装配入口：每个模块只在此接线，域内依赖单向。
export function createLibraryServices({ db, identityRepo, config, fsOps = fs, schedule }) {
  const repo = createLibraryRepository(db);
  const pathConfig = createPathConfig({ repo, initialRoot: config.libraryRoot, fsOps });
  const renamer = createRenamer({ repo, pathConfig, fsOps, schedule });
  const removal = createRemoval({ repo, identityRepo, renamer });
  const scanner = createScanner({ repo, identityRepo, pathConfig, removal, fsOps });
  const presence = createPresence({ repo, pathConfig, fsOps });
  return { repo, pathConfig, scanner, renamer, presence, removal };
}

export function createLibraryRoutes({ services }) {
  const { repo, pathConfig, scanner, presence } = services;
  return [
    // 只读：图库根、备份目录、切换闸门态、路径可用性（§5.1 GET /library/status）。
    {
      method: 'GET',
      path: '/api/library/status',
      handler: () => ({ status: pathConfig.status() }),
    },
    // 578/580：路径切换（暂存—提交；失败如实呈现为未完成）。
    {
      method: 'POST',
      path: '/api/library/root',
      handler: ({ body }) => {
        if (typeof body?.root !== 'string' || body.root.trim() === '') throw badRequest('root_required');
        pathConfig.stageRoot(body.root);
        return { status: pathConfig.commitRoot() };
      },
    },
    // 575/585/586：手动刷新扫描 + 正式原图存在性核查（同一时机实现点）。
    {
      method: 'POST',
      path: '/api/library/rescan',
      handler: async () => ({ scan: scanner.scan(), presence: await presence.verifyPresence() }),
    },
    // 588：缺失状态下主动点下载直接发起重下，无二次确认；执行与状态更新归 B06，本域只发触发。
    {
      method: 'POST',
      path: '/api/library/redownload',
      handler: ({ body }) => {
        const relPath = body?.relPath;
        if (typeof relPath !== 'string' || relPath === '') throw badRequest('rel_path_required');
        const target = repo.listAllFiles().find((f) => f.rel_path === relPath);
        if (!target) throw notFound('local_file_not_found');
        if (target.present !== 0) throw badRequest('file_not_missing');
        return { triggered: true, pending: true, noConfirmation: true, relPath };
      },
    },
    // seq 497 的库域执行面：清单与批准标记由 M4 的审核工作流提供，本批只落执行器。
    {
      method: 'POST',
      path: '/api/library/repair/:id/apply',
      handler: ({ params, body }) => {
        const plan = body?.plan;
        if (!plan || !Array.isArray(plan.items)) throw badRequest('repair_plan_required');
        const result = applyRepairPlan({
          repo,
          root: pathConfig.root(),
          plan,
          approved: body?.approved === true,
        });
        return { id: params.id, ...result };
      },
    },
  ];
}
````

## 5. 实跑证据（2026-11-06）

### 5.1 必要工程验证：`D:/tmp/r28-mirror` 全量命令与输出

命令（在 `D:/tmp/r28-mirror` 根执行）：

```
node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
```

输出摘录（全文见 `D:/tmp/r28-full.txt`）：

```
✔ GM-061/seq 570 确认移除画师后其失败改名任务随移除被清除，直接重试不再滞留、其他画师不受影响 (87.6688ms)
✔ GM-175/seq 581 移除收尾按画师隔离：移除他画师不清除本画师任务，只清除被移除画师的任务 (61.9452ms)
ℹ tests 151
ℹ suites 0
ℹ pass 151
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 3328.5747
```

`fail = 0`；测试数 **151 项**（与 r27 基线 151 项一致：本版未增 / 未删任何用例、未改任何断言语义）。两条 r27 SR26-B01 回归用例仍 PASS，证明「确认移除后任务随移除被清除、直接重试 `no_pending_rename`」的真实行为未回退。

### 5.2 改动面机器核对（全树逐文件字节比对）

files r27: 57  r28: 57
only in r27: []
only in r28: []
changed: ["src/server/library/renamer.js","tests/integration/library/renamer.test.js"]
  src/server/library/renamer.js  19242 -> 19133 B  sha256=827ca350b8bc10e41ac0a8b9403f32c9cc803cc30d9307b1a22fbbdd291f6f68
  tests/integration/library/renamer.test.js  56850 -> 56843 B  sha256=d48a7184bf58e31c5672fad56d31a25d0f8d51e46593bf3c22e81da9710e5f1a

§4 代码块回读：6 个代码块全部与镜像对应文件逐字节一致（生成器 `VERIFY_ALL true`）。

### 5.3 仓库基线零改动复核（只读）

```
src/server/library/naming.js                           4147 B  11086ca936180aaaadb6d09412e16fdb959060c1d363e077c4ef39dfa385784c
src/server/library/scanner.js                          3639 B  68493e99221a41eb971b4e2e60f7e4690a0e9ba2cdb0701474af5adb42105b13
src/server/library/renamer.js                          9334 B  609badd3e3e7cd499d89d5e20725df12fcf143a5c0478216c8c3dd49fbec3268
tests/integration/library/renamer.test.js             11470 B  295dbf256bec5d861f8deb06002c4eedde131080aabf9b776d5544b1024b1531
```

与接手时首轮读数、r27 §5.4 逐字一致；本版所有改码只发生在 `D:/tmp/r28-mirror`。

### 5.4 `failed` 单点、不可达分支清除与绕过路径复核

r28 镜像全量扫描 'folder_gone' 命中文件数: 0 （产品代码与测试均无该字面量）
r27 镜像同项命中: 2 [src/server/library/renamer.js:247, tests/integration/library/renamer.test.js:933]
'failed' 状态写入（src/，failed: true）: 1
src/server/library/renamer.js:133  pendingRename = { ...pendingRename, failed: true, error: err.message };
'failed' 状态读取（src/，.failed）: 1
src/server/library/renamer.js:242  if (job.failed) return { retried: false, reason: 'pending_failed' };
'repo.deleteFolder(' 调用（src/）: 1 ["src/server/library/removal.js:13"]
测试中绕过构造（repo.deleteFolder / DELETE FROM artist_folder）: 0 []
'clearForArtist' 出现处（src/，定义+公开面+调用，逐字未动）:
src/server/identity/repository.js:248  clearForArtist(artistId) {
src/server/library/removal.js:8  // §3.3 显式数组：域间只调用对方导出的 clearForArtist；B04/B05/B06 建好后各自加一行，不引入事件总线。
src/server/library/removal.js:10  (artistId) => identityRepo.clearForArtist(artistId),
src/server/library/removal.js:28  renamer.clearForArtist(artistId);
src/server/library/renamer.js:374  function clearForArtist(artistId) {
src/server/library/renamer.js:382  clearForArtist,

### 5.5 r27 已闭合项未回退的核对

- SR26-B01：`clearForArtist`（闭包定义 + 公开面）、`removal.js:28` 调用、`routes.js:18`–`:19` 组合根接线逐字未动；两条 r27 回归用例在 r28 全量中仍 PASS（§5.1）。
- SR25-B01：失败终态闸门语句 `if (job.failed) return { retried: false, reason: 'pending_failed' };` 逐字未动；`runBackgroundRetry` 的 `return retryPendingRename()` 逐字未动。
- `cleanups` 数组 / `cleanupCount()`、`mergeArtistFolders` 全文、`UndoFailure` 三入口上抛语义、`renameArtistFolder` 前台契约：逐字未动。
- r19 至 r27 全部既有测试：r28 全量 151/151 全绿（§5.1）。

## 6. 每项改法自证（第 2—5 项）

下列 3 项与 §2 修法一一对应，逐项自证不违反第 2—5 项。

1. **`renamer.js` 删除 `retryPendingRename` 内 `:245`–`:248` 不可达分支（保留 `:244`）**：
   - 第 2 项：不改 `createRenamer` 签名、不改依赖方向；`retryPendingRename` 仍是后台重试唯一职责入口；领域逻辑仍可由 `node --test` 脱离 UI 独立验证；其余 5 文件未改。
   - 第 3 项：这是**删除**一个重复判定，不是新增机制；没有第二套清理、没有覆写 / 旁路 / 兼容层 / 后置迁移；「按画师清除改名任务」仍只有 `clearForArtist` 一个权威实现；未新建文件。
   - 第 4 项：删掉的正是「任务仍待重试、登记已不存在」这一上层已保证不可能的状态判定；保留的 `:244` 有 `:254` 一个真实活读取方，`repo.getFolder` 另有 `:208` / `removal.js:22` 读取方，**不是**死变量、不是无调用方公开面；失败闸门（写 `:133` / 读 `:242`）保持单点，未新增第二处读写；不为「以后可能」写回退。
   - 第 5 项：「目录登记路径」仍只在 DB 表示一次、由 `:244` 一处读取；删分支只动一个函数内 4 行，一个小改动不牵涉多处；未把同一事实在任务对象里重复表示。
2. **`renamer.test.js:933` 注释收敛 1 行**：
   - 第 2 项：测试仍只走既有夹具与真实 API，领域逻辑脱离 UI 验证；产品代码不含测试专用开关。
   - 第 3 项：不新增产品代码分支、不新增机制；不与任何权威实现重复。
   - 第 4 项：只去掉对已删除分支的引用，不改任何断言、不新增判定、不为不存在的场景补用例；产品不可达状态仍不制造可达性。
   - 第 5 项：该事实（分支已删）的修订记录只在方案 §2 与最终报告表示一次，不在测试注释里另写一套 r28 叙述；零断言改动。
3. **必要工程验证、镜像与基线零改动**：
   - 第 2、4 项：验证只跑既有 `node --test` 入口，不改产品代码、不新增校验分支；仓库 `src/` / `tests/` 一个字节未改（§5.3）。
   - 第 3、5 项：不引入兼容层 / 后置迁移，不重复表示事实；r19 至 r27 全部闭合项不回退（§5.5）。

补充（第 5 项）：`rel` / `listSubdirs` / `groupsOf` / `groupDir` / `filePlan` / `planSource` / `undoMoves` / `runBackgroundRetry` / `retryPendingRename` / `mergeArtistFolders` / `clearForArtist` 仍是各自唯一实现。

## 7. 报告末尾逐条表态（五项）

**五项逐条表态（本版改动合起来对五项的自证；方案不作通过条件，最终结论由一审 / 二审按程序给出）：**

1. **功能完整**：SR27-B01 逐条落地且可验证——不可达 `folder_gone` 分支已删（§5.4 产品代码命中 0）、失败终态闸门与 `clearForArtist` 显式清理逐字保留（§5.4）、未制造可达性（§2.3）；全量 `node --test` 151/151 PASS、两条 SR26-B01 回归用例仍 PASS（§5.1），不丢 seq 覆盖，本批 A 块 196 条与既有闭合项未减。判据回 `02_现行规则原件_已修正/` 原件核对，方案不重述规则。
2. **模块化**：依赖单向（`renamer` → 无；`removal` → `renamer` 公开面；`scanner` → `removal`；`routes.js` 唯一组合根接线），职责分层，领域逻辑经 `node --test` 脱离 UI 独立验证；仅 `renamer.js` 一个产品文件改动，`naming.js` / `scanner.js` / `removal.js` / `routes.js` / `main.js` / web 层未改。
3. **禁止补丁套补丁**：修法是删除重复判定，不是叠加；「按画师清除改名任务」仍只有 `clearForArtist` 一个权威实现；无覆写、旁路、兼容层、后置迁移；未新建任何文件（镜像 57 文件、恰 2 既有文件变化，§5.2）；未绕过移除职责另写清理。
4. **禁止给不存在的东西加判定、校验**：删掉的正是不可达分支；保留的 `:244` 有 `:254` 活读取方、`repo.getFolder` 另有读取方，不是死变量、不是无调用方公开面；不对上层已保证的不变量重复校验；失败闸门（写 `:133` / 读 `:242`）保持单点；不为「以后可能」写回退；测试套 0 个绕过构造、未新增绕过路径。
5. **必须留下良好的修改空间**：一个 4 行删除只动一个函数；「失败终态如何拦截」「该画师任务如何清除」「目录登记路径如何取得」各只在一处表示；`failed` / `error` 只在 `pendingRename` 表示一次；既有测试零断言改动，`cleanups` 数组与 `cleanupCount()` 不变。

**改动面清单（文件:行，全部为既有文件）：**

| 文件 | 行 | 改动 |
|---|---|---|
| `src/server/library/renamer.js` | `:245`–`:248`（原） | 删除 4 行不可达 `folder_gone` 分支（`if (!folder) { pendingRename = null; return { retried: false, reason: 'folder_gone' }; }`）；`:244` 取登记保留（`:254` 仍读取） |
| `tests/integration/library/renamer.test.js` | `:933` | 注释收敛 1 行：「位于 folder_gone 之前，」→「拦住直接重试，」；零断言改动 |

未改动：`naming.js`、`scanner.js`、`removal.js`、`routes.js`、其余 51 个镜像文件、仓库 `src/` 与 `tests/`（§5.2 / §5.3）。

**r27 → r28 演进说明**：r27 在既有移除职责补 `clearForArtist` 显式收尾，闭合 SR26-B01；同时 `retryPendingRename` 仍留有 r25 时期的 `folder_gone` 分支——该分支在 r27 的调用链下已不可达（移除成功即清 pending、移除失败登记回滚、盘上消失不改登记），二审据此判 SR27-B01 违反第 4 项。r28 只删这 4 行，失败闸门与移除收尾逐字不动：两条机制各归其责、互不为旁路，改动面收敛到 2 个既有文件。

**送审说明**：本版为 r28 初版，只提交上述理解、实现思路、原要求逐字副本、初版产物与真实自测情况，不自行宣布最终 PASS、不重启生产服务、不写生产库；§1.4 两处口径待核实项（`:244` 保留与 folder_gone 用例数 0）如实登记，未以假设替换原文、未通过改原要求 / 改既有测试判定 / 伪造证据消除 FAIL。等待 Codex 的理解 / 方案审核意见后再展开后续修正；候选修改后由主控按 §5 重走一审、二审。
