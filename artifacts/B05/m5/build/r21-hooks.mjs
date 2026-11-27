// 红态判据用的解析钩子：把会话模块指向 r16 旧实现字节副本，其余解析不变。
// 只用于本单双向实跑；不是产品代码，也不进入 src/tests。
// 用法：node --import ./artifacts/B05/m5/build/r21-hooks.mjs --test <file>
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const OLD = 'file:///D:/tmp/b05m5-r16-20261121/src/web/waterfall/similarity-session.js';

register(
  `data:text/javascript,${encodeURIComponent(`
    export async function resolve(specifier, context, nextResolve) {
      const result = await nextResolve(specifier, context);
      if (result.url.endsWith('/src/web/waterfall/similarity-session.js')) {
        return { ...result, url: ${JSON.stringify(OLD)}, shortCircuit: true };
      }
      return result;
    }
  `)}`,
  { parentURL: pathToFileURL(import.meta.filename).href },
);
