// 341—347/362—368/378—384 成果页只读端点（§5.1 GET /api/dashboard/results）。
// 路由只做查询参数解包与调用，不写判定（§3.2）；先筛后分页的唯一实现在 crawl/results.js。
// S04 只读纪律：本端点只有 GET，无任何抓取/下载/探活写路径。
import { createResults } from './results.js';
import { createSettlement } from './settlement.js';
import { createCounters } from './counters.js';

function parseSources(query) {
  // 客户端以 `sources=Y,P` 发送；同时接受重复参数形式（?sources=Y&sources=P）。
  const values = typeof query?.getAll === 'function' ? query.getAll('sources') : [];
  return values
    .flatMap((value) => String(value).split(','))
    .map((value) => value.trim())
    .filter(Boolean);
}

function createResultsRoutes({ results }) {
  return [
    {
      method: 'GET',
      path: '/api/dashboard/results',
      handler: ({ query }) => results.list({
        sources: parseSources(query),
        q: query?.get('q') ?? '',
        page: query?.get('page') ?? 1,
      }),
    },
  ];
}

// 组合根唯一装配点（沿 task-routes.js#createTaskServices 同法）：统计口径经 settlement→counters
// 单一权威，成果视图只读；身份域只读经注入的 identity 对象访问，本域不反向 import identity。
export function createResultsServices({ db, repository, listVersions, identity }) {
  const settlement = createSettlement({ repository, listVersions });
  const counters = createCounters({ repository, settlement });
  const artistName = (id) => identity.currentName(id);
  // 346：画师一级分组沿用既有画师列表顺序（身份域既有顺序，不按抓取活动时间重排）。
  const artistOrder = () => identity.listArtists().map((artist) => artist.id);
  // 350/351/353—355：搜索字段＝真实显示名＋有效别名＋已有合法账号（UID/显示名）。
  const artistFacts = (id) => {
    const current = identity.currentName(id);
    return {
      name: current,
      aliases: identity.listNames(id)
        .filter((name) => !name.is_falsified && name.name !== current)
        .map((name) => name.name),
      accounts: identity.listAccounts(id).map((account) => ({
        accountUid: account.account_uid,
        displayName: account.display_name,
      })),
    };
  };
  // 362：候选来源＝正式接入且已验收（source_adapter.state='active'）；未验收来源不入候选。
  const sourceOptions = () => db
    .prepare(
      `SELECT source FROM source_adapter WHERE state = 'active'`,
    )
    .all()
    .map((row) => ({ key: row.source }));
  return createResultsRoutes({
    results: createResults({ repository, counters, artistName, artistOrder, artistFacts, sourceOptions }),
  });
}
