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
  const request = field === 'columns' ? options => fetch('/api/ui-prefs/waterfall_columns', options) : requests[field];
  return valueOf(await request({
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ value }),
  }));
}

// 每个键最多一个在途写入。滑块拖动只排队最终值，抽屉关闭不取消已经发起的编辑。
export function createDisplayEdits(write = writeDisplayPref) {
  const busy = new Set();
  const edits = {
    values: {},
    save(field, value) {
      edits.values = { ...edits.values, [field]: value };
      if (busy.has(field)) return;
      busy.add(field);
      return drain(field);
    },
    // 仅在对应读面采纳最新 GET 后释放预览，避免写入到重读之间闪回旧值。
    acknowledge(fields) {
      const next = { ...edits.values };
      for (const field of fields) if (!busy.has(field)) delete next[field];
      edits.values = next;
    },
  };
  async function drain(field) {
    for (;;) {
      const value = edits.values[field];
      try {
        await write(field, value);
      } catch (error) {
        if (value !== edits.values[field]) continue;
        busy.delete(field);
        edits.acknowledge([field]);
        throw error;
      }
      if (value === edits.values[field]) {
        busy.delete(field);
        return;
      }
    }
  }
  return edits;
}
