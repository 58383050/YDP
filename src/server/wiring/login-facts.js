// P/D 登录失效现状（seq 1053/1054；812）：平台事实日志的落盘位置、登录成功事实与当前失效集合。
// 事实日志的约定消费方式是按行读 JSONL。每个平台以最后一条登录事实为准；账号已停用的平台
// 不再提醒。移走本问题：重启后无法再得知哪个平台仍处于登录失效。
import fs from 'node:fs';
import path from 'node:path';

const LOGIN_FACTS = new Set(['login_invalidated', 'login_restored', 'login_bound']);

export function platformFactsFile(dataDir) {
  return path.join(dataDir, 'platform-facts.jsonl');
}

// 进程重启后的重新登录不产生 login_restored（会话态已清空），故每次登录成功另记一条。
export function loginBoundFact(platform) {
  return { type: 'login_bound', platform };
}

function readLines(file) {
  try {
    return fs.readFileSync(file, 'utf8').split('\n').filter(Boolean);
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
    return [];
  }
}

export function createLoginLapses({ file, activeAccounts }) {
  return () => {
    const last = new Map();
    for (const fact of readLines(file).map((line) => JSON.parse(line))) {
      if (LOGIN_FACTS.has(fact.type)) last.set(fact.platform, fact);
    }
    const active = new Set(activeAccounts().map((account) => account.platform));
    return [...last.values()]
      .filter((fact) => fact.type === 'login_invalidated' && active.has(fact.platform))
      .map((fact) => ({ platform: fact.platform, at: fact.at }));
  };
}
