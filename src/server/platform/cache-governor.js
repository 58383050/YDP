// Pixiv 可重建网络响应缓存的治理组件（seq 91/1082 R09-CACHE-01、811 保护集；方案卷一 §2.4）。
// 职责边界：
// - 缓存目录唯一治理者（§2.4）：条目读写（原子写：临时文件＋改名，杜绝半态条目）、
//   三前置逐项回收判定、数据库压缩。目录布局属工程实现细节（§9.2），不对外暴露路径。
// - 回收候选仅限「可重建的 Pixiv 网络响应缓存」条目，且逐项证实：
//   (a) 冗余或失效已被证实＝条目不可解析（失效；无法作为离线展示或差分基）；
//   (b) 无在途/恢复任务依赖＝该键不在调用方注入的在途集合中；
//   (c) 删除不破坏离线浏览且不引发历史全量重抓＝其归属账号仍在托管（可经合法授权请求重建）；
//       未托管账号的条目不可可靠重建——一律保留（「不能可靠证明安全的一律保留」）。
// - 保护集（91 (1)，任何删除路径不得触及）：画师/作品管理记录（work* 表、本组件不写库数据行）、
//   正式原字节图片、长期封面、任务状态、离线浏览必需响应（有效条目即离线展示基，全保）、
//   缓存健康账本与恢复证据、JSON 基准/last-good、SQLite 增量层——本组件没有任何按
//   「文件较旧/占空间」的整体删除路径（91 (1) 负向，测试断言）。
// - 压缩＝SQLite VACUUM（原子；失败上抛不半态）。无新增用户清理设置/磁盘预警/独立页面（91 (4)）：
//   无配置读取、无定时器（由组合根在启动时调用一次，1094 同型无守护进程）。

import fs from 'node:fs';
import { enqueueMaintenance } from '../db.js';
import path from 'node:path';
import { Worker } from 'node:worker_threads';
import { setImmediate as yieldTurn } from 'node:timers/promises';
import { once } from 'node:events';

const KEY_SAFE_RE = /[^A-Za-z0-9._-]/g;

function safeKey(key) {
  return key.replace(KEY_SAFE_RE, '_');
}

export function createCacheGovernor({ db, dataDir, now = () => Date.now() }) {
  // 条目目录：P 网络响应缓存（可重建类；条目自描述 kind/key/storedAt/value）。
  const dir = path.join(dataDir, 'cache', 'responses');
  fs.mkdirSync(dir, { recursive: true });

  // @state-holder response-health — lazy disk inventory, kept current by this owner's writes and removals.
  const health = new Map();
  let inventory;

  function entryPath(key) {
    return path.join(dir, `${safeKey(key)}.json`);
  }

  // 原子写入（91 (3) 一致性/原子性：中断不留半态——临时文件写全后改名）。
  function writeResponse(kind, key, value) {
    const entry = { kind, key, storedAt: now(), value };
    const tmp = `${entryPath(key)}.tmp-${process.pid}-${Math.random().toString(36).slice(2)}`;
    fs.writeFileSync(tmp, JSON.stringify(entry), 'utf8');
    fs.renameSync(tmp, entryPath(key));
    health.set(entryPath(key), true);
    return entry.storedAt;
  }

  // 读取：不可解析或条目头不符→null（调用方视同无缓存；文件本体留给 sweep 判定）。
  function readResponse(kind, key) {
    let raw;
    try {
      raw = fs.readFileSync(entryPath(key), 'utf8');
    } catch {
      return null;
    }
    try {
      const entry = JSON.parse(raw);
      if (entry?.kind !== kind || entry?.key !== key) return null;
      return { value: entry.value, storedAt: entry.storedAt };
    } catch {
      return null;
    }
  }

  // 三前置逐项回收（91 (2)）：managedUids＝托管 P 账号 uid 列表（组合根注入）；
  // inFlightKeys＝在途/恢复任务依赖的键集合（组合根注入函数，缺省空）。返回移除键列表。
  async function sweep({ managedUids = [], inFlightKeys = () => [] } = {}) {
    const managed = new Set(managedUids.map((uid) => safeKey(`pixiv-profile-all-${uid}`)));
    const removed = [];
    for (const name of await fs.promises.readdir(dir)) {
      if (!name.endsWith('.json')) continue; // 临时文件等非条目一律不动
      const full = path.join(dir, name);
      const key = name.slice(0, -'.json'.length);
      if (!managed.has(key)) continue;
      await yieldTurn();
      let entry = null;
      try {
        entry = JSON.parse(fs.readFileSync(full, 'utf8'));
      } catch {
        entry = null;
      }
      // (a) 失效已证实：仅不可解析条目成为候选；一切可解析条目（无论多旧多大）全保。
      if (entry) continue;
      // (b) 无在途/恢复依赖。
      if (new Set(inFlightKeys()).has(key)) continue;
      fs.unlinkSync(full);
      health.delete(full);
      removed.push(key);
    }
    return { removed, kept: (await fs.promises.readdir(dir)).filter((n) => n.endsWith('.json')).length };
  }

  // 数据库压缩（91 (3)）：VACUUM 原子执行；失败上抛由调用方记录，SQLite 自身保证无半态。
  async function compress() {
    const file = db.location();
    if (!file) return;
    const free = db.prepare('PRAGMA freelist_count').get().freelist_count;
    if (!free) return;
    // VACUUM takes the writer lock even on another thread. Bound the live
    // data rewritten online to 4 MiB. Larger databases reuse their free pages.
    const pages = db.prepare('PRAGMA page_count').get().page_count;
    const bytes = db.prepare('PRAGMA page_size').get().page_size;
    if ((pages - free) * bytes > 4 * 1024 * 1024) return;
    await enqueueMaintenance(db, async () => {
      const worker = new Worker(new URL('./cache-vacuum.js', import.meta.url), { workerData: file });
      const [code] = await once(worker, 'exit');
      if (code) throw new Error(`vacuum_exit_${code}`);
    });
  }

  // 只读健康统计（B04 seq 263/134：S04 运行状态页缓存健康摘要的唯一取数出处）。
  // 不删除、不改写：entries＝可解析条目数，unreadable＝不可解析条目数（失效候选的证据计数）。
  async function scan() {
    const names = (await fs.promises.readdir(dir)).filter((name) => name.endsWith('.json'));
    const BATCH = 16;
    for (let i = 0; i < names.length; i += BATCH) {
      await Promise.all(names.slice(i, i + BATCH).map(async (name) => {
        const file = path.join(dir, name);
        if (health.has(file)) return;
        let readable;
        try {
          const entry = JSON.parse(await fs.promises.readFile(file, 'utf8'));
          readable = entry?.kind != null && entry?.key != null;
        } catch (error) {
          if (error.code === 'ENOENT') return;
          readable = false;
        }
        // An atomic write during this read has newer evidence.
        if (!health.has(file)) health.set(file, readable);
      }));
    }
  }

  async function stats() {
    inventory ??= scan().catch(error => {
      inventory = null;
      throw error;
    });
    await inventory;
    let entries = 0;
    for (const readable of health.values()) if (readable) entries++;
    return { entries, unreadable: health.size - entries };
  }

  return { writeResponse, readResponse, sweep, compress, stats };
}
