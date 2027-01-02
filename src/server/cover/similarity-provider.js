// @state-holder similarity-cover-generator — bound once when cover routes are assembled.
export function createCoverConnection() {
  let generator;
  async function coverOf(page) {
    if (!generator) return { coverState: 'pending' };
    const result = await generator.getCover({ ...page, tier: page?.tier ?? 'background' });
    if (result.ok) return { coverState: 'available', cover: result.bytes };
    return { coverState: result.retryable === false || result.exhausted ? 'unavailable' : 'pending' };
  }
  return {
    connect(port) { generator = port; },
    queueStats: () => generator.queueStats(),
    provider: {
      isConnected: () => generator != null,
      coverOf,
      factsOf(pair, pages = new Map()) {
        // The caller owns one batch. Never reuse a page across a yield or a later batch.
        function read(workId, pageKey) {
          const key = workId + '#' + (pageKey ?? '');
          if (!pages.has(key)) pages.set(key, coverOf({ workId, pageKey }));
          return pages.get(key);
        }
        return Promise.all([
          read(pair.workId, pair.pageKey),
          read(pair.peerWorkId, pair.peerPageKey),
        ]);
      },
    },
  };
}
