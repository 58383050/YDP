<template>
  <div>
    <p v-if="!saved && !error" role="status">正在读取来源优先级…</p>
    <button v-if="!saved && error" type="button" class="extension-button" @click="load">重新读取</button>
    <template v-if="saved">
      <p v-if="movable.length">拖动已验收的新来源，或聚焦该来源后按 ↑ / ↓ 调整位置。</p>
      <section v-for="(label, dimension) in labels" :key="dimension" :aria-labelledby="'priority-' + dimension"
        class="priority-group" :data-testid="'priority-' + dimension">
        <h3 :id="'priority-' + dimension">{{ label }}</h3>
        <ol>
          <li v-for="(source, index) in draft[dimension]" :key="source"
            :data-source="source" @dragover.prevent @drop.prevent="drop(dimension, index)">
            <button v-if="dimension !== 'tag' && movable.includes(source)" type="button" class="extension-button"
              :aria-label="source + '，第 ' + (index + 1) + ' 位，按上下方向键调整'"
              :draggable="!saving" :disabled="saving"
              @dragstart="startDrag($event, dimension, source)" @dragend="drag = null"
              @keydown.up.prevent="move(dimension, source, index - 1, $event.currentTarget)"
              @keydown.down.prevent="move(dimension, source, index + 1, $event.currentTarget)"
              @pointerdown="startTouch($event, dimension, source)"
              @pointerup="endTouch($event, dimension)" @pointercancel="drag = null">{{ source }}</button>
            <span v-else>{{ source }} <small>{{ available.includes(source) ? '固定相对次序' : '未启用' }}</small></span>
          </li>
        </ol>
      </section>
      <div class="priority-actions">
        <button type="button" class="extension-button" :disabled="!dirty || saving" @click="save">保存更改</button>
        <button type="button" class="extension-button" :disabled="!dirty || saving" @click="cancel">取消更改</button>
      </div>
    </template>
    <p v-if="error" role="alert">{{ error }}</p>
    <p v-if="status" role="status">{{ status }}</p>
  </div>
</template>

<script>
import { hasPriorityChanges, movePriority } from './source-priority-model.js';
import { getSourcePriorityRevision } from '../store.js';

const SAVING_WARNING = Object.freeze({ message: '正在保存来源优先级，请等待保存完成。', canContinue: false });
const DIRTY_WARNING = Object.freeze({
  message: '来源优先级有未保存的更改。继续离开会保留草稿，可回来保存或取消。', canContinue: true,
});
const LABELS = Object.freeze({ image: '图片展示来源', name: '画师名称来源', tag: '作品标签来源（已保存，分类站优先，组内跟随图片）' });
const SAVE_ERRORS = Object.freeze({
  missing_base_source: '缺少固定来源',
  irreversible_subsequence: '固定来源的相对次序已改变',
  source_set_mismatch: '提交的来源与当前来源集合不一致',
  unavailable_source_moved: '未启用来源的相对次序已改变',
});

function priorityRequest(options) {
  return fetch('/api/settings/source-priorities', options);
}

export default {
  name: 'SourcePrioritySection',
  data: () => ({
    labels: LABELS, saved: null, draft: null, available: [], movable: [], drag: null, saving: false,
    error: '', status: '',
  }),
  computed: {
    importRevision: getSourcePriorityRevision,
    dirty() {
      return this.saved !== null && hasPriorityChanges(this.saved, this.draft);
    },
    // 离开草稿时需要的提醒；取常量对象，仅状态切换时变化。
    warning() {
      if (this.saving) return SAVING_WARNING;
      return this.dirty ? DIRTY_WARNING : null;
    },
  },
  watch: {
    importRevision: 'load',
    warning() {
      this.$emit('warning-change');
    },
    dirty(value) {
      if (value) window.addEventListener('beforeunload', this.onBeforeUnload);
      else window.removeEventListener('beforeunload', this.onBeforeUnload);
    },
  },
  created() {
    this.reads = 0; // 读取序号：只采用最后一次发起的读取
  },
  mounted() {
    this.load();
  },
  beforeDestroy() {
    window.removeEventListener('beforeunload', this.onBeforeUnload);
  },
  methods: {
    // 组件对外接口：此刻离开本分区需要的提醒，无需提醒为 null。
    leaveWarning() {
      return this.warning;
    },
    onBeforeUnload(event) {
      event.preventDefault();
      event.returnValue = true;
    },
    // 草稿里相对已保存值改过的组。
    editedGroups() {
      return this.saved === null ? [] : Object.keys(this.saved).filter((dimension) =>
        hasPriorityChanges({ [dimension]: this.saved[dimension] }, this.draft));
    },
    // 只采用最后一次发起的读取。
    async load() {
      const request = ++this.reads;
      this.error = '';
      try {
        const response = await priorityRequest();
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const { available, movable, ...saved } = await response.json();
        if (request !== this.reads) return;
        // G536：用户改过的组保留草稿，未改的组跟随新的已保存值。
        const edited = this.editedGroups();
        const draft = { ...saved };
        for (const dimension of edited) draft[dimension] = this.draft[dimension];
        this.available = available;
        this.movable = movable;
        this.saved = saved;
        this.draft = draft;
        this.status = edited.length ? '已读取新的来源排序；改过的组保留草稿，其余组已更新。' : '';
      } catch (error) {
        if (request === this.reads) this.error = `读取来源优先级失败（${error.message}）`;
      }
    },
    move(dimension, source, index, focus) {
      const next = movePriority(this.draft[dimension], this.movable, source, index);
      this.status = '';
      if (!next) {
        this.error = '无法移到该位置，请选择当前组内的有效位置。';
        return;
      }
      this.error = '';
      this.draft[dimension] = next;
      this.status = `${this.labels[dimension]}：${source} 位于第 ${index + 1} 位（未保存）。`;
      if (focus) this.$nextTick(() => focus.focus({ preventScroll: true }));
    },
    startDrag(event, dimension, source) {
      this.drag = { dimension, source };
      event.dataTransfer.setData('text/plain', source);
      event.dataTransfer.effectAllowed = 'move';
    },
    drop(dimension, index) {
      const drag = this.drag;
      this.drag = null;
      if (!drag) return;
      if (drag.dimension !== dimension) {
        this.status = '';
        this.error = '来源只能在当前排序组内移动。';
        return;
      }
      this.move(dimension, drag.source, index);
    },
    startTouch(event, dimension, source) {
      if (event.pointerType !== 'touch') return;
      this.drag = { dimension, source };
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    endTouch(event, dimension) {
      if (event.pointerType !== 'touch' || !this.drag) return;
      const row = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-source]');
      const group = row?.closest('.priority-group');
      const source = row?.dataset.source;
      this.drop(group?.dataset.testid === 'priority-' + dimension ? dimension : null,
        this.draft[dimension].indexOf(source));
    },
    cancel() {
      this.draft = { ...this.saved };
      this.error = '';
      this.status = '已恢复上次保存的排序。';
    },
    async save() {
      this.saving = true;
      this.error = '';
      this.status = '正在保存来源优先级…';
      try {
        // 只提交改过的组；服务端在事务内并入当前已存排序。
        const response = await priorityRequest({
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(Object.fromEntries(
            this.editedGroups().map((dimension) => [dimension, this.draft[dimension]]),
          )),
        });
        const result = await response.json();
        if (!response.ok) {
          const [reason] = (result.error ?? '').split(':');
          throw new Error(SAVE_ERRORS[reason] ?? `HTTP ${response.status}`);
        }
        this.saved = result;
        this.draft = { ...result };
        await this.load(); // 以最新读取为准：保存与导入的响应可能乱序到达
        this.status = '来源优先级已保存。';
      } catch (error) {
        this.status = '';
        this.error = `保存失败：${error.message}。草稿已保留，可重试。`;
      } finally {
        this.saving = false;
      }
    },
  },
};
</script>

<style scoped>
.priority-group {
  margin-bottom: 8px;
  padding: 8px;
  border: 1px solid currentColor;
  border-radius: 4px;
}
.priority-group li { margin-block: 8px; }
.priority-group button { touch-action: none; }
.priority-actions { display: flex; gap: 8px; flex-wrap: wrap; }
</style>
