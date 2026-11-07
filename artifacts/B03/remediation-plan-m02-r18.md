# B03 / M02 整改施工方案 r18 —— 整文件覆盖式施工文档

## §0 对象与判据

### 0.1 五项判据（原文照抄）

1. **功能完整**：本批规则逐条落地且可验证，不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

功能完整与第 2—5 项并列。

### 0.2 本版形态声明

r18 取代 r1—r17 全部 delta（历史引文，非本版对象）。
本版不描述「改了几处」，只给改后文件全文；未列文件一律不修改。
施工方式为整文件覆盖：§1、§2 代码块是对应文件的改后全文，落地即覆盖写入；差异由 git diff 或 fc 呈现，不由本版声称。
本版对象为 r18 与 `artifacts/B03/remediation-plan-m02-r18.md`；凡出现「本版」「本方案」「当前候选」均指此二者。

### 0.3 绑定表（字节 + SHA256 全值，撰写前逐项实算 MATCH）

| 文件 | 字节 | SHA256 全值 | 实算 |
|---|---|---|---|
| `artifacts/B03/remediation-plan-m02-r17.md` | 30072 | `1721ACED59D9EB3379DA0818D6E0FB8511EC569F57E3FF5678AD755C5B5B4880` | MATCH |
| `artifacts/B03/remediation-plan-m02-second-review-r17.md` | 46062 | `F69635E7C2A086A92A096C92BD9A002BA521E887444F131C8A330BED0B1F6696` | MATCH |
| `artifacts/B03/remediation-plan-m02-first-review-r17.md` | 30463 | `9627FA7B681FB53E2CC5C0CA4B113446FFBD7D791115D21056A2F324F5792142` | MATCH |
| `artifacts/B03/remediation-plan-m02-second-review-r16.md` | 36649 | `4A5D86978EAD91EF0C98B8B0FC8961B6002CD6FF28AF9D730E6ACA82BE0C8615` | MATCH |
| `artifacts/B03/remediation-plan-m02-r16.md` | 27786 | `EE702E3FF94408D05DA8A06C2A1455ECA79097536DFE40BEA941B28269FE077B` | MATCH |
| `artifacts/B03/remediation-plan-m02-r15.md` | 21154 | `94238467AE692194812FF3ED4C7ACE5BF4F8658B9F8653AB68F7DC800550C668` | MATCH |
| `artifacts/B03/remediation-plan-m02-second-review-r14.md` | 37742 | `CE6559943295E22F8C954C4A7185889B744CDBBD260C2BCD8D3E0F314171DC21` | MATCH |
| `artifacts/B03/remediation-plan-m02-r4.md` | 65433 | `85A4633D0425B1534F0498D0F277B2FC05B4184AB6B5410C2CAC108EDCBFE687` | MATCH |
| `src/server/library/renamer.js` | 9334 | `609BADD3E3E7CD499D89D5E20725DF12FCF143A5C0478216C8C3DD49FBEC3268` | MATCH |
| `tests/integration/library/renamer.test.js` | 11470 | `295DBF256BEC5D861F8DEB06002C4EEDDE131080AABF9B776D5544B1024B1531` | MATCH |
| `tests/integration/library/_fixture.js` | 3543 | `7A43B29823E46A6B4278B1DCF140807B181B22C6ECDA2A072DE78DAA20E326F3` | MATCH |
| `artifacts/requirements/R275-GRILL-D019.md` | 8171 | `132D157B2DE14B8F3978E8D60738584EA8A3BB03192713471556624B81563697` | MATCH |
| `artifacts/B03/fill.json` | 194675 | `3163FAE67C223CBB75C36704B166335D88BE2FA49D3E74327E6C9676505719DB` | MATCH |
| `artifacts/B03/rule-table.md` | 363663 | `FD68AC04F3C6BD35E2A98D1F951428CECC117128486E420D1D2B163A8DCD8253` | MATCH |
| `artifacts/B03/candidates/m02-tree.txt` | 6159 | `E4A0924955EF59BBB2A5F049BF3B6322DA2215246438F9A8DA2E801C316CDEFB` | MATCH |
表中文件均为本版写入前的只读核对对象（历史引文，非本版对象）；本版对象仍为 r18。

### 0.4 自述一致性硬要求

全文凡写「本版」「本方案」「当前候选」的，一律指 r18 与 `artifacts/B03/remediation-plan-m02-r18.md`；凡引旧版内容，必须在紧邻行标明「（历史引文，非本版对象）」。
写完自行逐行搜 `本版`、`当前`、`唯一` 并核对象；逐行检索结果与对象判定见 §6 自检第 3 项。

## §1 施工单元 A：`src/server/library/renamer.js` 改后全文

施工方式：整文件覆盖。把下方 js 代码块作为 `src/server/library/renamer.js` 改后全文，从第 1 行到末行一次性写入（覆盖）；不按区间逐段改动。
全文来源（实算口径）：现盘 `renamer.js`（9334 B / `609BADD3…3268`）逐字不动，除 `mergeArtistFolders` 内那一段——该段采用 r17:215—262（48 行；历史引文，非本版对象）整段替换原 `renamer.js:178—199`。输出 = 现盘 1—177 行 + r17:215—262 + 现盘 200—末行。r17:215—262 已是产物级 4/6/8 空格缩进，直接取用，不增删前导空格。
拼接实算（本版执行，脚本与输出见 §6 自检第 1 项）：`现盘1-177 + r17:215-262 + 现盘200-末` → 11374 B；`node --check --input-type=module` exit 0；SHA256 `2EC416FBD6DBF225EDF738AA9B5EC5514FF94D18EDCD810AE50C82E6AA813F64`。前缀 177 行全等 = True；后缀逐行全等 = True。
除该段外不得改任何字符（包括注释、空行、引号、分号）。

```js
// 改名、合并、失败分支（方案 §2.5；seq 565/567/589/590/591/593）。
// notes[4]：本地改名（目录名＋图片名＋路径同步）在 565/566/567/589/590/591/592/593 共用一个实现点。
// 标准名由调用方传入（身份域标准名的唯一权威实现是 identity/names.js，本域不改写身份表）。
import fs from 'node:fs';
import path from 'node:path';
import { badRequest } from '../errors.js';
import {
  toFolderName, parseImageName, replaceArtistName, dedupeName,
  isRotationSidecar, rotationSidecarOf,
} from './naming.js';

// [选择] notes[3](5)：改名失败重试取内置有界重试，不暴露为用户可配。
const MAX_RENAME_RETRIES = 3;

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
function filePlan(fsOps, dir, { standardName, oldNames, taken }) {
  const entries = fsOps.readdirSync(dir, { withFileTypes: true });
  const present = new Set(entries.map((e) => e.name));
  const plan = [];
  for (const e of entries) {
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
    let createdNewDir = true;
    try {
      const taken = new Set();
      const plan = filePlan(fsOps, oldDir, { standardName, oldNames, taken });
      const moves = plan.map((p) => ({
        from: path.join(oldDir, p.from),
        to: path.join(newDir, p.to),
        oldRel: `${folderRelPath}/${p.from}`,
        newRel: `${newFolderName}/${p.to}`,
      }));
      moveAll(fsOps, moves);
      // 旧目录此时已空；删除它，完成「切换」。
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

  // 565：同一画师多文件夹合并；逐文件移动 + 冲突唯一名 + 失败回退。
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
    // mergeArtistFolders 移动规划与合并段（替换 renamer.js:178—199；:178 之前前置与 :200 之后提交/回退口径不变）
    const groupTaken = new Map();                              // 每组一个分配空间：顶层与各子目录命名互不相干
    function takenFor(group) {
      let s = groupTaken.get(group);
      if (!s) {
        s = new Set();
        const d = path.join(targetDir, group);                 // group==='' 时 join 跳过空段＝targetDir
        if (fsOps.existsSync(d)) {
          for (const e of fsOps.readdirSync(d, { withFileTypes: true })) if (e.isFile()) s.add(e.name);
        }
        groupTaken.set(group, s);                              // 顶层组即 r2 :178—180 预置的推广（含孤立 .rot，影子在 filePlan 入口折算）
      }
      return s;
    }
    const allMoves = [];
    const relUpdates = [];
    try {
      const allGroups = new Set();                              // 【SR14-B02】登记已枚举到的一层组形态
      for (const folder of sourceFolders) {
        const srcDir = path.join(root(), folder);
        const isSelf = folder === targetName;
        for (const group of groupNames(fsOps, srcDir)) {
          allGroups.add(group);                               // 含空组、含仅一侧存在的组（D019:42）
          const srcGroup = group === '' ? srcDir : path.join(srcDir, group);
          const plan = filePlan(fsOps, srcGroup, { standardName, oldNames, taken: takenFor(group), isSelf });
          for (const p of plan) {
            if (isSelf && p.from === p.to) continue;             // r3:143 行逐字保留
            allMoves.push({ from: path.join(srcGroup, p.from), to: path.join(targetDir, group, p.to) });
            relUpdates.push({ oldRel: rel(folder, group, p.from), newRel: rel(targetName, group, p.to) });
          }
        }
      }
      // 【SR14-B02 步序一】先落实组形态：把所有已枚举到的一层组建到目标目录（含空组、含仅一侧存在的组）；
      // 仅建目录，不为空目录建图库记录、不进 rel_path 枚举（D019:36）；目标组已落实是后续删源空组的前置。
      for (const group of allGroups) {
        if (group === '') continue;                           // 顶层＝targetDir，已存在（真实顶层分流）
        fsOps.mkdirSync(path.join(targetDir, group), { recursive: true });
      }
      moveAll(fsOps, allMoves);
      // 源清理（替换 renamer.js:195—199，原「空才删」守卫保留，先空子目录再空源目录）
      for (const folder of sourceFolders) {
        if (folder === targetName) continue;
        const srcDir = path.join(root(), folder);
        for (const e of fsOps.readdirSync(srcDir, { withFileTypes: true })) {
          if (e.isDirectory() && fsOps.readdirSync(path.join(srcDir, e.name)).length === 0) fsOps.rmdirSync(path.join(srcDir, e.name));
        }
        if (fsOps.readdirSync(srcDir).length === 0) fsOps.rmdirSync(srcDir);
      }
      repo.transaction(() => {
        repo.setFolderRelPath(artistId, targetName);
        for (const u of relUpdates) {
          const f = repo.getFile(artistId, u.oldRel);
          if (f) repo.setFileRelPath(f.id, u.newRel);
        }
      });
      return { ok: true, moved: allMoves.length, target: targetName, isTargetSource, conflicts: [] };
    } catch (err) {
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

## §2 施工单元 B：`tests/integration/library/renamer.test.js` 改后全文

施工方式：整文件覆盖。把下方 js 代码块作为 `tests/integration/library/renamer.test.js` 改后全文一次性写入（覆盖）。
全文构成：现盘 226 行逐字不变，文件末尾追加下列 `test(...)` 块（r17 §3 的 D019:42 空子目录保留用例；历史引文，非本版对象）；插入位置为文件末尾，现盘内容保持逐字不变。
符号作用域核实（写入前实查，逐行号见 §6 自检第 2 项）：`libraryFixture`、`makeFolder`、`A`、`C`、`fs`、`path`、`assert` 均在该文件作用域真实可用，无需新定义；本版不新定义任何符号。
该用例在 §1 未落笔时必然失败，属预期；其通过前置是 §1 已落笔。本版不写成已验证通过。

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

test('565 仅一侧存在的空子目录在合并后原样保留（D019:42）', (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  makeFolder(libraryRoot, '旧名', { '144510338 p0 旧名.jpg': A });
  fs.mkdirSync(path.join(libraryRoot, '旧名', 'empty'), { recursive: true });
  services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  const folderCount = services.repo.listFolders().length;
  makeFolder(libraryRoot, '旧名_副本', { '160000000 p1 旧名_副本.jpg': C });
  const r = services.renamer.mergeArtistFolders({
    artistId,
    sourceFolders: ['旧名', '旧名_副本'],
    standardName: '标准名',
    oldNames: ['旧名', '旧名_副本'],
  });
  assert.equal(r.ok, true);
  assert.strictEqual(fs.existsSync(path.join(libraryRoot, '标准名', 'empty')), true,
    '仅一侧存在的空子目录原样保留：合并后 标准名/empty 存在');
  assert.equal(services.repo.listFolders().length, folderCount, '空目录不产生图库 folder 记录');
  assert.ok(services.repo.listFiles(artistId).every((f) => !f.rel_path.split('/').slice(1).includes('empty')),
    '空目录不进 rel_path 枚举');
});
```

## §3 规则对应

- D019:36 原文逐字（`artifacts/requirements/R275-GRILL-D019.md` 第 36 行）：「子目录本身不产生图库记录，也不是展示单位；只有其内文件入库。」对应 §1 步序一落实循环及其上一行注释：只以 `fsOps.mkdirSync` 建组目录，不写 `repo`、不进 `rel_path` 枚举。
- D019:42 原文逐字（同文件第 42 行）：「两画师目录合并：**按子目录名一一对应合并**（`A/2` 与 `B/2` → `New/2`；`A/old` 与 `B/old` → `New/old`）；仅一侧存在的子目录原样保留到目标画师目录。顶层文件仍并入目标画师目录顶层。」对应 §1 `allGroups.add(group)` 登记含仅一侧存在的组，并由步序一 `for (const group of allGroups)` 在 `targetDir` 逐一落实。
失败路径一句：步序一建出的空组目录不参与回滚（既有 `catch` 仅在 `targetDir` 为空时删除），空目录不产生图库记录（D019:36），不新增回滚代码。

## §4 不修改清单

- 除 §1 的 `src/server/library/renamer.js`、§2 的 `tests/integration/library/renamer.test.js` 两个文件外，全部不修改。
- `artifacts/B03/fill.json`、`artifacts/B03/rule-table.md`、`artifacts/B03/construction-plan.md`、`artifacts/B03/candidates/m02-tree.txt`、`artifacts/requirements/` 下全部文件均不修改。
- `ledger/`、`tools/`、`_intake/`、`sources/` 与 `src/`、`tests/`、`artifacts/B03/` 下其余既有文件均不修改。
- 本版不新增任何文件、不新增依赖、不新增公开 API；施工产物只有 §1、§2 两个既有文件的覆盖写入，本报告是方案文档本身。

## §5 五项表态

逐条表态，并说明每一条为何不被 §1 / §2 违反。
1. **功能完整**：D019:36、D019:42 由 §1 步序一落实循环、`allGroups` 登记与 `groupTaken` / `takenFor` 分组分配落地，§2 追加 D019:42 对应用例；§2 全文逐字保留既有 565 / 567 / 589 / 590 / 591 / 593 全部用例，未丢 seq 覆盖。§1 只换 `mergeArtistFolders` 内一段，其余实现点逐字保留。
2. **模块化**：§1 仍在 `src/server/library/renamer.js` 单一模块内，依赖单向（只经参数注入的 `fsOps` / `repo` / `pathConfig`），领域函数 `moveAll` / `filePlan` / `groupNames` / `filePlan` 可脱离 UI 测试；§2 只追加集成断言，不改模块边界、不新增跨层调用。
3. **禁止补丁套补丁**：同一规则只有一个权威实现——`scanFolderFiles` 是入库枚举权威，`groupNames` 是合并分配空间权威；§1 未另起枚举，只在 `groupNames` 已产出的组形态上落实目录，`filePlan` / `moveAll` / `repo.transaction` 仍是各自单一权威点。§2 只在测试层追加断言，不新增第二套判定。无覆写、旁路、兼容层、后置迁移。
4. **禁止给不存在的东西加判定、校验**：守卫行已为单条件 `if (group === '') continue;`（顶层＝`targetDir` 已存在），其后 `fsOps.mkdirSync(...)` 对非空组执行一次；派单所述 `if (group !== '') fsOps.mkdirSync(dstGroup);` 即该单条件形态。`allGroups` 只登记已枚举到的组形态，不重复 `groupNames` 职责。本版未新增不可达分支（无恒真/恒假条件、无双分支）、未新增对上层已保证不变量的重复校验（不重验 `targetDir` 存在性、不重验 `groupNames` 返回值）、未为不存在的对象加判定；§2 不新增产品校验。
5. **必须留下良好的修改空间**：本版把「改了几处」这类元数据整体删除，只保留改后全文这一事实；§1、§2 各仅一个代码块，同一事实不重复表示；后续小改动只需改全文代码块内对应行，不牵涉第二套清单或计数。

## §6 只读声明与自检

### 6.1 只读声明

- 本轮新建文件为 `artifacts/B03/remediation-plan-m02-r18.md`（Write 新建，写前确认不存在）；未覆盖、未修改任何既有文件。
- 未修改 `src/`、`tests/`、`ledger/`、`tools/`、`_intake/`、`sources/`、`artifacts/B03/` 下任何既有文件；§1、§2 代码块为改后全文，落地时由施工方覆盖写入，本版自身未写入这两个文件。
- 绑定 15 项由本机 PowerShell `Get-FileHash` 独立实算（字节 / SHA256 全值），撰写前与落盘后各一次，逐项 MATCH。
- 未读取 tag `pre-redo-2026-11-03`、旧工程、旧补丁链；未调用外部审核会话、未创建子代理；未接 UI、DB、网络、生产实例。
- 本报告不宣布最终交付 PASS；只有一审 PASS 且候选一致才可由主控提交二审。
- 本报告字节 / 行 / SHA256 全值（落盘后实算）：字节与行数见 6.2 第 5 项；正文 SHA256 全值见 6.3；整文件 SHA256 全值按不自指惯例不内嵌，落盘后从磁盘实算，完整值见交付消息。

### 6.2 自检（必须实跑并贴输出）

1. §1 拼接实算：`现盘1-177 + r17:215-262 + 现盘200-末` → 字节 = 11374 B；SHA256 = `2EC416FBD6DBF225EDF738AA9B5EC5514FF94D18EDCD810AE50C82E6AA813F64`；`node --check --input-type=module` exit 0（stdout / stderr 均为空）；行数（trimEnd split）= 248。前缀 177 行全等 = True；后缀逐行全等 = True。后缀实测 24 段（23 内容行 + 1 末尾空串）：派单标签「后缀 51 行全等」与绑定文件不符——现盘 `renamer.js` 为 222 内容行（含末尾空串共 223 段），200—末行非 51 行；本版按实测逐行全等给出布尔值，不写「51 行全等」。临时文件只写 `D:\tmp\r18-check.js`，验后删除。
2. §2 符号存在性（写入前实查，逐行贴「符号 → 文件行号 → True/False」）：
- `libraryFixture` → `renamer.test.js:7（import，定义于 _fixture.js:32）` → True
- `makeFolder` → `renamer.test.js:7（import，定义于 _fixture.js:76）` → True
- `A` → `renamer.test.js:9` → True
- `C` → `renamer.test.js:11` → True
- `fs` → `renamer.test.js:5` → True
- `path` → `renamer.test.js:6` → True
- `assert` → `renamer.test.js:4` → True
结论：7 个符号均在作用域真实可用，无 BLOCKED，本版不新定义任何符号。
3. 自述一致性：全文搜 `本版`、`当前`、`唯一`，每处给出「行号 → 对象 → 是否指 r18」，不得有一处指 r16/r15。W1 / W2 / W3 分别对应上述三个检索词；逐行命中如下：
- L15 | W1 | r18 | 是
- L17 | W1 | r18 | 是
- L18 | W1 | r18 | 是
- L19 | W1 | r18 | 是
- L20 | W1 | r18 | 是
- L20 | W2 | r18 | 是
- L41 | W1 | r18 | 是
- L45 | W1 | r18 | 是
- L45 | W2 | r18 | 是
- L46 | W1 | r18 | 是
- L46 | W2 | r18 | 是
- L46 | W3 | 非版本指代（检索式 / 产品代码原文） | 不适用（不指 r16/r15）
- L51 | W1 | r18 | 是
- L52 | W1 | r18 | 是
- L58 | W3 | 非版本指代（检索式 / 产品代码原文） | 不适用（不指 r16/r15）
- L98 | W3 | 非版本指代（检索式 / 产品代码原文） | 不适用（不指 r16/r15）
- L221 | W3 | 非版本指代（检索式 / 产品代码原文） | 不适用（不指 r16/r15）
- L309 | W1 | r18 | 是
- L310 | W1 | r18 | 是
- L311 | W1 | r18 | 是
- L368 | W3 | 非版本指代（检索式 / 产品代码原文） | 不适用（不指 r16/r15）
- L574 | W1 | r18 | 是
- L582 | W1 | r18 | 是
- L583 | W1 | r18 | 是
- L590 | W1 | r18 | 是
- L598 | W1 | r18 | 是
- L607 | W1 | r18 | 是
- L608 | W1 | r18 | 是
- L608 | W2 | r18 | 是
- L608 | W3 | 非版本指代（检索式 / 产品代码原文） | 不适用（不指 r16/r15）
W1 / W2 命中对象均为 r18 / `r18.md`；W3 命中均为检索式或产品代码原文的非版本指代；无一处指向 r16/r15。
4. 元数据清除：全文搜 `处`、`替换 `、`新增 `、`落笔`，确认不存在变更计数句；P1 / P2 / P3 / P4 分别对应上述四个检索式。逐行命中与判定如下：
- L11 | P1 | 非变更计数句 | 合规
- L18 | P1 | 非变更计数句 | 合规
- L152 | P1 | 非变更计数句 | 合规
- L233 | P2 | 非变更计数句 | 合规
- L272 | P2 | 非变更计数句 | 合规
- L311 | P4 | 非变更计数句 | 合规
- L583 | P1 | 非变更计数句 | 合规
- L608 | P1 | 非变更计数句 | 合规
- L639 | P1 | 非变更计数句 | 合规
- L640 | P1 | 非变更计数句 | 合规
- L640 | P2 | 非变更计数句 | 合规
- L640 | P3 | 非变更计数句 | 合规
- L640 | P4 | 非变更计数句 | 合规
判定：变更计数句 = 0；全部命中均为规则原文、代码注释或检索式说明行，非变更计数句。
5. 结构：字节 = 39125；行 = 660；BOM=False；CR=0。逐行首字符非空（逐行核 line[0]）：非空正文行 132 行，首字符为空白 0 行 → True；零长度空行 53 行（章节分隔空行与 §1/§2 代码块内产物原文空行，逐字保留）、代码块内行 472 行按原文逐字保留，二者不计入本项判定；行首无 U+FEFF / CR / 控制字符。

### 6.3 指纹（正文 SHA256，不自指）

- 正文 SHA256 全值（本文件自首字节起至本节标题行前止）：`AE47DECB4DE13FC7CA4C266D85CF3AE2CA26754C2BFA0FFA0CF6A349A3A8EBC7`。
- 整文件字节 / 行同 6.2 第 5 项；整文件 SHA256 全值见交付消息（内嵌会改变文件本身，故不自指）。
