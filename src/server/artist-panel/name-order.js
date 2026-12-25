import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';

// The browser consumes ranks from the server so every sort mode uses the same host ordering.
// Keep one lazy persistent PowerShell worker per process so C# StrCmpLogicalW P/Invoke compiles once
// instead of spawning powershell.exe + csc.exe (1-5s) on every artist add/rename.
const windowsSortLoop = `
$ErrorActionPreference = 'Stop'
[Console]::InputEncoding = [Text.Encoding]::UTF8
[Console]::OutputEncoding = [Text.Encoding]::UTF8
Add-Type -TypeDefinition @'
using System;
using System.Linq;
using System.Collections.Generic;
using System.Runtime.InteropServices;

public static class FileNameOrder {
    [DllImport("shlwapi.dll", CharSet = CharSet.Unicode, ExactSpelling = true)]
    private static extern int StrCmpLogicalW(string left, string right);

    public static string Sort(string[] names) {
        var order = Enumerable.Range(0, names.Length)
            .OrderBy(index => names[index], Comparer<string>.Create(StrCmpLogicalW));
        return String.Join(",", order);
    }
}
'@
while (($line = [Console]::In.ReadLine()) -ne $null) {
    if ($line.Length -eq 0) { continue }
    $names = [string[]](ConvertFrom-Json -InputObject $line)
    [Console]::WriteLine([FileNameOrder]::Sort($names))
    [Console]::Out.Flush()
}
`;

const WORKER_TIMEOUT_MS = 15_000;
const WORKER_IDLE_MS = 30_000;

// @state-holder windows-name-order-worker — lazy persistent PowerShell StrCmpLogicalW process, keyed by PATH.
let hostWorker = null;

function destroyWorker(worker, reason) {
  if (!worker || worker.dead) return;
  worker.dead = true;
  clearTimeout(worker.idleTimer);
  if (hostWorker === worker) hostWorker = null;
  for (const job of worker.pending.splice(0)) {
    clearTimeout(job.timer);
    job.reject(reason);
  }
  try { worker.rl.close(); } catch { /* ignore */ }
  try { worker.proc.kill(); } catch { /* ignore */ }
}

function armIdle(worker) {
  clearTimeout(worker.idleTimer);
  if (worker.pending.length > 0 || worker.dead) return;
  worker.idleTimer = setTimeout(() => destroyWorker(worker, new Error('Windows filename sort idle close')), WORKER_IDLE_MS);
  worker.idleTimer.unref?.();
}

function getWindowsWorker() {
  const pathEnv = process.env.PATH ?? '';
  if (hostWorker && !hostWorker.dead && hostWorker.pathEnv === pathEnv) return hostWorker;
  if (hostWorker) destroyWorker(hostWorker, new Error('Windows filename sort PATH changed'));
  const proc = spawn('powershell.exe', [
    '-NoLogo', '-NoProfile', '-NonInteractive', '-EncodedCommand',
    Buffer.from(windowsSortLoop, 'utf16le').toString('base64'),
  ], { windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
  for (const handle of [proc, proc.stdin, proc.stdout, proc.stderr]) handle?.unref?.();
  const rl = createInterface({ input: proc.stdout, crlfDelay: Infinity });
  const worker = { proc, rl, pathEnv, pending: [], errors: '', dead: false, idleTimer: null };
  hostWorker = worker;
  proc.stderr.setEncoding('utf8').on('data', (chunk) => { worker.errors += chunk; });
  rl.on('line', (line) => {
    const job = worker.pending.shift();
    if (!job) return;
    clearTimeout(job.timer);
    const trimmed = line.trim();
    if (!trimmed) job.reject(new Error('Windows filename sort empty output'));
    else job.resolve(trimmed.split(',').map(Number));
    armIdle(worker);
  });
  const failAll = (err) => destroyWorker(worker, err);
  proc.on('error', failAll);
  proc.stdin.on('error', failAll);
  proc.on('close', (code) => failAll(new Error(`Windows filename sort exited (${code}): ${worker.errors.trim()}`)));
  process.once('exit', () => { try { proc.kill(); } catch { /* ignore */ } });
  return worker;
}

function windowsIndices(names) {
  return new Promise((resolve, reject) => {
    let worker;
    try {
      worker = getWindowsWorker();
    } catch (error) {
      reject(error);
      return;
    }
    clearTimeout(worker.idleTimer);
    const job = { resolve, reject, timer: null };
    job.timer = setTimeout(() => {
      destroyWorker(worker, new Error('Windows filename sort timed out'));
    }, WORKER_TIMEOUT_MS);
    job.timer.unref?.();
    worker.pending.push(job);
    try {
      worker.proc.stdin.write(`${JSON.stringify(names)}\n`, 'utf8');
    } catch (error) {
      destroyWorker(worker, error);
    }
  });
}

// Non-Windows hosts have no Shell API. Preserve the existing localized natural order there.
const collators = ['en', 'ja', 'zh-Hans-u-co-pinyin'].map((locale) =>
  new Intl.Collator(locale, { numeric: true, sensitivity: 'base' }));

function groupOf(name) {
  const first = /[\p{L}\p{N}]/u.exec(name.normalize('NFKC'))?.[0] ?? '';
  if (/\p{Script=Han}/u.test(first)) return 2;
  if (/[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(first)) return 1;
  return 0;
}

function localizedIndices(names) {
  const groups = names.map(groupOf);
  return names.map((_, index) => index).sort((a, b) =>
    groups[a] - groups[b] || collators[groups[a]].compare(names[a], names[b]));
}

export function createNameOrder() {
  const windows = process.platform === 'win32';
  // One snapshot per route instance, including in-flight reads of the same names.
  // @state-holder panel-name-order — last host-ordered name snapshot and its rank promise.
  // 只有宿主排序助手的成功结果可长期缓存；进程内替代序是宿主不可用时的临时降级，
  // 解析后即失效，宿主恢复后同一名称序列必须重新按唯一权威口径排序（PF-116/GM-137）。
  let last;
  return async (rows) => {
    if (rows.length < 2) return rows.map((_, index) => index);
    const names = rows.map(({ name }) => String(name));
    const key = JSON.stringify(names);
    if (last?.key === key) return last.ranks;
    let usedFallback = false;
    const ranks = Promise.resolve()
      // 宿主排序助手（Windows Shell 自然序）不可用时（进程创建失败/超时），读取面仍须可用：
      // 退回本文件的进程内自然序，不让整个画师侧栏变成 500（F-08 全量门禁失败的根因）。
      .then(() => (windows ? windowsIndices(names) : localizedIndices(names)))
      .catch(() => {
        usedFallback = true;
        return localizedIndices(names);
      })
      .then((order) => {
        const byIndex = [];
        order.forEach((index, rank) => { byIndex[index] = rank; });
        return byIndex;
      })
      .catch((error) => {
        if (last?.ranks === ranks) last = undefined;
        throw error;
      });
    last = { key, ranks };
    // 替代序不得成为后续读取的权威快照：本次降级结果照常返回给当前请求，
    // 解析后清掉缓存，使下一次同名读取重新尝试宿主排序助手。
    ranks.then(
      () => { if (usedFallback && last?.ranks === ranks) last = undefined; },
      () => {},
    );
    return ranks;
  };
}
