// B06 M1 整改 J-2（R4-2 共灭划界）：排序（来源秩、页号秩、比较器）。
// 排序键字段（发布日期／来源 ID）由 WF/ORDER 从 display-source.js 的输出装配；本文件只回答
// 「两份键怎么比」，不选展示来源、不自带日期事实。移走排序问题，三个比较输出同时失效。
// 口径回规则原件（GM-199/200/018/019，02 GM_F05.json），不是冻结原件行为——冻结原件
// L8071—8074 仅按抓取顺序 append、无 imageList.sort()，本排序是新增构造，不声称原件已有。
// 漏抓/补录不置顶（seq 659/674，GM-323/GM-133）：比较器无任何置顶分支，职责与 DPY 标记点分离。

import { pageIndexOf } from '../platform/page-key.js';

// 并列打破（GM-199/200）的来源秩：序表秩由 009 image 维落盘序列给出，未知来源排最后。
export function sourceRankFor(order) {
  const rank = new Map(order.map((source, index) => [source, index]));
  return (source) => (rank.has(source) ? rank.get(source) : Number.MAX_SAFE_INTEGER);
}

// 页号秩（seq 647 前半）：同 PID 多页 p0→pN 连续；单页卡（page_key=NULL）排在该作品页卡之后。
// 簇优先于 p0/p1（seq 647/676 后半）的落点＝M5 SIM/CLUS:clusterPriority，随其里程碑交付。
export function pageRank(pageKey) {
  return pageIndexOf(pageKey) ?? Number.MAX_SAFE_INTEGER;
}

// 全局比较（seq 667 唯一权威；输入为 WF/ORDER 由 display-source 事实装配的键）：
// 发布时间旧→新 → 同时间展示来源 P>Y>D → 平台作品 ID 稳定 → 同作品页号 p0→pN。
// 返回规范符号 -1/0/1（不回原始差值，避免大数值差造成的语义噪音）。
const sign = (n) => (n < 0 ? -1 : n > 0 ? 1 : 0);

export function compareWorks(a, b) {
  if (a.postedAt !== b.postedAt) {
    // GM-020：获取日期失败属技术异常，不给伪位置——确定性排尾，不冒充「同时间」，
    // 也不用 created_at／发现／入库日期替代（GM-018）。
    if (a.postedAt == null) return 1;
    if (b.postedAt == null) return -1;
    return sign(a.postedAt - b.postedAt);
  }
  if (a.sourceRank !== b.sourceRank) return sign(a.sourceRank - b.sourceRank);
  // 作品并列打破（seq 666，GM-199）：展示来源的平台作品 ID 序，不是本地自增 work.id
  //（F2 一审探针：同时间下先入库的 pid 900 必须排在 pid 100 之后）。三平台适配器输出侧
  // 契约均为数字串（String(id)），按数值比较＝平台内旧→新（非字典序）；两侧均 null
  //（展示来源缺失，同属来源秩末组）时视为相等，落页号秩。
  const av = Number(a.sourcePid);
  const bv = Number(b.sourcePid);
  if (av !== bv) return sign(av - bv);
  return sign(pageRank(a.pageKey) - pageRank(b.pageKey));
}
