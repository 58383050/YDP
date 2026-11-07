// 画师侧栏读模型：跨域只读组装，不写表（方案 §3.3）。
// 本批只提供身份域可读的部分：画师行、名称、账号、勾选与待确认状态。
import { hoverNames, searchArtists } from '../identity/names.js';

export function listArtistPanel(repo, { q = '' } = {}) {
  const rows = repo.listArtists().map((artist) => {
    const names = hoverNames(repo, artist.id);
    const accounts = repo.listAccounts(artist.id).map((account) => ({
      id: account.id,
      platform: account.platform,
      accountUid: account.account_uid,
      displayName: account.display_name,
      status: account.status,
    }));
    return {
      artistId: artist.id,
      name: repo.currentName(artist.id),
      status: artist.status,
      selected: repo.isSelected(artist.id),
      formerNames: names.formerNames,
      platformNames: names.platformNames,
      accounts,
      // 558：账号待确认状态随画师行显示，不落独立页面。
      pendingArchive: accounts.some((account) => account.status === 'pending_archive'),
    };
  });
  const needle = q.trim();
  // R17：匹配语义只有一份（names.js → repository.searchArtists 的单条 SQL）；
  // 侧栏只消费命中 id 集合，不再自行按名称字段过滤。
  let artists = rows;
  if (needle) {
    const hits = new Set(searchArtists(repo, needle).map((hit) => hit.artistId));
    artists = rows.filter((row) => hits.has(row.artistId));
  }
  return { artists, counts: { total: rows.length, shown: artists.length } };
}
