// B09 第三段 seq 525（G-CAND-546）：「查看画师」三态的展示决策。纯函数。
// 三态语义的唯一权威是下面的 ACTIONS 表：每个状态只声明一次「文案＋落点」。
// 服务端 view.js 只判身份状态（registered/unregistered/disputed），本文件不二次判身份，
// 也不产出第四种（禁用）输出：三态都有落点，页面不为「不可点」留分支。
import { VIEW_ARTIST_HINTS, VIEW_ARTIST_LABELS } from './misc-search-labels.js';

const ACTIONS = Object.freeze({
  registered: Object.freeze({
    label: VIEW_ARTIST_LABELS.registered,
    // 服务端只给内部稳定画师 ID：按该 ID 打开既有画师侧栏并标记为「单独查看」，
    // 不按画师名另做一次名称匹配（重名不是身份依据，G-CAND-546 原文）。
    target: (viewArtist) => ({
      kind: 'artist-panel',
      artistId: viewArtist.artistId,
      term: qualifiedUid(viewArtist),
    }),
  }),
  unregistered: Object.freeze({
    label: VIEW_ARTIST_LABELS.unregistered,
    hint: VIEW_ARTIST_HINTS.unregistered,
    // 尚未入库：只把人带到既有「一次处理一位画师」侧栏检索，预填可信来源 UID；
    // 算法命中没有平台 UID，只能以画师名作检索提示，不伪造身份。
    // 最终确认与添加仍走既有身份流程——其落库入口依赖 @B03 seq 505，本页不新建第二套注册
    // （identity/binding.js#registerArtist() 零生产调用方）。
    target: (viewArtist) => ({ kind: 'artist-search', term: qualifiedUid(viewArtist) || viewArtist.artist.name }),
  }),
  disputed: Object.freeze({
    label: VIEW_ARTIST_LABELS.disputed,
    // 存疑只展开本组已有证据，不提供任何身份确认落点。
    target: (viewArtist) => ({ kind: 'evidence', candidates: viewArtist.candidates ?? [] }),
  }),
});

// 既有侧栏的稳定身份检索形态＝平台字母 + 冒号 + 账号 UID（panel-model.js#uidMatchIds）；
// 裸 UID 会跨平台命中同号账号，不能作为定位依据。没有平台身份时才退回画师名提示。
function qualifiedUid(viewArtist) {
  const platform = viewArtist?.platform;
  const accountUid = viewArtist?.accountUid;
  if (typeof platform !== 'string' || platform === '') return '';
  if (accountUid === null || accountUid === undefined || accountUid === '') return '';
  return `${platform}:${accountUid}`;
}

export function viewArtistAction(viewArtist) {
  const state = viewArtist?.state ?? null;
  const spec = ACTIONS[state];
  if (spec === undefined) return undefined;
  const action = { state, label: spec.label, target: spec.target(viewArtist) };
  if (spec.hint !== undefined) action.hint = spec.hint;
  return action;
}
