// 135—142：S04 任务来源进度的展示用词（枚举键→用词、时间/比例格式化）。
// 服务端只产出状态键与数值；面向用户的固定用词只在本文件表示，组件不内联第二份。
// P 抓取成果 KPI 名称/单位属成果面，独立在 pixiv-kpi-labels.js（移走任一问题只失效其一）。
import { formatVerifiedAt } from './format.js';
import { SOURCE_STATE_UNKNOWN } from './labels.js';

// 135—142/262：来源进度字段（原版无可靠事实一律显示未知，不以 0／估算／游标差填充；
// key/uidStates.hasAnomaly 是结构键不是面向用户字段，不在此列）。
export function sourceDetailFields(fields, source) {
  const out = { ...fields };
  // 199/203：P 详情三项是条件字段（只有该来源真实提供时才出现）。
  if (Object.hasOwn(source, 'validDetail')) out.validDetail = '成功取得有效详情的作品数';
  if (Object.hasOwn(source, 'basicDetail')) out.basicDetail = '有效 PID 基本详情';
  if (Object.hasOwn(source, 'pageInfo')) out.pageInfo = '图片页信息完整';
  // 140：P 聚合状态对当前处理的影响只对 P 显示（Y/D 各自状态另行显示，不互推）。
  if (source.key === 'P' && Object.hasOwn(source, 'aggregateState')) out.impact = '对当前 P 处理的影响';
  return out;
}

export const SOURCE_FIELDS = Object.freeze({
  checked: '实际检查',
  retained: '筛选后保留',
  cursor: '当前游标',
  boundary: '本轮边界',
  candidates: '候选总数',
  processed: '已处理',
  percent: '候选进度',
  done: '完成数',
  aggregateState: '来源可用状态',
  reason: '可证实原因',
  evidence: '证据',
  checkedAt: '核对时间',
});
export const SOURCE_UID_STATES = '逐 UID 访问状态';

// 135/137：来源遍历三态（原 p_done 语义：只表示该来源本轮候选遍历，不是整个任务完成）。
const SOURCE_TRAVERSAL = Object.freeze({
  finished: '遍历结束',
  unfinished: '未结束',
  unknown: '当前未知',
});
// 139/140：P 聚合五态（列表接口 404 只写观察，不写注销）。
const SOURCE_AGGREGATE = Object.freeze({
  ok: '可用',
  pending: '待确认',
  all_404: '列表接口全 404',
  no_uid: '无 UID',
  unknown: '当前未知',
});
// 141：逐 UID 三态（active/dead/pending）。
const UID_STATE = Object.freeze({
  active: '可用',
  dead: '列表 404',
  pending: '待确认',
});
// 139：可证实原因的展示用词（原值仍是真实观测键）。
const SOURCE_REASON = Object.freeze({
  ok: '列表接口可用',
  http_404: '列表接口返回 404',
  http_403: '访问受限（403）',
  http_429: '限流（429）',
  http_401: '授权失效（401）',
  requires_login: '登录态失效',
  timeout: '请求超时',
  connection: '连接失败',
  read_failed: '响应读取失败',
  wrong_endpoint: '响应端点不符',
  no_credential: '缺少可用授权凭据',
});
const SOURCE_EVIDENCE = Object.freeze({ profile_all: 'Pixiv profile/all 列表接口' });
// 140：处置说明只写自动等待/恢复或经 F13 现有审核路径，不宣称必定执行、不猜注销。
const PIXIV_IMPACT = Object.freeze({
  ok: 'P 来源可正常处理',
  pending: '自动等待/恢复；持续失败时经 F13 现有通知审核路径处理',
  all_404: '列表接口 404 观察，不等于账号注销；如需处置经 F13 现有通知审核路径',
  no_uid: '未配置 Pixiv UID，当前无可处理的 P 来源',
  unknown: '当前未知',
});

// 135—142：来源字段的展示文本（枚举键→用词、时间格式化集中在本文件，组件不内联第二份）。
export function sourceFieldText(key, value) {
  if (key === 'done') return SOURCE_TRAVERSAL[value] ?? SOURCE_STATE_UNKNOWN;
  if (key === 'aggregateState') return SOURCE_AGGREGATE[value] ?? SOURCE_STATE_UNKNOWN;
  if (key === 'reason') return value == null ? SOURCE_STATE_UNKNOWN : (SOURCE_REASON[value] ?? value);
  if (key === 'evidence') return value == null ? SOURCE_STATE_UNKNOWN : (SOURCE_EVIDENCE[value] ?? value);
  if (key === 'checkedAt') return formatVerifiedAt(value) ?? SOURCE_STATE_UNKNOWN;
  if (key === 'percent') return Number.isInteger(value) ? `${value}%` : SOURCE_STATE_UNKNOWN;
  if (key === 'pageInfo') {
    if (!Number.isInteger(value?.complete) || value.complete < 0) return SOURCE_STATE_UNKNOWN;
    return Number.isInteger(value.total)
      ? `${value.complete}/${value.total}`
      : `已确认${value.complete}张／总数未知`;
  }
  if (value == null || value === '' || value === 'unknown') return SOURCE_STATE_UNKNOWN;
  return String(value);
}

export function uidStateText(list) {
  if (!Array.isArray(list) || list.length === 0) return SOURCE_STATE_UNKNOWN;
  return list.map((row) => `UID ${row.uid} · ${UID_STATE[row.state] ?? SOURCE_STATE_UNKNOWN}`).join(' · ');
}

export function pixivImpactText(state) {
  return PIXIV_IMPACT[state] ?? SOURCE_STATE_UNKNOWN;
}
