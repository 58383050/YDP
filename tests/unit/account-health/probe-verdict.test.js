// 148/149/152/155/156/157/158/173 探活结果分类单元测试。
// 纯函数：输入 http-get 的观测 obs 与已保存账号身份 expected，输出三分类；不触库、不发请求。
// 平台专有判定细则为原件 PENDING 项，本批不填；身份证据由本地假平台服务的响应头承载（见集成夹具）。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { classifyObservation } from '../../../src/server/account-health/probe-verdict.js';
import { planAfterVerdict, initialPlan } from '../../../src/server/account-health/probe-plan.js';
import { homepageUrl, parseHomepageUrl } from '../../../src/server/platform/profile.js';
import { usableSession } from '../../../src/server/platform/sessions.js';

const VERDICT_SRC = fs.readFileSync(
  new URL('../../../src/server/account-health/probe-verdict.js', import.meta.url),
  'utf8',
);
const PROFILE_SRC = fs.readFileSync(
  new URL('../../../src/server/platform/profile.js', import.meta.url),
  'utf8',
);
const SESSIONS_SRC = fs.readFileSync(
  new URL('../../../src/server/platform/sessions.js', import.meta.url),
  'utf8',
);

const baseUrl = 'http://fake.test';
// isHomepage＝请求目标事实（生产探活请求的就是该账号已核实主页）；404 可信与否读它，不读响应头。
const expected = { platform: 'p', accountUid: 'uid-1', baseUrl, isHomepage: true };

function obs(overrides = {}) {
  const { headers: hOverrides, ...rest } = overrides;
  const h = { accountUid: 'uid-1', pageKind: 'profile', isHomepage: true, requiresLogin: false };
  return {
    ok: true,
    status: 200,
    finalUrl: `${baseUrl}/profile/p/uid-1`,
    redirectedOffDomain: false,
    errorKind: null,
    headers: { ...h, ...(hOverrides ?? {}) },
    body: '',
    ...rest,
  };
}

test('148 探活成功不是单次 HTTP 200：登录/错误/误重定向/他人页四类反例均不判恢复', async () => {
  const cases = [
    obs({ headers: { pageKind: 'login' } }),
    obs({ headers: { pageKind: 'error' } }),
    obs({ finalUrl: `${baseUrl}/profile/p/uid-2` }), // 他人页
    obs({ finalUrl: 'http://other.test/profile/p/uid-1' }), // 误重定向到他域
  ];
  for (const o of cases) {
    assert.notEqual((await classifyObservation(o, expected)).verdict, 'success');
  }
  assert.equal((await classifyObservation(obs(), expected)).verdict, 'success');
});

test('148 主页无公开作品但身份与可访问性可靠确立仍判恢复', async () => {
  const o = obs({ body: '' }); // 无作品列表
  assert.equal((await classifyObservation(o, expected)).verdict, 'success');
});

test('148 成功后不额外换绑（分类器不产出绑定写入动作）', async () => {
  assert.doesNotMatch(VERDICT_SRC, /writeBinding|unbind|reassign|换绑/);
});

test('149 超时/连接失败/403/429/可疑重定向/身份不可确认六类样本均判不确定', async () => {
  const cases = [
    obs({ errorKind: 'timeout' }),
    obs({ errorKind: 'connection' }),
    obs({ status: 403 }),
    obs({ status: 429 }),
    obs({ redirectedOffDomain: true }),
    obs({ headers: { accountUid: '' } }),
  ];
  for (const o of cases) {
    assert.equal((await classifyObservation(o, expected)).verdict, 'uncertain');
  }
});

test('149/151 不确定观察经分类后不推进阶段、按 7 天复检', async () => {
  const { verdict } = (await classifyObservation(obs({ status: 403 }), expected));
  const p = planAfterVerdict(initialPlan(0), verdict, 1_700_000_000_000);
  assert.equal(verdict, 'uncertain');
  assert.equal(p.stage, 0);
  assert.equal(p.lastVerdict, 'uncertain');
});

test('152 可信主页 404/410 判本轮有效仍未恢复', async () => {
  for (const status of [404, 410]) {
    assert.deepEqual((await classifyObservation(obs({ status }), expected)).verdict, 'still_not_recovered');
  }
});

test('152 作品 404 与作者列表接口 404 不冒充主页 404', async () => {
  const o = obs({ status: 404, finalUrl: `${baseUrl}/artworks/1` });
  const notHomepage = { ...expected, isHomepage: false };
  assert.equal((await classifyObservation(o, notHomepage)).verdict, 'uncertain');
  assert.equal((await classifyObservation(o, notHomepage)).reason, 'not_homepage_404');
});

test('152 证据不可核实时回到不确定分支（G-CAND-156）', async () => {
  const cases = [
    obs({ status: 404, redirectedOffDomain: true }),
    obs({ status: 404, errorKind: 'connection' }),
  ];
  for (const o of cases) assert.equal((await classifyObservation(o, expected)).verdict, 'uncertain');
});

test('152 仍未恢复不解绑/不删/不判画师不存在（分类器不产出这些动作）', async () => {
  assert.doesNotMatch(VERDICT_SRC, /unbind|deleteArtist|画师不存在|解绑|删除画师/);
});

test('155 同一官方域名内合法跳转允许，最终仍须确认为同一账号主页', async () => {
  const o = obs({ finalUrl: `${baseUrl}/profile/p/uid-1/home` }); // 路径规范化
  assert.equal((await classifyObservation(o, expected)).verdict, 'success');
});

test('155 跨域名迁移未选 H01=C，保持不确定并走安全复检', async () => {
  const o = obs({ redirectedOffDomain: true });
  const r = (await classifyObservation(o, expected));
  assert.equal(r.verdict, 'uncertain');
  assert.equal(r.reason, 'cross_domain_migration');
});

test('155 不得凭最终 200 或只看最初 URL 自动恢复', async () => {
  const cases = [
    obs({ status: 200, headers: { pageKind: 'login' } }),
    obs({ status: 200, headers: { accountUid: '' } }),
  ];
  for (const o of cases) assert.notEqual((await classifyObservation(o, expected)).verdict, 'success');
});

test('155 登录/错误/验证码/他人/不可辨认页一律不算恢复', async () => {
  const cases = [
    obs({ headers: { pageKind: 'login' } }),
    obs({ headers: { pageKind: 'error' } }),
    obs({ headers: { pageKind: 'captcha' } }),
    obs({ finalUrl: `${baseUrl}/profile/p/uid-9` }),
    obs({ finalUrl: `${baseUrl}/unrecognizable` }),
  ];
  for (const o of cases) assert.notEqual((await classifyObservation(o, expected)).verdict, 'success');
});

test('156 三条件缺一即失败：官方平台 / 稳定标识 / 主页结构', async () => {
  const cases = [
    obs({ finalUrl: 'http://other.test/profile/p/uid-1' }), // 非可信官方平台
    obs({ headers: { accountUid: '' } }), // 稳定标识不可核实
    obs({ headers: { pageKind: 'login' } }), // 非正常主页结构
  ];
  for (const o of cases) assert.equal((await classifyObservation(o, expected)).verdict, 'uncertain');
});

test('156 无稳定 ID 或结构不可核实的平台不以 200 推定通过', async () => {
  assert.equal((await classifyObservation(obs({ headers: { accountUid: '' } }), expected)).verdict, 'uncertain');
  assert.equal((await classifyObservation(obs({ headers: { pageKind: '' } }), expected)).verdict, 'uncertain');
});

test('156 不额外要求正文/资料 API UID，也不凭用户名或头像近似认定', async () => {
  const o = obs({ body: '{"username":"someone","avatar":"x"}' });
  assert.equal((await classifyObservation(o, expected)).verdict, 'success'); // 结论不读 body
  assert.doesNotMatch(VERDICT_SRC, /obs\.body|username|avatar|资料\s*API/);
});

test('157 需登录且无可用会话判不确定，不新增自动登录/不绕验证码/不借他人凭证', async () => {
  const o = obs({ headers: { requiresLogin: true } });
  const r = (await classifyObservation(o, expected));
  assert.equal(r.verdict, 'uncertain');
  assert.equal(r.reason, 'no_usable_session');
  // B02 未施工：当前无合法会话；模块无任何 import，不存在自动登录/验证码绕过/他人凭证实现。
  assert.equal(usableSession('p'), null);
  assert.doesNotMatch(SESSIONS_SRC, /^\s*import\b/m);
});

test('158 P/Y/D 三平台各自独立核验，不套用 Pixiv 模板', async () => {
  for (const [platform, accountUid] of [['p', 'px-1'], ['y', 'yd-2'], ['d', 'db-3']]) {
    const exp = { platform, accountUid, baseUrl };
    const o = obs({
      finalUrl: `${baseUrl}/profile/${platform}/${accountUid}`,
      headers: { accountUid, pageKind: 'profile', isHomepage: true, requiresLogin: false },
    });
    assert.equal((await classifyObservation(o, exp)).verdict, 'success', platform);
    const wrong = obs({
      finalUrl: `${baseUrl}/profile/other/${accountUid}`,
      headers: { accountUid, pageKind: 'profile', isHomepage: true, requiresLogin: false },
    });
    assert.equal((await classifyObservation(wrong, exp)).verdict, 'uncertain', platform + ' 平台不符');
  }
  // 各平台真实 URL/稳定标识判定细则为 PENDING，本批不臆造任一平台真实模板：
  // 主页形态只由注入的 baseUrl 派生，不含任何硬编码真实平台域名。
  assert.equal(homepageUrl('p', 'px-1', 'http://local.test'), 'http://local.test/profile/p/px-1');
  assert.equal(homepageUrl('y', 'yd-2', 'http://local.test'), 'http://local.test/profile/y/yd-2');
  // 档案导航 booruArtistUrl 有真实站点默认值，探活构造函数不得借用它。
  assert.doesNotMatch(homepageUrl.toString(), /pixiv\.net|yande\.re|danbooru\.donmai|booruArtistUrl/);
  for (const platform of ['Y', 'D']) assert.equal(homepageUrl(platform, '123', 'https://www.pixiv.net'), null);
});

test('158 无可靠账号式标识或不能确认同一主体时保持停用且判不确定', async () => {
  const cases = [
    obs({ headers: { accountUid: '' } }),
    obs({ finalUrl: `${baseUrl}/profile/p/other` }),
  ];
  for (const o of cases) assert.equal((await classifyObservation(o, expected)).verdict, 'uncertain');
});

test('158 不新增专用人工审核兜底入口或自动推送新待办', async () => {
  assert.doesNotMatch(VERDICT_SRC, /入口|待办|通知|review|notification/);
  assert.doesNotMatch(PROFILE_SRC, /入口|待办|通知|review|notification/);
});

test('158 最终 URL 身份段不可解码时反解返回 null 并判不确定（外部输入边界）', async () => {
  // 直接契约：身份段含畸形百分号（new URL 可解析、decodeURIComponent 抛 URIError）→ null，不抛。
  assert.equal(parseHomepageUrl('/profile/a%zz/x', baseUrl), null);
  // 真实链形态：res.url 的 pathname 可含任意百分号序列，不可解码 = 不能确认同一主体，
  // 保持停用且判不确定（seq 158），不使 runProbe 中断。
  const r = (await classifyObservation(obs({ finalUrl: `${baseUrl}/profile/p/uid-1%zz` }), expected));
  assert.equal(r.verdict, 'uncertain');
  assert.equal(r.reason, 'identity_mismatch');
});

test('173 暂态自动恢复异常不进入人工故障、不标故障色', async () => {
  const cases = [obs({ errorKind: 'timeout' }), obs({ status: 429 }), obs({ redirectedOffDomain: true })];
  for (const o of cases) {
    const { verdict } = (await classifyObservation(o, expected));
    assert.equal(verdict, 'uncertain');
    assert.notEqual(verdict, 'still_not_recovered'); // 不会产生 404 主待办
  }
});

test('173 不新增 404 次数/端口阈值，不把作品 404 当账号故障', async () => {
  assert.doesNotMatch(VERDICT_SRC, /404Count|threshold|阈值|portCount|端口/);
  const o = obs({ status: 404, finalUrl: `${baseUrl}/artworks/1` });
  assert.equal((await classifyObservation(o, { ...expected, isHomepage: false })).verdict, 'uncertain');
});

test('152/F-12 已保存主页同路径但查询串账号不同：不判仍未恢复，保持不确定', async () => {
  // 旧式 Pixiv member.php 的账号标识在查询串 id；同源同 pathname 不能吞掉该身份差异。
  const saved = {
    platform: 'P',
    accountUid: '123',
    baseUrl: 'https://www.pixiv.net',
    isHomepage: true,
    homepageUrl: 'https://www.pixiv.net/member.php?id=123',
  };
  const o = obs({
    status: 404,
    finalUrl: 'https://www.pixiv.net/member.php?id=999',
    headers: { accountUid: '', pageKind: '' },
    body: '',
  });
  const r = await classifyObservation(o, saved);
  assert.equal(r.verdict, 'uncertain');
  assert.notEqual(r.verdict, 'still_not_recovered');
});
