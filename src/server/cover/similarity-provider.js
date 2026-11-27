// @state-holder similarity-cover-generator — bound once when cover routes are assembled.
export function createCoverConnection() {
  let generator;
  async function coverOf(page) {
    const result = await generator.getCover(page);
    if (result.ok) return { coverState: 'available', cover: result.bytes };
    return { coverState: result.retryable === false ? 'unavailable' : 'pending' };
  }
  return {
    connect(port) { generator = port; },
    provider: {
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
