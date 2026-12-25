<template>
  <v-navigation-drawer
    :value="true"
    width="400"
    app
    temporary
    right
    :stateless="extensionOpen"
    class="nav_drawer settings_drawer"
    :style="cssVars"
    data-testid="settings-drawer"
    role="dialog"
    aria-modal="true"
    aria-labelledby="settings-title"
    @input="onDrawerInput"
  >
    <div ref="content" class="settings__content">
      <div class="settings__head">
        <span id="settings-title" class="settings__title">设置</span>
        <button type="button" class="yd-action settings__btn" data-testid="logs-toggle" @click="openLogs">日志</button>
        <button type="button" class="yd-action settings__btn" data-testid="settings-close" @click="$emit('close')">关闭</button>
      </div>

      <div class="settings__section" aria-label="瀑布流显示偏好">
        <div class="settings__label">卡片形式与大小</div>
        <div class="settings__row" data-testid="waterfall_masonry_layout">
          <div class="settings__name">
            <div id="settings-layout-label">瀑布流布局</div>
            <small>{{ layoutOptions.map(option => option.text).join(' / ') }}</small>
          </div>
          <v-select :value="displayDraft && displayDraft.layoutMode" :items="layoutOptions" class="settings__select"
            :disabled="!displayDraft" @input="editDisplay('layoutMode', $event)"
            aria-labelledby="settings-layout-label" :append-icon="chevronDownIcon" outlined rounded dense hide-details />
        </div>
        <button v-if="!displayDraft && displayMessage" class="yd-action settings__btn" @click="loadDisplayPrefs">重新读取显示偏好</button>
        <template v-if="displayDraft">
        <div v-if="displayDraft.layoutMode === 'justified'" class="settings__row">
          <span class="settings__name">卡片大小<small>基准宽度 {{ displayDraft.justifiedBaseWidth }} px</small></span>
          <v-slider v-model="displayDraft.justifiedBaseWidth" @input="editDisplay('justifiedBaseWidth', $event)" v-bind="justifiedWidthRange" step="1"
            thumb-label hide-details class="settings__width-slider" aria-label="横向排版基准宽度"
            data-testid="waterfall_justified_base_width" />
        </div>
        <div data-testid="waterfall_thumb_sample">
          <v-switch v-model="displayDraft.thumbSample" @change="editDisplay('thumbSample', $event)" class="settings__switch" inset dense hide-details>
            <template #label><span>缩略图使用样本大图<small>列表缩略图改用样本图链接（sample_url）</small></span></template>
          </v-switch>
        </div>
        <div data-testid="waterfall_show_reso">
          <v-switch v-model="displayDraft.showResolution" @change="editDisplay('showResolution', $event)" class="settings__switch" inset dense hide-details>
            <template #label><span>显示图片尺寸<small>在封面下角显示分辨率</small></span></template>
          </v-switch>
        </div>
        <div data-testid="waterfall_full_img_preload">
          <v-switch v-model="displayDraft.fullImagePreload" @change="editDisplay('fullImagePreload', $event)" class="settings__switch" inset dense hide-details>
            <template #label><span>详情页预加载<small>提前读取后续预览图</small></span></template>
          </v-switch>
        </div>
        <label v-if="displayDraft.fullImagePreload" class="settings__row">
          <span class="settings__name">预加载张数</span>
          <input :value="displayDraft.preloadCount" @input="editCount" @change="$event.target.value = displayDraft.preloadCount" v-bind="preloadCountRange"
            class="settings__input preload_num" type="number" step="1" data-testid="waterfall_preload_num" />
        </label>
        </template>
      </div>
      <p v-if="displayMessage" data-testid="display-prefs-message" role="status">{{ displayMessage }}</p>

      <div v-if="!displayDraft || displayDraft.layoutMode === 'masonry'" class="settings__section">
        <div class="settings__row" data-testid="settings-columns">
          <div class="settings__name">
            <div id="settings-columns-label">瀑布流列数</div>
            <small>列数越少，卡片越大</small>
          </div>
          <v-select :value="columnsDraft" :items="columnOptions" item-text="label" class="settings__select"
            aria-labelledby="settings-columns-label" :append-icon="chevronDownIcon" outlined rounded dense hide-details
            @input="editDisplay('columns', $event)" />
        </div>
        <div v-if="columnsMessage" class="settings__actions">
          <span class="settings__message" data-testid="columns-message" role="alert">
            {{ columnsMessage }}
          </span>
        </div>
      </div>

      <ResolutionFilterEditor class="settings__section" />
      <BlacklistEditor ref="blacklist" class="settings__section" />
      <ImportSelectionSetting ref="importSelection" class="settings__section" />
      <div class="settings__section">
        <div class="settings__label">高清临时预览缓存上限（MiB，按容量自动淘汰）</div>
        <label class="settings__row">
          <span class="settings__name">最大容量（MiB）</span>
          <input
            v-model="hdCacheMibDraft"
            class="settings__input"
            type="number"
            min="1"
            step="1"
            data-testid="hd-cache-max-mib"
          />
        </label>
        <div class="settings__actions">
          <button type="button" class="yd-action settings__btn" data-testid="hd-cache-save" @click="saveHdCacheLimit">保存容量上限</button>
          <span v-if="hdCacheMessage !== ''" class="settings__message" data-testid="hd-cache-message" role="alert">
            {{ hdCacheMessage }}
          </span>
        </div>
      </div>

      <div class="settings__section">
        <div class="settings__label">快捷键</div>
        <small>点击键位后直接按键，Tab 切换到下一项。保存时检查冲突。</small>
        <label v-for="row in rows" :key="row.action" class="settings__row">
          <span class="settings__name">{{ row.label }}</span>
          <input
            class="settings__input settings__binding"
            :data-testid="'binding-' + row.action"
            :value="draft[row.action]"
            readonly
            @keydown="recordKey(row.action, $event)"
          />
        </label>
        <div class="settings__actions">
          <button type="button" class="yd-action settings__btn" data-testid="settings-save" @click="save">保存键位</button>
          <span v-if="message !== ''" class="settings__message" data-testid="settings-message" role="alert">{{ message }}</span>
        </div>
      </div>
      <PreferencePackagePanel :reread="{
        blacklist: reloadBlacklist, hotkeys: reloadHotkeys, columns: loadColumns, displayPrefs: loadDisplayPrefs, hdCache: loadHdCacheLimit, importSelection: reloadImportSelection,
      }" />
      <div class="settings__section" role="group" aria-label="扩展设置">
        <div class="settings__label">扩展设置</div>
        <div class="settings__extension-actions">
          <button v-for="item in otherExtensionTabs" :key="item.id" type="button" class="yd-action settings__btn"
            @click="$emit('open-extension', item.id)">{{ item.label }}</button>
          <button type="button" class="yd-action settings__btn" data-testid="data-management-toggle"
            @click="$emit('open-extension', 'data')">数据管理</button>
        </div>
      </div>
    </div>
  </v-navigation-drawer>
</template>

<script>
import tokens from './tokens.json';
import { chevronDownIcon } from '../material-icons.js';
import { VNavigationDrawer, VSelect, VSlider, VSwitch } from 'vuetify/lib/components';
import { getBindings, loadBindings, saveBindings, tokenOf } from './hotkeys.js';
import { normalizeToken } from '../../shared/hotkey-bindings.js';
import { bumpColumnsRevision, bumpDisplayPrefsRevision, setLogsOpen } from './store.js';
import PreferencePackagePanel from './PreferencePackagePanel.vue';
import ResolutionFilterEditor from './ResolutionFilterEditor.vue';
import BlacklistEditor from '../waterfall/BlacklistEditor.vue';
import ImportSelectionSetting from './ImportSelectionSetting.vue';
import { EXTENSION_TABS } from './settings-extension/ExtensionOverlay.vue';
import { COLUMN_VALUES, JUSTIFIED_WIDTH_RANGE, PRELOAD_COUNT_RANGE } from '../../shared/display-prefs.js';
import { readDisplayPrefs } from '../waterfall/display-prefs-api.js';

const LAYOUT_OPTIONS = [
  { value: 'masonry', text: '等宽不等高' },
  { value: 'justified', text: '等高不等宽' },
];

// 只列真实生效的键盘动作（preview 三项随 M4 预览面接面后列出）。
const ROWS = [
  { action: 'list.selectAll', label: '侧栏全选当前结果' },
  { action: 'pageInput.prev', label: '页码上一页' },
  { action: 'pageInput.next', label: '页码下一页' },
  { action: 'pageInput.caretLeft', label: '页码光标左移' },
  { action: 'pageInput.caretRight', label: '页码光标右移' },
  { action: 'pageInput.selectText', label: '页码选中文字' },
  { action: 'pageInput.submit', label: '页码提交' },
  { action: 'preview.prev', label: '预览上一张' },
  { action: 'preview.next', label: '预览下一张' },
  { action: 'preview.close', label: '关闭预览' },
];

// 列数选项（seq 697：单一列数控件）。
const COLUMN_OPTIONS = COLUMN_VALUES.map((n) => ({
  value: n,
  label: n === 0 ? '自动（随窗口宽度）' : `${n} 列`,
}));

const CONFLICT_LABEL = {
  invalid_key: '键位格式无效',
  duplicate_key: '与同作用域其他动作冲突',
  save_failed: '保存失败',
};

// 单值控件没改过就没有可提交的内容。
const UNCHANGED = '没有需要保存的改动';

// 重读已保存值时本抽屉各控件的唯一取舍：改过未保存的值保留，其余换成新的已保存值。
// 按字符串比较：输入框回写的是字符串，读取面给的是数字。
function keepEdit(draft, previous, next) {
  return String(draft) === String(previous) ? next : draft;
}

// ui-prefs 读面请求 → 已存值；非 2xx 视为读取失败。
async function prefValue(request) {
  const res = await request;
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()).value;
}

export default {
  name: 'SettingsDrawer',
  components: { VNavigationDrawer, VSelect, VSlider, VSwitch, PreferencePackagePanel, ResolutionFilterEditor, BlacklistEditor, ImportSelectionSetting },
  inject: ['displayEdits'],
  props: { extensionOpen: Boolean },
  data() {
    return {
      chevronDownIcon,
      rows: ROWS,
      draft: getBindings(),
      hotkeysSaved: getBindings(), // 草稿所基于的已存键位
      message: '',
      displayDraft: null,
      displayWrites: 0,
      displayFailed: false,
      displayMessage: '',
      layoutOptions: LAYOUT_OPTIONS,
      justifiedWidthRange: JUSTIFIED_WIDTH_RANGE,
      preloadCountRange: PRELOAD_COUNT_RANGE,
      columnOptions: COLUMN_OPTIONS,
      columnsDraft: 0, // 打开时以 GET 同一偏好回填（唯一读取点＝本组件 + 瀑布流页重读）
      columnsMessage: '',
      hdCacheMibDraft: '',
      hdCacheSaved: '',
      hdCacheMessage: '',
    };
  },
  computed: {
    otherExtensionTabs() {
      return EXTENSION_TABS.filter(({ id }) => id !== 'data');
    },
    cssVars() {
      const c = this.$vuetify.theme.dark ? tokens.colors.dark : tokens.colors.light;
      return {
        '--st-surface': c.surface,
        '--st-field': c.appBar,
        '--st-text': c.text,
        '--st-border': c.border,
        '--st-radius': `${tokens.layout.pillRadiusPx}px`,
        '--st-gap': `${tokens.layout.gapPx}px`,
        '--st-control-size': `${tokens.layout.controlFontSizePx}px`,
      };
    },
  },
  created() {
    this.reads = { display: 0, columns: 0, hdCache: 0 }; // 读取序号
  },
  mounted() {
    window.addEventListener('keydown', this.onKeydown);
    this.loadColumns();
    this.loadDisplayPrefs();
    this.loadHdCacheLimit();
    this.restoreFocus = document.activeElement;
    this.$refs.content.querySelector('[data-testid="settings-close"]').focus();
  },
  beforeDestroy() {
    window.removeEventListener('keydown', this.onKeydown);
    this.restoreFocus?.focus();
  },
  methods: {
    // 各读面共用：只采用最后一次发起的读取；返回 true＝已采用。
    async readSaved(name, read, adopt) {
      const request = ++this.reads[name];
      const value = await read().catch(() => undefined);
      if (request !== this.reads[name] || value === undefined) return false;
      adopt(value);
      return true;
    },
    // 首次读取与偏好包导入后的重读共用。
    async loadDisplayPrefs() {
      const request = this.reads.display + 1;
      const adopted = await this.readSaved('display', readDisplayPrefs, (saved) => {
        if (!this.displayDraft) this.displayMessage = '';
        this.displayDraft = Object.fromEntries(Object.entries(saved).map(([field, value]) =>
          [field, this.displayEdits.values[field] ?? value]));
      });
      if (!adopted && request === this.reads.display) this.displayMessage = '显示偏好读取失败';
      return adopted;
    },
    // 生效键位成为草稿新基线：相对 base 又改过的动作保留草稿，其余换新值。
    adoptHotkeys(base) {
      const saved = getBindings();
      this.draft = Object.fromEntries(Object.entries(saved).map(([action, key]) =>
        [action, keepEdit(this.draft[action], base[action], key)]));
      this.hotkeysSaved = saved;
    },
    async reloadHotkeys() {
      const { ok } = await loadBindings();
      if (ok) this.adoptHotkeys(this.hotkeysSaved);
    },
    editCount({ target }) {
      if (target.value && target.validity.valid) this.editDisplay('preloadCount', target.valueAsNumber);
    },
    async editDisplay(field, value) {
      const columns = field === 'columns';
      if (columns) {
        this.columnsDraft = value;
        this.columnsMessage = '';
      } else {
        this.displayDraft[field] = value;
        this.displayMessage = '';
      }
      const pending = this.displayEdits.save(field, value);
      if (!pending) return;
      if (columns) {
        const saved = await pending.then(() => true, () => false);
        bumpColumnsRevision();
        if (await this.loadColumns()) this.columnsMessage = saved ? '列数已保存' : '列数保存失败';
        return;
      }
      if (!this.displayWrites) this.displayFailed = false;
      this.displayWrites += 1;
      try {
        await pending;
      } catch {
        this.displayFailed = true;
      }
      this.displayWrites -= 1;
      if (this.displayWrites) return;
      bumpDisplayPrefsRevision();
      if (await this.loadDisplayPrefs() && !this.displayWrites) {
        this.displayMessage = this.displayFailed ? '显示偏好保存失败' : '显示偏好已保存';
      }
    },
    onDrawerInput(open) {
      if (!open) this.$emit('close');
    },
    reloadBlacklist() {
      return this.$refs.blacklist?.reload();
    },
    reloadImportSelection() {
      return this.$refs.importSelection?.reload();
    },
    openLogs() {
      this.$emit('close');
      setLogsOpen(true);
    },
    // 打开时回填当前列数（同一偏好键的唯一读取映射：0／缺失＝自动）。
    loadColumns() {
      return this.readSaved('columns', () => prefValue(fetch('/api/ui-prefs/waterfall_columns')), (value) => {
        const n = Number(value);
        const saved = Number.isInteger(n) && n >= 0 ? n : 0;
        this.columnsDraft = this.displayEdits.values.columns ?? saved;
      });
    },
    // 读取失败保持现值（首次即未回填），不复制服务端默认值。
    loadHdCacheLimit() {
      return this.readSaved('hdCache', () => prefValue(fetch('/api/ui-prefs/hd_preview_cache_max_bytes')), (value) => {
        const saved = Math.max(1, Math.round(Number(value) / (1024 * 1024)));
        this.hdCacheMibDraft = keepEdit(this.hdCacheMibDraft, this.hdCacheSaved, saved);
        this.hdCacheSaved = saved;
      });
    },
    async saveHdCacheLimit() {
      const draft = this.hdCacheMibDraft;
      if (String(draft) === String(this.hdCacheSaved)) {
        this.hdCacheMessage = UNCHANGED;
        return;
      }
      const mib = Number(draft);
      const value = Number.isInteger(mib) && mib > 0 ? mib * 1024 * 1024 : draft;
      try {
        const res = await fetch('/api/ui-prefs/hd_preview_cache_max_bytes', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ value }),
        });
        if (res.ok) {
          this.hdCacheSaved = draft;
          this.loadHdCacheLimit();
        }
        this.hdCacheMessage = res.ok ? '缓存上限已保存' : '缓存上限保存失败';
      } catch {
        this.hdCacheMessage = '缓存上限保存失败';
      }
    },
    recordKey(action, event) {
      if (event.key === 'Tab') return;
      event.stopPropagation();
      event.preventDefault();
      if (event.isComposing || event.repeat || event.metaKey) return;
      const token = tokenOf(event);
      if (token === null) return;
      if (normalizeToken(token) === null) {
        this.message = CONFLICT_LABEL.invalid_key;
        return;
      }
      this.draft = { ...this.draft, [action]: token };
      this.message = '';
    },
    // 只提交相对草稿基线改过的动作；保存在途期间又改过的动作留作草稿。
    async save() {
      const submitted = { ...this.draft };
      const result = await saveBindings(Object.fromEntries(
        Object.entries(submitted).filter(([action, key]) => key !== this.hotkeysSaved[action]),
      ));
      if (!result.ok) {
        this.message = CONFLICT_LABEL[result.conflict] ?? `保存失败（${result.conflict}）`;
        return;
      }
      this.adoptHotkeys(submitted);
      this.message = '键位已保存';
      this.reloadHotkeys(); // 以最新读取为准：保存与导入的响应可能乱序到达
    },
    // Esc 关闭抽屉，Tab 在设置控件内循环。
    onKeydown(event) {
      if (this.extensionOpen) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        this.$emit('close');
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = this.$refs.content.querySelectorAll('button, input, select, [tabindex]');
      const items = [...focusable].filter((el) => el.tabIndex >= 0 && !el.disabled);
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    },
  },
};
</script>

<style scoped src="./settings-drawer.css"></style>
