// 155/163（G-CAND-155、162—165，F-12 r23）：`unavailable` 的词尾不再按名字形状猜。
// 连字符紧接链接（`Unavailable-<a>Retry</a>`，渲染成连续的 `Unavailable-Retry`）或紧接重试
// 文案（`This page is unavailable-please try again later.`）都是可见正文里的页面告示，与既有
// 用例已要求拦截的 `Unavailable.<a>Retry</a>` 只差标点。唯一不算告示的是**账号自己的名字**
//（`unavailable-alice`）：名字由调用方给出已核实的账号标识，判定按出现位置排除，同页另有
// 真告示时照旧拦截。
// 纯函数：不触库、不发请求。
import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyObservation } from '../../../src/server/account-health/probe-verdict.js';

const SAVED_URL = 'https://danbooru.donmai.us/users/123';
const ACCOUNT = {
  platform: 'D',
  accountUid: 'db-3',
  baseUrl: 'https://danbooru.donmai.us',
  isHomepage: true,
  homepageUrl: SAVED_URL,
};

function savedPage(content, uid = 'db-3') {
  return {
    ok: true,
    status: 200,
    finalUrl: SAVED_URL,
    redirectedOffDomain: false,
    errorKind: null,
    headers: { accountUid: '', pageKind: '', isHomepage: true, requiresLogin: false },
    body: `<html><head><title>${uid} - Danbooru</title></head><body><h1>${uid}</h1>${content}</body></html>`,
  };
}

// F-12（审核 r23）：连字符紧接链接或紧接重试文案时，告示词后没有空白，仍是页面告示。
test('155/F-12 连字符紧接链接或重试文案的不可用告示不判恢复', async () => {
  const notices = {
    tightRetryLink: '<p>Unavailable-<a href="#retry">Retry</a></p>',
    tightRetryCopy: '<p>This page is unavailable-please try again later.</p>',
    subjectlessTightCopy: '<p>Unavailable-please try again later.</p>',
    temporarilyTightCopy: '<p>Temporarily unavailable-please try again later.</p>',
  };
  for (const [kind, content] of Object.entries(notices)) {
    const r = await classifyObservation(savedPage(content), ACCOUNT);
    assert.equal(r.verdict, 'uncertain', kind);
    assert.equal(r.reason, 'not_normal_homepage', kind);
  }
});

// F-12（审核 r23 对照）：账号名本身以告示词开头时，名字里的 `unavailable` 不是告示；排除按
// 出现位置生效——同一页另有一条紧凑告示时，仍判不确定。
test('155/F-12 以告示词开头的账号名不判告示，同页真告示仍拦截', async () => {
  const uid = 'unavailable-alice';
  const account = { ...ACCOUNT, accountUid: uid };

  const profile = await classifyObservation(savedPage('<p>Gallery and profile.</p>', uid), account);
  assert.equal(profile.verdict, 'success');

  const withNotice = await classifyObservation(
    savedPage('<p>Unavailable-<a href="#retry">Retry</a></p>', uid),
    account,
  );
  assert.equal(withNotice.verdict, 'uncertain');
  assert.equal(withNotice.reason, 'not_normal_homepage');
});
