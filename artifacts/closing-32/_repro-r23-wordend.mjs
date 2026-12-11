// r23 词尾差分：证明「连字符不再参与词尾判定」，且账号名排除按出现位置、只作用于账号自己的名字。
import { hasPageNotice } from '../../src/server/account-health/page-notice.js';

const page = (content, uid = 'db-3') => ({
  body: `<html><head><title>${uid} - Danbooru</title></head><body><h1>${uid}</h1>${content}</body></html>`,
});

const cases = [
  ['tightRetryLink / 其他账号', page('<p>Unavailable-<a href="#retry">Retry</a></p>'), 'db-3', true],
  ['tightRetryLink / 名字以告示词开头', page('<p>Unavailable-<a href="#retry">Retry</a></p>'), 'unavailable-alice', true],
  ['tightRetryCopy', page('<p>This page is unavailable-please try again later.</p>'), 'db-3', true],
  ['subjectlessTightCopy', page('<p>Unavailable-please try again later.</p>'), 'db-3', true],
  ['spacedRetryLink', page('<p>Unavailable- <a href="#retry">Retry</a></p>'), 'db-3', true],
  ['periodRetryLink', page('<p>Unavailable.<a href="#retry">Retry</a></p>'), 'db-3', true],
  ['账号名 unavailable-alice / 本人', page('<p>Gallery and profile.</p>', 'unavailable-alice'), 'unavailable-alice', false],
  ['账号名 unavailable_alice / 本人', page('<p>Gallery and profile.</p>', 'unavailable_alice'), 'unavailable_alice', false],
  ['账号名 unavailablealice / 本人', page('<p>Gallery and profile.</p>', 'unavailablealice'), 'unavailablealice', false],
  ['账号名 unavailable-alice + 同页真告示', page('<p>Unavailable-<a href="#retry">Retry</a></p>', 'unavailable-alice'), 'unavailable-alice', true],
  ['账号名出现在他人页', page('<p>unavailable-alice</p>'), 'db-3', true],
];

let bad = 0;
for (const [name, obs, uid, expected] of cases) {
  const actual = hasPageNotice(obs, uid);
  const ok = actual === expected;
  if (!ok) bad += 1;
  console.log(`${ok ? 'OK ' : 'BAD'} ${name}: uid=${uid} actual=${actual} expected=${expected}`);
}
console.log(`BAD=${bad}`);
process.exit(bad === 0 ? 0 : 1);
