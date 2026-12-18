// 155/163（G-CAND-155、G-CAND-163，F-12）：无平台模板的来源（Y/D）以已保存主页为唯一身份
// 锚点时，命中同一 URL 只解决「是不是同一地址」；200 还必须是正常账号主页。页面自报身份须由
// 文档标题与首个可见一级标题两处独立结构位置共同确认——维护页标题句、注释旧标题、另一账号的
// 标识前缀、惰性/外来内容都不构成证据。纯函数：不触库、不发请求。
import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyObservation } from '../../../src/server/account-health/probe-verdict.js';

const SAVED_URL = 'https://danbooru.donmai.us/users/123';
const BASE_URL = 'https://danbooru.donmai.us';

// 已保存主页的观测：请求目标就是该地址，响应不携带平台身份头（真实 Y/D 页面形态）。
function savedHomepage(overrides = {}) {
  return {
    ok: true,
    status: 200,
    finalUrl: SAVED_URL,
    redirectedOffDomain: false,
    errorKind: null,
    headers: { accountUid: '', pageKind: '', isHomepage: true, requiresLogin: false },
    body: '',
    ...overrides,
  };
}

function savedAccount(accountUid) {
  return { platform: 'D', accountUid, baseUrl: BASE_URL, isHomepage: true, homepageUrl: SAVED_URL };
}

test('152/F-12 已保存主页返回登录表单（无自报账号头）：不判恢复', async () => {
  const login = savedHomepage({
    body: '<html><body><form action="/session" method="post"><input type="password" name="password"></form></body></html>',
  });
  const r = await classifyObservation(login, savedAccount('db-3'));
  assert.equal(r.verdict, 'uncertain');
  assert.notEqual(r.verdict, 'success');
});

test('152/F-12 已保存主页的正常页面（无登录表单）仍可确认同一账号', async () => {
  const normal = savedHomepage({
    body: '<html><head><title>db-3 - Danbooru</title></head><body><h1>db-3</h1><a href="/users/123">db-3</a></body></html>',
  });
  assert.equal((await classifyObservation(normal, savedAccount('db-3'))).verdict, 'success');
});

test('F-12 已保存主页的 200 错误页不判恢复（正常主页结构缺失）', async () => {
  const errorPage = savedHomepage({
    body: '<html><title>Service unavailable</title><h1>Temporarily unavailable</h1></html>',
  });
  const r = await classifyObservation(errorPage, savedAccount('123'));
  assert.equal(r.verdict, 'uncertain');
  assert.equal(r.reason, 'not_normal_homepage');

  // 空 HTML 同样不是正常主页（错误页/空响应的真实形态）。
  assert.equal((await classifyObservation(savedHomepage(), savedAccount('123'))).verdict, 'uncertain');
});

test('F-12 已保存主页的完整文档若不出现该账号标识，同样不判恢复', async () => {
  const other = savedHomepage({
    body: '<html><head><title>Danbooru</title></head><body><h1>Maintenance in progress</h1></body></html>',
  });
  const r = await classifyObservation(other, savedAccount('123'));
  assert.equal(r.verdict, 'uncertain');
  assert.equal(r.reason, 'not_normal_homepage');
});

// F-12（审核 r4 反例）：200 错误页回显原请求 URL 时，正文子串不是身份结构证据。
test('F-12 错误页回显原请求 URL 不提供主页身份证据', async () => {
  const echo = savedHomepage({
    body: '<html><head><title>Service unavailable</title></head><body>Failed to load /users/123</body></html>',
  });
  const r = await classifyObservation(echo, savedAccount('123'));
  assert.equal(r.verdict, 'uncertain');
  assert.equal(r.reason, 'not_normal_homepage');
});

// F-12（审核 r4 反例）：另一个账号 9123 的用户页包含 "123" 子串，但不是完整标识。
test('F-12 其他账号的页面不因 UID 子串被判为同一账号主页', async () => {
  const otherAccount = savedHomepage({
    body: '<html><head><title>9123 - Danbooru</title></head><body><a href="/users/9123">9123</a></body></html>',
  });
  const r = await classifyObservation(otherAccount, savedAccount('123'));
  assert.equal(r.verdict, 'uncertain');
  assert.equal(r.reason, 'not_normal_homepage');
});

// F-12（审核 r5 反例）：维护页给出原页重试链接是正常可达的错误页面形态。
// 链接只是导航目标，最多标识「请求的是该地址」，不证明返回的页面就是该账号主页。
test('F-12 维护页的原页重试链接不提供主页身份证据', async () => {
  const maintenance = savedHomepage({
    body: '<html><head><title>Service unavailable</title></head><body>Temporarily unavailable <a href="/users/123">Try again</a></body></html>',
  });
  const r = await classifyObservation(maintenance, savedAccount('123'));
  assert.equal(r.verdict, 'uncertain');
  assert.equal(r.reason, 'not_normal_homepage');
});

// F-12（审核 r5 反例）：标题句中提及 UID 不是页面自报身份——维护页会回显它处理的地址。
test('F-12 标题句中提及 UID 的维护页不判恢复', async () => {
  const maintenance = savedHomepage({
    body: '<html><head><title>Account 123 temporarily unavailable</title></head><body><h1>Temporarily unavailable</h1></body></html>',
  });
  const r = await classifyObservation(maintenance, savedAccount('123'));
  assert.equal(r.verdict, 'uncertain');
  assert.equal(r.reason, 'not_normal_homepage');
});

// F-12（审核 r6 反例）：维护页标题回显账号标识、一级标题是维护文案。
// 标题单处提及只说明页面处理的是该账号，不证明当前页面就是该账号主页。
test('F-12 标题带账号标识但一级标题是维护文案不判恢复', async () => {
  const r = await classifyObservation(savedHomepage({
    body: '<html><head><title>db-3 - Service temporarily unavailable</title></head>'
      + '<body><h1>Maintenance</h1></body></html>',
  }), savedAccount('db-3'));
  assert.equal(r.verdict, 'uncertain');
  assert.equal(r.reason, 'not_normal_homepage');
});

// F-12（审核 r6 反例）：注释里的旧标题不是可见内容，不构成页面自报身份。
test('F-12 注释中的旧一级标题不提供主页身份证据', async () => {
  const r = await classifyObservation(savedHomepage({
    body: '<html><head><title>Scheduled maintenance</title></head>'
      + '<body><!-- <h1>db-3</h1> --><h1>Maintenance</h1></body></html>',
  }), savedAccount('db-3'));
  assert.equal(r.verdict, 'uncertain');
  assert.equal(r.reason, 'not_normal_homepage');
});

// F-12（审核 r6 反例）：账号标识是另一个账号名的前缀（db-3 / db-3-archive）。
test('F-12 另一账号的标识前缀不判为同一账号主页', async () => {
  const r = await classifyObservation(savedHomepage({
    body: '<html><head><title>db-3-archive - Danbooru</title></head>'
      + '<body><h1>db-3-archive</h1></body></html>',
  }), savedAccount('db-3'));
  assert.equal(r.verdict, 'uncertain');
  assert.equal(r.reason, 'not_normal_homepage');
});

// F-12：身份须由两处独立结构位置共同确认；只有标题自报、一级标题是通用文案时证据不足。
test('F-12 仅标题自报账号标识、一级标题为通用文案时不判恢复', async () => {
  const r = await classifyObservation(savedHomepage({
    body: '<html><head><title>db-3 - Danbooru</title></head><body><h1>Profile</h1></body></html>',
  }), savedAccount('db-3'));
  assert.equal(r.verdict, 'uncertain');
  assert.equal(r.reason, 'not_normal_homepage');
});

// F-12（同类）：template 内容不渲染，svg 内的 title 不是文档标题——两者都不参与自报身份。
test('F-12 惰性与外来内容不提供主页身份证据', async () => {
  const pages = {
    template: '<html><head><title>db-3 - Danbooru</title></head>'
      + '<body><template><h1>db-3</h1></template><h1>Maintenance</h1></body></html>',
    svgTitle: '<html><head><svg><title>db-3 - Danbooru</title></svg></head>'
      + '<body><h1>Maintenance</h1></body></html>',
  };
  for (const [kind, body] of Object.entries(pages)) {
    const r = await classifyObservation(savedHomepage({ body }), savedAccount('db-3'));
    assert.equal(r.verdict, 'uncertain', kind);
    assert.equal(r.reason, 'not_normal_homepage', kind);
  }
});

// F-12（审核 r7 反例）：`hidden` 是 HTML 布尔属性，内联 `display:none`/`visibility:hidden`
// 同样不渲染——隐藏的一级标题不是可见内容，不能作为页面自报身份；
// 首个可见一级标题是维护文案时证据不足。
test('F-12 隐藏的一级标题不提供主页身份证据', async () => {
  const pages = {
    hiddenAttribute: '<h1 hidden>db-3</h1><h1>Scheduled maintenance</h1>',
    displayNone: '<h1 style="display: none">db-3</h1><h1>Scheduled maintenance</h1>',
    visibilityHidden: '<h1 style="visibility:hidden">db-3</h1><h1>Scheduled maintenance</h1>',
  };
  for (const [kind, content] of Object.entries(pages)) {
    const r = await classifyObservation(savedHomepage({
      body: `<html><head><title>db-3 - Danbooru</title></head><body>${content}</body></html>`,
    }), savedAccount('db-3'));
    assert.equal(r.verdict, 'uncertain', kind);
    assert.equal(r.reason, 'not_normal_homepage', kind);
  }
});

// F-12（同类）：隐藏由祖先元素继承——`<div hidden>` 内的一级标题同样不可见。
test('F-12 祖先隐藏的一级标题不提供主页身份证据', async () => {
  const r = await classifyObservation(savedHomepage({
    body: '<html><head><title>db-3 - Danbooru</title></head>'
      + '<body><div hidden><h1>db-3</h1></div><h1>Scheduled maintenance</h1></body></html>',
  }), savedAccount('db-3'));
  assert.equal(r.verdict, 'uncertain');
  assert.equal(r.reason, 'not_normal_homepage');
});

// F-12（审核 r7 反例）：嵌套 template 的外层边界须配平——内层 `</template>` 之后的
// `<h1>db-3</h1>` 仍在外层模板内，不渲染，不构成页面自报身份。
test('F-12 嵌套模板内的一级标题不提供主页身份证据', async () => {
  const r = await classifyObservation(savedHomepage({
    body: '<html><head><title>db-3 - Danbooru</title></head><body>'
      + '<template><template></template><h1>db-3</h1></template><h1>Scheduled maintenance</h1>'
      + '</body></html>',
  }), savedAccount('db-3'));
  assert.equal(r.verdict, 'uncertain');
  assert.equal(r.reason, 'not_normal_homepage');
});

// F-12（审核 r7 反例）：错误页保留原布局时，账号标题留在 template 内，正文是加载失败文案。
test('F-12 模板内保留的账号标题与错误正文不判恢复', async () => {
  const r = await classifyObservation(savedHomepage({
    body: '<html><head><title>db-3 - Danbooru</title></head><body>'
      + '<template><h1>db-3</h1></template>'
      + 'The profile could not be loaded. The service is temporarily unavailable.</body></html>',
  }), savedAccount('db-3'));
  assert.equal(r.verdict, 'uncertain');
  assert.equal(r.reason, 'not_normal_homepage');
});

// F-12（审核 r7 反例）：隐藏的旧标题不得遮蔽其后真实可见的一级标题——
// 可见性判定只排除不可见元素，正常主页照常恢复。
test('F-12 隐藏的旧标题之后首个可见一级标题仍可确认身份', async () => {
  const r = await classifyObservation(savedHomepage({
    body: '<html><head><title>db-3 - Danbooru</title></head>'
      + '<body><h1 hidden>previous</h1><h1>db-3</h1></body></html>',
  }), savedAccount('db-3'));
  assert.equal(r.verdict, 'success');
});

// F-12（审核 r8 反例）：错误页保留站点布局，布局里回显账号名。站点布局（header/nav/footer）
// 是每个页面共用的，布局里的标题不证明正文就是该账号的资料页：正文为空（资料未渲染）或
// 明确报加载失败时，都不能据布局里的账号名恢复。
test('F-12 站点布局回显账号名不判恢复', async () => {
  const bodies = {
    emptyContent: '<main></main>',
    loadFailure: '<main>The profile could not be loaded. The service is temporarily unavailable.</main>',
  };
  for (const chrome of ['header', 'nav', 'footer']) {
    for (const [kind, main] of Object.entries(bodies)) {
      const r = await classifyObservation(savedHomepage({
        body: '<html><head><title>db-3 - Danbooru</title></head><body>'
          + `<${chrome}><h1>db-3</h1></${chrome}>${main}`
          + '</body></html>',
      }), savedAccount('db-3'));
      assert.equal(r.verdict, 'uncertain', `${chrome}/${kind}`);
      assert.equal(r.reason, 'not_normal_homepage', `${chrome}/${kind}`);
    }
  }
});

// F-12（审核 r8 反例）：维护页一级标题里账号名在隐藏子元素中，用户所见标题是维护文案。
// 隐藏子元素的文本不得并入可见祖先的记录。
test('F-12 隐藏子元素的账号名不并入可见一级标题', async () => {
  const r = await classifyObservation(savedHomepage({
    body: '<html><head><title>db-3 - Danbooru</title></head><body>'
      + '<h1><span hidden>db-3 - </span>Scheduled maintenance</h1></body></html>',
  }), savedAccount('db-3'));
  assert.equal(r.verdict, 'uncertain');
  assert.equal(r.reason, 'not_normal_homepage');
});

// F-12（同类）：一级标题在正文里自报账号，但页面可见正文明确声明资料加载失败/服务不可用。
// 200 与两处标题都不证明资料页面本身正常。
test('F-12 正文自报账号但页面声明加载失败不判恢复', async () => {
  const r = await classifyObservation(savedHomepage({
    body: '<html><head><title>db-3 - Danbooru</title></head><body>'
      + '<main><h1>db-3</h1><p>The profile could not be loaded. The service is temporarily unavailable.</p></main>'
      + '</body></html>',
  }), savedAccount('db-3'));
  assert.equal(r.verdict, 'uncertain');
  assert.equal(r.reason, 'not_normal_homepage');
});

// F-12（同类）：文档标题自己声明失败/维护状态时，即使正文一级标题自报账号也不判恢复。
test('F-12 标题自报失败状态时不判恢复', async () => {
  const r = await classifyObservation(savedHomepage({
    body: '<html><head><title>db-3 - Service temporarily unavailable</title></head>'
      + '<body><h1>db-3</h1></body></html>',
  }), savedAccount('db-3'));
  assert.equal(r.verdict, 'uncertain');
  assert.equal(r.reason, 'not_normal_homepage');
});

// F-12（同类）：失败文案在脚本、样式、模板或隐藏元素里时用户看不到，不参与页面判定。
test('F-12 不可见区域里的失败文案不参与页面判定', async () => {
  const hidden = {
    script: '<script>var notice = "Service temporarily unavailable";</script>',
    template: '<template>Service temporarily unavailable</template>',
    hiddenAttr: '<div hidden>Service temporarily unavailable</div>',
  };
  for (const [kind, extra] of Object.entries(hidden)) {
    const r = await classifyObservation(savedHomepage({
      body: '<html><head><title>db-3 - Danbooru</title></head><body>'
        + `<h1>db-3</h1>${extra}</body></html>`,
    }), savedAccount('db-3'));
    assert.equal(r.verdict, 'success', kind);
  }
});

// F-12 正向控制：站点页眉回显账号名不影响正常资料页恢复（正文一级标题也自报账号）。
test('F-12 页眉回显账号名的正常资料页仍可确认身份', async () => {
  const r = await classifyObservation(savedHomepage({
    body: '<html><head><title>db-3 - Danbooru</title></head><body>'
      + '<header><h1>db-3</h1></header>'
      + '<main><h1>db-3</h1><p>Uploads 42 · Comments 7</p></main>'
      + '</body></html>',
  }), savedAccount('db-3'));
  assert.equal(r.verdict, 'success');
});

// F-12 正向控制：可见子元素里的账号名仍是可见文本证据，只有隐藏子元素才被排除。
test('F-12 可见子元素的账号名仍构成一级标题证据', async () => {
  const r = await classifyObservation(savedHomepage({
    body: '<html><head><title>db-3 - Danbooru</title></head><body>'
      + '<h1><span>db-3</span> (profile)</h1></body></html>',
  }), savedAccount('db-3'));
  assert.equal(r.verdict, 'success');
});

// F-12：页面自报身份仍可确认同一账号——标题与一级标题两处独立位置都以完整标识开头。
test('F-12 标题与一级标题共同自报账号标识仍判恢复', async () => {
  const r = await classifyObservation(savedHomepage({
    body: '<html><head><title>db-3 - Danbooru</title></head><body><h1>db-3 (profile)</h1></body></html>',
  }), savedAccount('db-3'));
  assert.equal(r.verdict, 'success');
});

// F-12（审核 r9 反例）：紧凑标记没有源码换行时，块级元素边界仍是文本边界——`db-3` 与
// `Access denied` 是两块不同内容，拦截文案不得因拼接成 `db-3Access denied` 而失去词边界、
// 把拒绝访问页当成正常主页恢复。
test('F-12 紧凑拒绝访问页的块级边界不吞掉拦截文案', async () => {
  const bodies = {
    compact: '<main><h1>db-3</h1><p>Access denied</p></main>',
    sourceNewline: '<main><h1>db-3</h1>\n<p>Access denied</p></main>',
    nestedBlocks: '<main><div><h1>db-3</h1></div><div><p>Access denied</p></div></main>',
    lineBreak: '<main><h1>db-3</h1><br>Access denied</main>',
  };
  for (const [kind, content] of Object.entries(bodies)) {
    const r = await classifyObservation(savedHomepage({
      body: `<html><head><title>db-3 - Danbooru</title></head><body>${content}</body></html>`,
    }), savedAccount('db-3'));
    assert.equal(r.verdict, 'uncertain', kind);
    assert.equal(r.reason, 'not_normal_homepage', kind);
  }
});

// F-12（审核 r9 反例）：资料正文里的个人接稿状态是资料内容，不是页面级失败声明。
// 页面级失败声明的主语必须是服务、站点、页面或资料本身，不得据账号主人的状态词停用账号。
test('F-12 正常资料页的个人接稿状态不当作服务失败', async () => {
  const bodies = {
    currentlyUnavailable: '<main><h1>db-3</h1><p>Artist profile. I am currently unavailable for commissions.</p></main>',
    temporarilyUnavailable: '<main><h1>db-3</h1><p>Artist profile. I am temporarily unavailable for commissions.</p></main>',
    available: '<main><h1>db-3</h1><p>Artist profile. I am available for commissions.</p></main>',
  };
  for (const [kind, content] of Object.entries(bodies)) {
    const r = await classifyObservation(savedHomepage({
      body: `<html><head><title>db-3 - Danbooru</title></head><body>${content}</body></html>`,
    }), savedAccount('db-3'));
    assert.equal(r.verdict, 'success', kind);
  }
});

// F-12（审核 r9 反例）：资料区自己的 header 是内容区标题，不是站点布局（banner 只在
// 不属于分段内容时成立）。资料页把账号名放进 `article > header > h1` 仍自报身份。
test('F-12 资料区 article/section 内的一级标题仍可确认身份', async () => {
  const bodies = {
    articleHeader: '<main><article><header><h1>db-3</h1></header>'
      + '<p>Artist profile. I am available for commissions.</p></article></main>',
    sectionHeader: '<main><section><header><h1>db-3</h1></header><p>Uploads 42</p></section></main>',
  };
  for (const [kind, content] of Object.entries(bodies)) {
    const r = await classifyObservation(savedHomepage({
      body: `<html><head><title>db-3 - Danbooru</title></head><body>${content}</body></html>`,
    }), savedAccount('db-3'));
    assert.equal(r.verdict, 'success', kind);
  }
});

// F-12（同类）：块级边界不得切进行内文本——行内元素拼出的账号名仍是完整标识。
test('F-12 行内元素拼出的账号名不被块级边界切开', async () => {
  const r = await classifyObservation(savedHomepage({
    body: '<html><head><title>db-3 - Danbooru</title></head>'
      + '<body><h1><span>db-</span><span>3</span></h1></body></html>',
  }), savedAccount('db-3'));
  assert.equal(r.verdict, 'success');
});
