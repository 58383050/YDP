// P/D 登录失效现状（seq 1053/1054/504；812）：平台事实日志的落盘位置、登录成功事实与当前失效集合。
// 事实日志的约定消费方式是按行读 JSONL。失效按（平台，账号）逐个追踪；账号已停用的不再提醒。
// 移走本问题：重启后无法再得知哪些账号仍处于登录失效。
import fs from 'node:fs';
import path from 'node:path';

const LOGIN_FACTS = new Set(['login_invalidated', 'login_restored', 'login_bound']);

export function platformFactsFile(dataDir) {
  return path.join(dataDir, 'platform-facts.jsonl');
}

// 进程重启后的重新登录不产生 login_restored（会话态已清空），故每次登录成功另记一条。
export function loginBoundFact(platform, accountUid) {
  return { type: 'login_bound', platform, accountUid };
}

function readLines(file) {
  try {
    return fs.readFileSync(file, 'utf8').split('\n').filter(Boolean);
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
    return [];
  }
}

// 现行失效的唯一判定：platform → Map(accountUid | null → 失效事实)，null＝未带账号的平台级事实。
// 登录成功事实解除所指账号与平台级失效，不替同平台其他账号恢复。
function currentLapses(file) {
  const lapses = new Map();
  for (const fact of readLines(file).map((line) => JSON.parse(line))) {
    if (!LOGIN_FACTS.has(fact.type)) continue;
    const byAccount = lapses.get(fact.platform) ?? new Map();
    const accountUid = fact.accountUid ?? null;
    if (fact.type === 'login_invalidated') {
      byAccount.set(accountUid, fact);
    } else {
      byAccount.delete(accountUid);
      byAccount.delete(null);
    }
    lapses.set(fact.platform, byAccount);
  }
  return lapses;
}

// 504 账号列表的读口：指向该账号的现行失效事实，否则平台级失效事实，都无则 null。
export function createLapseOf(file) {
  return (platform, accountUid) => {
    const byAccount = currentLapses(file).get(platform);
    return byAccount?.get(accountUid) ?? byAccount?.get(null) ?? null;
  };
}

// A02 每平台一张：任一未停用账号处于失效（或平台级失效且该平台仍有账号）即展示。
export function createLoginLapses({ file, activeAccounts }) {
  return () => {
    const accounts = activeAccounts();
    return [...currentLapses(file)].flatMap(([platform, byAccount]) => {
      const live = [...byAccount.values()].filter((fact) => accounts.some((account) =>
        account.platform === platform && (fact.accountUid == null || account.accountUid === fact.accountUid)));
      return live.length ? [{ platform, at: Math.max(...live.map((fact) => fact.at)) }] : [];
    });
  };
}
