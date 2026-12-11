// 155/163/165（G-CAND-155、163、165，F-12）：字符引用解码是两条主页证据路径共用的唯一实现。
// P 站主页的 `meta-preload-data` 与 D 站可见正文都按渲染结果解码：HTML5 同一字符有多种命名写法
//（`&quot;`/`&QUOT;`、`&nbsp;`/`&NonBreakingSpace;`），大小写不改变渲染结果；解码只做一次，
// `&amp;QUOT;` 渲染成字面 `&QUOT;`，不是引号。纯函数：不触库，出网只经注入的取证函数。
import test from 'node:test';
import assert from 'node:assert/strict';
import { confirmHomepageIdentity } from '../../../src/server/account-health/page-identity.js';

const UID = '18026';
const ORIGIN = 'https://www.pixiv.net';

function metaHomepage(content) {
  return {
    body: `<html><head><meta name="preload-data" content='${content}'></head><body></body></html>`,
  };
}

// 同 UID 的画师接口回执：只注入本地回执，不发真实请求。
async function confirm(markup) {
  const calls = [];
  const value = await confirmHomepageIdentity(markup, { origin: ORIGIN, uid: UID }, async (url) => {
    calls.push(url);
    return { ok: true, status: 200, body: { error: false, body: { userId: Number(UID) } } };
  });
  return { value, calls };
}

// F-12（审核 r11 反例）：`&QUOT;` 是合法的命名引号写法，与 `&quot;` 渲染相同。
// 解码器按 `[a-z]` 匹配名字起点时它不进入替换，`meta-preload-data` 解析失败，
// 主页证据被误判为「非正常主页」，同 UID 核实接口一次都没被调用。
test('155/F-12 大写命名引号的 meta-preload-data 仍进入同 UID 核实', async () => {
  const shapes = {
    upperQuot: '{&QUOT;user&QUOT;:{&QUOT;18026&QUOT;:{&QUOT;userId&QUOT;:&QUOT;18026&QUOT;}}}',
    lowerQuot: '{"user":{"18026":{"userId":"18026"}}}',
    numericQuot: '{&#34;user&#34;:{&#34;18026&#34;:{&#34;userId&#34;:&#34;18026&#34;}}}',
    hexQuot: '{&#x22;user&#x22;:{&#x22;18026&#x22;:{&#x22;userId&#x22;:&#x22;18026&#x22;}}}',
    flatUpperQuot: '{&QUOT;user&QUOT;:{&QUOT;id&QUOT;:&QUOT;18026&QUOT;}}',
  };
  for (const [kind, content] of Object.entries(shapes)) {
    const { value, calls } = await confirm(metaHomepage(content));
    assert.deepEqual(value, { urlConfirmed: true }, kind);
    assert.deepEqual(calls, [`${ORIGIN}/ajax/user/${UID}?full=1`], kind);
  }
});

// F-12（同类）：解码只做一次——`&amp;QUOT;` 渲染为字面 `&QUOT;`，JSON 不成立，
// 不得进入同 UID 核实，也不得因二次解码凭空造出结构证据。
test('155/F-12 二次转义的引号不构成主页结构证据', async () => {
  const { value, calls } = await confirm(metaHomepage('{&amp;QUOT;user&amp;QUOT;:{}}'));
  assert.deepEqual(value, { urlConfirmed: false, reason: 'not_normal_homepage' });
  assert.deepEqual(calls, []);
});

// F-12（审核 r12 反例）：HTML 的命名引用区分大小写。`&QUOT;` 是引号，`&QuOt;` 不是任何
// 引用——浏览器原样渲染成字面文本，`meta-preload-data` 因此不是有效 JSON，不得进入同 UID 核实。
// 属性值里的历史写法后接字母数字或 `=` 时同样不解码（`&quotuser` 是字面文本）。
test('155/F-12 混合大小写的非实体名不构成主页结构证据', async () => {
  const shapes = {
    mixedQuote: '{&QuOt;user&QuOt;:{&QuOt;18026&QuOt;:{&QuOt;userId&QuOt;:&QuOt;18026&QuOt;}}}',
    mixedQuoteValueOnly: '{"user":{"18026":{"userId":&QuOt;18026&QuOt;}}}',
    legacyQuoteInAttribute: '{&quotuser&quot:{&quot18026&quot:{&quotuserId&quot;:&quot18026&quot;}}}',
  };
  for (const [kind, content] of Object.entries(shapes)) {
    const { value, calls } = await confirm(metaHomepage(content));
    assert.deepEqual(value, { urlConfirmed: false, reason: 'not_normal_homepage' }, kind);
    assert.deepEqual(calls, [], kind);
  }
});

// F-12（同类）：大写命名引号只影响引号形态，不影响 UID 归属——另一 UID 仍不确认。
test('155/F-12 大写命名引号不改变 UID 归属判定', async () => {
  const { value, calls } = await confirm(
    metaHomepage('{&QUOT;user&QUOT;:{&QUOT;999&QUOT;:{&QUOT;userId&QUOT;:&QUOT;999&QUOT;}}}'),
  );
  assert.deepEqual(value, { urlConfirmed: false, reason: 'not_normal_homepage' });
  assert.deepEqual(calls, []);
});
