// 绿态基线：直接跑 r12 同源探针（探针按相对 './src/' 取产品字节，这里只改写为仓库绝对 URL）。
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const probe = readFileSync('artifacts/B05/m5/build/probe-r30-r12edges.mjs', 'utf8')
  .replaceAll('./src/', pathToFileURL('src/').href);
await import('data:text/javascript;base64,' + Buffer.from(probe).toString('base64'));
