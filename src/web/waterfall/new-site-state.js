import Vue from 'vue';

// @state-holder state.view write=setNewSiteOnly,setNewSiteWatermark read=getNewSiteState,setNewSiteOnly,setNewSiteWatermark
const state = Vue.observable({ view: { active: false, watermark: null } });

export function getNewSiteState() {
  return state.view;
}

export function setNewSiteOnly(active) {
  state.view = { active: active === true, watermark: active === true ? state.view.watermark : null };
}

export function setNewSiteWatermark(watermark) {
  state.view = { active: state.view.active, watermark: Number.isFinite(watermark) ? watermark : null };
}
