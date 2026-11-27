<template>
  <!-- B05 M2 黑名单模态（方案 §6.1 BlacklistModal.vue；seq 4 UI 段：名单复制/导入/增删；
       复用 SourceManagerModal 同类构件——自绘遮罩居中模态、Esc 只关模态）。过滤判定唯一
       权威在服务端 WF/FLT:applyBlacklist（本面只读写名单）；导入文本经既有 PUT 端点由
       WF/PREF:importBlacklist 唯一规范化（M2 seq 4 接线），前端不复制拆分逻辑。 -->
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
    // 写入链尾：名单写入的唯一顺序载体（见 enqueue）。不在 data 里——它不参与渲染。
    this.writes = Promise.resolve();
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
    async reload() {
      const res = await fetch('/api/ui-prefs/waterfall_blacklist');
      if (!res.ok) {
        this.message = `读取失败（HTTP ${res.status}）`;
        return;
      }
      const body = await res.json();
      // 缺失值（从未配置）＝空名单；已有值必为 JSON 数组——生产写入全部经服务端
      // WF/PREF:validatePrefValue 规范化后才落库（prefs.js 唯一写者），读取面不为上游
      // 不可能产出的坏值预置回退（第 4 项：不写不可达分支）。
      this.list = body.value ? JSON.parse(body.value) : [];
    },
    async put(value) {
      let res;
      try {
        res = await fetch('/api/ui-prefs/waterfall_blacklist', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ value }),
        });
      } catch {
        // 网络层失败（服务不可达/重启）：只判这一次编辑，串行链继续——不因一次断网终止本模态的保存能力。
        this.message = '保存失败（网络异常）';
        return false;
      }
      if (!res.ok) {
        this.message = `保存失败（HTTP ${res.status}）`; // 失败必须明示（§5 api.js 同口径）
        return false;
      }
      this.message = '';
      return true;
    },
    // 保存名单（编辑面的唯一提交入口）：写入串行——后一次提交排在前一次落库之后发出，
    // 携带的是该次编辑当时的名单。交错的添加/删除因此不会被较早的请求覆盖；名单仍只有
    // this.list 一份，不另存待生效副本、不新建通用队列层。
    enqueue(value) {
      this.writes = this.writes.then(async () => {
        if (await this.put(value)) this.onSaved();
      });
      return this.writes;
    },
    persist() {
      return this.enqueue(this.list.slice()); // 快照该次编辑的名单，避免后续 push 改写已排队的值
    },
    async add() {
      const word = this.draft.trim();
      if (word === '') return;
      if (!this.list.includes(word)) this.list.push(word);
      this.draft = '';
      await this.persist();
    },
    async remove(word) {
      this.list = this.list.filter((w) => w !== word);
      await this.persist();
    },
    // 复制/导出（seq 4）：名单→多行文本（每行一词、保持顺序）——本方法即该格式的唯一实现。
    async copy() {
      await navigator.clipboard.writeText(this.list.map((w) => String(w)).join('\n'));
      this.message = '名单已复制到剪贴板';
    },
    // 导入（seq 4）：剪贴板多行文本原样 PUT——按行拆分/去空白/去重保序的唯一实现 =
    // WF/PREF:importBlacklist（服务端 validatePrefValue 字符串分支，M2 seq 4 接线）。
    async importClipboard() {
      const text = await navigator.clipboard.readText();
      await this.enqueue(text); // 原文交服务端唯一规范化（成功时已回调 onSaved）
      await this.reload(); // 回读规范化后的名单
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
