// 219（SC03=A）：P 抓取成果主展示层名称/单位（Locked 用词，不在组件内联）。
// 职责＝成果面 KPI 词汇；任务来源进度的字段用词在 source-labels.js（移走任一问题只失效其一）。
export const PIXIV_KPI_LABELS = Object.freeze({
  newPidTotal: { label: '新增PID合计', unit: '个' },
  newImages: { label: '新收录图片', unit: '张' },
  completeWorks: { label: '完整新增PID', unit: '个' },
  partialWorks: { label: '部分新增PID', unit: '个' },
});
