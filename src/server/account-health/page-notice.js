// 页面级维护/不可用告示的唯一判定点：回答「用户可见文本是否在报这一页不可用」。
// 200 主页（P 站平台形态解析与已保存主页两条身份路径）与可信 404/410 共用本判定——
// 用户 2026-12-09 裁决：停用账号的定期探活中，页面只要出现维护/不可用提示一律判不确定。
// 文本模型（字符引用、标签词法、元素可见性、隐式 body）由 html-document.js 提供；本模块不判身份
//（账号标识由调用方核实后传入，只用来把「名字」从「告示」里排除）。
import { visibleText } from './html-document.js';

// 页面级失败/维护声明：错误、维护、拦截页在 200 下会明说。分两族：
// ① 本身只可能是错误页的文案（access denied、just a moment…、加载失败、维护短语），在可见
//    正文任何位置出现都算；
// ② `unavailable` 族：主语是当前文档（this page / the service / our site），或无主语的独立
//    告示（`Unavailable.`、`Temporarily unavailable.`、`Temporarily unavailable for maintenance`）。
// 用户 2026-12-09 裁决：停用账号的定期探活中，页面只要出现维护/不可用提示一律判不确定，
// 不再从这类提示里抠接稿例外——告示后接的是接稿名词、接口词还是并列项都不改变结论
//（审核 r18：`queued requests`、`API, mobile, and browser requests` 都判不确定），归属判定
//（服务名词、接口词、逗号子句）因此整体移除。无主语告示的时间副词可有可无（审核 r19：
// `Unavailable. Please try again later.` 与 `Temporarily unavailable.` 是同一个页面告示）。
// 账号本人作主语的句子（`I am currently unavailable for commissions`、`My commission page is
// temporarily unavailable`）不是页面级告示，仍是资料内容。脚本、样式、模板与隐藏元素的文本
// 已由词法排除；字符引用在判定前按渲染结果解码。
const FAILURE_NOTICE = new RegExp(
  '\\b(?:'
    + [
      'access\\s+denied',
      'just\\s+a\\s+moment',
      'checking\\s+your\\s+browser',
      'internal\\s+server\\s+error',
      'bad\\s+gateway',
      'under\\s+maintenance',
      'scheduled\\s+maintenance',
      'maintenance\\s+in\\s+progress',
      'could\\s+not\\s+be\\s+loaded',
      'failed\\s+to\\s+load',
      'cannot\\s+be\\s+loaded',
    ].join('|')
    + ')\\b',
  'i',
);

// `unavailable` 族的子句边界是句末标点、分号/冒号、竖线、破折号与换行——主语与状态之间
// 不得跨过它：`This page shows my work; requests are unavailable` 的 `unavailable` 属于后一
// 子句的 `requests`，不是 `This page` 的状态（审核 r11 反例）。逗号不是边界，故插入语仍在
// 同一子句内（`The page, due to maintenance, is unavailable`）。
const CLAUSE_BREAK = '.;:!?|\\-\u2013\u2014\\n(';
const CLAUSE_EDGE = `(?:^|[${CLAUSE_BREAK}])\\s*`;
const CLAUSE_GAP = `[^${CLAUSE_BREAK}]{0,32}?`;
const DOCUMENT_SUBJECT = '(?:service|site|website|page|server|profile|content|account)';

// 告示词尾（审核 r23 熔断后重设计）：`unavailable` 只要求独立成词——`\b` 排除
// `unavailablealice`、`unavailable_alice`（字母、数字与下划线是标识符延续）。连字符不再参与
// 词尾判定：`Unavailable-<a>Retry</a>` 渲染成连续的 `Unavailable-Retry`，
// `This page is unavailable-please try again later.` 渲染成 `unavailable-please`，都是紧凑排版
// 下的页面告示，与已要求拦截的 `Unavailable.<a>Retry</a>` 只差标点。r20—r22 三轮按名字形状猜
// 词尾（先排除全部连字符，再收窄到「连字符后紧跟标识符字符」）都在同一根因上留缺口。
// 唯一不算告示的是账号自己的名字（`unavailable-alice`）：名字由调用方给出已核实的账号标识，
// 本模块不在文本里猜名字形状；排除按出现位置生效，同页另有真告示时照旧命中。
const UNAVAILABLE = 'unavailable';
const UNAVAILABLE_WORD_END = '\\b';

// 账号名以告示词开头时，名字里告示词之后的那一段（`unavailable-alice` 的 `-alice`）。
function ownNameTail(accountUid) {
  const name = String(accountUid);
  if (name.length <= UNAVAILABLE.length) return '';
  if (name.slice(0, UNAVAILABLE.length).toLowerCase() !== UNAVAILABLE) return '';
  return name.slice(UNAVAILABLE.length);
}

const REGEXP_META = /[.*+?^${}()|[\]\\]/g;

// 词尾断言：默认只要求独立成词；账号名以告示词开头时，再排除紧跟其后的名字延续段。
function noticeWordEnd(accountUid) {
  const tail = ownNameTail(accountUid);
  if (tail === '') return UNAVAILABLE_WORD_END;
  return `${UNAVAILABLE_WORD_END}(?!${tail.replace(REGEXP_META, '\\$&')})`;
}

// 两族共用同一个词尾断言，只把词尾作为参数传入——「告示词怎么算结尾」只写一次。词尾依赖已
// 核实的账号名，故按调用构造（每次探活一次），不在模块级缓存可变状态。

// 当前文档作主语：限定词与名词必须相邻（`my commission page` 不算）；主语与状态之间只容同一
// 子句内的跨度（不跨子句边界，上限 32 字符）。
function documentUnavailable(wordEnd) {
  return new RegExp(
    CLAUSE_EDGE
      + `(?:(?:the|this|our|its)\\s+)?${DOCUMENT_SUBJECT}\\b${CLAUSE_GAP}`
      + `(?:(?:is|was)\\s+)?(?:temporarily\\s+|currently\\s+)?${UNAVAILABLE}${wordEnd}`,
    'i',
  );
}

// 无主语告示：子句起点直接是 `unavailable`（时间副词可有可无）。补语不参与判定——见上，
// 接稿措辞不是例外。账号本人作主语时（`I am currently unavailable`）子句起点不是状态词，
// 不在此族。
function subjectlessUnavailable(wordEnd) {
  return new RegExp(
    `${CLAUSE_EDGE}(?:(?:temporarily|currently)\\s+)?${UNAVAILABLE}${wordEnd}`,
    'i',
  );
}

// 当前文档自报不可用：主语是当前文档，或无主语的独立告示。两族都只回答「这一页是不是在报
// 不可用」，不区分告示说的是站点接口还是账号主人的接稿状态。
function pageUnavailable(text, accountUid) {
  const wordEnd = noticeWordEnd(accountUid);
  return documentUnavailable(wordEnd).test(text) || subjectlessUnavailable(wordEnd).test(text);
}

// 用户可见文本：文档标题与正文。正文按 HTML 的隐式 body 规则取值（审核 r20 缺口 1）：
// 省略 `<body>` 标签时其后的内容仍是正文；不可见元素、脚本、样式、noscript、模板与注释的文本
// 由 html-document 的词法排除。
// G-CAND-155/163/165：页面级维护/不可用告示的唯一判定入口。停用账号的定期探活中，只要用户
// 可见文本出现告示，无论响应是 200 还是可信 404/410、无论身份来自平台主页形态还是已保存主页，
// 都判不确定（用户 2026-12-09 裁决）。返回 false 只表示「没有读到告示」，不表示页面正常。
// `accountUid` 是调用方已核实的账号标识：只有账号自己的名字里出现的告示词不算告示。
export function hasPageNotice(obs, accountUid) {
  const text = visibleText(String(obs?.body ?? ''));
  return FAILURE_NOTICE.test(text) || pageUnavailable(text, accountUid);
}
