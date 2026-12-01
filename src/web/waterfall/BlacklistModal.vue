<template>
  <!-- B05 M2 黑名单模态（方案 §6.1 BlacklistModal.vue；seq 4 UI 段：名单复制/导入/增删；
       复用 SourceManagerModal 同类构件——自绘遮罩居中模态、Esc 只关模态）。过滤判定唯一
       权威在服务端 WF/FLT:applyBlacklist（本面只读写名单）；增删只提交改过的词（PATCH），
       剪贴板导入整份替换（PUT），由 WF/PREF:importBlacklist 唯一规范化，前端不复制拆分逻辑。 -->
  <div class="blacklist-modal" :style="cssVars" data-testid="blacklist-modal" role="dialog" aria-modal="true">
    <div class="blacklist-modal__mask" data-testid="blacklist-mask" @click="$emit('close')"></div>
    <div class="blacklist-modal__dialog">
      <div class="blacklist-modal__head">
        <span class="blacklist-modal__title" data-testid="blacklist-title">黑名单</span>
        <button type="button" class="blacklist-modal__btn" data-testid="blacklist-close" @click="$emit('close')">关闭</button>
      </div>
      <div class="blacklist_combobox blacklist-modal__body">
        <!-- 原件同类构件（冻结原件 :8810：v-chip label small outlined close）：条目＝可关闭的
             描边标签 chip，本工程对它的定制只有 margin-bottom:4px（L66 对 blacklist chip 唯一覆写）。 -->
        <v-chip
          v-for="word in list"
          :key="word"
          class="blacklist-modal__chip"
          data-testid="blacklist-chip"
          label
          small
          outlined
          close
          close-icon="×"
          @click:close="remove(word)"
        >{{ word }}</v-chip>
        <span v-if="list.length === 0" data-testid="blacklist-empty">名单为空：不隐藏任何标签</span>
      </div>
      <form class="blacklist-modal__form" data-testid="blacklist-form" @submit.prevent="add">
        <input
          v-model="draft"
          class="blacklist-modal__input"
          data-testid="blacklist-input"
          aria-label="新增黑名单词"
          placeholder="输入标签词后回车"
        />
        <button type="submit" class="blacklist-modal__btn" data-testid="blacklist-add">添加</button>
        <button type="button" class="blacklist-modal__btn" data-testid="blacklist-copy" @click="copy">复制名单</button>
        <button type="button" class="blacklist-modal__btn" data-testid="blacklist-import" @click="importClipboard">从剪贴板导入</button>
      </form>
      <div v-if="message" class="blacklist-modal__msg" data-testid="blacklist-message">{{ message }}</div>
    </div>
  </div>
</template>

<script>
import tokens from '../shell/tokens.json';

const WF = tokens.waterfall;

export default {
  name: 'BlacklistModal',
  props: {
    // 保存成功回执（seq 4/115「名单变更后视图重建」的通知通道）。由页面——本模态的宿主、
    // 关闭后仍存活的一方——持有重建义务：模态随 v-if 关闭销毁时 Vue 会清掉自身的事件订阅，
    // 在途保存迟到的 $emit 没有接收者，视图就停在旧名单的隐藏结果上（M2S13-02）。函数入参
    // 不随组件销毁失效，故「保存成功一次 → 重建一次」与模态是否还在无关；通知通道仍只有这一条。
    onSaved: { type: Function, required: true },
  },
  data() {
    return { list: [], draft: '', message: '' };
  },
  computed: {
    cssVars() {
      return {
        '--wf-action-bg': WF.actionButtonBackground,
        '--wf-action-fg': WF.actionButtonText,
        '--wf-radius': `${WF.cardRadiusPx}px`,
        '--wf-mask': WF.maskBackground,
        '--wf-modal-surface': WF.modalSurface,
        '--wf-input-border': WF.inputBorder,
      };
    },
  },
  created() {
    // 写入链尾：名单写入的唯一顺序载体（见 enqueue）。以下各项不参与渲染，不放 data。
    this.writes = Promise.resolve();
    // 增删意图为 [词, true＝加入／false＝移除]。
    this.queued = []; // 已操作、其写入尚未完成的意图，按操作次序
    this.failed = new Map(); // 发送失败、随下一次增删重发的意图
    this.reads = 0; // 读取序号：成功写入后，写入前发出的读取作废
    this.reload();
    this.onKey = (e) => {
      if (e.key === 'Escape') this.$emit('close'); // Esc 只关模态（同类构件一致）
    };
    document.addEventListener('keydown', this.onKey);
  },
  beforeDestroy() {
    document.removeEventListener('keydown', this.onKey);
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
      const res = await fetch('/api/ui-prefs/waterfall_blacklist');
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
        // 网络层失败（服务不可达/重启）：只判这一次编辑，串行链继续——不因一次断网终止本模态的保存能力。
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
      this.onSaved();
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
      await navigator.clipboard.writeText(this.list.map((w) => String(w)).join('\n'));
      this.message = '名单已复制到剪贴板';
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
.blacklist-modal {
  position: fixed;
  inset: 0;
  z-index: 100;
}
.blacklist-modal__mask {
  position: absolute;
  inset: 0;
  background: var(--wf-mask); /* L66 同款遮罩 rgba(0,0,0,.4) */
}
.blacklist-modal__dialog {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  min-width: 360px;
  max-width: 640px;
  padding: 16px;
  border-radius: var(--wf-radius);
  background: var(--wf-modal-surface); /* 亮色面（主题随 M3 扩展） */
  z-index: 101;
}
.blacklist-modal__head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}
.blacklist-modal__title {
  font-size: 16px;
  font-weight: 600;
}
.blacklist-modal__body {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  min-height: 40px;
  max-height: 240px;
  overflow-y: auto;
  margin-bottom: 8px;
}
.blacklist-modal__chip {
  margin-bottom: 4px; /* L66 对 blacklist chip 的唯一覆写（外观全部来自 v-chip 构件） */
}
.blacklist-modal__form {
  display: flex;
  gap: 4px;
}
.blacklist-modal__input {
  flex: 1;
  padding: 4px 8px;
  border: 1px solid var(--wf-input-border); /* L66 .preload_num 边框同款 */
  border-radius: 4px;
}
.blacklist-modal__btn {
  padding: 4px 12px;
  border: 0;
  border-radius: var(--wf-radius);
  background: var(--wf-action-bg);
  color: var(--wf-action-fg);
  font-size: 13px;
  cursor: pointer;
}
.blacklist-modal__msg {
  margin-top: 8px;
  font-size: 13px;
}
</style>
