import { setImmediate as nextTurn, setTimeout as delay } from 'node:timers/promises';

// @state-holder One maintenance queue shared by the live server.
export function trackForeground(listener) {
  // Admit one maintenance slice at a time. Otherwise scans, backup and index
  // warmup all resume on the same timer tick during a continuous interaction.
  let turn = Promise.resolve();
  async function admit() {
    await nextTurn();
    // Recheck between frames. Bound the pause even if requests never stop.
    const deadline = performance.now() + 64;
    while (listener.busy()) {
      if (performance.now() >= deadline) break;
      await delay(8);
    }
  }

  return function yieldBackground() {
    turn = turn.then(admit);
    return turn;
  };
}
