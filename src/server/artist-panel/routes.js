// 画师侧栏只读端点（§5.1 GET /artist-panel?mode=&q=）：跨域只读组装的 HTTP 面。
// 路由只做解包与调用，不写判定（§3.2）；身份域 repo 与账号健康域仓储经组合根注入，
// 本文件不 import identity / account-health（依赖单向）。裁定三：只读本地记录，不出网。
import { stat } from 'node:fs/promises';
import { listArtistPanel } from './query.js';
import { createNameOrder } from './name-order.js';

async function folderModifiedAt(folderPath) {
  if (folderPath === null) return null;
  try {
    const info = await stat(folderPath);
    return info.isDirectory() ? info.mtimeMs : null;
  } catch (error) {
    if (['ENOENT', 'ENOTDIR', 'EACCES', 'EPERM'].includes(error.code)) return null;
    throw error;
  }
}

// repo = 身份域仓储；health = 账号健康域仓储（只读函数，经组合根注入，本文件不 import 它）；
// stream = 既有 SSE 广播原语（artist-panel/stream.js，经组合根注入，本文件不 import 它）。
// 144（B12 已登记移交）：读取面不再拼装主页 URL；platformBaseUrl 只供已存 cross_link 证据的主页核对
// （与 /api/identify 同一平台 origin），组合根接线归 B02 接缝。
export function createPanelRoutes({ repo, health, stream, societies, readPanel, readCrawl, readNewSite, otherSourceKeys, originOf, folderPaths, artistIdsForWork, platformBaseUrl = null }) {
  const nameOrder = createNameOrder();
  return [
    {
      method: 'GET',
      path: '/api/artist-panel',
      handler: async ({ query }) => {
        const q = (query.get('q') ?? '').trim();
        const localFolders = q ? null : folderPaths?.();
        const result = readPanel ? await readPanel({ q, folders: localFolders, platformBaseUrl }) : listArtistPanel(repo, {
          q,
          health,
          crawlOf: readCrawl?.(),
          newSiteOf: readNewSite?.(),
          otherSourceKeys,
          originOf,
          folders: localFolders,
          artistIdsForWork,
          platformBaseUrl,
          societies, // 474 plan(1) 混排读面（M4）：confirmed 社团条目随 payload 返回
        });
        const { folders = localFolders, ...panel } = result;
        if (q) return panel;
        const [ranks, times] = await Promise.all([
          nameOrder([...panel.artists, ...panel.societies]),
          folders && Promise.all(panel.artists.map(row => folderModifiedAt(folders.get(row.artistId) ?? null))),
        ]);
        return {
          ...panel,
          artists: panel.artists.map((row, index) => ({
            ...row, nameRank: ranks[index], ...(times && { folderModifiedAt: times[index] }),
          })),
          societies: panel.societies.map((row, index) => ({ ...row, nameRank: ranks[panel.artists.length + index] })),
        };
      },
    },
    // §5.1 GET /artist-panel/stream：SSE 只读端点（§5.2：载荷是「变了什么」，不推全量；
    // 前端收到后重取 GET /artist-panel）。raw = 响应由 stream.subscribe 自管（写 SSE 头并保持
    // 长连），不经 sendJson；首个消费面为本批前端来源按钮的变更消费（SR-M3-B13）。
    {
      method: 'GET',
      path: '/api/artist-panel/stream',
      raw: true,
      handler: ({ res }) => stream.subscribe(res),
    },
  ];
}
