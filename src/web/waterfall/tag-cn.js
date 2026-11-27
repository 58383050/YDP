// B05 M4 标签中文映射唯一前端实现（方案 §2／§4.1；seq 41/51/1040，B05-R3）：
// 启动时取一次只读表（GET /api/waterfall/tag-cn），模块内缓存；translate(tag) 是无副作用查表，
// 未映射/取表失败一律返回 null（调用方只显原文——不伪造译名、不重试、不改写元数据）。
// 表整体替换（Vue 2 observable 的键级替换），消费方无需持有副本。

import Vue from 'vue';

// @state-holder state.map write=ensureTags read=translate
const state = Vue.observable({ map: {} });

export function translate(tag) {
  return state.map[tag] ?? null;
}

// 预热（唯一起点＝web/main.js 启动）：成功整体换表；失败静默保持空表（只显原文）。
export async function ensureTags() {
  try {
    const res = await fetch('/api/waterfall/tag-cn');
    if (!res.ok) return;
    const map = await res.json();
    state.map = map;
  } catch {
    /* 失败保持空表：预览/详情只显原文（不重试、不弹错） */
  }
}
