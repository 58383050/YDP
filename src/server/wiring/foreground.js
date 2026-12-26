import { setImmediate as nextTurn, setTimeout as delay } from 'node:timers/promises';

// @state-holder Track real HTTP lifetimes, excluding the permanent SSE channel.
// A long download must still allow bounded progress on maintenance.
export function trackForeground(server) {
  let active = 0;
  let quietAfter = 0;
  server.on('request', (req, res) => {
    const path = req.url.split('?')[0];
    if (!/^\/api\/(?:artist-panel$|artists\/[^/]+\/selection$|(?:waterfall|cover|preview|similarity)(?:\/|$))/.test(path)) return;
    active++;
    res.once('close', () => {
      active--;
      // Leave a paint interval for follow-up image requests after the view response.
      quietAfter = performance.now() + 16;
    });
  });

  // Admit one maintenance slice at a time. Otherwise scans, backup and index
  // warmup all resume on the same timer tick during a continuous interaction.
  let turn = Promise.resolve();
  async function admit() {
    await nextTurn();
    // Recheck between frames. Bound the pause even if requests never stop.
    const deadline = performance.now() + 64;
    while (active || performance.now() < quietAfter) {
      if (performance.now() >= deadline) break;
      await delay(8);
    }
  }

  return function yieldBackground() {
    turn = turn.then(admit);
    return turn;
  };
}
