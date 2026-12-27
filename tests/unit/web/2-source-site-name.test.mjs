import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sourceSiteName, sourceWorkHref } from '../../../src/web/waterfall/external-links.js';

test('2 站名取实际回链主机，未知域名保留、相似域名不冒充', () => {
  for (const [host, expected] of [
    ['www.pixiv.net', 'Pixiv'], ['yande.re', 'Yande.re'], ['danbooru.donmai.us', 'Danbooru'],
    ['gelbooru.com', 'Gelbooru'], ['rule34.xxx', 'Rule34'], ['pixiv.net.example.org', 'pixiv.net.example.org'],
  ]) {
    const card = { displayRowIndex: 0, sources: [{ source: 'Y', originUrl: 'https://' + host + '/post/1' }] };
    assert.equal(sourceSiteName(sourceWorkHref(card)), expected);
  }
});
