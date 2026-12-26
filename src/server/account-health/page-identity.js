// 946⑤：真实 Pixiv 主页缺少夹具身份响应头时，先核验主页正文的正常结构证据，
// 再经平台画师查询 API 确认同一 UID。本模块只把观测映射为身份证据，不写库；
// 出网仍经注入的唯一出网函数。HTML 文档模型（字符引用、标签词法、元素可见性）由
// html-document.js 提供，本模块只回答「这个文档是不是该账号主页」。
// 页面级维护/不可用告示的文本判定在 page-notice.js（200 与可信 404/410 共用同一判据）。
import { pixivUserVerdict } from '../platform/pixiv-user-verdict.js';
import { decodeEntities, documentElements } from './html-document.js';
import { hasPageNotice } from './page-notice.js';

const NO_STRUCTURE = Object.freeze({ urlConfirmed: false, reason: 'not_normal_homepage' });
const UNRESOLVED = Object.freeze({ urlConfirmed: false, reason: 'uid_not_confirmable' });

function preloadData(html) {
  for (const { attrs } of documentElements(html, ['meta']).get('meta')) {
    if (attrs.get('name') === 'preload-data') return attrs.get('content') ?? null;
  }
  return null;
}

// 真实 Pixiv 主页的 meta-preload-data 有两种 user 形态：按 UID 索引的
// {"user":{"<uid>":{"userId":"<uid>"}}} 与扁平 {"user":{"id":"<uid>"}}。
// 命中目标 UID 才算正常画师主页结构；错误页、登录表单、注释内标签、空/占位 HTML 都不算。
function hasProfileStructure(obs, uid) {
  // 注释、原始文本与属性引号区间都由 documentElements 的文档级词法统一排除。
  const content = preloadData(String(obs.body ?? ''));
  if (content === null) return false;
  let data;
  try {
    data = JSON.parse(decodeEntities(content, { inAttribute: true }));
  } catch {
    return false;
  }
  const user = data?.user;
  if (user === null || typeof user !== 'object') return false;
  if (Object.prototype.hasOwnProperty.call(user, uid)) {
    return String(user[uid]?.userId ?? user[uid]?.id ?? '') === String(uid);
  }
  return String(user.id ?? user.userId ?? '') === String(uid);
}

// G-CAND-155/163：保存主页为唯一身份锚点时，命中同一 URL 只解决「是不是同一地址」；
// 200 还必须是正常账号主页——错误、维护、拦截页同样返回 200，并复用站点布局。
// 正常资料页的证据：① 文档标题与首个可见一级标题都以此账号名开头，且该一级标题不在站点
// 布局里（站点 banner/contentinfo 只在不属于分段内容时成立）；② 页面可见文本没有自报失败
// 或维护状态（判据在 page-notice.js）。单处提及（维护页回显的标题句、注释里的旧标题）、
// 不可见标题（hidden/隐藏样式，含祖先与后代文本）与另一账号的标识前缀都不构成证据。正文
// 文本按块级边界分行，不把相邻块拼成一个词；字符引用在判定前按渲染结果解码。
const IDENTITY_CONTINUATION = /[A-Za-z0-9_.-]/;

function namesAccount(text, uid) {
  const value = text.trim();
  if (!value.startsWith(uid)) return false;
  return !IDENTITY_CONTINUATION.test(value[uid.length] ?? '');
}

// G-CAND-163：登录表单是登录页的页面结构信号，不能当作主页恢复证据（不依赖平台专有模板）。
function hasPasswordInput(inputs) {
  return inputs.some(({ attrs }) => String(attrs.get('type') ?? '').toLowerCase() === 'password');
}

export function isNormalHomepage(obs, accountUid) {
  const elements = documentElements(String(obs?.body ?? ''), ['body', 'title', 'h1', 'input']);
  if (elements.get('body')[0] === undefined) return false;
  if (hasPasswordInput(elements.get('input'))) return false;
  if (hasPageNotice(obs, accountUid)) return false;
  const uid = String(accountUid);
  const title = decodeEntities(elements.get('title')[0]?.text ?? '');
  const heading = elements.get('h1').find((element) => !element.hidden && !element.chrome);
  return namesAccount(title, uid) && namesAccount(decodeEntities(heading?.text ?? ''), uid);
}

// 返回 urlConfirmed=false 表示不能凭页面结构确认身份，交给原三态分类器保持 uncertain。
// 平台与 UID 已由上层核实；本模块不重复解析。
export async function confirmHomepageIdentity(obs, { origin, uid }, fetchGet) {
  const id = String(uid);
  if (!hasProfileStructure(obs, id)) return NO_STRUCTURE;
  let res;
  try {
    res = await fetchGet(`${origin}/ajax/user/${encodeURIComponent(id)}?full=1`);
  } catch {
    return UNRESOLVED;
  }
  if (!res?.ok || res.status !== 200 || res.errorKind || res.wrongEndpoint) return UNRESOLVED;
  if (res.headers?.requiresLogin || res.headers?.cfMitigated === 'challenge') return UNRESOLVED;
  let body;
  try {
    body = typeof res.body === 'string' ? JSON.parse(res.body) : res.body;
  } catch {
    return UNRESOLVED;
  }
  const verdict = pixivUserVerdict({
    uid: id,
    status: res.status,
    error: body?.error,
    message: body?.message,
    userId: body?.body?.userId,
    body: body?.body,
    headers: res.headers,
  });
  return verdict.verdict === 'present' ? { urlConfirmed: true } : UNRESOLVED;
}
