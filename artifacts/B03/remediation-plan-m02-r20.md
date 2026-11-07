# M2 整改方案 r20（4 文件改后全文候选）

> 形态：整文件覆盖候选（沿用 r19 形态：一次性交「单一自包含、直接可施工」的合并稿全文，不继续增加 delta）。
> 验证唯一判据：在按本文件 §4 全文重建的镜像里跑
> `node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"`，fail = 0。
> 镜像：`D:/tmp/r19-mirror`（r19 作者镜像，136/136 全绿，只复制不修改）整体复制为 `D:/tmp/r20-mirror`；
> 全部改码在 r20-mirror 完成，仓库 `src/`、`tests/` 一个字节未改。
> 本版只提交实跑证据与自证，不自行宣布审核结论；最终结论由一审/二审按 §7 程序给出。

判据 = 项目最高要求（五项原文照抄，逐条适用）：

1. **功能完整**：本批规则逐条落地且可验证，不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

## 1. 修订说明（对 r19 一审两条阻断的根因修复）

| 阻断 | 根因 | 修法落点 |
|---|---|---|
| SR19-B01 | `mergeArtistFolders` 中「目标缺少该组 → 整目录原样搬入」分支把整个子目录 `renameSync` 到目标，绕过 `filePlan`，子目录内图片沿用旧文件名。D019:42 的「原样保留」指保留子目录结构与空目录，不是保留内部旧文件名；违反 GM-006 / seq 565 与 D019:33。 | 删除该分支；所有来源、所有组（含一层子目录）的文件一律走 `filePlan`（标准名替换 + dedupe）。§4.3 `mergeArtistFolders` 主循环 |
| SR19-B02 | 子目录组的 `taken` 按来源从磁盘现读，而 `allMoves` 全部收集完才统一 `moveAll`；规划期磁盘上还没有先前来源规划出的目标名 → 两来源产出同一目标名，后一次 `renameSync` 覆盖前一次文件。违反 D019:43「同名文件保留两份、不得覆盖」。 | 占用名记账改内存制：按目标组维护 `takenByGroup`（初始为磁盘已有名），`filePlan` 每次产出即写入同一集合；全部来源规划完才统一执行移动。§4.3 `takenFor` |

派单 6 条修法逐条落地：

1. **删整目录搬移分支**：§4.3 原 `if (group !== '' && !knownGroups.has(group)) { …整目录原样搬入… }` 整段删除，随附的 `knownGroups`、`topTaken` 两个「按磁盘快照记账」变量一并删除。所有组统一进 `filePlan`。
2. **内存制占用名**：新增局部 `takenByGroup = new Map()` 与 `takenFor(group)`；每个目标组只初始化一次（磁盘已有名），`filePlan` 复用并写入同一 Set。规划期占用对后续来源可见，`dedupeName` 给第二份加后缀，覆盖不可能发生。
3. **isSelf 保持**：`merged = sourceFolders.filter((folder) => folder !== targetName)` 不变，目标目录自身（含其子目录内文件）从不进入移动计划，不改名、不与自己去重。
4. **空子目录保持**：`groupsToCreate` 收集「来源存在、目标侧尚不存在」的每个子目录，`moveAll` 前统一 `mkdirSync`；空子目录因 `groupsOf` 仍枚举到而保留。失败回退时按 `createdGroups` 清掉本次新建的空目录。
5. **测试修订**：§4.4 把「一侧子目录原样保留」断言改为「子目录保留、内部文件改标准名」并加「无旧画师名残留」反断言；新增 `D019:43 多来源同名子目录同名文件…` 与 `D019:42 一侧独有子目录内文件改标准名…` 两条用例。
6. **完成标准**：`D:/tmp/r20-mirror` 全量 `node --test` fail = 0；并用一审同款探针自证「合并后无旧画师名残留」「双来源同名冲突两份都在」（§5）。

## 2. 每项改法自证（第 2—5 项）

- **删整目录搬移分支**：合并的唯一权威实现仍是 `mergeArtistFolders` + `filePlan`，不再存在「整目录搬」与「逐文件规划」两套路径，无旁路、无兼容层、无覆写（第 3 项）；不新增公开面、不新增导出（第 2、4 项）。
- **`takenByGroup` / `takenFor`**：局部闭包，非公开面；「目标组占用名」这一事实只在单个 Set 里表示一次，不再按来源多次读盘重复表示（第 4、5 项）。`filePlan` 签名不变，仍是唯一产出目标名的实现，去重规则单点可改（第 3、5 项）。
- **`groupsToCreate` / `createdGroups`**：目录结构保留与失败清理同处 `mergeArtistFolders` 一处；`mkdirSync` 只在全来源规划完成后执行，失败时按实际创建的目录清理，不是为「以后可能」写的回退（第 4 项）。
- **`filePlan` 注释、`planSource` 注释**：仅订正文字（后者原文指向不存在的 `already` 形参），无逻辑改动（第 4 项）。
- **测试修订**：两条新用例与一处断言修订全部走既有夹具 `libraryFixture` / `makeFolder` / `listTree` / `hashSet`，无测试专用开关、领域仍可脱离 UI 测试（第 2 项）。
- **命名 / 扫描两文件未改**：§3 中 `naming.js`、`scanner.js` 字节数与 SHA256 与 r19 §3 相同，依赖方向不变（第 2 项）。

## 3. 候选文件清单（字节数 + SHA256 全值）

| 文件 | 字节 | SHA256 |
|---|---|---|
| `src/server/library/naming.js` | 4435 | `d1bccc5b76194da2a653c1834557528ee605df4616f0dfa0667ce20478131a71` |
| `src/server/library/scanner.js` | 4442 | `bae42239faced66be48e3239eb81e73b239d3bfc2ea54565361c5344b7bc13f0` |
| `src/server/library/renamer.js` | 13037 | `a9664f600adf657b6da241b51d549e93f69f4fb94999f6fa7043c9d59bbe1a1a` |
| `tests/integration/library/renamer.test.js` | 19397 | `3ea751a7c6318d814a9c4d16453a4e644c99bb9b37cd6b33cfd7d9dfd03bae61` |

> 全部从 `D:/tmp/r20-mirror` 逐字节读取（LF、无 BOM）。`naming.js` / `scanner.js` 的字节数与哈希与 r19 §3 完全相同，证明本版未触碰这两份文件；`renamer.js`（12483 → 13037）与 `renamer.test.js`（16129 → 19397）是本版唯二改动。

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

// 逐文件移动 + 失败即回退已移动项（565(4) [选择](10)）。
// 任一时刻每张图片都在盘上且内容逐字节一致。
function moveAll(fsOps, moves) {
  const done = [];
  try {
    for (const m of moves) {
      fsOps.renameSync(m.from, m.to);
      done.push(m);
    }
  } catch (err) {
    for (const m of done.reverse()) {
      fsOps.renameSync(m.to, m.from);
    }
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
    let createdNewDir = true;
    try {
      // 每组在目标侧先建同名目录：空子目录随改名一并保留（D019:42 同一结构口径）。
      for (const group of groups) {
        const toDir = groupDir(newDir, group);
        if (group !== '') fsOps.mkdirSync(toDir);
      }
      const moves = [];
      for (const p of planSource(fsOps, oldDir, { standardName, oldNames })) {
        moves.push({
          from: path.join(groupDir(oldDir, p.group), p.from),
          to: path.join(groupDir(newDir, p.group), p.to),
          oldRel: rel(folderRelPath, p.group, p.from),
          newRel: rel(newFolderName, p.group, p.to),
        });
      }
      moveAll(fsOps, moves);
      // 旧目录各组此时已空；先删子目录再删顶层，完成「切换」。
      for (const group of groups) {
        if (group !== '') removeIfEmpty(fsOps, groupDir(oldDir, group));
      }
      fsOps.rmdirSync(oldDir);
      createdNewDir = false;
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
      if (createdNewDir && fsOps.existsSync(newDir)) {
        // 失败收敛为「仍是原名」：moveAll 已把文件退回旧目录，清掉空的新目录。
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
      for (const group of createdGroups) {
        try { removeIfEmpty(fsOps, groupDir(targetDir, group)); } catch { /* 非空则保留 */ }
      }
      if (createdTarget && fsOps.existsSync(targetDir) && fsOps.readdirSync(targetDir).length === 0) {
        try { fsOps.rmdirSync(targetDir); } catch { /* 保留非空目录，交由下次合并 */ }
      }
      return { ok: false, moved: 0, error: err.message };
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

```

## 5. 实跑证据（D:/tmp/r20-mirror，2026-11-06）

完成标准唯一命令，全量输出摘要：

```
node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
ℹ tests 138
ℹ suites 0
ℹ pass 138
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 2460.4128
```

仓库基线未动（复算与 r19 §5 绑定值一致，审核方可独立复算）：
`naming.js` 4147 B / `11086ca9…784c`；`scanner.js` 3639 B / `68493e99…5b13`；
`renamer.js` 9334 B / `609badd3…3268`；`renamer.test.js` 11470 B / `295dbf25…1531`。

### 5.1 一审同款探针：同一脚本分别指向两个镜像

探针脚本（`D:/tmp/r20-probe.mjs`，经 `PROBE_MIRROR` 切换镜像根）：

```js
// 一审同款探针：合并后无旧画师名残留（SR19-B01 复现）+ 双来源同名冲突两份都在（SR19-B02 复现）。
// 用法：PROBE_MIRROR=<镜像根> node D:/tmp/r20-probe.mjs
// 同一个脚本分别指向 r19 作者镜像（复现 FAIL）与 r20 修复镜像（自证 PASS）。
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const mirror = process.env.PROBE_MIRROR || 'D:/tmp/r20-mirror';
const fixtureUrl = pathToFileURL(path.join(mirror, 'tests/integration/library/_fixture.js')).href;
const { libraryFixture, makeFolder, listTree } = await import(fixtureUrl);

// libraryFixture 只依赖 t.after 注册清理；这里提供最小替身，退出前统一清理临时目录。
function fakeT() {
  const cleanups = [];
  return { after: (fn) => cleanups.push(fn), cleanup: () => { for (const fn of cleanups) fn(); } };
}

// 探针 A（SR19-B01 同款）：一层子目录内文件也走标准名替换，合并后不得残留旧画师名。
function probeA() {
  const t = fakeT();
  const { libraryRoot, services } = libraryFixture(t);
  try {
    makeFolder(libraryRoot, '旧名', { '144510338 p0 旧名.jpg': Buffer.from([1, 2, 3, 4, 5]) });
    makeFolder(libraryRoot, '旧名/组', { '2 p0 旧名.jpg': Buffer.from([6, 7, 8]) });
    services.scanner.scan();
    const artistId = services.repo.listFolders()[0].artist_id;
    makeFolder(libraryRoot, '旧名_副本', { '160000000 p1 旧名_副本.png': Buffer.from([9, 8, 7, 6]) });
    const r = services.renamer.mergeArtistFolders({
      artistId,
      sourceFolders: ['旧名', '旧名_副本'],
      standardName: '标准名',
      oldNames: ['旧名', '旧名_副本'],
    });
    const names = listTree(path.join(libraryRoot, '标准名')).map((f) => f.rel);
    const old = names.filter((n) => n.includes('旧名'));
    console.log('[探针A] r.ok =', r.ok);
    console.log('[探针A] 合并后文件清单 =', JSON.stringify(names));
    console.log('[探针A] 旧画师名残留 =', JSON.stringify(old));
    const ok = r.ok && old.length === 0;
    console.log('[探针A] 判定 =', ok ? 'PASS 无旧名残留' : 'FAIL 仍有旧名残留');
    return ok;
  } finally { t.cleanup(); }
}

// 探针 B（SR19-B02 同款）：两来源同名子目录 + 同名文件不同字节，两份都保留、不覆盖、不丢字节。
function probeB() {
  const t = fakeT();
  const X = Buffer.from([1, 2, 3]);
  const Y = Buffer.from([9, 8, 7]);
  const { libraryRoot, services } = libraryFixture(t);
  try {
    makeFolder(libraryRoot, '旧名', { '150385156 p0 旧名.jpg': Buffer.from([4, 4, 4]) });
    makeFolder(libraryRoot, '旧名/组', { '144510338 p0 旧名.jpg': X });
    services.scanner.scan();
    const artistId = services.repo.listFolders()[0].artist_id;
    // 目标侧同名子目录预先存在（为空）→ 两侧同名子目录都走逐文件并入，暴露规划期占用盲区。
    makeFolder(libraryRoot, '标准名/组', {});
    makeFolder(libraryRoot, '旧名_副本', { '160000000 p1 旧名_副本.png': Buffer.from([5, 5, 5]) });
    makeFolder(libraryRoot, '旧名_副本/组', { '144510338 p0 旧名.jpg': Y });
    const r = services.renamer.mergeArtistFolders({
      artistId,
      sourceFolders: ['旧名', '旧名_副本'],
      standardName: '标准名',
      oldNames: ['旧名', '旧名_副本'],
    });
    const group = path.join(libraryRoot, '标准名', '组');
    const names = fs.readdirSync(group).sort();
    const bytes = names.map((n) => fs.readFileSync(path.join(group, n)));
    const keepX = bytes.some((b) => b.equals(X));
    const keepY = bytes.some((b) => b.equals(Y));
    console.log('[探针B] r.ok =', r.ok);
    console.log('[探针B] 同名子目录文件清单 =', JSON.stringify(names));
    console.log('[探针B] 字节 [1,2,3] 保留 =', keepX, '/ 字节 [9,8,7] 保留 =', keepY);
    const ok = r.ok && names.length === 2 && keepX && keepY;
    console.log('[探针B] 判定 =', ok ? 'PASS 两份都在、无字节丢失' : 'FAIL 同名覆盖 / 字节丢失');
    return ok;
  } finally { t.cleanup(); }
}

console.log('镜像 =', mirror);
const a = probeA();
const b = probeB();
console.log('[总判定] =', a && b ? 'PASS' : 'FAIL');
process.exit(a && b ? 0 : 1);
```

复现命令与输出：

```
PROBE_MIRROR=D:/tmp/r19-mirror node D:/tmp/r20-probe.mjs   # 作者镜像：复现两条阻断
PROBE_MIRROR=D:/tmp/r20-mirror node D:/tmp/r20-probe.mjs   # 修复镜像：自证
```

作者镜像（复现，退出码 1）：

```
镜像 = D:/tmp/r19-mirror
[探针A] r.ok = true
[探针A] 合并后文件清单 = ["144510338 p0 标准名.jpg","160000000 p1 标准名.png","组/2 p0 旧名.jpg"]
[探针A] 旧画师名残留 = ["组/2 p0 旧名.jpg"]
[探针A] 判定 = FAIL 仍有旧名残留
[探针B] r.ok = true
[探针B] 同名子目录文件清单 = ["144510338 p0 标准名.jpg"]
[探针B] 字节 [1,2,3] 保留 = false / 字节 [9,8,7] 保留 = true
[探针B] 判定 = FAIL 同名覆盖 / 字节丢失
[总判定] = FAIL
```

修复镜像（自证，退出码 0）：

```
镜像 = D:/tmp/r20-mirror
[探针A] r.ok = true
[探针A] 合并后文件清单 = ["144510338 p0 标准名.jpg","160000000 p1 标准名.png","组/2 p0 标准名.jpg"]
[探针A] 旧画师名残留 = []
[探针A] 判定 = PASS 无旧名残留
[探针B] r.ok = true
[探针B] 同名子目录文件清单 = ["144510338 p0 标准名-1.jpg","144510338 p0 标准名.jpg"]
[探针B] 字节 [1,2,3] 保留 = true / 字节 [9,8,7] 保留 = true
[探针B] 判定 = PASS 两份都在、无字节丢失
[总判定] = PASS
```

探针读数自证：

- 探针 A：合并后文件清单为 `["144510338 p0 标准名.jpg","160000000 p1 标准名.png","组/2 p0 标准名.jpg"]`，旧画师名残留 `[]`——`2 p0 旧名.jpg` 已改为 `2 p0 标准名.jpg`，SR19-B01 闭合。
- 探针 B：同名子目录文件清单为 `["144510338 p0 标准名-1.jpg","144510338 p0 标准名.jpg"]`，字节 `[1,2,3]` 与 `[9,8,7]` 均在、两份都在，无一被覆盖——SR19-B02 闭合。
- 同一脚本在作者镜像上两条判定均为 FAIL（`组/2 p0 旧名.jpg` 残留、字节 `[1,2,3]` 被 `[9,8,7]` 覆盖），证明探针与一审口径一致、且修复确为根因修复。

## 6. 报告末尾逐条表态（五项）

1. **功能完整（第 1 项）**：r19 一审两条阻断 SR19-B01 / SR19-B02 全部闭环；本批 GM-006 / seq 565 / D019:33 / D019:42 / D019:43 的合并语义逐条落地且可验证，不丢 seq 覆盖；全量 138 用例（r19 基线 136 + 新增 2）fail = 0，既有 9 条 renamer + 6 条 scanner 用例与 isSelf、空子目录、失败回退用例全部保留通过。

2. **模块化（第 2 项）**：改动只落在 `library/renamer.js` 与其集成测试；`naming.js` / `scanner.js` 未改（§3 哈希可核），依赖方向不变；领域逻辑仍可脱离 UI 由 `node --test` 独立验证，新增测试只走既有夹具。

3. **禁止补丁套补丁（第 3 项）**：合并的唯一权威实现仍是 `mergeArtistFolders` + `filePlan`；删除了绕开 `filePlan` 的整目录搬移旁路，没有新增覆写链、兼容层或后置迁移；目标名产出与去重仍单点实现，不存在第二份同类逻辑。

4. **禁止给不存在的东西加判定、校验（第 4 项）**：`takenByGroup` / `takenFor` / `groupsToCreate` / `createdGroups` 均为函数内局部量，无无调用方的公开面；`filePlan` 里 `isFile` 守卫约束的是确实会被逐文件移动的集合；子目录只下探一层（D019:36 口径），未写「以后可能更深」的递归回退；失败清理只针对本次实际创建的目录，不写不可达分支；仅订正了两处注释文字（其中一处原文指向不存在的 `already` 形参）。

5. **必须留下良好的修改空间（第 5 项）**：「目标组占用名」这一事实只在每个组的一个 Set 里表示一次，不再按来源重复读盘；改去重策略只动 `filePlan` / `naming.js`，改合并语义只动 `mergeArtistFolders`，一个小改动不牵涉多处；`rel` / `listSubdirs` / `groupsOf` / `groupDir` 仍是各自唯一实现，未新增重复表示。

以上为本地实跑证据与自证，非审核结论；最终 PASS 由一审/二审按 §7 程序裁定。

## 7. 一审程序（供审核方，只读）

1. 复算 §3 表：`D:/tmp/r20-mirror` 下 4 个文件字节数与 SHA256 必须与表一致；不符即 STOP 报 BLOCKED。
2. 在 `D:/tmp/r20-mirror` 根跑 §5 命令，`fail = 0` 为实质项通过。
3. 按 §5.1 探针脚本以 `PROBE_MIRROR` 分别指向作者镜像与本镜像复跑，核对探针 A / B 两条判定与退出码。
4. 对 §1 / §2 / §6 逐条回原件核对（`02_现行规则原件_已修正/`、GM-006 / seq 565、D019:33 / D019:42 / D019:43），判据不是本文件自洽。
5. 核对 §4 全文不含评审轮次坐标（轮次号加冒号式锚点）；注释只保留 seq 与 D019 引用。
