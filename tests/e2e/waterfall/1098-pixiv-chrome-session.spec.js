import { expect, test } from '@playwright/test';
import { startMockHttp, startServer } from '../../helpers/server-contract.mjs';
import { pixivHomepage } from '../../integration/platform/_fixture.js';

test('1098 a real Chrome profile verifies the Pixiv session through the selected proxy after a challenge', async () => {
  const baseUrl = 'http://pixiv.test';
  const cookies = 'PHPSESSID=777_test; cf_clearance=local_test';
  const visits = [];
  const cleanups = [];
  const t = { after: (fn) => cleanups.push(fn) };
  try {
    const proxy = await startMockHttp(t, (request, response) => {
      if (request.url !== `${baseUrl}/`) return response.writeHead(204).end();
      const chrome = (request.headers['user-agent'] ?? '').includes('Chrome/');
      visits.push({ chrome, cookie: request.headers.cookie });
      if (!chrome) return response.writeHead(403, { 'cf-mitigated': 'challenge' }).end();
      return response.writeHead(200, { 'content-type': 'text/html' })
        .end(pixivHomepage({ id: '777', name: 'fixture' }));
    });
    const server = await startServer(t, { prefix: 'r275-pixiv-chrome-' });
    const db = server.openDb();
    db.prepare(`UPDATE source_adapter SET target_domain = ? WHERE source = 'P'`).run(baseUrl);
    db.close();

    const response = await server.request('POST', '/api/platform/login', {
      platform: 'P',
      cookie: cookies,
      proxyPort: proxy.port,
    });
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ status: 'success' });
    const accounts = await server.request('GET', '/api/platform/accounts');
    expect(accounts.status).toBe(200);
    expect(accounts.body).toContainEqual(expect.objectContaining({
      platform: 'P',
      accountUid: '777',
      platformUsername: 'fixture',
      loginState: 'valid',
    }));
    expect(visits).toEqual([{ chrome: false, cookie: cookies }, { chrome: true, cookie: cookies }]);
  } finally {
    for (const fn of cleanups.reverse()) await fn();
  }
});
