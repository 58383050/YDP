import { firstPartySources } from './firstparty.js';

const first = Object.freeze(['P', 'Y', 'D', ...firstPartySources]);
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function artistSites(sources) {
  const extra = [...new Set(sources)].filter(source => !first.includes(source))
    .sort((left, right) => left.toUpperCase().localeCompare(right.toUpperCase()) || left.localeCompare(right));
  return [...first, ...extra];
}

export function bindingSources(sources) {
  const platforms = artistSites(sources);
  const used = new Set();
  const lettersOf = key => key.toUpperCase().replace(/[^A-Z]/g, '') || 'X';
  return platforms.map((platform, rank) => {
    const letters = lettersOf(platform);
    const initial = letters[0];
    const clash = platforms.some(key => key !== platform && lettersOf(key)[0] === initial);
    let badge = initial;
    if (used.has(initial) || (platform.length > 1 && clash)) {
      for (const prefix of initial + alphabet) {
        const suffix = [...letters.slice(1) + alphabet].find(char => !used.has(prefix + char));
        if (suffix) {
          badge = prefix + suffix;
          break;
        }
      }
    }
    used.add(badge);
    return { platform, badge, rank };
  });
}
