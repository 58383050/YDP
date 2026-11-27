// B06 M3 封面域独立组合接线：从 main.js / http/routes.js 抽离装配，守住 main.js 20 KB 上限。
import fs from 'node:fs';
import { createCoverCache } from '../cover/cache.js';
import { createCoverGenerator } from '../cover/generator.js';
import { createPriorityResolver } from '../platform/priority.js';
import { usableSession } from '../platform/sessions.js';

export function createCoverWiring({
  dataDir,
  db,
  waterfallDomain,
  reveal,
  clients,
  publishCover = () => {},
  pool = null,
  isImportPending,
}) {
  const cache = createCoverCache({ dataDir });
  const generator = createCoverGenerator({
    cache,
    factsOf: waterfallDomain.repository.previewFacts,
    priority: createPriorityResolver(db),
    clients,
    session: usableSession,
    readBytes: (relPath) => fs.readFileSync(reveal.absolutePathOf(relPath)),
    pool,
    publish: publishCover,
    isImportPending,
  });
  return { generator };
}
