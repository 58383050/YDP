<template>
  <section class="blacklist-editor" aria-labelledby="blacklist-title">
    <div class="blacklist-editor__head">
      <span id="blacklist-title">本地标签黑名单</span>
      <button type="button" class="blacklist-editor__action" data-testid="blacklist-copy"
        aria-label="复制名单" title="复制名单" @click="copy">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="copyIcon" /></svg>
      </button>
      <button type="button" class="blacklist-editor__action" data-testid="blacklist-import"
        aria-label="从剪贴板导入" title="从剪贴板导入" @click="importClipboard">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="pasteIcon" /></svg>
      </button>
    </div>
    <form class="blacklist_combobox" data-testid="blacklist-field" @submit.prevent="add">
      <v-chip v-for="word in list" :key="word" data-testid="blacklist-chip"
        label small outlined close close-icon="×" @click:close="remove(word)">{{ word }}</v-chip>
      <input v-model="draft" data-testid="blacklist-input" aria-label="新增黑名单词"
        placeholder="输入标签后回车" />
    </form>
    <small v-if="list.length === 0" data-testid="blacklist-empty">名单为空：不隐藏任何标签</small>
    <div v-if="message" data-testid="blacklist-message" role="status">{{ message }}</div>
  </section>
</template>

<script>
import { copyIcon, pasteIcon } from '../material-icons.js';
import { bumpBlacklistRevision } from '../shell/store.js';

export default {
  name: 'BlacklistEditor',
  data() {
    return { list: [], draft: '', message: '', copyIcon, pasteIcon };
  },
  created() {
    // 写入链尾：名单写入的唯一顺序载体（见 enqueue）。以下各项不参与渲染，不放 data。
    this.writes = Promise.resolve();
    // 增删意图为 [词, true＝加入／false＝移除]。
    this.queued = []; // 已操作、其写入尚未完成的意图，按操作次序
    this.failed = new Map(); // 发送失败、随下一次增删重发的意图
    this.reads = 0; // 读取序号：成功写入后，写入前发出的读取作废
    this.reload();
  },
  methods: {
    // 界面名单＝已存名单叠上尚未落库的增删。缺失值（从未配置）＝空名单；已有值必为 JSON
    // 数组（写入全部经服务端规范化），不为不可能的坏值预置回退。
    show(stored) {
      const saved = stored ? JSON.parse(stored) : [];
      const unsaved = new Map([...this.failed, ...this.queued]);
      this.list = [
        ...saved.filter((word) => unsaved.get(word) !== false),
        ...[...unsaved].filter(([word, add]) => add && !saved.includes(word)).map(([word]) => word),
      ];
    },
    async reload() {
      const request = ++this.reads;
      const res = await fetch('/api/ui-prefs/waterfall_blacklist').catch(() => null);
      if (request !== this.reads) return;
      if (!res) {
        this.message = '读取失败（网络异常）';
        return;
      }
      if (!res.ok) {
        this.message = `读取失败（HTTP ${res.status}）`;
        return;
      }
      const body = await res.json();
      if (request === this.reads) this.show(body.value);
    },
    // 返回写入后的已存值；失败明示并返回 null。
    async send(method, payload) {
      let res;
      try {
        res = await fetch('/api/ui-prefs/waterfall_blacklist', {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } catch {
        // 网络层失败（服务不可达/重启）：只判这一次编辑，串行链继续——不因一次断网终止保存链。
        this.message = '保存失败（网络异常）';
        return null;
      }
      if (!res.ok) {
        this.message = `保存失败（HTTP ${res.status}）`; // 失败必须明示（§5 api.js 同口径）
        return null;
      }
      this.message = '';
      return (await res.json()).value;
    },
    // 写入串行：后一次提交排在前一次落库之后发出。
    enqueue(write) {
      this.writes = this.writes.then(write);
      return this.writes;
    },
    // 写入成功：按返回值重画并通知视图重建。
    settle(stored) {
      this.reads += 1;
      this.show(stored);
      bumpBlacklistRevision(); // 抽屉关闭后，已发出的保存回执仍会重建瀑布流。
    },
    // 一次增删只带自己的意图，外加排在它之前发送失败的；之后的操作归它们自己的写入。
    // 服务端把改动并入当前名单。
    submit(word, add) {
      const intent = [word, add];
      this.queued.push(intent);
      return this.enqueue(async () => {
        const changes = new Map([...this.failed, intent]);
        const words = (added) => [...changes].filter(([, value]) => value === added).map(([key]) => key);
        const stored = await this.send('PATCH', { changes: { add: words(true), remove: words(false) } });
        this.queued.shift(); // 写入串行，队首就是本次意图
        this.failed = stored === null ? changes : new Map();
        if (stored !== null) this.settle(stored);
      });
    },
    async add() {
      const word = this.draft.trim();
      if (word === '') return;
      if (!this.list.includes(word)) this.list.push(word);
      this.draft = '';
      await this.submit(word, true);
    },
    async remove(word) {
      this.list = this.list.filter((w) => w !== word);
      await this.submit(word, false);
    },
    // 复制/导出（seq 4）：名单→多行文本（每行一词、保持顺序）——本方法即该格式的唯一实现。
    async copy() {
      try {
        await navigator.clipboard.writeText(this.list.join('\n'));
        this.message = '名单已复制到剪贴板';
      } catch {
        this.message = '复制名单失败';
      }
    },
    // 导入（seq 4）：用户明确整份替换——剪贴板原文 PUT，按行拆分/去空白/去重保序的唯一实现＝
    // 服务端 importBlacklist。点击时即排队（读剪贴板的耗时不改变操作次序）；成功后，排在它
    // 之前而未落库的增删作废。
    importClipboard() {
      const reading = navigator.clipboard.readText().catch(() => null);
      return this.enqueue(async () => {
        const text = await reading;
        if (text === null) {
          this.message = '读取剪贴板失败';
          return;
        }
        const stored = await this.send('PUT', { value: text });
        if (stored === null) return;
        this.failed = new Map();
        this.settle(stored);
      });
    },
  },
};
</script>

<style scoped>
.blacklist-editor {
  font-size: var(--st-control-size);
}
.blacklist-editor__head {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-bottom: 4px;
}
.blacklist-editor__action {
  display: inline-flex;
  padding: 4px;
  border-radius: 4px;
}
.blacklist-editor__action:hover {
  background: var(--st-field);
}
.blacklist-editor__action svg {
  width: 18px;
  height: 18px;
  fill: currentColor;
}
.blacklist_combobox {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0 4px;
  padding: 4px 8px 0;
  border: 1px solid currentColor;
  border-radius: 20px;
}
.blacklist_combobox .v-chip {
  margin-bottom: 4px;
}
.blacklist_combobox input {
  flex: 1 1 8em;
  min-width: 0;
  min-height: 30px;
  margin-bottom: 4px;
  color: inherit;
}
</style>
