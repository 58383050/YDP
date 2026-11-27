<template>
  <!-- 页码输入框（seq 111/114/116/117/118；方案 §5.2）：草稿与已提交页分离，输入不改画面；
       只有 WaterfallPage 提交成功才同时改页码与画面。失焦/Esc 丢草稿并恢复真实页。 -->
  <span class="page-input">
    <span class="page-input__label">第</span>
    <input
      ref="input"
      class="page-input__field"
      type="text"
      inputmode="numeric"
      autocomplete="off"
      data-testid="page-input"
      aria-label="页码"
      :value="display"
      @focus="onFocus"
      @blur="onBlur"
      @input="onInput"
      @keydown="onKeydown"
      @compositionstart="composing = true"
      @compositionend="composing = false"
    />
    <span class="page-input__label">/ {{ wf.pageCount || '—' }} 页</span>
    <span v-if="pending !== null" class="page-input__hint" data-testid="page-pending" role="status">
      正在准备第 {{ pending }} 页
    </span>
    <span v-else-if="error !== ''" class="page-input__hint" data-testid="page-input-error" role="alert">
      {{ error }}
    </span>
  </span>
</template>

<script>
import { getWaterfallUi } from '../shell/store.js';
import { parseDraft } from '../shell/page-input-model.js';
import { resolveKey } from '../shell/hotkeys.js';

export default {
  name: 'PageInput',
  data() {
    // mine＝当前草稿是本次提交的目标：提交成功后由真实页回写草稿（等待期间不改写）。
    return { focused: false, draft: '', error: '', composing: false, mine: false };
  },
  watch: {
    // 本次意图收口＝一次提交结束（seq 114）：清槽后把草稿回写为真实已提交页，含超界夹取后的
    // 真末页。判定不收在 `wf.page` 变化上——夹取结果与当前页同值时 setWaterfallView 写入同值，
    // Vue 不回调，输入框会残留用户提交的大数。等待期槽非空、不做改写（草稿仍是唯一草稿来源）；
    // 失败/取消同样清槽，画面与页未变，故回写值即原已提交页。
    'wf.seekRequest'(req) {
      if (req !== null || !this.mine) return;
      this.mine = false;
      this.draft = String(this.wf.page);
    },
  },
  computed: {
    wf() {
      return getWaterfallUi();
    },
    // 未编辑时显示真实已提交页；编辑时显示草稿（不被等待中的服务端结果改写）。
    display() {
      return this.focused ? this.draft : String(this.wf.page);
    },
    // 「正在准备第 N 页」由 seekRequest 派生（不新增状态）；槽清空即同帧消失。
    pending() {
      return this.wf.seekRequest === null ? null : this.wf.seekRequest.target;
    },
  },
  methods: {
    onFocus() {
      this.focused = true;
      this.draft = String(this.wf.page);
      this.error = '';
    },
    // 自然失焦：丢弃未提交草稿并恢复真实页；不写也不清已提交跳转（cancel 语义）。
    onBlur() {
      this.focused = false;
      this.draft = '';
      this.error = '';
    },
    onInput(event) {
      this.draft = event.target.value;
      this.error = '';
    },
    onKeydown(event) {
      if (event.key === 'Escape') {
        // Esc 只丢草稿：不拦事件（不劫持模态/详情优先级，也绝不成为 S12 退出触发）。
        this.draft = String(this.wf.page);
        this.error = '';
        return;
      }
      if (this.composing) return; // IME 组合期间不翻页
      const { action, handled } = resolveKey('pageInput', event);
      if (!handled) return;
      if (action === 'pageInput.submit') {
        event.preventDefault();
        this.submit();
      } else if (action === 'pageInput.prev' || action === 'pageInput.next') {
        event.preventDefault();
        if (event.repeat) return; // 按住不重复发请求
        this.step(action === 'pageInput.prev' ? -1 : 1);
      }
      // caretLeft / caretRight / selectText：保留浏览器原生光标移动与选词，不拦默认行为。
    },
    // 只写 seekRequest（不改 page）：target 由两阶段解析决定；overflow 交服务端夹到真末页。
    request(target) {
      const wf = this.wf;
      this.mine = true;
      wf.seekRequest = { target, seq: (wf.seekRequest?.seq ?? 0) + 1, version: wf.version };
    },
    submit() {
      const parsed = parseDraft(this.draft);
      if (parsed.kind === 'empty' || parsed.kind === 'invalid') {
        this.error = parsed.kind === 'empty' ? '请输入页码' : '请输入正整数页码';
        return; // 不导航、不请求、保持最后成功提交的页面
      }
      this.error = '';
      this.request(parsed.kind === 'overflow' ? Number.MAX_SAFE_INTEGER : parsed.page);
    },
    // ↑/↓：有合法草稿按其值，否则按当前已提交页；首页不造第 0 页，已知末页不越过。
    step(delta) {
      const parsed = parseDraft(this.draft);
      const base = parsed.kind === 'valid' ? parsed.page : this.wf.page;
      const next = base + delta;
      if (next < 1) return;
      if (this.wf.pageCount > 0 && next > this.wf.pageCount) return;
      this.draft = String(next);
      this.request(next);
    },
  },
};
</script>

<style scoped>
.page-input {
  display: inline-flex;
  align-items: center;
  gap: var(--tb-gap);
  white-space: nowrap;
}
.page-input__field {
  width: 4.5em;
  padding: 2px 6px;
  font: inherit;
  color: inherit;
  border: 1px solid var(--tb-border);
  border-radius: var(--tb-radius);
  background: transparent;
  text-align: right;
}
.page-input__hint {
  opacity: 0.75;
}
</style>
