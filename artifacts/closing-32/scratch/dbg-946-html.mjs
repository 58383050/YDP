import { classifyObservation } from '../../../src/server/account-health/probe-verdict.js';

const body = '<!DOCTYPE html><html><head>'
  + '<meta name="preload-data" content=\'{"user":{"18026":{"userId":"18026","name":"\\u753b\\u5e08\\u7532"}}}\'>'
  + '</head><body></body></html>';
const paths = [];
const result = await classifyObservation({
  ok: true,
  status: 200,
  finalUrl: 'https://www.pixiv.net/users/18026',
  redirectedOffDomain: false,
  errorKind: null,
  headers: { contentType: 'text/html', isHomepage: true, requiresLogin: false },
  body,
}, {
  platform: 'P',
  accountUid: '18026',
  baseUrl: 'https://www.pixiv.net',
  isHomepage: true,
  fetchGet: async (url) => {
    paths.push(url);
    return { ok: true, status: 200, body: { error: false, body: { userId: 18026, name: 'x' } } };
  },
});
console.log(result, paths);
console.log(body);
