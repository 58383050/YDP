import Vue from 'vue';

// @state-holder state.view write=setNewSiteOnly,setNewSiteWatermark,markNewSiteAcked read=getNewSiteState,setNewSiteOnly,setNewSiteWatermark,markNewSiteAcked
const state = Vue.observable({
  view: {
    active: false,
    watermark: null,
    returnPage: null,
    sources: [],
    artistId: null,
    ackedByArtist: {},
  },
});

export function getNewSiteState() {
  return state.view;
}

export function setNewSiteOnly(active, { returnPage = null, sources = [], artistId = null } = {}) {
  if (active === true) {
    state.view = {
      ...state.view,
      active: true,
      returnPage: Number.isInteger(returnPage) && returnPage > 1 ? returnPage : null,
      sources: Array.isArray(sources) ? [...sources] : [],
      artistId: Number.isInteger(artistId) && artistId > 0 ? artistId : null,
    };
    return;
  }
  state.view = {
    ...state.view,
    active: false,
    watermark: null,
    returnPage: null,
    sources: [],
    artistId: null,
  };
}

export function setNewSiteWatermark(watermark) {
  state.view = {
    ...state.view,
    watermark: Number.isFinite(watermark) ? watermark : null,
  };
}

export function markNewSiteAcked(artistIds, upToReleasedAt) {
  if (!Number.isFinite(upToReleasedAt)) return;
  const ts = Math.trunc(upToReleasedAt);
  const next = { ...state.view.ackedByArtist };
  for (const id of artistIds ?? []) {
    if (!Number.isInteger(id) || id <= 0) continue;
    next[id] = Math.max(next[id] ?? 0, ts);
  }
  state.view = { ...state.view, ackedByArtist: next };
}
