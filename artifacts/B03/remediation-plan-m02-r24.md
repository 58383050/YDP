# M2 整改方案 r24（4 文件改后全文候选）

> 形态：整文件覆盖候选（沿用前一轮形态：一次性交「单一自包含、直接可施工」的合并稿全文，不继续增加 delta）。
> 必要工程验证：在按本文件 §4 全文重建的镜像里跑
> `node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"`，核对 `fail = 0`。
> 这是本地必要工程验证，不是唯一验收条件，也不替代逐条回原件的审核；最终结论由一审 / 二审按程序给出。
> 镜像：把 `D:/tmp/r23-mirror`（前一轮作者镜像，143/143 全绿，只复制不修改）整体复制为 `D:/tmp/r24-mirror`；
> 全部改码在 r24-mirror 完成，仓库 `src/`、`tests/` 一个字节未改。
> 本版只提交实跑证据与自证，不自行宣布审核结论。

判据 = 项目最高要求（五项原文照抄，逐条适用）：

1. **功能完整**：本批规则逐条落地且可验证，不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

## 1. 修订说明（对上一轮二审 1 条阻断的根因修复）

| 阻断 | 根因 | 修法落点 |
|---|---|---|
| SR23-B01：改名路径失败状态契约断裂（二审唯一阻断） | `doRename` 在 `moveAll` 把文件全部搬入新目录、`rmdirSync(oldDir)` 删除旧目录之后才跑 `repo.transaction`；事务失败时 `createdNewDir` 已置假，catch 跳过新目录清理、更未把已移动文件搬回旧目录，`throw err` 后 `renameArtistFolder` / `retryPendingRename` 无条件返回 `{ok:false, continueOnOldDir:true, pending:true, error}`。二审实跑反例（预登记 UNIQUE 冲突路径，无需注入）：`ok=false` / `continueOnOldDir=true`，但 `Old exists=false`、文件全在 Target、`folderRecord=Old`；后台重试耗尽后 `pending=null`、队列为空，GM-291 / seq 591「继续使用旧目录正常下载，后台自动重试改名」不成立。另：共享 `moveAll` 的 `UndoFailure` 在改名调用链被收回成 `continueOnOldDir:true` 普通重试结果（`thrown=undefined`）。判据 GM-291 / seq 591、GM-293 / seq 593、五项第 1 项。 | 改名路径改走与 `mergeArtistFolders` 同一权威回退：`doRename` 以 `moveCompleted` 标记「搬移完成」，catch 内按 `moves` 逆序调用既有 `undoMoves`（传入 `oldDirs` 重建旧目录及一层空子目录），旧目录恢复可用后 `continueOnOldDir:true` 的承诺才成立；回退失败由 `undoMoves` 抛 `UndoFailure`，在 `doRename` / `renameArtistFolder` / `retryPendingRename` 三处原样上抛，不收成普通重试结果。落点：§4.3 `doRename` 的 catch、两个调用入口的 catch 首行；§4.4 两条回归用例。 |
| 回归证据（2 条新增用例） | 既有 143 条用例对「改名完成后事务失败未回退」「改名链回退失败被收成普通结果」无断言，需两条能在上一轮代码上 FAIL 的用例证明修复有效。 | §4.4 末尾新增 2 条：(a) 真实 UNIQUE 冲突（预登记冲突路径）→ 事务失败 → 旧目录存在且文件已搬回（含一层子目录）、folderRecord 仍旧路径、返回 `continueOnOldDir:true` 且此时承诺为真；(b) 改名链回退失败 → `assert.throws` 收到上抛 `UndoFailure`（首次改名与后台重试两入口），非 `continueOnOldDir:true` 返回。 |

派单 6 条要求逐条落地：

1. **完成后失败走同一权威回退**：`doRename` 声明 `moveCompleted`（`moveAll` 成功后置真）与 `oldDirs`（`groupsOf(oldDir)` 枚举到的旧目录各组，含空子目录）；catch 在 `if (moveCompleted)` 下调用既有 `undoMoves(fsOps, moves, moves.length, oldDirs)`，按记录逆序把文件搬回旧目录、以 `mkdirSync(dir, { recursive: true })` 重建旧目录与一层空子目录。旧目录恢复存在且文件就位后，`continueOnOldDir:true` 才兑现 GM-291 / seq 591 的下载承诺；返回值语义不变（仍是普通重试结果）。
2. **回退失败在改名链同样上抛**：`undoMoves` 回退任一步失败统一抛 `UndoFailure`；`doRename` catch 首行 `if (err instanceof UndoFailure) throw err;` 对进入 catch 的该信号原样上抛、不清理、不返回；`renameArtistFolder` 与 `retryPendingRename` 的 catch 首行同款守卫，使调用方收到抛出的异常而非 `continueOnOldDir:true` 普通重试结果。与 `mergeArtistFolders` 的 catch 同一语义、同一信号，不新建第二套处理。
3. **回退复用既有 undoMoves**：不为改名另写一份回退；`undoMoves` 仍是唯一权威回退实现（含 `dirs` / `sourceDirs` 重建），合并与改名两条完成后失败路径共用同一函数、同一 `UndoFailure`。
4. **新增 2 条回归用例**：如 §4.4；(a) 只经真实 API 预登记 UNIQUE 冲突路径、无产品代码测试开关，(b) 注入只发生在运行时替换 `repo.transaction` / `fs.renameSync`（均在 `finally` 还原）。两用例在上一轮代码副本上复跑为 FAIL（§5.2）。
5. **retryPendingRename 失败路径同样核对**：该入口经 `doRename` 调用，确存在「搬移后失败」场景，由同一 `doRename` 回退承接（同契约处理），catch 首行同款 `UndoFailure` 守卫；不另加 `moveCompleted` 判定、不另写回退、不为不存在的场景新增判定（第 4 项）。§5.3 [3] 探针核对。
6. **必要工程验证**：`D:/tmp/r24-mirror` 全量 `node --test` `fail = 0`（145 条）；两条新用例在上一轮代码副本复跑为 FAIL（退出码 1）；仓库 `src/`、`tests/` 一个字节未改（§5.4 基线哈希可核）。

不扩面说明：改动只落在 `library/renamer.js` 的 `doRename`（含 `oldDirs` / `moveCompleted` 声明、catch）与 `renameArtistFolder` / `retryPendingRename` 的 catch 首行，以及其集成测试；`naming.js` / `scanner.js` 逐字未动（§3 哈希可核）。`mergeArtistFolders` 的 `UndoFailure` 三路径语义、SR21-B01 双故障通道（`firstFailure` / `cleanup`）、回退成功 `error = err`、r19 至 r22 全部闭合项（全组 `filePlan`、`takenByGroup`、`isSelf`、空子目录、双源同名 dedupe、`moveCompleted`）一律不回退；`filePlan` / `takenByGroup` / `groupsToCreate` / `createdGroups` / `isTargetSource` / `rel` / `listSubdirs` / `groupsOf` / `groupDir` 逐字未动。

## 2. 每项改法自证（第 2—5 项）

下列 6 项与 §1 派单 6 条一一对应，逐项自证不违反第 2—5 项。

1. **完成后失败走同一权威回退**（`doRename` 的 `moveCompleted` / `oldDirs` 声明 + catch 内 `if (moveCompleted) undoMoves(...)`）：
   - 第 2 项：`undoMoves` 是既有模块内函数，改名不引入 UI / 网络依赖，领域逻辑仍可由 `node --test` 独立验证；`naming.js` / `scanner.js` 与其余模块未改，依赖单向不变。
   - 第 3 项：回退仍是唯一一处 `undoMoves` 权威实现，改名不另写回退、不建覆写 / 旁路 / 兼容层 / 后置迁移；`oldDirs` 只是把「搬移前枚举到的旧目录各组」作为 `dirs` 入参复用同一函数，与合并的 `sourceDirs` 同一口径。
   - 第 4 项：`if (moveCompleted)` 是「文件是否已在目标、需不需要回退」的真实分派，不是对上层已保证不变量的重复校验；`undoMoves` 的 `dirs` 重建沿用原样，未为「以后可能」新增分支。
   - 第 5 项：「完成后是否需要回退」只在 `moveCompleted` 表示一次，「按哪份目录重建」只在 `oldDirs` 表示一次；改回退口径只动 `undoMoves`，一个小改动不牵涉多处。
2. **回退失败在改名链同样上抛**（`doRename` / `renameArtistFolder` / `retryPendingRename` 三处 catch 首行 `if (err instanceof UndoFailure) throw err;`）：
   - 第 2 项：不新增公开面、不改三函数签名与返回形状；`UndoFailure` 仍是模块内局部类。
   - 第 3 项：与 `mergeArtistFolders` 的 catch 同一信号、同一语义，不新建第二套错误处理 / 第二套回退 / 第二套错误通道；三处是同一分派在三个收敛点的落地。
   - 第 4 项：`instanceof` 是对「调用方必须收到回退失败信号」的真实分派，不是对上层已保证不变量的重复校验；守卫只在异常确为 `UndoFailure` 时生效，不写不可达分支。
   - 第 5 项：「是否原样上抛」只在 catch 首行决定一次；改上抛策略只动这三行，不动其它逻辑。
3. **回退复用既有 undoMoves**：第 3 项核心，见第 1 项自证；`undoMoves` 的 `dirs` 重建（含 `sourceDirs`）原样复用，未为改名另写一份。第 2、4、5 项同上，无新增公开面、无新增判定、无重复事实。
4. **新增 2 条回归用例**：
   - 第 2 项：只走既有夹具与真实仓库 / 文件 API，领域逻辑脱离 UI 验证；(a) 复用既有 GM-006 回退用例的「预登记 UNIQUE 冲突路径」口径，(b) 复用既有注入口径（运行时方法替换 + `finally` 还原），产品代码不含测试专用开关。
   - 第 4 项：注入只针对真实可达的失败路径，不为不存在的场景新增判定；两用例在上一轮代码副本复跑为 FAIL（§5.2）。
   - 第 3、5 项：用例不新增产品代码分支、不重复表示任何事实。
5. **retryPendingRename 失败路径同样核对**：
   - 第 4 项：该入口经 `doRename` 调用，确存在搬移后失败场景，由同一 `doRename` 回退承接，只加同款 `UndoFailure` 守卫；不另加 `moveCompleted` 判定、不另写回退、不为不存在的场景新增判定。
   - 第 2、3、5 项：不新增公开面、不新建第二套处理、不重复事实；§5.3 [3] 探针核对。
6. **必要工程验证与零改动**：
   - 第 2、4 项：验证只跑既有 `node --test` 入口，不改产品代码、不新增校验分支；仓库 `src/` / `tests/` 一个字节未改（§5.4）。
   - 第 3、5 项：不引入兼容层 / 后置迁移，不重复表示事实。

补充（命名 / 扫描两文件未改，第 2 项）：§3 中 `naming.js` / `scanner.js` 字节数与 SHA256 与上一轮 §3 完全相同；既有 19 条 renamer 集成用例与其余库域 / 身份域 / 单元用例全部通过（§5.1）。补充（修改空间，第 5 项）：`rel` / `listSubdirs` / `groupsOf` / `groupDir` / `filePlan` / `planSource` / `undoMoves` 仍是各自唯一实现。

## 3. 候选文件清单（字节数 + SHA256 全值）

| 文件 | 字节 | SHA256 |
|---|---|---|
| `src/server/library/naming.js` | 4435 | `d1bccc5b76194da2a653c1834557528ee605df4616f0dfa0667ce20478131a71` |
| `src/server/library/scanner.js` | 4442 | `bae42239faced66be48e3239eb81e73b239d3bfc2ea54565361c5344b7bc13f0` |
| `src/server/library/renamer.js` | 17000 | `ce2d15e65bcca52e2231025680d1bf983d69c95e05354413b79338cb57987594` |
| `tests/integration/library/renamer.test.js` | 37090 | `e483f8c4a22a6e807d74b175f3c307837b3b711ae10fbd52851ec4942d52daff` |

> 全部从 `D:/tmp/r24-mirror` 逐字节读取（LF、无 BOM）。`naming.js` / `scanner.js` 字节数与哈希与上一轮 §3 完全相同，证明本版未触碰这两份文件；`renamer.js`（15776 → 17000）与 `renamer.test.js`（30528 → 37090）是本版唯二改动。

## 4. 文件改后全文

### 4.1 src/server/library/naming.js

```js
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
```

### 4.2 src/server/library/scanner.js

```js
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
```

### 4.3 src/server/library/renamer.js

```js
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

  // 567 [选择](11) / 589 / 593：先建新名再切换，失败保留原名。
  function doRename({ artistId, folderRelPath, newFolderName, standardName, oldNames }) {
    const oldDir = path.join(root(), folderRelPath);
    const newDir = path.join(root(), newFolderName);
    if (newDir === oldDir) return { renamed: false, files: [], from: folderRelPath, to: newFolderName };
    if (fsOps.existsSync(newDir)) throw new Error('target_folder_exists');
    fsOps.mkdirSync(newDir);
    const groups = groupsOf(fsOps, oldDir);
    // 改名失败回退时按此重建旧目录（含一层空子目录），与合并回退的 sourceDirs 同一口径。
    const oldDirs = groups.map((g) => groupDir(oldDir, g));
    const moves = [];
    let moveCompleted = false;
    try {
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
      if (fsOps.existsSync(newDir)) {
        // 失败收敛为「仍是原名」：文件已回旧目录，清掉空的新目录。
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
      schedule(() => retryPendingRename());
      return { ok: false, continueOnOldDir: true, pending: true, error: err.message };
    } finally {
      gate.resume('rename');
    }
  }

  // 591(2)(3)：后台有界重试；成功后切到新目录，已下载文件按 593 迁移/改名。
  function retryPendingRename() {
    if (!pendingRename) return { retried: false, reason: 'no_pending_rename' };
    const job = pendingRename;
    job.attempts += 1;
    const folder = repo.getFolder(job.artistId);
    if (!folder) {
      pendingRename = null;
      return { retried: false, reason: 'folder_gone' };
    }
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
      schedule(() => retryPendingRename());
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

  return {
    renameArtistFolder,
    retryPendingRename,
    mergeArtistFolders,
    pending: () => (pendingRename ? { ...pendingRename } : null),
  };
}
```

### 4.4 tests/integration/library/renamer.test.js

```js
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
      assert.throws(
        () => sched.flush(),
        isUndoFailure,
        'retryPendingRename 回退失败同样上抛 UndoFailure，非 continueOnOldDir:true 返回',
      );
      assert.equal(services.pathConfig.status().paused, false, 'finally 仍恢复闸门');
    } finally {
      restore();
    }
  }
});

```

## 5. 实跑证据（D:/tmp/r24-mirror，2026-11-06）

### 5.1 必要工程验证：全量命令与输出

命令（在 `D:/tmp/r24-mirror` 根执行）：

```
node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
```

全量输出摘要：

```
ℹ tests 145
ℹ suites 0
ℹ pass 145
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 2545.4069
```

145 = 上一轮 143 条 + 新增 2 条回归用例；既有 19 条 renamer 集成用例与库域 / 身份域 / 单元其余用例全部通过，其中「正向移动失败且 moveAll 内部回退失败时原样上抛 UndoFailure」「双故障清理异常不吞」「真实 UNIQUE 冲突致合并回退」等二审确认有效项逐条保留通过。两条新用例在本镜像均通过：

```
✔ GM-291/seq 591 改名遇真实 UNIQUE 冲突致事务失败后权威回退，旧目录真实可用、continueOnOldDir 承诺成立 (61.935ms)
✔ GM-291/seq 591 改名链回退失败原样上抛 UndoFailure，不收成 continueOnOldDir:true 普通重试结果 (100.0923ms)
```

此结果是本地必要工程验证，不是唯一验收条件。

### 5.2 两条新用例在上一轮代码镜像复跑为 FAIL

复跑镜像：`D:/tmp/r24-repro-mirror` 是 `D:/tmp/r23-mirror` 的逐字节副本（`src/` 全部 57 个文件逐字节一致，0 差异），仅把 `tests/integration/library/renamer.test.js` 替换为本版 §4.4 的用例文件（37090 B / SHA256 `e483f8c4…daff`）；`src/` 保持上一轮代码（`renamer.js` 15776 B / `a09005fb…e66d`，可核）。目的是让两条新用例跑在上一轮代码上，同时 `D:/tmp/r23-mirror` 本身一个字节不改（§5.4 复核其仍为 143/143）。

全量命令汇总（`node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"`，退出码 1）：

```
ℹ tests 145
ℹ suites 0
ℹ pass 143
ℹ fail 2
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 2727.1098
```

仅跑该文件的完整输出（`node --test tests/integration/library/renamer.test.js`，退出码 1）：

```
✔ 565 同一画师多文件夹可安全合并，保留不同图片及原始编号/页码/格式，失败注入不丢图 (87.0976ms)
✔ 565 合并失败或中断时图片不丢失、不损坏（失败注入，回退已移动项） (53.6983ms)
✔ 567 自动标准名与既有文件夹名不同时执行安全重命名，允许覆盖人工命名 (53.1673ms)
✔ 589 标准名变化时原文件夹自动改名为新名，图片随之保留并改名，后续下载落新目录 (57.6232ms)
✔ 590 改名期间短暂暂停保存，改名成功后自动恢复，暂停窗口不产生写旧目录的新文件 (45.7423ms)
✔ 591 改名失败继续旧目录下载、后台有界重试、成功后切新目录并迁移 (54.9714ms)
✔ 591 改名失败重试为内置有界重试，耗尽后收敛终止、不留悬挂任务 (46.1251ms)
✔ 593 目录名与已有图片名同步替换，保留编号/格式/内容并同步路径，同名冲突不覆盖不丢图 (58.1306ms)
✔ D019:36 一层子目录本身不产生记录，其内文件按画师目录名入库 (46.8182ms)
✔ D019:42 合并时只在一侧存在的一层子目录保留结构、内部文件改标准名，空目录也保留 (59.2864ms)
✔ D019:42 两侧都有的同名子目录按文件并入同一组，同名冲突不覆盖不丢图 (76.7808ms)
✔ D019:42 目标目录本身也是来源之一时其文件不改名、不与自己冲突加后缀 (48.8367ms)
✔ D019:43 多来源同名子目录同名文件各保留一份，规划期占用可见、无字节覆盖 (66.508ms)
✔ D019:42 一侧独有子目录内文件改标准名、子目录结构保留 (65.2784ms)
✔ GM-006/seq 565 真实 UNIQUE 冲突致 repo.transaction 失败后权威回退，文件系统与记录回到合并前 (75.8529ms)
✔ GM-006/seq 565 repo.transaction 注入异常致失败后权威回退，文件系统与记录回到合并前 (75.3142ms)
✔ GM-006/seq 565 删源目录阶段失败后权威回退，文件系统与记录回到合并前 (62.3458ms)
✔ GM-006/seq 565 双故障（事务失败 + 目标目录清理失败）清理异常不吞、返回 error 可见清理失败、目标残留如实暴露 (65.7811ms)
✔ GM-006/seq 565 正向移动失败且 moveAll 内部回退失败时原样上抛 UndoFailure，不返回 ok:false/moved:0 (53.405ms)
✖ GM-291/seq 591 改名遇真实 UNIQUE 冲突致事务失败后权威回退，旧目录真实可用、continueOnOldDir 承诺成立 (59.0897ms)
✖ GM-291/seq 591 改名链回退失败原样上抛 UndoFailure，不收成 continueOnOldDir:true 普通重试结果 (43.0567ms)
ℹ tests 21
ℹ suites 0
ℹ pass 19
ℹ fail 2
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1434.7638

✖ failing tests:

test at tests\integration\library\renamer.test.js:608:1
✖ GM-291/seq 591 改名遇真实 UNIQUE 冲突致事务失败后权威回退，旧目录真实可用、continueOnOldDir 承诺成立 (59.0897ms)
  AssertionError [ERR_ASSERTION]: 旧目录恢复存在
  
  false !== true
  
      at TestContext.<anonymous> (file:///D:/tmp/r24-repro-mirror/tests/integration/library/renamer.test.js:626:10)
      at Test.runInAsyncScope (node:async_hooks:227:14)
      at Test.run (node:internal/test_runner/test:1402:25)
      at Test.processPendingSubtests (node:internal/test_runner/test:974:18)
      at Test.postRun (node:internal/test_runner/test:1542:19)
      at Test.run (node:internal/test_runner/test:1467:12)
      at async Test.processPendingSubtests (node:internal/test_runner/test:974:7) {
    generatedMessage: false,
    code: 'ERR_ASSERTION',
    actual: false,
    expected: true,
    operator: 'strictEqual',
    diff: 'simple'
  }

test at tests\integration\library\renamer.test.js:637:1
✖ GM-291/seq 591 改名链回退失败原样上抛 UndoFailure，不收成 continueOnOldDir:true 普通重试结果 (43.0567ms)
  AssertionError [ERR_ASSERTION]: Missing expected exception (isUndoFailure): 调用方收到上抛的 UndoFailure（携带回退失败原因），而非 continueOnOldDir:true 返回
      at TestContext.<anonymous> (file:///D:/tmp/r24-repro-mirror/tests/integration/library/renamer.test.js:670:14)
      at Test.runInAsyncScope (node:async_hooks:227:14)
      at Test.run (node:internal/test_runner/test:1402:25)
      at Test.processPendingSubtests (node:internal/test_runner/test:974:18)
      at Test.postRun (node:internal/test_runner/test:1542:19)
      at Test.run (node:internal/test_runner/test:1467:12)
      at async Test.processPendingSubtests (node:internal/test_runner/test:974:7) {
    generatedMessage: false,
    code: 'ERR_ASSERTION',
    actual: undefined,
    operator: 'throws',
    diff: 'simple'
  }
```

读数：(a) `actual: false / expected: true / 旧目录恢复存在` —— 上一轮代码在事务失败后旧目录已被删除且未回退，正是二审反例 `Old exists=false`；(b) `actual: undefined / operator: 'throws' / Missing expected exception` —— 上一轮代码把回退失败信号收成 `continueOnOldDir:true` 普通重试结果，调用方未收到任何异常。本版让完成后失败走权威回退、回退失败原样上抛后，同一两条用例在 `D:/tmp/r24-mirror` 通过（§5.1 / §5.3）。

### 5.3 触发点核对探针（r24 镜像）

探针 `D:/tmp/r24-trace.mjs` 用同一份 `D:/tmp/r24-mirror` 夹具分别跑四条路径，打印抛出的异常 / 返回值 / 回退后状态（实跑输出）：

```
[1 UNIQUE] r = {"ok":false,"continueOnOldDir":true,"pending":true,"error":"UNIQUE constraint failed: local_file.artist_id, local_file.rel_path"}
[1 UNIQUE] oldExists = true
[1 UNIQUE] newExists = false
[1 UNIQUE] treeRestored = true
[1 UNIQUE] emptySubdirRestored = true
[1 UNIQUE] folderRelPath = 旧名
[1 UNIQUE] queuedRetries = 1
[2 回退失败] thrown = UndoFailure / undo_failed: injected_rename_undo_failure / cause=injected_rename_undo_failure
[2 回退失败] returned = NO_RETURN
[2 回退失败] queuedRetries = 0
[3 retry 回退失败] first = {"ok":false,"continueOnOldDir":true,"pending":true,"error":"target_folder_exists"}
[3 retry 回退失败] thrown = UndoFailure / undo_failed: injected_rename_undo_failure / cause=injected_rename_undo_failure
[3 retry 回退失败] returned = NO_RETURN
[4 合并不回退] thrown = UndoFailure / undo_failed: injected_moveAll_undo_failure
[4 合并不回退] returned = NO_RETURN
[4 合并不回退] createdGroupsRemain = true
```

读数：[1] 真实 UNIQUE 冲突致事务失败后，`r` 仍是 `ok:false / continueOnOldDir:true / pending:true` 的普通重试结果（返回值语义不变），但 `oldExists = true`、`treeRestored = true`、`emptySubdirRestored = true`、`newExists = false`、`folderRelPath = 旧名`、`queuedRetries = 1` —— 旧目录与一层子目录已重建、文件逐字节搬回、新目录无残留，后台重试不会撞 `target_folder_exists`，GM-291 / seq 591 的承诺为真。[2] 首次改名入口回退失败抛 `UndoFailure`（携带 `injected_rename_undo_failure`）、`returned = NO_RETURN`、`queuedRetries = 0`，未收成普通重试结果。[3] 后台重试入口回退失败同样抛 `UndoFailure`、无返回，确认 `retryPendingRename` 同契约。[4] 合并路径 `moveAll` 内部回退失败仍原样抛 `UndoFailure`、无返回、`createdGroupsRemain = true`（清理未执行），二审确认有效项未回退。

### 5.4 仓库基线与上一轮作者镜像零改动复核

仓库 `src/`、`tests/` 四文件复算（与上一轮 §5.4 绑定值一致，审核方可独立复算）：
`naming.js` 4147 B / `11086ca9…784c`；`scanner.js` 3639 B / `68493e99…5b13`；
`renamer.js` 9334 B / `609badd3…3268`；`renamer.test.js` 11470 B / `295dbf25…1531`。

`D:/tmp/r23-mirror` 四文件复算（与上一轮 §3 一致）：
`naming.js` 4435 B / `d1bccc5b…a71`；`scanner.js` 4442 B / `bae42239…13f0`；
`renamer.js` 15776 B / `a09005fb…e66d`；`renamer.test.js` 30528 B / `d1163e5f…b162`。

`D:/tmp/r24-mirror` 复制自 `D:/tmp/r23-mirror` 后逐文件复算 57 个文件、0 差异（复制只做拷贝、不改原镜像）；复跑后再次在 `D:/tmp/r23-mirror` 跑全量，仍为：

```
ℹ tests 143
ℹ suites 0
ℹ pass 143
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 2441.0952
```

证明作者镜像零改动、只复制未修改；仓库 `src/`、`tests/` 仅由本文件 §4 的全文体现候选，实际字节未改。

### 5.5 旧目录删除阶段失败的补充核对

派单第 1 条的「旧目录删除 / 事务失败」两个触发点共用同一 `moveCompleted` 回退；§5.3 [1] 已核事务失败，本节用独立探针 `D:/tmp/r24-check-rmdir.mjs` 单独核删旧目录阶段失败：运行时替换 `fs.rmdirSync`，仅对旧目录顶层删除抛 `injected_rmdir_failure`（`finally` 还原），其余真实执行。实跑输出：

```
r = {"ok":false,"continueOnOldDir":true,"pending":true,"error":"injected_rmdir_failure"}
oldExists = true
newExists = false
treeRestored = true
emptySubdirRestored = true
folderRelPath = 旧名
```

读数：删旧目录阶段失败时同样按 `moves` 逆序把文件搬回、重建旧目录及一层空子目录（`oldExists` / `treeRestored` / `emptySubdirRestored` 全为真），新目录无残留、目录记录仍为旧路径，返回仍是 `ok:false / continueOnOldDir:true / pending:true` 的普通重试结果 —— 与事务失败同一权威回退、同一返回值语义。

## 6. 报告末尾逐条表态（五项）

1. **功能完整（第 1 项）**：上一轮二审唯一阻断（改名路径失败状态契约断裂）闭合：`doRename` 完成后的失败按 `moves` 逆序把文件搬回旧目录、重建旧目录及一层空子目录，`continueOnOldDir:true` 的承诺在旧目录真实可用后才成立；`UndoFailure` 在改名调用链原样上抛、不再被收成普通重试结果。GM-291 / seq 591「继续使用旧目录正常下载，后台自动重试改名」与 GM-293 / seq 593「同步路径」逐条落地且不丢 seq 覆盖。全量 145 用例（上一轮 143 + 新增 2）`fail = 0`，既有 19 条 renamer 集成用例与其余用例全部保留通过；两条新用例在上一轮代码镜像复跑为 FAIL（§5.2）；§5.3 探针核对四条路径的抛出 / 返回 / 回退后状态。其余已通过项一律未回退：合并路径 `UndoFailure` 三路径语义（内部 / 外层回退失败上抛、零清理）、SR21-B01 双故障通道、回退成功 `error = err`、r19 至 r22 全部闭合项。
2. **模块化（第 2 项）**：改动只落在 `library/renamer.js`（`doRename` 的声明与 catch、两个调用入口的 catch 首行）与其集成测试；`naming.js` / `scanner.js` 未改（§3 哈希可核），依赖单向不变；领域逻辑仍可脱离 UI 由 `node --test` 独立验证，新用例只走既有夹具与真实仓库 / 文件 API。
3. **禁止补丁套补丁（第 3 项）**：合并的唯一权威实现仍是 `mergeArtistFolders` + `filePlan`，回退的唯一权威实现仍是 `undoMoves` 一处（改名复用同一函数、同一 `dirs` 重建）；`UndoFailure` 只定义一次、只在一处抛出、在三个收敛点同义识别；没有第二套回退、第二套错误处理、覆写 / 旁路 / 兼容层 / 后置迁移；不靠新建文件装修补。
4. **禁止给不存在的东西加判定、校验（第 4 项）**：`UndoFailure` 是模块内局部类，无无调用方的公开面；catch 首行 `instanceof` 与 `if (moveCompleted)` 都是对真实可达分派的判定，不是对上层已保证不变量的重复校验；删除了上一轮 `createdNewDir` 这一冗余标记，未写不可达分支、未为「以后可能」加回退；`retryPendingRename` 不另加判定（其搬移后失败场景由同一 `doRename` 承接）。
5. **必须留下良好的修改空间（第 5 项）**：「回退是否失败」只在 `UndoFailure` 表示一次，「是否原样上抛」只在各 catch 首行决定一次，「完成后是否需要回退」只在 `moveCompleted` 表示一次，「按哪份目录重建」只在 `oldDirs` / `sourceDirs` 表示一次；改回退实现只动 `undoMoves`，改触发只动 `doRename` / `mergeArtistFolders` 各自的 `if (moveCompleted)` 调用，改收敛策略只动 catch 首行，一个小改动不牵涉多处；同一事实不在多处重复表示。

以上为本地实跑证据与自证，非审核结论；最终 PASS 由一审 / 二审按程序裁定。
