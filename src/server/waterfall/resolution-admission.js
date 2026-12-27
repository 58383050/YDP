import { matchesResolution } from './resolution-filter.js';
// Shared authority: waterfall/resolution-filter.js

export function admitCardsByVersionResolution(cards, filter) {
  return (filter?.enabled === false ? cards : cards.filter((card) =>
    (card.versions ?? []).some((version) => matchesResolution(filter, version.resolution))));
}
