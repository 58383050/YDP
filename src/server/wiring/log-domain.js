// 日志域组合装配（seq 825—828、1104、31）：唯一写者 journal、同窗查询、诊断包与其任务状态读面。
import { createJournal } from '../logs/journal.js';
import { createLogQuery } from '../logs/query.js';
import { createDiagnostics } from '../logs/diagnostics.js';
import { createTaskView } from '../crawl/task-view.js';
import { createSettlement } from '../crawl/settlement.js';
import { createCounters } from '../crawl/counters.js';

export function createLogWiring({ db, clock, crawlRepo, listVersions, identityRepo }) {
  const logJournal = createJournal({ db, clock });
  // 825 保留 30 天——进程启动清理一次（惰性清理随每次写入），无定时器（§11 P6）。
  logJournal.purge({ now: clock() });
  const logQuery = createLogQuery({ db, clock }); // 825：查询同保留窗口径（E3）
  const settlement = createSettlement({ repository: crawlRepo, listVersions });
  const taskView = createTaskView({
    db,
    repository: crawlRepo,
    counters: createCounters({ repository: crawlRepo, settlement }),
    artistName: (id) => identityRepo.currentName(id),
    // 141/142：逐 UID 访问状态只读画师真实账号行（与抓取执行同一身份源，不另建账号表）。
    accountsOf: (artistId) => identityRepo.listAccounts(artistId),
    clock,
  });
  const logDiagnostics = createDiagnostics({
    journal: logJournal,
    query: logQuery,
    clock,
    // 相关任务状态＝仪表盘默认清单口径（需关注任务＋24 小时内完成），不另立第二套筛选。
    taskStatusOf: () => taskView.listTasks().tasks,
  });
  return { logJournal, logQuery, logDiagnostics };
}
