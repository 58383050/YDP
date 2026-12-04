// B09 第三段 seq 525：把「查看画师」的落点交给既有画师侧栏。
// 只写 shell/store.js 既有会话态（面板开、模式、单独查看的画师），不新建路由、不新建画师页。
import { setPanelMode, setPanelOpen, setPanelSearch, setViewingArtist } from '../shell/store.js';
import { requestArtistFocus } from './artist-focus.js';

export function openArtistTarget(target) {
  // 侧栏若停在异常筛选，先回检索模式，否则该画师会被异常集合过滤掉、看不见。
  setPanelMode('search');
  const term = target.term ?? '';
  // 检索词与查看对象都由本次落点唯一决定：旧词必须先换掉，否则目标会被既有筛选排除。
  setPanelSearch(term);
  setPanelOpen(true);
  const artistId = target.kind === 'artist-panel' ? target.artistId : null;
  setViewingArtist(artistId);
  // 交付由本次点击请求决定：面板已挂载则下一 tick 直接送达；未挂载则随本次打开后的挂载送达。
  requestArtistFocus({ artistId, term });
  return Promise.resolve(true);
}
