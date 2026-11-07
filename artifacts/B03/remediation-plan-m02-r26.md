# M2 整改方案 r26（4 文件改后全文候选）

> 形态：整文件覆盖候选（沿用前一轮形态：一次性交「单一自包含、直接可施工」的合并稿全文，不继续增加 delta）。
> 必要工程验证：在按本文件 §4 全文重建的镜像里跑
> `node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"`，核对 `fail = 0`。
> 这是本地必要工程验证，不是唯一验收条件，也不替代逐条回原件的审核；最终结论由一审 / 二审按程序给出。
> 镜像：把 `D:/tmp/r25-mirror`（前一轮作者镜像，147/147 全绿，只复制不修改）整体复制为 `D:/tmp/r26-mirror`；
> 全部改码在 r26-mirror 完成，仓库 `src/`、`tests/` 一个字节未改。
> 本版只提交实跑证据与自证，不自行宣布审核结论。

判据 = 项目最高要求（五项原文照抄，逐条适用）：

1. **功能完整**：本批规则逐条落地且可验证，不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

## 1. 修订说明（对上一轮二审 1 条阻断的根因修复）

前一轮候选 `artifacts/B03/remediation-plan-m02-r25.md`（99734 B / SHA256 `ccec7e7a…1298d`）一审 PASS、二审 FAIL，1 条阻断有独立实跑反例，按根因修复、单一权威实现处理。

| 阻断 | 根因与二审反例 | 修法落点 |
|---|---|---|
| SR25-B01：失败终态未约束重试生命周期 | 上一轮 `runBackgroundRetry` 把 `UndoFailure` 收敛为 `pendingRename={...,failed:true,error}`，但 `failed` 在产品代码只有写入、无任何执行路径消费：已排队的旧回调仍把失败终态当普通任务继续执行 / 排队 / 耗尽清空。二审实跑反例一（真实默认调度，预建 `New` 目录连续两次 `renameArtistFolder` 各排队一个定时器，清障碍后注入事务失败 + 回退失败）：三个回调依次执行 `RETRY_ENTRY_PENDING attempts=1/2(failed)/3(failed)`，最终 `PROCESS_SURVIVED` 后 `PENDING=null`，数据库仍登记 `Old`、图片留在 `New`，任务与失败原因全丢。反例二（对失败终态直接调 `retryPendingRename`）：`NEXT_DIRECT_RETRY={ok:false,attempts:2,continueOnOldDir:true,error:target_folder_exists}` 重新排队，后续同样清空。独立断言 6/4/2（两项分别因 `pending=null`、重新排队数 `1!==0` 失败）。判据 GM-291/seq 591、GM-293/seq 593、五项第 1 项；核对口径是本修法是否兑现自身承诺（失败终态、不再排队、任务不丢、不重新收成普通重试结果）。 | 在既有重试职责内统一约束失败终态生命周期（单一权威实现）：`retryPendingRename` 入口在 `!pendingRename` 判定之后加单点守卫——见到 `job.failed===true` 即 `return { retried: false, reason: 'pending_failed' }`，不执行 `doRename`、不 `schedule` 新重试、不置 `pendingRename=null`，返回值如实反映「任务处于失败终态」，与普通失败（`ok:false` / `continueOnOldDir:true`）可区分且不伪报。后台回调（`runBackgroundRetry`）经同一入口命中该闸门，并把 `retryPendingRename` 的返回值如实转发；`UndoFailure` 承接语义不变（写失败终态、不再排队）。落点：§4.3 `retryPendingRename` 入口守卫、`runBackgroundRetry` 的 `return retryPendingRename()`。 |

派单 5 条要求逐条落地：

1. **失败终态统一闸门（派单 1）**：`retryPendingRename` 入口 `if (job.failed) return { retried: false, reason: 'pending_failed' };` 是失败终态生命周期的唯一闸门。后台回调（`runBackgroundRetry`）与直接重试（`retryPendingRename` 直接调用）都经此入口：见到失败终态即不执行（不调 `doRename`）、不排队（不 `schedule`）、不清空（不置 `null`），返回值 `{retried:false,reason:'pending_failed'}` 如实反映「任务处于失败终态」，与普通失败（`{ok:false,attempts,continueOnOldDir:true,error}`）可区分且不伪报。失败任务与 `error` 原因保留在 `pendingRename`，不因重试耗尽或后续回调清空（§5.3 [2][3] 实跑）。
2. **前台首入口与承接语义不变（派单 2）**：`renameArtistFolder` 首入口逐字未动——`UndoFailure` 仍上抛；普通失败仍登记 `pendingRename` 并排队一次、返回 `continueOnOldDir:true`。`runBackgroundRetry` 的 `try / catch` 承接语义逐字保留——`UndoFailure` 仍写失败终态、不再排队；唯一新增是把 `retryPendingRename()` 的返回值 `return` 出去（不改变承接行为）。
3. **不新增第二套调度 / 不加 UI / 端点（派单 3）**：无新调度机制、无新公开面、无 UI / 端点；约束落在既有 `retryPendingRename` 内一处守卫，后台回调不另设闸门（避免同一规则两处实现）。
4. **新增 2 条回归用例（派单 4）**（§4.4 末尾）：(a) 预建障碍连续两次改名排队两个后台回调 → 清障碍 → 注入事务失败 + 回退失败 → flush 全部回调，断言失败终态保留（`pending` 非 null、`failed:true`、`error` 可见）、未被后续回调清空或重新排队、数据库记录仍旧路径、无未捕获异常；(b) 对失败终态直接调 `retryPendingRename`，断言返回值如实反映失败终态（`retried:false` / `reason:'pending_failed'`，非 `continueOnOldDir:true` 普通失败）、不重新排队、终态与失败原因保留、`attempts` 不被当作普通任务递增。两用例在上一轮代码副本复跑为 FAIL（§5.2）。
5. **必要工程验证与零改动（派单 5）**：`D:/tmp/r26-mirror` 全量 `node --test` `fail = 0`（149 条 = 上一轮 147 + 新增 2）；两条新用例在上一轮代码副本复跑为 FAIL（退出码 1，§5.2 附实跑输出）；仓库 `src/`、`tests/` 一个字节未改（§5.4 基线哈希可核）；`D:/tmp/r25-mirror` 只复制不修改、复跑仍 147/147。

不扩面说明：改动只落在 `library/renamer.js`（`retryPendingRename` 入口守卫；`runBackgroundRetry` 的 `return retryPendingRename()`）与其集成测试；`naming.js` / `scanner.js` 逐字未动（§3 哈希可核）；`mergeArtistFolders` 全文未动。二审确认有效项一律不回退：SR24-B01/B02 两条原始反例修复（单回调后台边界、自建空目标清理）、`UndoFailure` 三入口前台契约、`runBackgroundRetry` 唯一后台实现、`mergeArtistFolders` 全文、r19 至 r22 全部闭合项、r24 / r25 既有测试（§5.5 可核）。一审非阻断项按裁定保留不改：N1 测试 :605 注释、N2 用例 (a) 标题措辞、N5 判据栏措辞、N6「等价覆盖」措辞（本轮改动未触及相应位置，不顺手改，避免扩大改动面）；N3 `existsSync` 恒真不升级、不整改。

## 2. 每项改法自证（第 2—5 项）

下列 5 项与 §1 派单 / 修法一一对应，逐项自证不违反第 2—5 项。

1. **`retryPendingRename` 入口失败终态单点守卫**（SR25-B01）：
   - 第 2 项：只新增模块内一处判定，不改 `createRenamer` 签名、不改 `pending()` 形状之外的公开面；领域逻辑仍可由 `node --test` 脱离 UI 独立验证；`naming.js` / `scanner.js` / `routes.js` / `main.js` 未改，依赖单向不变。
   - 第 3 项：失败终态生命周期的权威实现只有这一处守卫；后台回调与直接重试共用同一入口，不为后台另设闸门；没有第二套调度、第二套错误处理、覆写 / 旁路 / 兼容层 / 后置迁移；不靠新建文件装修补。
   - 第 4 项：`job.failed` 是产品代码已写入的真实状态（`runBackgroundRetry` 的 catch 写 `failed:true`），此处是对真实可达状态的消费，不是对上层已保证不变量的重复校验；不新增产品代码测试开关、不写不可达分支、不为「以后可能」加回退。
   - 第 5 项：「失败终态如何拦截」只在 `retryPendingRename` 一处表示；改拦截策略只动这一个守卫，一个小改动不牵涉多处；`failed` / `error` 只在 `pendingRename` 表示一次。
2. **`runBackgroundRetry` 的 `return retryPendingRename()`**：
   - 第 2、3 项：不新增公开面、不改变承接语义（`catch` 仍写失败终态、不再排队）；只是把入口函数的返回值如实转发，后台回调与直接重试对同一闸门的返回值一致。
   - 第 4、5 项：不新增判定、不重复表示事实；「后台回调的返回值是什么」不再需要第二处推导，直接复用 `retryPendingRename` 的结果。
3. **新增回归用例 (a)（默认调度等价 + 后续回调不清空）**：
   - 第 2 项：只走既有夹具与真实仓库 / 文件 API，领域逻辑脱离 UI 验证；复用「运行时替换 `repo.transaction` / `fs.renameSync`、捕获调度回调」口径，产品代码不含测试专用开关。
   - 第 3、5 项：用例不新增产品代码分支、不重复表示任何事实；断言只覆盖反例一的真实可达路径（失败终态保留、不重排、DB 仍旧路径、无未捕获异常）。
   - 第 4 项：注入只针对真实可达的失败路径（事务失败 + 回退失败），不为不存在的场景新增判定；该用例在上一轮代码副本复跑为 FAIL（§5.2）。
4. **新增回归用例 (b)（失败终态直接重试）**：
   - 第 2 项：同上，只走既有夹具与真实 API。
   - 第 3、5 项：只覆盖反例二（返回值如实、不重排、终态保留），不重复表示其他事实。
   - 第 4 项：注入只针对真实可达路径；该用例在上一轮代码副本复跑为 FAIL（§5.2）。
5. **必要工程验证与零改动**：
   - 第 2、4 项：验证只跑既有 `node --test` 入口，不改产品代码、不新增校验分支；仓库 `src/` / `tests/` 一个字节未改（§5.4）。
   - 第 3、5 项：不引入兼容层 / 后置迁移，不重复表示事实；`mergeArtistFolders` 全文、三入口上抛语义、r19 至 r24 闭合项、r24 / r25 既有测试一律不回退（§3 与 §5.5 可核）。

补充（命名 / 扫描两文件未改，第 2 项）：§3 中 `naming.js` / `scanner.js` 字节数与 SHA256 与上一轮 §3 完全相同；既有 23 条 renamer 集成用例与其余库域 / 身份域 / 单元用例全部通过（§5.1）。补充（修改空间，第 5 项）：`rel` / `listSubdirs` / `groupsOf` / `groupDir` / `filePlan` / `planSource` / `undoMoves` / `runBackgroundRetry` 仍是各自唯一实现。

## 3. 候选文件清单（字节数 + SHA256 全值）

| 文件 | 字节 | SHA256 |
|---|---|---|
| `src/server/library/naming.js` | 4435 | `d1bccc5b76194da2a653c1834557528ee605df4616f0dfa0667ce20478131a71` |
| `src/server/library/scanner.js` | 4442 | `bae42239faced66be48e3239eb81e73b239d3bfc2ea54565361c5344b7bc13f0` |
| `src/server/library/renamer.js` | 18755 | `68dccdba4b6bb0d0dd435121b15dcb74865ddb0ad0ffc56ffa1a30a9f7bc3ca3` |
| `tests/integration/library/renamer.test.js` | 50514 | `2bf8c87530ce9f89a7204bb08d298a571197b5819c9b6633343bf00d3b317abb` |

> 全部从 `D:/tmp/r26-mirror` 逐字节读取（LF、无 BOM）。`naming.js` / `scanner.js` 字节数与 SHA256 与上一轮 §3 完全相同，证明本版未触碰这两份文件；`renamer.js`（18306 → 18755）与 `renamer.test.js`（43361 → 50514）是本版唯二改动。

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
```

## 5. 实跑证据（D:/tmp/r26-mirror，2026-11-06）

### 5.1 必要工程验证：全量命令与输出

命令（在 `D:/tmp/r26-mirror` 根执行）：

```
node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
```

全量输出摘要（UTF-8 安全捕获 `D:/tmp/r26-full.txt`）：

```
ℹ tests 149
ℹ suites 0
ℹ pass 149
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 3138.0858
```

149 = 上一轮 147 条 + 新增 2 条回归用例；既有 23 条 renamer 集成用例与库域 / 身份域 / 单元其余用例全部通过。两条新用例在本镜像均通过（`node --test tests/integration/library/renamer.test.js`，`D:/tmp/r26-renamer-file.txt`，`tests 25 / pass 25 / fail 0`）：

```
✔ GM-291/seq 591 失败终态为重试职责统一闸门：默认调度等价下后续回调不清空、不重排、任务与失败原因保留 (65.1544ms)
✔ GM-293/seq 593 失败终态直接重试：返回如实反映失败终态、不重排队、终态与失败原因保留 (87.7562ms)
```

此结果是本地必要工程验证，不是唯一验收条件。

### 5.2 两条新用例在上一轮代码副本复跑为 FAIL

复跑镜像：`D:/tmp/r26-repro-mirror` 是 `D:/tmp/r25-mirror` 的逐字节副本（`src/` 全部与上一轮一致、0 差异），仅把 `tests/integration/library/renamer.test.js` 替换为本版 §4.4 的用例文件（50514 B / SHA256 `2bf8c875…7abb`）；`src/` 保持上一轮代码（`renamer.js` 18306 B / `1d9bd38d…346a`，可核）。目的是让两条新用例跑在上一轮代码上，同时 `D:/tmp/r25-mirror` 本身一个字节不改（§5.4 复核其仍为 147/147）。

全量命令汇总（`node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"`，退出码 1）：

```
ℹ tests 149
ℹ suites 0
ℹ pass 147
ℹ fail 2
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 3422.701
```

仅跑该文件的完整输出（`node --test tests/integration/library/renamer.test.js`，退出码 1，UTF-8 安全捕获 `D:/tmp/r26-repro-file.txt`）：`tests 25 / pass 23 / fail 2`，其中 23 条既有用例（含 r24 / r25 既有新增测试）全部通过，两条新用例 FAIL：

```
✖ failing tests:

test at tests\integration\library\renamer.test.js:823:1
✖ GM-291/seq 591 失败终态为重试职责统一闸门：默认调度等价下后续回调不清空、不重排、任务与失败原因保留 (66.1956ms)
  AssertionError [ERR_ASSERTION]: 失败终态保留：pending 非 null
      at TestContext.<anonymous> (file:///D:/tmp/r26-repro-mirror/tests/integration/library/renamer.test.js:863:12)
      at Test.runInAsyncScope (node:async_hooks:227:14)
      at Test.run (node:internal/test_runner/test:1402:25)
      at Test.processPendingSubtests (node:internal/test_runner/test:974:18)
      at Test.postRun (node:internal/test_runner/test:1542:19)
      at Test.run (node:internal/test_runner/test:1467:12)
      at async Test.processPendingSubtests (node:internal/test_runner/test:974:7) {
    generatedMessage: false,
    code: 'ERR_ASSERTION',
    actual: null,
    expected: true,
    operator: '==',
    diff: 'simple'
  }

test at tests\integration\library\renamer.test.js:877:1
✖ GM-293/seq 593 失败终态直接重试：返回如实反映失败终态、不重排队、终态与失败原因保留 (63.0017ms)
  AssertionError [ERR_ASSERTION]: 返回 retried:false
  + actual - expected
  
  + undefined
  - false
  
      at TestContext.<anonymous> (file:///D:/tmp/r26-repro-mirror/tests/integration/library/renamer.test.js:913:12)
      at Test.runInAsyncScope (node:async_hooks:227:14)
      at Test.run (node:internal/test_runner/test:1402:25)
      at Test.processPendingSubtests (node:internal/test_runner/test:974:18)
      at Test.postRun (node:internal/test_runner/test:1542:19)
      at Test.run (node:internal/test_runner/test:1467:12)
      at async Test.processPendingSubtests (node:internal/test_runner/test:974:7) {
    generatedMessage: false,
    code: 'ERR_ASSERTION',
    actual: undefined,
    expected: false,
    operator: 'strictEqual',
    diff: 'simple'
  }
```

读数：(a) `actual: null / expected: true / 失败终态保留：pending 非 null` —— 上一轮代码 flush 全部回调后 `pendingRename` 被后续回调耗尽清空（正是反例一）；(b) `actual: undefined / expected: false / 返回 retried:false` —— 上一轮代码对失败终态直接重试返回普通 `{ok:false,...}`，无 `retried` 字段（正是反例二）。既有 23 条用例在上一轮代码上全部通过，证明两条新用例的 FAIL 只由本版修复的失败终态生命周期造成。

### 5.3 触发点核对探针（r26 镜像 + 上一轮代码对照）

探针 `D:/tmp/r26-trace.mjs`（只读，用各镜像自身夹具，注入仅运行时替换 `repo` / `fs` 方法、`finally` 还原）分别跑三条路径。r26 镜像实跑输出（`D:/tmp/r26-trace-out.txt`，退出码 0）：

```
MIRROR=D:/tmp/r26-mirror
[1] FIRST_1={"ok":false,"continueOnOldDir":true,"pending":true,"error":"target_folder_exists"}
[1] FIRST_2={"ok":false,"continueOnOldDir":true,"pending":true,"error":"target_folder_exists"}
[1] PROCESS_SURVIVED
[1] PENDING={"artistId":1,"standardName":"New","oldNames":["Old"],"attempts":1,"failed":true,"error":"undo_failed: probe_undo"}
[1] folderRelPath=Old
[2] SCHEDULED_AFTER_2_RENAMES=2
[2] CB#1 ENTRY={"artistId":1,"standardName":"New2","oldNames":["Old2"],"attempts":0} EXIT={"artistId":1,"standardName":"New2","oldNames":["Old2"],"attempts":1,"failed":true,"error":"undo_failed: probe_undo"}
[2] CB#2 ENTRY={"artistId":1,"standardName":"New2","oldNames":["Old2"],"attempts":1,"failed":true,"error":"undo_failed: probe_undo"} EXIT={"artistId":1,"standardName":"New2","oldNames":["Old2"],"attempts":1,"failed":true,"error":"undo_failed: probe_undo"}
[2] SCHEDULED_TOTAL=2
[2] FINAL_PENDING={"artistId":1,"standardName":"New2","oldNames":["Old2"],"attempts":1,"failed":true,"error":"undo_failed: probe_undo"}
[2] folderRelPath=Old2
[3] TERMINAL={"artistId":1,"standardName":"New3","oldNames":["Old3"],"attempts":1,"failed":true,"error":"undo_failed: probe_undo"}
[3] QUEUE_BEFORE_DIRECT=0
[3] NEXT_DIRECT_RETRY={"retried":false,"reason":"pending_failed"}
[3] QUEUE_AFTER_DIRECT=0
[3] AFTER_PENDING={"artistId":1,"standardName":"New3","oldNames":["Old3"],"attempts":1,"failed":true,"error":"undo_failed: probe_undo"}
```

读数（r26）：[1] 真实默认调度（`setTimeout`）下两个定时器全部触发后 `PROCESS_SURVIVED`，`PENDING` 保留 `attempts=1 / failed:true / error=undo_failed: probe_undo`、`folderRelPath=Old`（数据库仍旧路径），任务与失败原因不丢；[2] 捕获调度逐步展开：CB#1 把 `UndoFailure` 收敛为失败终态（`attempts 0→1, failed:true`），CB#2 入口即命中闸门、出口与入口逐字一致（`attempts` 不递增、无新 `error`），`SCHEDULED_TOTAL=2`（不再排第三个回调）；[3] 对失败终态直接 `retryPendingRename` 返回 `{"retried":false,"reason":"pending_failed"}`（如实反映失败终态、非 `continueOnOldDir:true`），`QUEUE_AFTER_DIRECT=0`（不重新排队），`AFTER_PENDING` 与 `TERMINAL` 逐字一致（终态与失败原因保留）。

同一探针在上一轮代码副本实跑（`D:/tmp/r26-trace-repro.txt`，退出码 0），逐条复现二审两个反例：

```
MIRROR=D:/tmp/r26-repro-mirror
[1] FIRST_1={"ok":false,"continueOnOldDir":true,"pending":true,"error":"target_folder_exists"}
[1] FIRST_2={"ok":false,"continueOnOldDir":true,"pending":true,"error":"target_folder_exists"}
[1] PROCESS_SURVIVED
[1] PENDING=null
[1] folderRelPath=Old
[2] SCHEDULED_AFTER_2_RENAMES=2
[2] CB#1 ENTRY={"artistId":1,"standardName":"New2","oldNames":["Old2"],"attempts":0} EXIT={"artistId":1,"standardName":"New2","oldNames":["Old2"],"attempts":1,"failed":true,"error":"undo_failed: probe_undo"}
[2] CB#2 ENTRY={"artistId":1,"standardName":"New2","oldNames":["Old2"],"attempts":1,"failed":true,"error":"undo_failed: probe_undo"} EXIT={"artistId":1,"standardName":"New2","oldNames":["Old2"],"attempts":2,"failed":true,"error":"undo_failed: probe_undo"}
[2] CB#3 ENTRY={"artistId":1,"standardName":"New2","oldNames":["Old2"],"attempts":2,"failed":true,"error":"undo_failed: probe_undo"} EXIT=null
[2] SCHEDULED_TOTAL=3
[2] FINAL_PENDING=null
[2] folderRelPath=Old2
[3] TERMINAL={"artistId":1,"standardName":"New3","oldNames":["Old3"],"attempts":1,"failed":true,"error":"undo_failed: probe_undo"}
[3] QUEUE_BEFORE_DIRECT=0
[3] NEXT_DIRECT_RETRY={"ok":false,"attempts":2,"continueOnOldDir":true,"error":"target_folder_exists"}
[3] QUEUE_AFTER_DIRECT=1
[3] AFTER_PENDING={"artistId":1,"standardName":"New3","oldNames":["Old3"],"attempts":2,"failed":true,"error":"undo_failed: probe_undo"}
```

读数（上一轮）：[1] `PENDING=null`（失败终态被后续定时器清空）；[2] 三个回调 `attempts=1/2/3` 依次把失败终态当普通任务执行、CB#3 后 `FINAL_PENDING=null`、`SCHEDULED_TOTAL=3`（重新排队一次）；[3] `NEXT_DIRECT_RETRY={ok:false,attempts:2,continueOnOldDir:true,error:target_folder_exists}` 且 `QUEUE_AFTER_DIRECT=1`（重新排队）、`attempts` 被递增到 2 —— 与二审两个反例逐条一致。r26 与上一轮在同一探针下的差异，正好落在本版单点守卫上。

### 5.4 仓库基线与上一轮作者镜像零改动复核

仓库 `src/`、`tests/` 四文件复算（与上一轮 §5.4 绑定值一致，审核方可独立复算）：
`naming.js` 4147 B / `11086ca9…784c`；`scanner.js` 3639 B / `68493e99…5b13`；
`renamer.js` 9334 B / `609badd3…3268`；`renamer.test.js` 11470 B / `295dbf25…1531`。

`D:/tmp/r25-mirror` 四文件复算（与上一轮 §3 一致）：
`naming.js` 4435 B / `d1bccc5b…1a71`；`scanner.js` 4442 B / `bae42239…13f0`；
`renamer.js` 18306 B / `1d9bd38d…346a`；`renamer.test.js` 43361 B / `1264a890…5e71`。

`D:/tmp/r26-mirror` 复制自 `D:/tmp/r25-mirror` 后逐文件复算全树：两镜像各 57 个文件、无仅在单侧出现的文件、差异恰 2 个文件（`src/server/library/renamer.js` 18306 → 18755、`tests/integration/library/renamer.test.js` 43361 → 50514），其余 55 个文件逐字节一致；`naming.js` / `scanner.js` 字节数与哈希与上一轮 §3 完全相同。复跑后再次在 `D:/tmp/r25-mirror` 跑全量，仍为：

```
ℹ tests 147
ℹ suites 0
ℹ pass 147
ℹ fail 0
```

证明上一轮作者镜像零改动、只复制未修改；仓库 `src/`、`tests/` 仅由本文件 §4 的全文体现候选，实际字节未改。

### 5.5 二审确认有效项未回退的核对

- 全量 149 条用例（上一轮 147 + 新增 2）`fail = 0`：SR23-B01 普通回退（UNIQUE 冲突 → 旧目录 / 子目录 / 记录全复原、`continueOnOldDir` 承诺为真）、`UndoFailure` 三入口上抛语义、合并路径三路径语义、SR21-B01 双故障通道、回退成功 `error = err`、r19 至 r22 全部闭合项逐条保留通过（§5.1）。
- `mergeArtistFolders` 全文未改：`undoMoves` / `moveAll` / `filePlan` / `takenByGroup` / `groupsOf` / `groupDir` / `rel` / `listSubdirs` 逐字未动（§5.4 全树差异仅 2 文件可核）。
- r24 / r25 既有新增测试仍在且通过：r24 第一条（真实 UNIQUE 冲突权威回退）、第二条（改名链回退失败上抛，`assert.throws(..., isUndoFailure)` 断言式与触发方式逐字未改）；r25 第一条（默认调度后台重试回退失败：后台回调不抛未捕获异常、失败可观察、pending 一致）、第二条（一次性枚举失败收复后无自建空目标残留、故障消除后重试成功、扫描不新增画师）逐字未改，本版全部保留通过（§5.1）。
- SR24-B01/B02 原始反例修复未回退：单回调后台边界（`runBackgroundRetry` 承接 `UndoFailure`）与自建空目标清理（`doRename` 的 `createdNewDir` 守卫）逐字未动，对应 r25 两条用例继续通过。
- N-03 孤儿 `.rot` 原件未裁定，未新增任何规则 / 判定 / 分支（§1 不扩面说明）。

## 6. 报告末尾逐条表态（五项）

1. **功能完整（第 1 项）**：上一轮二审 1 条阻断闭合。SR25-B01：失败终态（`pendingRename.failed===true`）成为重试职责的统一闸门——后台回调（`runBackgroundRetry`）与直接重试（`retryPendingRename`）进入时见到失败终态即不执行、不排队、不清空，返回 `{retried:false,reason:'pending_failed'}` 如实反映、不返回 `continueOnOldDir:true` 普通重试结果；失败任务与 `error` 原因保留，不因后续回调清空（§5.3 [1][2][3]）。反例一（真实默认调度两次改名排队两个定时器 + 事务失败 + 回退失败）在 r26 下 `PENDING` 保留、`SCHEDULED_TOTAL=2`、数据库仍旧路径、无未捕获异常；反例二（失败终态直接重试）返回如实、不重排、终态保留。GM-291/seq 591 与 GM-293/seq 593 逐条落地且不丢 seq 覆盖。全量 149 用例 `fail = 0`；两条新用例在上一轮代码副本复跑为 FAIL（§5.2）；其余已通过项一律未回退（§5.5）。
2. **模块化（第 2 项）**：改动只落在 `library/renamer.js`（`retryPendingRename` 入口守卫；`runBackgroundRetry` 的 `return retryPendingRename()`）与其集成测试；`naming.js` / `scanner.js` 未改（§3 哈希可核），`routes.js` / `main.js` / `_fixture.js` 逐字未动，依赖单向不变；领域逻辑仍可脱离 UI 由 `node --test` 独立验证，新用例只走既有夹具与真实仓库 / 文件 API。
3. **禁止补丁套补丁（第 3 项）**：失败终态生命周期的权威实现只有 `retryPendingRename` 入口这一处守卫（后台回调与直接重试共用同一入口，后台不另设闸门）；后台调度的权威实现仍只有 `runBackgroundRetry` 一处；回退的唯一权威实现仍是 `undoMoves` 一处（改名 / 合并共用）；`UndoFailure` 只定义一次、只在三处 catch 首行同义识别；没有第二套调度、第二套错误处理、覆写 / 旁路 / 兼容层 / 后置迁移；不靠新建文件装修补。
4. **禁止给不存在的东西加判定、校验（第 4 项）**：`job.failed` 是对产品代码已写入状态（`runBackgroundRetry` catch 写 `failed:true`）的真实消费，不是对上层已保证不变量的重复校验；`retryPendingRename` / `runBackgroundRetry` 均为模块内局部实现，无无调用方的公开面；未写不可达分支、未为「以后可能」加回退、未新增产品代码测试开关；N-03 原件未裁定，不自行加规则。
5. **必须留下良好的修改空间（第 5 项）**：「失败终态如何拦截」只在 `retryPendingRename` 表示一次，「后台回调返回值」只由 `retryPendingRename` 一处产出、`runBackgroundRetry` 仅转发，「失败是否可观察」只在 `pendingRename` 的 `failed` / `error` 表示一次；改拦截策略只动一个守卫，改调度触发只动两处 `schedule` 调用，一个小改动不牵涉多处；同一事实不在多处重复表示。

以上为本地实跑证据与自证，非审核结论；最终 PASS 由一审 / 二审按程序裁定。
