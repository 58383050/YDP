// seq 835 夹具：本地假平台真实 HTTP socket（P/Y/D 三站端点同源形态），供真实 httpGet 走线。
// 只服务测试，不进入产品路径；站点数据按测试覆盖（多候选、查无、挑战）。
import http from 'node:http';
import { listenFree } from '../../integration/_listen.js';
import { identityFixture } from '../../integration/identity/_fixture.js';
import { createIdentifyRoutes } from '../../../src/server/identity/identify.js';
import { createIdentityRoutes } from '../../../src/server/identity/routes.js';
import { createPanelRoutes } from '../../../src/server/artist-panel/routes.js';
import { createLibraryRepository } from '../../../src/server/library/repository.js';
import { createHandler } from '../../../src/server/http.js';
import { createPlatformClientFactory } from '../../../src/server/wiring/platform-clients.js';

const DEFAULTS = {
  illust: { 555: { userId: '9001', userName: '画师甲' } },
  users: { 9001: { name: '画师甲' } },
  yTags: { 777: { 画师甲: 'artist' } },
  yArtists: { 画师甲: { id: 501, name: '画师甲' } },
  dPosts: { 888: { tag_string_artist: '画师甲' } },
  dArtists: { 画师甲: { id: 601, name: '画师甲' } },
};

export async function fakePlatform835(t, { mode = 'ok', data: override = {} } = {}) {
  const data = { ...DEFAULTS, ...override };
  const requests = [];
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://127.0.0.1');
    requests.push({ path: u.pathname, query: Object.fromEntries(u.searchParams) });
    if (mode === 'challenge') {
      res.writeHead(403, { 'content-type': 'text/html', 'cf-mitigated': 'challenge' });
      res.end('<html>challenge</html>');
      return;
    }
    const json = (status, body, headers = {}) => {
      res.writeHead(status, { 'content-type': 'application/json', ...headers });
      res.end(JSON.stringify(body));
    };
    const profile = /^\/profile\/[A-Za-z]+\/(\d+)$/.exec(u.pathname);
    if (profile) {
      res.writeHead(200, {
        'content-type': 'text/html',
        'x-account-uid': profile[1],
        'x-page-kind': 'profile',
      });
      res.end('<html>profile</html>');
      return;
    }
    const illust = /^\/ajax\/illust\/(\d+)$/.exec(u.pathname);
    if (illust) {
      const row = data.illust[illust[1]];
      return row
        ? json(200, { error: false, body: { id: illust[1], userId: row.userId, userName: row.userName, tags: { tags: [] } } })
        : json(404, { error: true, message: '', body: [] });
    }
    const user = /^\/ajax\/user\/(\d+)$/.exec(u.pathname);
    if (user) {
      const row = data.users[user[1]];
      return row
        ? json(200, { error: false, body: { userId: Number(user[1]), name: row.name } })
        : json(404, { error: true, message: 'User has left pixiv or the user ID does not exist.', body: [] });
    }
    if (u.pathname === '/post.json' && u.searchParams.get('include_tags') === '1') {
      const id = String(u.searchParams.get('tags') ?? '').replace(/^id:/, '');
      const tags = data.yTags[id];
      // 站点缺失信号：完整 200 + 空列表（R-05 实测）。
      return json(200, tags ? { tags } : []);
    }
    if (u.pathname === '/artist.json') {
      const name = u.searchParams.get('name');
      const exact = data.yArtists[name];
      return json(200, exact ? [exact] : []);
    }
    const post = /^\/posts\/(\d+)\.json$/.exec(u.pathname);
    if (post) {
      const row = data.dPosts[post[1]];
      return row
        ? json(200, row)
        : json(404, { success: false, message: 'ActiveRecord::RecordNotFound' });
    }
    if (u.pathname === '/artists.json') {
      const name = u.searchParams.get('search[name]');
      const exact = data.dArtists[name];
      return json(200, exact ? [exact] : []);
    }
    json(404, {});
  });
  const port = await listenFree(server);
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  return { origin: `http://127.0.0.1:${port}`, requests, data };
}

export function pointAdaptersAt(db, origin) {
  const statement = db.prepare('UPDATE source_adapter SET target_domain = ? WHERE source = ?');
  for (const source of ['P', 'Y', 'D']) statement.run(origin, source);
}

// 真实侧栏本地查找与 POST /api/identify：临时库 + 平台客户端工厂 + 本地假平台 socket。
export async function identifyApp(t, { mode = 'ok', data, adapterOrigin, fetchGet } = {}) {
  const { db, repo } = identityFixture(t);
  const platform = await fakePlatform835(t, { mode, data });
  pointAdaptersAt(db, adapterOrigin ?? platform.origin);
  const server = http.createServer(
    createHandler({
      routes: [...createIdentifyRoutes({
        repo,
        baseUrl: platform.origin,
        clientFor: createPlatformClientFactory(db),
        fetchGet,
      }), ...createIdentityRoutes({ repo }), ...createPanelRoutes({
        repo, artistIdsForWork: createLibraryRepository(db).artistIdsForWork,
      })],
      staticRoot: null,
    }),
  );
  const port = await listenFree(server);
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  return { base: `http://127.0.0.1:${port}`, repo, platform };
}
