// @state-holder similarity-cover-generator — bound once when cover routes are assembled.
export function createCoverConnection() {
  let generator;
  async function coverOf(page) {
    if (!generator) return { coverState: 'pending' };
    const result = await generator.getCover({ ...page, tier: 'background' });
    if (result.ok) return { coverState: 'available', cover: result.bytes };
    return { coverState: result.retryable === false ? 'unavailable' : 'pending' };
  }
  return {
    connect(port) { generator = port; },
    queueStats: () => generator.queueStats(),
    provider: {
      isConnected: () => generator != null,
      coverOf,
      factsOf(pair) {
        return Promise.all([
          coverOf({ workId: pair.workId, pageKey: pair.pageKey }),
          coverOf({ workId: pair.peerWorkId, pageKey: pair.peerPageKey }),
        ]);
      },
    },
  };
}
