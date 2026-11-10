// 本地归档纠错（方案 §2.5：repair.js「本地归档纠错（批准后执行）」；§8 M2 交付清单）。
// 本文件只做库域可独立运行的底层能力：待纠错清单生成 + 经批准后的安全迁移执行器。
// seq 497 的人工逐项批准工作流（attribution/review.js）、待纠错清单持久化与逐条验收属 M4，
// 本批不写 497 的 status/ev、不列入 29 条逐条清单；此处只落库域内的安全移动语义。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

function sha256(fsOps, abs) {
  return crypto.createHash('sha256').update(fsOps.readFileSync(abs)).digest('hex');
}

// 目标路径安全校验：必须落在图库根内，且不与任何既有文件冲突。
function targetIsSafe(fsOps, root, rel) {
  const abs = path.resolve(root, rel);
  if (abs !== root && !abs.startsWith(root + path.sep)) return false;
  return !fsOps.existsSync(abs);
}

// 待纠错清单：含原真实路径、拟定唯一目标路径、文件身份、原/正确归属依据、
// 摘要、预期大小、目标冲突风险（字段可核；不在此处执行）。
// M4（497 SR-B02）：expectedSize 由清单生成权威提供——执行期同字节数改写（SHA256 变）
// 也算内容变化（source_digest_mismatch），预期大小随摘要一并封印进批准快照。
export function buildRepairPlan({ root, corrections = [], fsOps = fs }) {
  const items = corrections.map((c) => {
    const srcAbs = path.join(root, c.sourceRelPath);
    let digest = null;
    let exists = false;
    let size = null;
    try {
      const buf = fsOps.readFileSync(srcAbs);
      digest = crypto.createHash('sha256').update(buf).digest('hex');
      size = buf.length;
      exists = true;
    } catch (err) {
      if (!['ENOENT', 'ENOTDIR', 'EACCES', 'EPERM'].includes(err.code)) throw err;
    }
    return {
      sourceRelPath: c.sourceRelPath,
      targetRelPath: c.targetRelPath,
      workIdentity: c.workIdentity ?? null,
      originalBasis: c.originalBasis ?? null,
      correctBasis: c.correctBasis ?? null,
      expectedDigest: digest,
      expectedSize: size,
      sourceExists: exists,
      targetConflict: !targetIsSafe(fsOps, root, c.targetRelPath),
    };
  });
  return { items, count: items.length };
}

// 批准后才允许执行：源文件存在性与 SHA256 核验、目标安全与存在保护、完整备份、
// 迁移前后校验、记录路径一致性更新、中途失败回滚。未批准 0 文件操作。
export function applyRepairPlan({ repo, root, plan, approved, fsOps = fs }) {
  if (approved !== true) return { applied: 0, reason: 'not_approved' };
  // 备份快照放在图库根之外（与 579 的派生目录同侧），避免被 scanner 当作画师文件夹。
  const backupDir = path.join(path.dirname(root), `${path.basename(root)}_repair_backup`);
  const madeBackupDir = !fsOps.existsSync(backupDir);
  if (madeBackupDir) fsOps.mkdirSync(backupDir);
  const backups = [];
  const moves = [];
  try {
    for (const item of plan.items) {
      if (!item.sourceExists) throw new Error('source_missing');
      if (item.targetConflict || !targetIsSafe(fsOps, root, item.targetRelPath)) throw new Error('target_unsafe');
      const srcAbs = path.join(root, item.sourceRelPath);
      if (sha256(fsOps, srcAbs) !== item.expectedDigest) throw new Error('source_digest_mismatch');
      const backupAbs = path.join(backupDir, `${backups.length}.bak`);
      fsOps.copyFileSync(srcAbs, backupAbs);
      backups.push({ backupAbs, srcAbs });
    }
    for (const item of plan.items) {
      const srcAbs = path.join(root, item.sourceRelPath);
      const dstAbs = path.join(root, item.targetRelPath);
      fsOps.mkdirSync(path.dirname(dstAbs), { recursive: true });
      fsOps.renameSync(srcAbs, dstAbs);
      moves.push({ item, srcAbs, dstAbs });
      if (sha256(fsOps, dstAbs) !== item.expectedDigest) throw new Error('post_move_digest_mismatch');
    }
    // 登记数据一致性：记录路径随迁移同步，不只移图片而让登记库指向失效路径。
    repo.transaction(() => {
      for (const m of moves) {
        for (const f of repo.listAllFiles()) {
          if (f.rel_path === m.item.sourceRelPath) repo.setFileRelPath(f.id, m.item.targetRelPath);
        }
      }
    });
    return { applied: moves.length, reason: 'applied' };
  } catch (err) {
    for (const m of moves.reverse()) fsOps.renameSync(m.dstAbs, m.srcAbs);
    for (const b of backups) {
      if (fsOps.existsSync(b.srcAbs) === false) fsOps.copyFileSync(b.backupAbs, b.srcAbs);
    }
    return { applied: 0, reason: err.message };
  } finally {
    // 备份文件保留为可恢复快照；只在从未写入备份时清理空目录。
    if (madeBackupDir && fsOps.existsSync(backupDir) && fsOps.readdirSync(backupDir).length === 0) {
      fsOps.rmdirSync(backupDir);
    }
  }
}
