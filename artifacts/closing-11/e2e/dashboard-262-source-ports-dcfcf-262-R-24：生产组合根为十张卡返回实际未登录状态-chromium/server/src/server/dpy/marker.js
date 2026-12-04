// B05 M5 DPY 纯函数（GM-013/123/185）：目标键、锚点边界定位、已看判定、决定序门槛与全账号成功。

export function targetKey({ artistId, platform }) {
  return `${artistId}|${platform}`;
}

export function boundaryOf({ anchorPostedAt, pages }) {
  const eligible = pages
    .filter((page) => page.postedAt != null && anchorPostedAt != null && page.postedAt <= anchorPostedAt)
    .sort((a, b) => b.postedAt - a.postedAt);
  return eligible[0] ?? null;
}

export function seenStateOf({ postedAt, boundaryPostedAt }) {
  if (postedAt == null || boundaryPostedAt == null) return 'not-seen';
  return postedAt <= boundaryPostedAt ? 'seen' : 'not-seen';
}

export function shouldApplyComputation({ applyingSeq, latestSeq }) {
  return applyingSeq >= (latestSeq ?? 0);
}

export function allAccountsSucceeded(accountResults) {
  return accountResults.length > 0 && accountResults.every((result) => result.ok === true);
}
