// 1066/P：正式下载原图的取件头。P 原图与预览面共用同一组装规则（platform/image-headers.js）。
// 组合根经 wiring/download-domain.js 注入 clients；传输层不写死站点头。
import { imageRequestHeaders } from '../platform/image-headers.js';
import { downloadSourceOf } from './source-of.js';

export function downloadHeadersOf({ clients }) {
  return (task) => {
    const source = downloadSourceOf(task.url);
    return imageRequestHeaders({ platform: source == null ? null : source.toUpperCase(), clients });
  };
}
