// 删除自检：只移除 r29 的三处新增，其余代码保持当前字节。
// ① D-01 基线写入后的内部 flush；② 待办消费不再直接写游标；③ 首个失败不再登记定时器。
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';

const target = pathToFileURL('src/web/waterfall/similarity-session.js').href;

registerHooks({
  load(url, context, nextLoad) {
    const result = nextLoad(url, context);
    if (url !== target) return result;
    let source = String(result.source);
    source = source.replace(
      '    if (baselines.length > 0) Promise.all(baselines).then(() => flush()).catch(() => {});\n',
      '',
    );
    source = source.replace(
      '    const nextSeen = seen ?? new Set();',
      '    writeSimilarityCursor(storage, artistId, completed.completedSeq);\n    const nextSeen = seen ?? new Set();',
    );
    source = source.replace(
      '      queueForRetry(artistId, roundId, { attempts });\n      scheduleHead(artistId);',
      '      queueForRetry(artistId, roundId, { attempts });',
    );
    source = source.replace(
      '      queueForRetry(artistId, roundId, { fact: completed, attempts });\n      scheduleHead(artistId);',
      '      queueForRetry(artistId, roundId, { fact: completed, attempts });',
    );
    return { ...result, source };
  },
});
