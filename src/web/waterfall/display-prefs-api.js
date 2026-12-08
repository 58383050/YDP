const requests = Object.freeze({
  layoutMode: (options) => fetch('/api/ui-prefs/waterfall_masonry_layout', options),
  justifiedBaseWidth: (options) => fetch('/api/ui-prefs/waterfall_justified_base_width', options),
  thumbSample: (options) => fetch('/api/ui-prefs/waterfall_thumb_sample', options),
  showResolution: (options) => fetch('/api/ui-prefs/waterfall_show_reso', options),
  fullImagePreload: (options) => fetch('/api/ui-prefs/waterfall_full_img_preload', options),
  preloadCount: (options) => fetch('/api/ui-prefs/waterfall_preload_num', options),
});

async function valueOf(response) {
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return (await response.json()).value;
}

export async function readDisplayPrefs() {
  const entries = await Promise.all(Object.entries(requests).map(async ([field, request]) =>
    [field, await valueOf(await request())]));
  return Object.fromEntries(entries);
}

export async function writeDisplayPref(field, value) {
  return valueOf(await requests[field]({
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ value }),
  }));
}
