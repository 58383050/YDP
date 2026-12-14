import { localReadOptions } from '../shell/local-read.js';
// 开放人工待办的唯一网络入口：异常筛选左侧读面与右侧提示批次的完成判定共用同一读面，
// 不各写一份请求与形状校验。非 ok、异常、响应体形状不合法都抛错——调用方据此进入读取失败态，
// 不把「没读到」当成「已清零」。
export function readOpenItems() {
  return fetch('/api/review/items?status=open', localReadOptions())
    .then((res) => (res.ok ? res.json() : Promise.reject(new Error('open_items_read_failed'))))
    .then((data) => {
      if (!Array.isArray(data?.items)) throw new Error('open_items_shape');
      return data.items;
    });
}
