// 迁移作业执行（seq 518/519/520）：用户明确启动后按根依次「复制（或手动准备）→ 目标核验 → 切换」。
// 未过核验不切换；任一步停住时如实记录原因，源目录与已复制内容原样保留。进度只来自检查点里
// 已完成的事实。同一时刻只有一个作业。
// @state-holder migration-running — 本进程是否有作业在执行（持久事实在 checkpoint.js）。
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { badRequest, conflict } from '../errors.js';
import { pathsOverlap } from '../library/path-config.js';
import { identityOf } from './preflight.js';
import { sha256File } from './tree.js';

const DRAIN_POLL_MS = 100;
const FS_CODES = Object.freeze({
  ENOSPC: 'migration_no_space',
  EACCES: 'migration_permission_denied',
  EPERM: 'migration_permission_denied',
  ENOENT: 'migration_path_unavailable',
  ENOTDIR: 'migration_path_unavailable',
});

function outcomeOf(err) {
  const code = err.message.startsWith('migration_') ? err.message : FS_CODES[err.code];
  return code
    ? { state: 'blocked', error: { code, detail: err.detail ?? err.path ?? null } }
    : { state: 'failed', error: { code: 'migration_failed', detail: err.message } };
}

// 预检不通过的唯一错误形态：错误名＝首个风险码，附完整核查结果。
export function assertChecked(report) {
  if (report.ok) return;
  const [{ code, detail }] = report.risks;
  throw Object.assign(conflict(code), { detail, payload: { error: code, report } });
}

export function createMigrationJob({
  checkpoint, preflight, copier, switcher, saversBusy, resumeSavers, onSwitched,
}) {
  let active = false;

  // 切换前核实过的每个文件都在检查点里（受控复制的此时已在案，手动准备的在此记入）；
  // 切换后重启一律据此复核。
  async function recordVerified(root, target, files) {
    const recorded = new Set(checkpoint.entries(root).map((entry) => entry.rel));
    for (const rel of files) {
      if (!recorded.has(rel)) checkpoint.record({ root, rel, sha256: await sha256File(path.join(target, rel)) });
    }
  }

  async function migrate(item, verified) {
    const { root, mode, source, target } = item;
    const enter = (phase) => {
      checkpoint.update({ state: phase });
      checkpoint.updateRoot(root, { phase });
    };
    if (mode === 'copy') {
      enter('copying');
      await copier.copyTree({
        source,
        target,
        jobId: checkpoint.snapshot().job.jobId,
        verified,
        onTotal: (total) => checkpoint.updateRoot(root, { total }),
        onFile: (entry) => checkpoint.record({ root, ...entry }),
      });
    }
    enter('verifying');
    // 切换前的最终核验与手动模式共用同一判定：目标须与源（或管理库索引）逐项一致。
    const { report, files } = await preflight.inspect({ root, mode: 'manual', target });
    assertChecked(report);
    if (mode === 'copy' && !report.sourceAvailable) throw conflict('migration_source_unavailable');
    await recordVerified(root, target, files);
    switcher.apply(item, () => enter('switching'));
    // phase==='switched' 是单根切换完成的唯一记录。
    checkpoint.updateRoot(root, { phase: 'switched' });
  }

  // prepare＝执行前复核，返回各根可跳过的已验证文件；保存闸门在任何异步步骤之前先关上。
  async function launch(prepare) {
    active = true;
    const unfinished = checkpoint.snapshot().job.roots
      .filter((r) => r.phase !== 'switched' || (r.root === 'gallery' && r.scan == null))
      .map((r) => r.root);
    const holdsGallery = unfinished.includes('gallery');
    switcher.holdSaves(unfinished);
    let outcome = { state: 'done', error: null };
    try {
      checkpoint.update({ state: 'verifying', error: null });
      const verified = await prepare();
      // 等已在写盘的任务安全结束，之后源目录才不再变化。
      while (holdsGallery && saversBusy()) {
        await new Promise((resolve) => setTimeout(resolve, DRAIN_POLL_MS));
      }
      for (const item of checkpoint.snapshot().job.roots) {
        if (item.phase !== 'switched') await migrate(item, verified.get(item.root) ?? new Set());
        if (item.root === 'gallery' && item.scan == null) {
          checkpoint.updateRoot(item.root, { scan: await onSwitched() });
        }
      }
    } catch (err) {
      outcome = outcomeOf(err);
    } finally {
      switcher.releaseSaves();
      active = false;
      resumeSavers();
      checkpoint.update(outcome);
    }
  }

  function run(prepare) {
    return launch(prepare);
  }

  async function start({ roots } = {}) {
    if (active) throw conflict('migration_already_running');
    if (!Array.isArray(roots) || roots.length === 0
      || new Set(roots.map((r) => r?.root)).size !== roots.length) {
      throw badRequest('migration_invalid_request');
    }
    active = true; // 预检是异步的，先占位挡住并发启动
    try {
      const planned = [];
      for (const request of roots) {
        const report = await preflight.check(request);
        assertChecked(report);
        if (planned.some((other) => pathsOverlap(other.target, report.target))) {
          throw conflict('migration_target_inside_source');
        }
        planned.push(report);
      }
      checkpoint.begin({
        jobId: crypto.randomUUID(),
        state: 'verifying',
        error: null,
        roots: planned.map(({ root, mode, configured, target, sourceAvailable }) => {
          if (mode === 'copy') fs.mkdirSync(target, { recursive: true });
          const source = configured[root];
          return {
            root, mode, source, target,
            sourceIdentity: sourceAvailable ? identityOf(source) : null,
            targetIdentity: identityOf(target),
            phase: 'pending', total: 0,
          };
        }),
      });
    } catch (err) {
      active = false;
      throw err;
    }
    run(async () => new Map()).catch((err) => console.error('migration job failed', err));
    const { job } = checkpoint.snapshot();
    return { jobId: job.jobId, state: job.state };
  }

  function status() {
    const { job, trusted } = checkpoint.snapshot();
    if (!job) {
      return trusted
        ? { state: 'idle', roots: [], error: null }
        : { state: 'blocked', roots: [], error: { code: 'migration_checkpoint_untrusted', detail: null } };
    }
    return {
      jobId: job.jobId,
      state: job.state,
      error: job.error,
      roots: job.roots.map(({ root, mode, source, target, phase, total, scan }) => ({
        root, mode, source, target, phase, total, copied: checkpoint.entries(root).length, scan,
      })),
    };
  }

  return { start, run, status, busyCount: () => (active ? 1 : 0) };
}
