import './r30-revert-hook.mjs';
const { readFileSync } = await import('node:fs');
const { pathToFileURL } = await import('node:url');
const src = readFileSync('artifacts/B05/m5/build/probe-r30-r12edges.mjs', 'utf8')
  .replaceAll('./src/', pathToFileURL('src/').href);
const dataUrl = 'data:text/javascript;base64,' + Buffer.from(src).toString('base64');
await import(dataUrl);
