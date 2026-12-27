// B06 M3 封面域独立组合接线：从 main.js / http/routes.js 抽离装配，守住 main.js 20 KB 上限。
import fs from 'node:fs';
import { createCoverCache } from '../cover/cache.js';
import { createCoverGenerator } from '../cover/generator.js';
import { createPriorityResolver } from '../platform/priority.js';
import { usableSession } from '../platform/sessions.js';

export function createCoverWiring({
  listSelection,
  dataDir,
  cache: existingCache = null,
  db,
  waterfallDomain,
  reveal,
  clients,
  runSite,
  publishCover = () => {},
  pool = null,
  isImportPending,
}) {
  const cache = existingCache ?? createCoverCache({ dataDir });
  const generator = createCoverGenerator({
    listSelection,
    cache,
    factsOf: (workId, pageKey) => waterfallDomain.repository.previewFacts(workId, pageKey, { admitted: true }),
    priority: createPriorityResolver(db),
    clients,
    session: usableSession,
    readBytes: (relPath) => fs.promises.readFile(reveal.absolutePathOf(relPath)),
    pool,
    runSite,
    publish: publishCover,
    onBackgroundExhausted: publishCover,
    isImportPending,
  });
  // 缓存实例只此一个：生成器写入它，localOnly 读取与补回清单的缓存事实也读它。
  return { generator, cache };
}
