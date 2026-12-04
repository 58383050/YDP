// B09 r11（seq 525 / G546）：点击定位请求的交付边界。
// 每次 B09 点击发布一次请求，已挂载的侧栏在下一个 Vue tick 收到；无订阅方（未挂载）即丢弃，
// 不保存待领意图——普通重开读不到旧点击。本文件是订阅登记表这份模块级可变状态的唯一持有者。
// @state-holder artistFocusListeners（写：ArtistPanel.created/beforeDestroy；读：requestArtistFocus）
import Vue from 'vue';

const listeners = new Set();

export function onArtistFocus(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function requestArtistFocus(request) {
  Vue.nextTick(() => {
    for (const listener of listeners) listener(request);
  });
}
