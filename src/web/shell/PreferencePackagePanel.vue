<template>
  <!-- seq 84（G-CAND-90）：偏好设置包的导出下载、选文件预览、明确应用与取消。兼容与冲突判定在
       服务端偏好包；本面只呈现结果并携带明确勾选的覆盖项。样式取设置抽屉的同类构件。 -->
  <div class="settings__section" role="group" aria-label="偏好设置包" data-testid="preference-package">
    <div class="settings__label">偏好设置包（不含管理数据、原图与登录凭据）</div>
    <div class="settings__actions">
      <button type="button" class="yd-action settings__btn" :disabled="busy" @click="exportPackage">导出偏好设置</button>
    </div>
    <label class="settings__row">
      <span class="settings__name">偏好设置包文件</span>
      <input ref="file" type="file" accept=".json,application/json" :disabled="busy" @change="choose" />
    </label>
    <div v-if="preview" class="settings__section" data-testid="preference-preview">
      <div class="settings__label">导入预览：{{ preview.name }}</div>
      <template v-if="preview.conflicts.length">
        <div>与本机不同的项（勾选才覆盖）</div>
        <label v-for="item in preview.conflicts" :key="item" class="settings__row">
          <input v-model="overwrite" type="checkbox" :value="item" :disabled="busy" />
          <span class="settings__name">{{ label(item) }}</span>
        </label>
      </template>
      <div v-if="preview.others.length">
        其余支持项：{{ names(preview.others) }}（本机未设置过的直接写入，与本机相同的保持不变）
      </div>
      <div v-if="preview.unsupported.length">不支持、不会写入：{{ names(preview.unsupported) }}</div>
      <div class="settings__actions">
        <button type="button" class="yd-action settings__btn" :disabled="busy" @click="apply">应用所选</button>
        <button type="button" class="yd-action settings__btn" :disabled="busy" @click="cancel">取消</button>
      </div>
    </div>
    <div v-if="result" role="status">{{ result }}</div>
    <div v-if="error" role="alert">{{ error }}</div>
  </div>
</template>

<script>
import { preferenceLabel, refreshAppliedPreferences } from './preference-refresh.js';
import {
  bumpBlacklistRevision, bumpColumnsRevision, bumpDisplayPrefsRevision, bumpSourcePriorityRevision,
  bumpResolutionRevision, bumpStrictRevision, setWaterfallStrict,
} from './store.js';
import { applyTheme, loadTheme } from './theme-state.js';

const ERRORS = Object.freeze({
  unrecognized_package: '不是本软件的偏好设置包',
  incompatible_package_version: '偏好设置包的格式版本不兼容',
  invalid_package: '偏好设置包内容不完整',
  invalid_pref_value: '包内含有非法的偏好值',
});

function jsonPost(body) {
  return { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
}

async function resultOf(response) {
  const body = await response.json();
  if (!response.ok) throw new Error(ERRORS[body.error] ?? body.error);
  return body;
}

function parsePackage(text) {
  try {
    return JSON.parse(text);
  } catch {
    throw new Error('文件不是有效的 JSON');
  }
}

function summaryOf({ applied, conflicts, unsupported }) {
  const parts = [`已应用 ${applied.length} 项`];
  if (conflicts.length) parts.push(`保留本机 ${conflicts.length} 项`);
  if (unsupported.length) parts.push(`不支持 ${unsupported.length} 项未写入`);
  return parts.join('，');
}

export default {
  name: 'PreferencePackagePanel',
  // reread＝抽屉自有字段的重读函数（blacklist／hotkeys／columns／displayPrefs／hdCache）。用函数属性而非
  // 事件：应用在途时抽屉可能关闭，已写入项仍须让各消费面重读。
  props: { reread: { type: Object, required: true } },
  data: () => ({ preview: null, overwrite: [], busy: false, result: '', error: '' }),
  created() {
    this.generation = 0; // 换文件、取消或销毁即递增，过期的异步结果据此丢弃
  },
  beforeDestroy() {
    this.generation += 1;
  },
  methods: {
    label: preferenceLabel,
    names(items) {
      return items.map(preferenceLabel).join('、');
    },
    discard() {
      this.generation += 1;
      this.preview = null;
      this.overwrite = [];
      this.result = '';
      this.error = '';
    },
    cancel() {
      this.discard();
      this.$refs.file.value = '';
    },
    async exportPackage() {
      this.result = '';
      this.error = '';
      try {
        const response = await fetch('/api/settings/preference-package');
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const url = URL.createObjectURL(await response.blob());
        const link = document.createElement('a');
        link.href = url;
        link.download = 'grill-me-preferences.json';
        link.click();
        URL.revokeObjectURL(url);
      } catch (error) {
        this.error = `导出失败：${error.message}`;
      }
    },
    async choose(event) {
      const [file] = event.target.files;
      this.discard();
      if (!file) return;
      const { generation } = this;
      try {
        const pack = parsePackage(await file.text());
        const { conflicts, unsupported } = await resultOf(
          await fetch('/api/settings/preference-package/preview', jsonPost(pack)),
        );
        if (generation !== this.generation) return;
        const listed = [...conflicts, ...unsupported];
        const others = [...Object.keys(pack.preferences), 'sourcePriorities']
          .filter((item) => !listed.includes(item));
        this.preview = { name: file.name, pack, conflicts, unsupported, others };
      } catch (error) {
        if (generation !== this.generation) return;
        this.error = `无法导入 ${file.name}：${error.message}`;
        this.$refs.file.value = ''; // 同名文件修好后可以重选
      }
    },
    // 只重读已写入项的消费面，其他字段与草稿不动。
    refresh(applied) {
      return refreshAppliedPreferences(applied, {
        theme: async () => applyTheme(await loadTheme()),
        hotkeys: this.reread.hotkeys,
        columns: () => {
          bumpColumnsRevision();
          return this.reread.columns();
        },
        displayPrefs: () => {
          bumpDisplayPrefsRevision();
          return this.reread.displayPrefs();
        },
        hdCache: this.reread.hdCache,
        importSelection: this.reread.importSelection,
        resolutionFilter: bumpResolutionRevision,
        blacklist: () => {
          bumpBlacklistRevision();
          return this.reread.blacklist();
        },
        strict: async () => {
          const res = await fetch('/api/ui-prefs/waterfall_strict').catch(() => null);
          if (!res?.ok) return; // 读不到则保持本次会话的筛选值
          setWaterfallStrict((await res.json()).value);
          bumpStrictRevision();
        },
        sourcePriorities: bumpSourcePriorityRevision,
      });
    },
    async apply() {
      this.busy = true;
      this.error = '';
      const { generation } = this; // 应用在途时选择与取消已禁用，只有组件销毁会使它变化
      try {
        const outcome = await resultOf(await fetch('/api/settings/preference-package/apply',
          jsonPost({ package: this.preview.pack, overwrite: this.overwrite })));
        this.refresh(outcome.applied);
        if (generation !== this.generation) return;
        this.cancel();
        this.result = summaryOf(outcome);
      } catch (error) {
        this.error = `应用失败：${error.message}`;
      } finally {
        this.busy = false;
      }
    },
  },
};
</script>
