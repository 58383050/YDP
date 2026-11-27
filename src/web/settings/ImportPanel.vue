<template>
  <section class="dm__section" aria-labelledby="import-title">
    <h3 id="import-title" class="dm__section-title">导入</h3>
    <div class="dm__row">
      <label for="import-file">备份文件</label>
      <input id="import-file" v-model="file" class="dm__input dm__input--wide" list="import-backups"
        :disabled="busy || !controls.prepare" />
      <datalist id="import-backups">
        <option v-for="item in items" :key="item.file" :value="item.file">{{ item.name }}</option>
      </datalist>
      <button type="button" class="dm__btn" :disabled="busy || !controls.prepare || !file.trim()"
        @click="act('prepare', { file })">检查并预览</button>
    </div>
    <div role="status">{{ statusLabel }}</div>
    <div v-if="status.state === 'prepared'">
      <p>已预览的备份文件 <span class="dm__mono">{{ status.file }}</span></p>
      <p v-if="!controls.confirm">当前输入已变化，请预览当前文件，或重新选中已预览的文件。</p>
      <table v-if="Object.keys(status.preview.counts).length">
        <thead><tr><th>资料表</th><th>新增</th><th>合并</th></tr></thead>
        <tbody>
          <tr v-for="(counts, table) in status.preview.counts" :key="table">
            <td>{{ table }}</td><td>{{ counts.added }}</td><td>{{ counts.merged }}</td>
          </tr>
        </tbody>
      </table>
      <ul v-if="status.preview.conflicts.length">
        <li v-for="item in status.preview.conflicts" :key="item.table + ':' + item.key">
          {{ item.table }} {{ item.key }} {{ item.reason }}
        </li>
      </ul>
      <p v-if="!Object.keys(status.preview.counts).length && !status.preview.conflicts.length">没有可合并的记录</p>
      <p v-if="status.preview.skipped.library_config">跳过本机路径配置 {{ status.preview.skipped.library_config }} 条。</p>
      <p>保留当前图库和备份位置。开始导入前会创建安全快照。</p>
    </div>
    <div v-if="controls.confirm || controls.cancel" class="dm__row">
      <button v-if="status.state === 'prepared'" type="button" class="dm__btn" :disabled="busy || !controls.confirm"
        @click="confirm">确认导入</button>
      <button v-if="controls.cancel" type="button" class="dm__btn" :disabled="busy"
        @click="act('cancel', { requestId: status.requestId })">撤销导入</button>
    </div>
    <div v-if="error || status.error" role="alert">
      {{ error || importErrorMessage(status.error) }} {{ status.detail }}
      <span v-if="status.badRecord">{{ status.badRecord.table }} {{ status.badRecord.key }}</span>
    </div>
  </section>
</template>

<script>
import { importControls, importStatusLabel } from './import-model.js';

function importErrorMessage(error) {
  return error === 'preview_stale' ? '管理资料已变化，请重新检查并预览。' : error;
}

async function importRequest(action, body) {
  const response = await fetch('/api/import/' + action, body && {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'HTTP ' + response.status);
  return result;
}

export default {
  name: 'ImportPanel',
  props: { items: { type: Array, required: true } },
  data() {
    return { file: '', status: { state: 'idle' }, busy: false, error: '', timer: null };
  },
  computed: {
    controls() { return importControls(this.status, this.file); },
    statusLabel() { return importStatusLabel(this.status.state); },
  },
  mounted() {
    this.refresh();
    this.timer = setInterval(() => this.refresh(), 500);
  },
  beforeDestroy() {
    clearInterval(this.timer);
  },
  methods: {
    importErrorMessage,
    confirm() {
      if (!this.busy && this.controls.confirm) return this.act('confirm', { requestId: this.status.requestId });
    },
    async readStatus() {
      const previous = this.status.state;
      this.status = await importRequest('status');
      if (previous !== 'done' && this.status.state === 'done') this.$emit('updated');
    },
    async refresh() {
      if (this.busy) return;
      this.busy = true;
      try {
        await this.readStatus();
      } catch (error) {
        this.error = error.message;
      } finally {
        this.busy = false;
      }
    },
    async act(action, body) {
      this.busy = true;
      this.error = '';
      try {
        await importRequest(action, body);
        await this.readStatus();
      } catch (error) {
        this.error = importErrorMessage(error.message);
        if (error.message === 'preview_stale') this.status = { state: 'idle' };
      } finally {
        this.busy = false;
      }
    },
  },
};
</script>
