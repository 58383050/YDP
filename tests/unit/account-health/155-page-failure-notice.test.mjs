// 155/163（G-CAND-155、162—165，F-12）：保存主页 200 的页面级失败/维护告示判定。
// 错误、维护、拦截页同样返回 200，并会保留标题与账号名；页面级告示只描述当前文档：
// 无主语的独立告示（`Temporarily unavailable. Please try again later.`），或主语是当前文档
// （`This page is temporarily unavailable` / `The service is unavailable`）。
// 用户 2026-12-09 裁决：无主语的维护/不可用告示一律判不确定，不再按接稿措辞放行
//（`for commissions`、`to new clients`、`while I …` 都不是例外，审核 r18）。
// 审核 r19 缺口 2：无时间副词的独立告示（`Unavailable. Please try again later.`）同样算——
// 告示是否带 `temporarily`/`currently` 不改变「这一页在报不可用」。
// 账号本人作主语的句子（`I am currently unavailable for commissions`、
// `My commission page is temporarily unavailable while I update prices`）是资料内容。
// 纯函数：不触库、不发请求。
import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyObservation } from '../../../src/server/account-health/probe-verdict.js';

const SAVED_URL = 'https://danbooru.donmai.us/users/123';
const BASE_URL = 'https://danbooru.donmai.us';
const TITLE = '<title>db-3 - Danbooru</title>';
const ACCOUNT = {
  platform: 'D',
  accountUid: 'db-3',
  baseUrl: BASE_URL,
  isHomepage: true,
  homepageUrl: SAVED_URL,
};

// 已保存主页的真实响应形态：同源同路径、无平台身份头、HTTP 200。
function savedDocument(document) {
  return {
    ok: true,
    status: 200,
    finalUrl: SAVED_URL,
    redirectedOffDomain: false,
    errorKind: null,
    headers: { accountUid: '', pageKind: '', isHomepage: true, requiresLogin: false },
    body: document,
  };
}

function savedHomepage(markup) {
  return savedDocument(`<html><head>${TITLE}</head><body>${markup}</body></html>`);
}

async function verdictOf(markup) {
  return classifyObservation(savedHomepage(markup), ACCOUNT);
}

// F-12（审核 r10 反例）：无主语的页面维护告示是错误页形态，不得因缺主语而漏拦。
test('155/F-12 无主语的页面维护告示不判恢复', async () => {
  const notices = {
    withRetry: '<main><h1>db-3</h1>\n<p>Temporarily unavailable. Please try again later.</p></main>',
    compact: '<main><h1>db-3</h1><p>Temporarily unavailable</p></main>',
    currently: '<main><h1>db-3</h1><p>Currently unavailable. Please check back later.</p></main>',
    retryLink: '<main><h1>db-3</h1><p>Temporarily unavailable <a href="/users/123">Try again</a></p></main>',
  };
  for (const [kind, markup] of Object.entries(notices)) {
    const r = await verdictOf(markup);
    assert.equal(r.verdict, 'uncertain', kind);
    assert.equal(r.reason, 'not_normal_homepage', kind);
  }
});

// F-12（同类）：主语是当前文档的失败告示照旧拦下（正向对照，证明修复未把该族判据整条删掉）。
test('155/F-12 当前文档作主语的失败告示不判恢复', async () => {
  const notices = {
    thisPage: '<main><h1>db-3</h1><p>This page is temporarily unavailable.</p></main>',
    theService: '<main><h1>db-3</h1><p>The service is currently unavailable.</p></main>',
    ourSite: '<main><h1>db-3</h1><p>Our site is temporarily unavailable.</p></main>',
    requestedPage: '<main><h1>db-3</h1><p>The page you requested is temporarily unavailable.</p></main>',
  };
  for (const [kind, markup] of Object.entries(notices)) {
    const r = await verdictOf(markup);
    assert.equal(r.verdict, 'uncertain', kind);
    assert.equal(r.reason, 'not_normal_homepage', kind);
  }
});

// F-12（审核 r10 反例）：资料正文交代接稿页面的状态是资料内容——主语是账号主人的页面或本人，
// 不是当前文档；不得据「…page is temporarily unavailable」停用账号。
test('155/F-12 资料正文的接稿页状态不当作页面失败', async () => {
  const profiles = {
    commissionPage: '<main><article><header><h1>db-3</h1></header>'
      + '<p>My commission page is temporarily unavailable while I update prices.</p></article></main>',
    commissionPageControl: '<main><article><header><h1>db-3</h1></header>'
      + '<p>My commission page is available while I update prices.</p></article></main>',
    artistForCommissions: '<main><h1>db-3</h1><p>The artist is temporarily unavailable for commissions.</p></main>',
  };
  for (const [kind, markup] of Object.entries(profiles)) {
    const r = await verdictOf(markup);
    assert.equal(r.verdict, 'success', kind);
  }
});

// F-12（审核 r18）：无主语的维护/不可用告示不再按接稿措辞放行——`for commissions`、
// `to new clients`、`while I …` 与接口词一样，一律判不确定（用户 2026-12-09 裁决）。
test('155/F-12 无主语的不可用提示不再按接稿措辞放行', async () => {
  const notices = {
    subjectlessForCommissions: '<main><h1>db-3</h1><p>Artist profile. Temporarily unavailable for commissions.</p></main>',
    currentlyForRequests: '<main><h1>db-3</h1><p>Artist profile. Currently unavailable for requests.</p></main>',
    subjectlessToNewClients: '<main><h1>db-3</h1><p>Artist profile. Temporarily unavailable to new clients.</p></main>',
    subjectlessWhileUpdating: '<main><h1>db-3</h1><p>Artist profile. Currently unavailable while I update my price list.</p></main>',
  };
  for (const [kind, markup] of Object.entries(notices)) {
    const r = await verdictOf(markup);
    assert.equal(r.verdict, 'uncertain', kind);
    assert.equal(r.reason, 'not_normal_homepage', kind);
  }
});

// F-12（审核 r12 反例）：`for requests from this network` 说的是请求来源与页面访问状态，
// 不是账号主人的接稿范围——无主语告示后接 `from …` 仍是错误页。
// F-12（审核 r18）：接稿措辞不再放行——`for custom commissions`、`for commissions` 同样判
// 不确定（用户 2026-12-09 裁决）。
test('155/F-12 请求来源补语与接稿措辞的不可用告示一律不判恢复', async () => {
  const notices = {
    networkRequests: '<main><h1>db-3</h1><p>Temporarily unavailable for requests from this network. Please try again later.</p></main>',
    networkRequestsWithSubject: '<main><h1>db-3</h1><p>This page is temporarily unavailable for requests from this network. Please try again later.</p></main>',
    networkRequestsFromIp: '<main><h1>db-3</h1><p>Currently unavailable for requests from your IP.</p></main>',
    customCommissions: '<main><h1>db-3</h1><p>Temporarily unavailable for custom commissions.</p></main>',
    customCommissionsCurrently: '<main><h1>db-3</h1><p>Artist profile. Currently unavailable for custom commissions.</p></main>',
    commissions: '<main><h1>db-3</h1><p>Temporarily unavailable for commissions.</p></main>',
  };
  for (const [kind, markup] of Object.entries(notices)) {
    const r = await verdictOf(markup);
    assert.equal(r.verdict, 'uncertain', kind);
    assert.equal(r.reason, 'not_normal_homepage', kind);
  }
});

// F-12（审核 r12 反例）：命名空白引用的历史写法不带分号（`&nbsp`）与带分号渲染相同；
// 解码按 HTML 的最长匹配，`&nbspdenied` 同样还原成空白＋denied。三种写法都是拦截文案。
test('155/F-12 无分号的历史命名空白引用与分号写法渲染相同', async () => {
  const notices = {
    legacySpace: '<main><h1>db-3</h1><p>Access&nbsp denied</p></main>',
    semicolonSpace: '<main><h1>db-3</h1><p>Access&nbsp; denied</p></main>',
    legacySpaceAdjacent: '<main><h1>db-3</h1><p>Access&nbspdenied</p></main>',
    legacySpaceInline: '<main><h1>db-3</h1><p>Access&nbsp<span>denied</span></p></main>',
  };
  for (const [kind, markup] of Object.entries(notices)) {
    const r = await verdictOf(markup);
    assert.equal(r.verdict, 'uncertain', kind);
    assert.equal(r.reason, 'not_normal_homepage', kind);
  }
});

// F-12（审核 r10 反例）：`&nbsp;` 等字符引用在渲染上是空白，拦截文案的词边界不得因源码写法改变。
// F-12（审核 r11 反例）：同一空白字符有多种命名写法，大小写不改变渲染结果——
// `&NonBreakingSpace;` 与 `&nbsp;` 都是 U+00A0，`&ThinSpace;` 与 `&thinsp;` 都是 U+2009。
test('155/F-12 字符引用渲染的拦截文案不判恢复', async () => {
  const notices = {
    nbsp: '<main><h1>db-3</h1><p>Access&nbsp;denied</p></main>',
    nonBreakingSpace: '<main><h1>db-3</h1><p>Access&NonBreakingSpace;denied</p></main>',
    decimal: '<main><h1>db-3</h1><p>Access&#160;denied</p></main>',
    hex: '<main><h1>db-3</h1><p>Access&#xA0;denied</p></main>',
    spaceRef: '<main><h1>db-3</h1><p>Access&#32;denied</p></main>',
    ensp: '<main><h1>db-3</h1><p>Access&ensp;denied</p></main>',
    emsp: '<main><h1>db-3</h1><p>Access&emsp;denied</p></main>',
    thinSpace: '<main><h1>db-3</h1><p>Access&ThinSpace;denied</p></main>',
    mediumSpace: '<main><h1>db-3</h1><p>Access&MediumSpace;denied</p></main>',
    literal: '<main><h1>db-3</h1><p>Access denied</p></main>',
    challenge: '<main><h1>db-3</h1><p>Just&nbsp;a&nbsp;moment&hellip;</p></main>',
  };
  for (const [kind, markup] of Object.entries(notices)) {
    const r = await verdictOf(markup);
    assert.equal(r.verdict, 'uncertain', kind);
    assert.equal(r.reason, 'not_normal_homepage', kind);
  }
});

// F-12（审核 r10 反例）：`br` 是空元素、不入元素栈；带 hidden 的 `br` 不渲染，不得产生换行把
// 可见账号名切成 `db-\n3`。隐藏的换行机会（站点常用写法）不改变用户所见标识。
test('155/F-12 隐藏的换行元素不切开可见账号名', async () => {
  const pages = {
    hiddenBr: '<main><h1><span>db-</span><br hidden><span>3</span></h1><p>Artist profile.</p></main>',
    hiddenBrValued: '<main><h1><span>db-</span><br hidden="hidden"><span>3</span></h1><p>Artist profile.</p></main>',
    inlineControl: '<main><h1><span>db-</span><span>3</span></h1><p>Artist profile.</p></main>',
    hiddenBrInHiddenBlock: '<main><h1><span>db-</span><span hidden><br></span><span>3</span></h1><p>Artist profile.</p></main>',
  };
  for (const [kind, markup] of Object.entries(pages)) {
    const r = await verdictOf(markup);
    assert.equal(r.verdict, 'success', kind);
  }
});

// F-12（审核 r11 反例）：原因与时段补语说的是**当前页面**为何不可用（`due to high traffic`、
// `until January`），不是账号主人的接稿状态；无主语告示后接这些补语仍是错误页。
// 只有后接账号主人自己的服务范围（`for commissions`、`while I …`）才是资料内容——
// 辨认不出的补语按证据不足保持不确定（G-CAND-155），不按资料内容放行。
test('155/F-12 原因与时段补语的维护告示不判恢复', async () => {
  const notices = {
    causeSubjectless: '<main><h1>db-3</h1><p>Temporarily unavailable due to high traffic. Please try again later.</p></main>',
    causeWithSubject: '<main><h1>db-3</h1><p>This page is temporarily unavailable due to high traffic. Please try again later.</p></main>',
    becauseUpgrades: '<main><h1>db-3</h1><p>Temporarily unavailable because of scheduled upgrades.</p></main>',
    untilJanuary: '<main><h1>db-3</h1><p>Temporarily unavailable until January.</p></main>',
    forMaintenance: '<main><h1>db-3</h1><p>Temporarily unavailable for maintenance.</p></main>',
    duringMigration: '<main><h1>db-3</h1><p>Currently unavailable during the data migration.</p></main>',
    whileWeUpgrade: '<main><h1>db-3</h1><p>Temporarily unavailable while we upgrade our servers.</p></main>',
  };
  for (const [kind, markup] of Object.entries(notices)) {
    const r = await verdictOf(markup);
    assert.equal(r.verdict, 'uncertain', kind);
    assert.equal(r.reason, 'not_normal_homepage', kind);
  }
});

// F-12（审核 r11 反例）：分号/冒号分隔的后一子句有自己的主语（`requests`），其不可用状态
// 不得归到前一句的 `This page` 上——主语与状态之间不得跨过子句边界。
test('155/F-12 后一子句的不可用状态不归到当前页面', async () => {
  const pages = {
    secondClause: '<main><h1>db-3</h1><p>This page shows my work; requests are unavailable until January.</p></main>',
    secondClauseControl: '<main><h1>db-3</h1><p>This page shows my work; requests are open until January.</p></main>',
    colonSecondClause: '<main><h1>db-3</h1><p>This page shows my work: requests are unavailable until January.</p></main>',
    semicolonSecondSubject: '<main><h1>db-3</h1><p>This page shows my work; my commission page is temporarily unavailable while I update prices.</p></main>',
  };
  for (const [kind, markup] of Object.entries(pages)) {
    const r = await verdictOf(markup);
    assert.equal(r.verdict, 'success', kind);
  }
});

// F-12（审核 r13 反例）：`Temporarily unavailable for API requests.` 是服务不可用告示。
// 命名空白引用 `&Tab;`/`&NewLine;`/`&ThickSpace;` 与 `&#9;` 等数值写法渲染相同，拦截文案的
// 词边界不得因源码写法改变。
// F-12（审核 r18）：多修饰词的接稿范围（`for custom illustration commissions`）、
// `for NSFW requests`、`to new clients` 都不再是例外，同判不确定（用户 2026-12-09 裁决）。
test('155/F-12 接口请求告示与接稿措辞都不判恢复，命名空白引用同判', async () => {
  const notices = {
    apiRequests: '<main><h1>db-3</h1><p>Temporarily unavailable for API requests. Please try again later.</p></main>',
    apiRequestsSubject: '<main><h1>db-3</h1><p>This site is temporarily unavailable for API requests. Please try again later.</p></main>',
    httpRequests: '<main><h1>db-3</h1><p>Currently unavailable for HTTP requests.</p></main>',
    apiRequestsLegacy: '<main><h1>db-3</h1><p>Temporarily unavailable for api requests.</p></main>',
    requestsToApi: '<main><h1>db-3</h1><p>Temporarily unavailable for requests to the API.</p></main>',
    networkRequests: '<main><h1>db-3</h1><p>Temporarily unavailable for network requests.</p></main>',
    grpcRequests: '<main><h1>db-3</h1><p>Temporarily unavailable for gRPC requests.</p></main>',
    illustrationCommissions: '<main><h1>db-3</h1><p>Temporarily unavailable for custom illustration commissions.</p></main>',
    illustrationCommissionsWithClause: '<main><h1>db-3</h1><p>Temporarily unavailable for custom illustration commissions, while I update prices.</p></main>',
    requests: '<main><h1>db-3</h1><p>Currently unavailable for requests.</p></main>',
    nsfwRequests: '<main><h1>db-3</h1><p>Temporarily unavailable for NSFW requests.</p></main>',
    clients: '<main><h1>db-3</h1><p>Temporarily unavailable to new clients.</p></main>',
    namedTab: '<main><h1>db-3</h1><p>Access&Tab;denied</p></main>',
    namedNewLine: '<main><h1>db-3</h1><p>Access&NewLine;denied</p></main>',
    namedThickSpace: '<main><h1>db-3</h1><p>Access&ThickSpace;denied</p></main>',
    numericTabControl: '<main><h1>db-3</h1><p>Access&#9;denied</p></main>',
  };
  for (const [kind, markup] of Object.entries(notices)) {
    const r = await verdictOf(markup);
    assert.equal(r.verdict, 'uncertain', kind);
    assert.equal(r.reason, 'not_normal_homepage', kind);
  }
});

// F-12（审核 r19 缺口 2）：无时间副词的独立告示不因缺 `temporarily`/`currently` 而漏判——
// `Unavailable.` 与 `Temporarily unavailable.` 回答的是同一个问题；句末标点与块级边界仍是
// 子句边界，不影响独立告示成立。
test('155/F-12 无时间副词的无主语不可用告示不判恢复', async () => {
  const notices = {
    bare: '<main><h1>db-3</h1><p>Unavailable. Please try again later.</p></main>',
    bareCompact: '<main><h1>db-3</h1><p>Unavailable</p></main>',
    bareForMaintenance: '<main><h1>db-3</h1><p>Unavailable for maintenance.</p></main>',
    bareThenRetry: '<main><h1>db-3</h1><p>Unavailable. Try again later.</p></main>',
    // 审核 r21 对照：句号后紧接行内链接，渲染成 `Unavailable.Retry`——句号仍是句末标点，
    // 不得因收紧告示词尾边界而把紧凑告示放过。
    bareThenInlineLink: '<main><h1>db-3</h1><p>Unavailable.<a href="#retry">Retry</a></p></main>',
  };
  for (const [kind, markup] of Object.entries(notices)) {
    const r = await verdictOf(markup);
    assert.equal(r.verdict, 'uncertain', kind);
    assert.equal(r.reason, 'not_normal_homepage', kind);
  }
});

// F-12（审核 r22 回归）：词尾只在连字符后紧接标识符字符时排除。连字符后接空白或行尾时，连字符
// 只是告示词的排版分隔——`Unavailable- please try again later.` 仍是页面告示（审核 r22 四个失败样本
// 共用的词尾边界）。
test('155/F-12 连字符后接空白或行尾的不可用告示不判恢复', async () => {
  const notices = {
    subjectlessDashSpace: '<main><h1>db-3</h1><p>Unavailable- please try again later.</p></main>',
    documentSubjectDashSpace: '<main><h1>db-3</h1><p>This page is unavailable- please try again later.</p></main>',
    temporarilyDashSpace: '<main><h1>db-3</h1><p>Temporarily unavailable- please try again later.</p></main>',
    subjectlessDashEnd: '<main><h1>db-3</h1><p>Unavailable-</p></main>',
  };
  for (const [kind, markup] of Object.entries(notices)) {
    const r = await verdictOf(markup);
    assert.equal(r.verdict, 'uncertain', kind);
    assert.equal(r.reason, 'not_normal_homepage', kind);
  }
});

// F-12（审核 r20 缺口 2、r21）：告示词必须独立成词。账号名以 `unavailable` 开头（`unavailablealice`、
// 下划线连接的 `unavailable_alice` 或连字符连接的 `unavailable-alice`）时，行首出现的只是名字
// 前缀，不是页面告示；同样的正常资料结构用 `availablealice` 作对照，照旧恢复。
test('155/F-12 以告示词开头的账号名不当作页面告示', async () => {
  const names = ['unavailablealice', 'unavailable_alice', 'unavailable-alice', 'availablealice'];
  for (const uid of names) {
    const obs = savedDocument(`<html><title>${uid} - Danbooru</title>`
      + `<body><h1>${uid}</h1><p>Gallery and profile.</p></body></html>`);
    const r = await classifyObservation(obs, { ...ACCOUNT, accountUid: uid });
    assert.equal(r.verdict, 'success', uid);
  }
});

// F-12（审核 r20 缺口 1，对照）：已保存主页 200 的正文同样按隐式 body 读取——省略 `<body>` 时
// 维护告示仍判不确定（修复前后同判：该分支另有显式正文结构门槛，不靠告示决定）。
test('155/F-12 省略 <body> 的已保存主页维护告示不判恢复', async () => {
  const r = await classifyObservation(
    savedDocument('<!doctype html><title>db-3 - Danbooru</title><h1>db-3</h1>'
      + '<p>Maintenance in progress. Please try again later.</p>'),
    ACCOUNT,
  );
  assert.equal(r.verdict, 'uncertain');
  assert.equal(r.reason, 'not_normal_homepage');
});

// F-12（同类）：不可见的告示不是用户所见内容，不参与页面判定（隐藏的维护告示不改变恢复结论）。
test('155/F-12 隐藏的维护告示不参与页面判定', async () => {
  const r = await verdictOf(
    '<main><h1>db-3</h1><p hidden>Temporarily unavailable. Please try again later.</p>'
    + '<p>Uploads 42</p></main>',
  );
  assert.equal(r.verdict, 'success');
});
