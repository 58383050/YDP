import { labelOf, notificationRank, zoneOf } from '../../server/notifications/zone-registry.js';
import { badgeState } from './similarity-badge.js';

const CODE = 'A01';
const UNKNOWN = Object.freeze({ status: 'unknown' });

function newest(rounds, order) {
  return rounds.reduce((latest, round) => latest && latest[order] > round[order] ? latest : round, null);
}

export function createSimilarityNotifications({ readRound, readCompleted, onBadge, onCard }) {
  const artists = new Map();
  let selection = [];
  let viewed = null;
  let generation = 0;
  let sequence = 0;

  function artistOf(artistId) {
    if (!artists.has(artistId)) {
      artists.set(artistId, {
        rounds: new Map(), pendingRounds: new Set(), shown: null, completedThrough: null, verified: false, check: 0,
      });
    }
    return artists.get(artistId);
  }

  function publishBadge() {
    onBadge(badgeState(selection.flatMap((artistId) => {
      const artist = artists.get(artistId);
      const rounds = [...(artist?.rounds.values() ?? [])];
      const active = rounds.filter(({ status }) => status !== 'completed');
      if (active.length) return active;
      if (!artist?.verified || artist.pendingRounds.size) return [UNKNOWN];
      return [newest(rounds, 'roundId') ?? UNKNOWN];
    })));
  }

  function publishCard(artistId, artist, round) {
    if (round.status === 'completed' && !round.observed) return;
    const announced = [...artist.rounds.values()].filter(({ observed }) => observed);
    const active = announced.filter(({ status }) => status !== 'completed');
    const shown = newest(active, 'roundId') ?? newest(announced, 'completedSeq');
    if (artist.shown === shown) return;
    artist.shown = shown;
    onCard({
      code: CODE, key: `${CODE}:${artistId}`, label: labelOf(CODE),
      zone: zoneOf(CODE), rank: notificationRank(CODE),
      state: shown.status, solved: shown.status === 'completed', target: null,
      reordered: shown.reordered, groups: shown.groups,
    });
  }

  function accept(artistId, artist, fact, revision, announce) {
    artist.pendingRounds.delete(fact.roundId);
    const previous = artist.rounds.get(fact.roundId);
    const completed = fact.status === 'completed';
    if (previous?.status === 'completed') {
      if (completed && !previous.observed && announce) {
        const observed = { ...previous, observed: true };
        artist.rounds.set(fact.roundId, observed);
        publishCard(artistId, artist, observed);
      }
      return;
    }
    if (!completed && previous?.revision > revision) return;
    const round = {
      roundId: fact.roundId,
      status: fact.status,
      completedSeq: fact.completedSeq,
      residual: fact.residual,
      reordered: fact.reordered === true,
      groups: fact.clusters.length,
      observed: !completed || previous?.observed || announce,
      revision,
    };
    artist.rounds.set(round.roundId, round);
    publishCard(artistId, artist, round);
    publishBadge();
  }

  async function read(artistId, artist, roundId, announce = false) {
    const startedIn = generation;
    const revision = ++sequence;
    let fact;
    try {
      fact = await readRound(artistId, roundId);
    } catch (error) {
      if (startedIn !== generation || roundId == null || error.status !== 404) return false;
      artist.pendingRounds.delete(roundId);
      return true;
    }
    if (startedIn !== generation) return false;
    if (fact === null && roundId == null) return true;
    if (fact.artistId !== artistId || (roundId != null && fact.roundId !== roundId)) return false;
    for (const active of fact.earlierActive ?? []) accept(artistId, artist, active, revision, false);
    accept(artistId, artist, fact, revision, announce);
    return true;
  }

  // 首次分页失败时，以已核实的启动历史为水位，避免重试时跳过断线期间的完成轮。
  async function recoverCompleted(artistId, artist) {
    const startedIn = generation;
    let after = artist.completedThrough;
    const historical = after === null ? newest([...artist.rounds.values()].filter(({ status, observed, completedSeq }) =>
      status === 'completed' && !observed && completedSeq != null), 'completedSeq') : null;
    for (;;) {
      let page;
      try {
        page = await readCompleted(artistId, after);
      } catch {
        if (historical && startedIn === generation && artist.completedThrough === null) {
          artist.completedThrough = historical.completedSeq;
        }
        return;
      }
      if (startedIn !== generation || artist.completedThrough !== after) return;
      artist.completedThrough = page.nextCompletedSeq;
      for (const fact of page.rounds) accept(artistId, artist, fact, ++sequence, true);
      if (page.rounds.length === 0) return;
      after = page.nextCompletedSeq;
    }
  }

  function activeRounds(artist) {
    const known = [...artist.rounds.values()].filter(({ status }) => status !== 'completed').map(({ roundId }) => roundId);
    return [...new Set([...known, ...artist.pendingRounds])];
  }

  async function verify(artistId, roundIds, catchUp) {
    const artist = artistOf(artistId);
    const startedIn = generation;
    const check = ++artist.check;
    artist.verified = false;
    for (const roundId of roundIds) artist.pendingRounds.add(roundId);
    publishBadge();
    const results = await Promise.all([
      read(artistId, artist),
      ...roundIds.map((id) => read(artistId, artist, id)),
    ]);
    if (startedIn !== generation || artist.check !== check) return;
    artist.verified = results.every(Boolean);
    publishBadge();
    if (catchUp || artist.completedThrough === null) await recoverCompleted(artistId, artist);
  }

  function scope() {
    return new Set(viewed == null ? selection : [...selection, viewed]);
  }

  function reconnect() {
    return Promise.all([...new Set([...artists.keys(), ...scope()])].map((artistId) =>
      verify(artistId, activeRounds(artistOf(artistId)), true)));
  }

  return {
    invalidateReads() {
      generation += 1;
    },
    onEvent(event) {
      if (event.kind === 'reconnect') return reconnect();
      const { artistId, roundId } = event;
      const artist = artistOf(artistId);
      return Promise.all([
        read(artistId, artist, roundId, true),
        artist.completedThrough === null && recoverCompleted(artistId, artist),
      ]);
    },
    refresh(selected, currentArtist, { reset = false } = {}) {
      const previousSelection = new Set(selection);
      const previousView = viewed;
      const knownActive = new Map();
      if (reset) {
        for (const [artistId, artist] of artists) {
          const ids = activeRounds(artist);
          if (ids.length) knownActive.set(artistId, ids);
        }
        generation += 1;
        artists.clear();
      }
      selection = selected;
      viewed = currentArtist;
      const requested = reset
        ? new Set([...scope(), ...knownActive.keys()])
        : new Set(selected.filter((id) => !previousSelection.has(id)));
      if (viewed != null && viewed !== previousView && !previousSelection.has(viewed)) requested.add(viewed);
      const reads = [...requested].map((id) => verify(id, knownActive.get(id) ?? activeRounds(artistOf(id)), false));
      publishBadge();
      return Promise.all(reads);
    },
  };
}
