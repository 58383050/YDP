// 每日自动备份调度（seq 53/64/768/771/772/781/782）：
// 每日有数据变化至多成功 1 次（跨目录切换不重复）；失败隔离日志并后台退避重试；忙时让位下载，不暂停下载。
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { dayKeyOf } from './format.js';
import { listBackups } from './list.js';
import { backupSteps, createBackup } from './create.js';
import { pruneBackups } from './retention.js';

const DEFAULT_INTERVAL_MS = 15 * 60 * 1000;
const DEFAULT_RETRY_DELAYS = [60_000, 300_000, 900_000];

export function createDailyBackup({
  db,
  dataDir,
  getBackupDir,
  getDailyKeep,
  yieldBackground = () => new Promise(setImmediate),
  isBusy = () => false,
  now = Date.now,
  log = (err) => console.error('daily backup failed', err),
  fsOps = fs,
  scheduleFn = (fn, ms) => setTimeout(fn, ms),
  intervalFn = (fn, ms) => setInterval(fn, ms),
  checkIntervalMs = DEFAULT_INTERVAL_MS,
  retryDelaysMs = DEFAULT_RETRY_DELAYS,
}) {
  // @state-holder 日备定时器、分批检查及续调句柄、退避计数及 dataDir/daily-backup-state.json（发布日期预留、最近成功日与数据 hash）
  let timer = null;
  let retryTimer = null;
  let activeCheck = null;
  let retryDayKey = null;
  let retryCountToday = 0;

  function stateFilePath() {
    return path.join(dataDir, 'daily-backup-state.json');
  }

  function readState() {
    const file = stateFilePath();
    if (!fsOps.existsSync(file)) return {};
    try {
      const parsed = JSON.parse(fsOps.readFileSync(file, 'utf8'));
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  function writeState(next) {
    const file = stateFilePath();
    fsOps.mkdirSync(path.dirname(file), { recursive: true });
    const part = `${file}.part-${process.pid}`;
    try {
      fsOps.writeFileSync(part, JSON.stringify(next));
      fsOps.renameSync(part, file);
    } catch (err) {
      try { fsOps.rmSync(part, { force: true }); } catch { /* 保留原写入异常 */ }
      throw err;
    }
  }

  function publishDaily({ part, file, today, lastSuccessDay, lastSuccessDataHash }) {
    const previous = { lastSuccessDay, lastSuccessDataHash };
    // 文件准备完成才占用当天的发布机会。状态文件独立于发布目录。
    writeState({ ...previous, publicationDay: today });
    try {
      fsOps.renameSync(part, file);
    } catch (err) {
      writeState(previous);
      throw err;
    }
  }

  function recordLatestSuccess(dailies, recorded) {
    const latest = dailies.find((item) => item.downloadable && item.dataHash);
    if (!latest) return recorded;
    const day = dayKeyOf(latest.createdAt);
    if (recorded.lastSuccessDay && day <= recorded.lastSuccessDay) return recorded;

    const success = { lastSuccessDay: day, lastSuccessDataHash: latest.dataHash };
    writeState(success);
    return success;
  }

  function clearRetry() {
    if (retryTimer) {
      clearTimeout(retryTimer);
      retryTimer = null;
    }
  }

  function scheduleRetry(dayKey) {
    if (retryDayKey !== dayKey) {
      clearRetry();
      retryDayKey = dayKey;
      retryCountToday = 0;
    }
    if (retryTimer) return;
    const delayMs = retryDelaysMs[Math.min(retryCountToday, retryDelaysMs.length - 1)];
    retryCountToday += 1;
    retryTimer = scheduleFn(() => {
      retryTimer = null;
      runCheck();
    }, delayMs);
    if (retryTimer && typeof retryTimer.unref === 'function') retryTimer.unref();
  }

  function pruneIfExcess(backupDir, dailyKeep) {
    const listed = listBackups({ backupDir, fsOps });
    const dailies = listed.items.filter((i) => i.kind === 'daily');
    if (dailies.length > dailyKeep) {
      pruneBackups({ backupDir, dailyKeep, dataDir, fsOps });
    }
    return dailies;
  }

  function pruneExisting() {
    try {
      pruneIfExcess(getBackupDir(), getDailyKeep());
    } catch (err) {
      reportFailure(err);
    }
  }

  function reportFailure(err) {
    try { log(err); } catch { /* 日志写入失败与日备调度隔离 */ }
  }

  function runCheck() {
    if (activeCheck) return;
    activeCheck = check();
    advance();
  }

  function advance() {
    if (activeCheck.next().done) activeCheck = null;
    else {
      const pending = activeCheck;
      yieldBackground().then(() => {
        if (activeCheck === pending) advance();
      });
    }
  }

  function* check() {
    const ts = now();
    const today = dayKeyOf(ts);
    try {
      if (isBusy()) {
        scheduleRetry(today);
        return;
      }
      const backupDir = getBackupDir();
      const dailyKeep = getDailyKeep();
      const { publicationDay, ...recorded } = readState();
      const dailies = pruneIfExcess(backupDir, dailyKeep);
      if (recorded.lastSuccessDay === today || publicationDay === today) {
        clearRetry();
        return;
      }

      // 补登成功后，切换目录仍可使用这份已发布日备作为比较基线。
      const { lastSuccessDay, lastSuccessDataHash } = recordLatestSuccess(dailies, recorded);
      if (lastSuccessDay === today) {
        clearRetry();
        return;
      }

      const location = db.location();
      const reader = location ? new DatabaseSync(location, { readOnly: true }) : db;
      let result;
      try {
        const options = {
          db: reader, backupDir, kind: 'daily', now: ts, fsOps, previousHash: lastSuccessDataHash,
          publish: (part, file) => publishDaily({ part, file, today, lastSuccessDay, lastSuccessDataHash }),
        };
        result = location ? yield* backupSteps(options) : createBackup(options);
      } finally {
        if (location) reader.close();
      }
      if (!result) {
        clearRetry();
        return;
      }
      writeState({ lastSuccessDay: today, lastSuccessDataHash: result.meta.dataHash });
      pruneBackups({ backupDir, dailyKeep, dataDir, fsOps });
      clearRetry();
      retryDayKey = today;
      retryCountToday = 0;
    } catch (err) {
      scheduleRetry(today);
      reportFailure(err);
    }
  }

  function start() {
    if (timer) return;
    runCheck();
    timer = intervalFn(() => runCheck(), checkIntervalMs);
    if (timer && typeof timer.unref === 'function') timer.unref();
  }

  function stop() {
    activeCheck?.return();
    activeCheck = null;
    clearRetry();
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  }

  return {
    start,
    stop,
    pruneExisting,
  };
}
