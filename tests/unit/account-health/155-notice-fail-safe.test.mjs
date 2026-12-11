// 155（G-CAND-155/162—165，F-12）：已保存主页出现页面级维护/不可用提示时一律判不确定。
// 用户 2026-12-09 裁决：停用账号的定期探活中，页面只要出现维护/不可用提示即判不确定
//（不恢复），不再从这类提示里抠接稿例外。审核 r18 的两项反例即此：维护告示后续提到
// `queued requests`、站点并列告知 `API, mobile, and browser requests` 暂不可用，都不得恢复。
// 告示只有两族：本身只可能是错误页的文案；`unavailable` 族（主语是当前文档，或无主语独立
// 告示）。账号本人作主语的句子（`I am currently unavailable for commissions`）不是页面级
// 告示，仍是资料内容。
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

function savedHomepage(markup) {
  return {
    ok: true,
    status: 200,
    finalUrl: SAVED_URL,
    redirectedOffDomain: false,
    errorKind: null,
    headers: { accountUid: '', pageKind: '', isHomepage: true, requiresLogin: false },
    body: `<html><head><title>db-3 - Danbooru</title></head><body>${markup}</body></html>`,
  };
}

const notice = (message) => `<main><h1>db-3</h1><p>${message}</p></main>`;

async function verdictOf(message) {
  return classifyObservation(savedHomepage(notice(message)), ACCOUNT);
}

async function assertAllUncertain(notices) {
  for (const [kind, message] of Object.entries(notices)) {
    const r = await verdictOf(message);
    assert.equal(r.verdict, 'uncertain', kind);
    assert.equal(r.reason, 'not_normal_homepage', kind);
  }
}

// F-12（审核 r18 反例 1）：维护告示的后续子句提到 `queued requests`，`requests` 是维护流程的
// 宾语，不是账号主人的接稿状态；恢复条件换成 `clear the queue` 同判。
test('155/F-12 维护告示后续提到排队请求仍是页面告示', async () => {
  await assertAllUncertain({
    queuedRequests: 'Temporarily unavailable for maintenance, work will resume after we process '
      + 'queued requests. Please try again later.',
    queueControl: 'Temporarily unavailable for maintenance, work will resume after we clear the queue. '
      + 'Please try again later.',
    workResumes: 'Temporarily unavailable for maintenance, work resumes shortly. Please try again later.',
    workReturns: 'Temporarily unavailable for upgrades, work returns shortly.',
    commaList: 'Temporarily unavailable for maintenance, upgrades and queue cleanup, work resumes shortly.',
  });
});

// F-12（审核 r18 反例 2）：站点并列告知多个接口暂不可用——唯一接口词在首个逗号前
//（`API, mobile, and browser requests`）同样不改变结论；并列项数量与顺序不参与判定。
test('155/F-12 并列告知多个接口暂不可用仍是页面告示', async () => {
  await assertAllUncertain({
    apiMobileBrowser: 'Temporarily unavailable for API, mobile, and browser requests. '
      + 'Please try again later.',
    apiBrowserControl: 'Temporarily unavailable for API and browser requests. Please try again later.',
    protocolList: 'Temporarily unavailable for REST, GraphQL and gRPC requests.',
    apiRequests: 'Temporarily unavailable for API requests. Please try again later.',
    networkRequests: 'Temporarily unavailable for requests from this network.',
    requestsToServer: 'Temporarily unavailable for requests to our server.',
  });
});

// F-12：接稿措辞不再是维护/不可用告示的例外——接稿名词、接口词修饰的接稿名词、并列修饰语、
// 大小写、客户范围、时段子句都不改变「页面在报不可用」这一事实。
test('155/F-12 接稿措辞不再作为维护告示的例外', async () => {
  await assertAllUncertain({
    commissions: 'Temporarily unavailable for commissions.',
    customCommissions: 'Temporarily unavailable for custom illustration commissions.',
    commaModifiers: 'Temporarily unavailable for detailed, full color portrait commissions.',
    portraitUppercase: 'Artist profile. Temporarily unavailable for PORTRAIT requests.',
    requestsFromNewClients: 'Artist profile. Temporarily unavailable for requests from new clients. '
      + 'Existing clients can still contact me.',
    discordServerIconDesign: 'Artist profile. Temporarily unavailable for Discord server icon design '
      + 'requests. Existing clients can still contact me.',
    toNewClients: 'Temporarily unavailable to new clients.',
    whileUpdatingPrices: 'Temporarily unavailable while I update my price list.',
  });
});

// F-12：账号本人作主语的句子是资料内容，不是页面级告示——主语是人或账号主人的另一个页面，
// 状态词不归给当前文档；正常资料页照常确认身份。
test('155/F-12 账号本人的状态句仍是资料内容', async () => {
  const profiles = {
    iAmCurrentlyUnavailable: 'Artist profile. I am currently unavailable for commissions.',
    iAmTemporarilyUnavailable: 'Artist profile. I am temporarily unavailable for commissions.',
    artistIsUnavailable: 'The artist is temporarily unavailable for commissions.',
    myCommissionPage: 'My commission page is temporarily unavailable while I update prices.',
    available: 'Artist profile. I am available for commissions.',
    plainProfile: 'Artist profile. Uploads 42 · Comments 7',
  };
  for (const [kind, message] of Object.entries(profiles)) {
    assert.equal((await verdictOf(message)).verdict, 'success', kind);
  }
});
