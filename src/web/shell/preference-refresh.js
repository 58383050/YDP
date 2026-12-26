// seq 84（G-CAND-90）：偏好设置包各项在界面上的名称，以及应用后需要重读哪个消费面。
// 两件事都以偏好项键为索引，只在这里登记一次；哪些项可迁移由服务端偏好包判定。
const ITEMS = Object.freeze({
  waterfall_theme: { label: '主题', effect: 'theme' },
  waterfall_hotkeys: { label: '快捷键', effect: 'hotkeys' },
  waterfall_columns: { label: '瀑布流列数', effect: 'columns' },
  waterfall_masonry_layout: { label: '瀑布流布局', effect: 'displayPrefs' },
  waterfall_justified_base_width: { label: '横向排版基准宽度', effect: 'displayPrefs' },
  waterfall_thumb_sample: { label: '样本图', effect: 'displayPrefs' },
  waterfall_show_reso: { label: '显示图片尺寸', effect: 'displayPrefs' },
  waterfall_full_img_preload: { label: '详情页预加载', effect: 'displayPrefs' },
  waterfall_preload_num: { label: '预加载张数', effect: 'displayPrefs' },
  misc_search_root: { label: '杂图反查目录', effect: 'displayPrefs' },
  waterfall_resolution_filter: { label: '宽高筛选', effect: 'resolutionFilter' },
  hd_preview_cache_max_bytes: { label: '高清临时预览缓存上限', effect: 'hdCache' },
  import_select_only_new_artist: { label: '导入时仅勾选新画师', effect: 'importSelection' },
  waterfall_blacklist: { label: '标签黑名单', effect: 'blacklist' },
  waterfall_strict: { label: '严格／宽松筛选', effect: 'strict' },
  sourcePriorities: { label: '来源优先级', effect: 'sourcePriorities' },
});

// 包内不支持项可以是任意键名，没有名称的原样显示。
export function preferenceLabel(item) {
  return ITEMS[item]?.label ?? item;
}

// applied＝服务端回报的已写入项；effects＝按消费面名提供的重读函数，每个至多调用一次。
export async function refreshAppliedPreferences(applied, effects) {
  const names = new Set(applied.map((item) => ITEMS[item].effect));
  await Promise.all([...names].map((name) => effects[name]()));
}
