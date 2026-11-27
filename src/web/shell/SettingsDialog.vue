<template>
  <!-- 设置面（seq 108/458/85；方案 §4.1）：日志入口 ＋ 键位配置。
       主题切换只在顶栏第四项，不在此重复；不含语言切换。 -->
  <div class="settings" :style="cssVars" data-testid="settings-dialog" role="dialog" aria-modal="true" aria-labelledby="settings-title">
    <div class="settings__mask" @click="$emit('close')"></div>
    <div ref="dialog" class="settings__dialog">
      <div class="settings__head">
        <span id="settings-title" class="settings__title">设置</span>
        <button type="button" class="settings__btn" data-testid="data-management-toggle" @click="openDataManagement">数据管理</button>
        <button type="button" class="settings__btn" data-testid="logs-toggle" @click="openLogs">日志</button>
        <button type="button" class="settings__btn" data-testid="settings-close" @click="$emit('close')">关闭</button>
      </div>

      <div class="settings__section">
        <div class="settings__label">瀑布流列数（自动／固定）</div>
        <label v-for="opt in columnOptions" :key="opt.value" class="settings__row">
          <input
            type="radio"
            name="wf-columns"
            :data-testid="'columns-' + opt.value"
            :value="opt.value"
            :checked="columnsDraft === opt.value"
            @change="onColumnsPick(opt.value)"
          />
          <span class="settings__name">{{ opt.label }}</span>
        </label>
        <div class="settings__actions">
          <button type="button" class="settings__btn" data-testid="columns-save" @click="saveColumns">保存列数</button>
          <span v-if="columnsMessage !== ''" class="settings__message" data-testid="columns-message" role="alert">
            {{ columnsMessage }}
          </span>
        </div>
      </div>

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
          <button type="button" class="settings__btn" data-testid="hd-cache-save" @click="saveHdCacheLimit">保存容量上限</button>
          <span v-if="hdCacheMessage !== ''" class="settings__message" data-testid="hd-cache-message" role="alert">
            {{ hdCacheMessage }}
          </span>
        </div>
      </div>

      <div class="settings__section">
        <div class="settings__label">快捷键（冲突校验后生效）</div>
        <label v-for="row in rows" :key="row.action" class="settings__row">
          <span class="settings__name">{{ row.label }}</span>
          <input
            class="settings__input"
            :data-testid="'binding-' + row.action"
            :value="draft[row.action]"
            @input="onEdit(row.action, $event.target.value)"
          />
        </label>
        <div class="settings__actions">
          <button type="button" class="settings__btn" data-testid="settings-save" @click="save">保存键位</button>
          <span v-if="message !== ''" class="settings__message" data-testid="settings-message" role="alert">{{ message }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import tokens from './tokens.json';
import { getBindings, saveBindings } from './hotkeys.js';
import { bumpColumnsRevision, setDataManagementOpen, setLogsOpen } from './store.js';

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

// 列数选项（seq 697：单一列数控件）：0＝自动（随窗口断点，原件 selectedColumn:"0"），
// 其余档位逐字取自冻结原件 :8751 allColList=[0,1,2,3,4,5,6,7,8,9,10,12,14,16,18,20]；
// :8752 的窗口过滤只属于 virtual 布局，本工程单一 Grid 布局不适用，故全部固定档保留。
const COLUMN_VALUES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 20];
const COLUMN_OPTIONS = COLUMN_VALUES.map((n) => ({
  value: n,
  label: n === 0 ? '自动（随窗口宽度）' : `${n} 列`,
}));

const CONFLICT_LABEL = {
  invalid_key: '键位格式无效',
  duplicate_key: '与同作用域其他动作冲突',
  unknown_action: '未知动作',
  incomplete: '键位表不完整',
  save_failed: '保存失败',
};

export default {
  name: 'SettingsDialog',
  data() {
    return {
      rows: ROWS,
      draft: getBindings(),
      message: '',
      columnOptions: COLUMN_OPTIONS,
      columnsDraft: 0, // 打开时以 GET 同一偏好回填（唯一读取点＝本组件 + 瀑布流页重读）
      columnsMessage: '',
      hdCacheMibDraft: '',
      hdCacheMessage: '',
    };
  },
  computed: {
    cssVars() {
      const c = this.$vuetify.theme.dark ? tokens.colors.dark : tokens.colors.light;
      return {
        '--st-border': c.border,
        '--st-bg': c.background,
        '--st-text': c.text,
        '--st-mask': c.text,
        '--st-radius': `${tokens.layout.radiusPx}px`,
        '--st-gap': `${tokens.layout.gapPx}px`,
        '--st-control-size': `${tokens.layout.controlFontSizePx}px`,
      };
    },
  },
  mounted() {
    window.addEventListener('keydown', this.onKeydown);
    this.loadColumns();
    this.loadHdCacheLimit();
    const first = this.$refs.dialog.querySelector('button, input');
    if (first) first.focus();
  },
  beforeDestroy() {
    window.removeEventListener('keydown', this.onKeydown);
  },
  methods: {
    openLogs() {
      this.$emit('close');
      setLogsOpen(true);
    },
    openDataManagement() {
      this.$emit('close');
      setDataManagementOpen(true);
    },
    // 打开时回填当前列数（同一偏好键的唯一读取映射：0／缺失＝自动）。
    async loadColumns() {
      try {
        const res = await fetch('/api/ui-prefs/waterfall_columns');
        const { value } = res.ok ? await res.json() : { value: null };
        const n = Number(value);
        this.columnsDraft = Number.isInteger(n) && n >= 0 ? n : 0;
      } catch {
        this.columnsDraft = 0; // 读取失败＝按自动显示（保存仍需显式点击）
      }
    },
    onColumnsPick(value) {
      this.columnsDraft = value;
      this.columnsMessage = '';
    },
    // 保存＝PUT 既有键 → 成功后发无值信号（瀑布流页重读同一偏好）；失败如实显示、不发信号。
    async saveColumns() {
      try {
        const res = await fetch('/api/ui-prefs/waterfall_columns', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ value: this.columnsDraft }),
        });
        if (!res.ok) {
          this.columnsMessage = '列数保存失败';
          return;
        }
        this.columnsMessage = '列数已保存';
        bumpColumnsRevision();
      } catch {
        this.columnsMessage = '列数保存失败';
      }
    },
    async loadHdCacheLimit() {
      try {
        const res = await fetch('/api/ui-prefs/hd_preview_cache_max_bytes');
        if (!res.ok) return;
        const { value } = await res.json();
        this.hdCacheMibDraft = Math.max(1, Math.round(Number(value) / (1024 * 1024)));
      } catch {
        /* 读取失败保持未回填态，不复制服务端默认值 */
      }
    },
    async saveHdCacheLimit() {
      const mib = Number(this.hdCacheMibDraft);
      const value = Number.isInteger(mib) && mib > 0 ? mib * 1024 * 1024 : this.hdCacheMibDraft;
      try {
        const res = await fetch('/api/ui-prefs/hd_preview_cache_max_bytes', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ value }),
        });
        this.hdCacheMessage = res.ok ? '缓存上限已保存' : '缓存上限保存失败';
      } catch {
        this.hdCacheMessage = '缓存上限保存失败';
      }
    },
    onEdit(action, value) {
      this.draft = { ...this.draft, [action]: value };
      this.message = '';
    },
    save() {
      return saveBindings(this.draft).then((result) => {
        if (result.ok) {
          this.draft = getBindings();
          this.message = '键位已保存';
          return;
        }
        this.message = CONFLICT_LABEL[result.conflict] ?? `保存失败（${result.conflict}）`;
      });
    },
    // Esc 只关本对话框；焦点圈定在对话框内（与 LogsModal 同法）。
    onKeydown(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        this.$emit('close');
        return;
      }
      if (event.key !== 'Tab') return;
      const items = [...this.$refs.dialog.querySelectorAll('button, input')].filter((el) => !el.disabled);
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

<style scoped>
.settings {
  position: fixed;
  inset: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: center;
}
.settings__mask {
  position: absolute;
  inset: 0;
  background: var(--st-mask);
  opacity: 0.35;
}
.settings__dialog {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--st-gap);
  width: min(90vw, 34em);
  max-height: 80vh;
  overflow-y: auto;
  padding: var(--st-gap);
  color: var(--st-text);
  border: 1px solid var(--st-border);
  border-radius: var(--st-radius);
  background: var(--st-bg);
  font-size: var(--st-control-size);
}
.settings__head,
.settings__actions {
  display: flex;
  align-items: center;
  gap: var(--st-gap);
}
.settings__title {
  margin-right: auto;
}
.settings__section {
  display: flex;
  flex-direction: column;
  gap: var(--st-gap);
}
.settings__row {
  display: flex;
  align-items: center;
  gap: var(--st-gap);
}
.settings__name {
  flex: 1 1 auto;
}
.settings__input {
  width: 10em;
  padding: 2px 6px;
  font: inherit;
  color: inherit;
  border: 1px solid var(--st-border);
  border-radius: var(--st-radius);
  background: transparent;
}
.settings__btn {
  padding: 2px 8px;
  font: inherit;
  color: inherit;
  border: 1px solid var(--st-border);
  border-radius: var(--st-radius);
  background: transparent;
  cursor: pointer;
}
</style>
