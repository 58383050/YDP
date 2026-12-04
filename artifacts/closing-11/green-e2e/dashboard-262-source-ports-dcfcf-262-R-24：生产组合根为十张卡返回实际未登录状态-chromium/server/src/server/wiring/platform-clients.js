// 平台客户端单点工厂：origin 唯一来源是 source_adapter.target_domain。
// 来源协议按显式白名单装配：P→Pixiv，D→Danbooru，Y／K→Moebooru 家族；
// 未登记来源（如历史来源 G）没有实现体，返回 null（960／FS012：不以 G 作为来源）。
import { createPixivClient } from '../platform/adapters/pixiv.js';
import { createMoebooruClient } from '../platform/adapters/yandere.js';
import { createDanbooruClient } from '../platform/adapters/danbooru.js';

export function createPlatformClientFactory(db) {
  const clients = new Map();
  const statement = db.prepare('SELECT target_domain FROM source_adapter WHERE source = ?');
  function originOf(source) {
    return statement.get(source)?.target_domain ?? null;
  }
  function clientFor(source) {
    if (!clients.has(source)) {
      const origin = originOf(source);
      let client;
      if (source === 'P') client = createPixivClient(origin ? { origin } : {});
      else if (source === 'D') client = createDanbooruClient(origin ? { origin } : {});
      else if (source === 'Y' || source === 'K') client = createMoebooruClient(origin ? { origin } : {});
      else client = null;
      clients.set(source, client);
    }
    return clients.get(source);
  }
  clientFor.originOf = originOf;
  return clientFor;
}
