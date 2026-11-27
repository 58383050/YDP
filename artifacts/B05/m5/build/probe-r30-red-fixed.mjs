import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';
const fixed = readFileSync('artifacts/B05/m5/build/similarity-session.fixed.js', 'utf8');
const target = pathToFileURL('src/web/waterfall/similarity-session.js').href;
registerHooks({
  load(url, context, nextLoad) {
    const result = nextLoad(url, context);
    if (url === target) return { ...result, source: fixed };
    return result;
  },
});
const src = readFileSync('artifacts/B05/m5/build/probe-r30-r12edges.mjs', 'utf8')
  .replaceAll('./src/', pathToFileURL('src/').href)
  .replaceAll('./probe-r30-r12edges.mjs', pathToFileURL('artifacts/B05/m5/build/probe-r30-r12edges.mjs').href);
const dataUrl = 'data:text/javascript;base64,' + Buffer.from(src).toString('base64');
await import(dataUrl);
