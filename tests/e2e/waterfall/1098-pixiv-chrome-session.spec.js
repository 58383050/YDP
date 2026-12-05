import http from 'node:http';
import { expect, test } from '@playwright/test';
import { listenFree } from '../../integration/_listen.js';
import { pixivHomepage } from '../../integration/platform/_fixture.js';
import { verifyPixivSession } from '../../../src/server/platform/accounts/pixiv-session.js';
import { readPixivBrowserHomepage } from '../../../src/server/platform/accounts/pixiv-browser-home.js';
import { httpGet } from '../../../src/server/platform/http-get.js';

test('1098 a real Chrome profile verifies the Pixiv session through the selected proxy after a challenge', async () => {
  const baseUrl = 'http://pixiv.test';
  const cookies = 'PHPSESSID=777_test; cf_clearance=local_test';
  const visits = [];
  const proxy = http.createServer((request, response) => {
    if (request.url !== `${baseUrl}/`) return response.writeHead(204).end();
    const chrome = request.headers['user-agent'].includes('Chrome/');
    visits.push({ chrome, cookie: request.headers.cookie });
    if (!chrome) return response.writeHead(403, { 'cf-mitigated': 'challenge' }).end();
    return response.writeHead(200, { 'content-type': 'text/html' })
      .end(pixivHomepage({ id: '777', name: 'fixture' }));
  });
  const port = await listenFree(proxy);
  try {
    let navigationError;
    const verdict = await verifyPixivSession({
      baseUrl, cookies, uid: '777', egress: { kind: 'port', port }, request: httpGet, timeoutMs: 10_000,
      async readBrowserHomepage(...args) {
        try {
          return await readPixivBrowserHomepage(...args);
        } catch (error) {
          navigationError = error;
          throw error;
        }
      },
    });
    if (navigationError) throw navigationError;
    expect(verdict).toEqual({ ok: true, uid: '777', username: 'fixture' });
    expect(visits).toEqual([{ chrome: false, cookie: cookies }, { chrome: true, cookie: cookies }]);
  } finally {
    proxy.close();
    proxy.closeAllConnections();
  }
});
