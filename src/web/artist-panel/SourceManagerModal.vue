<template>
  <!-- seq 126（绑定入口②）：画师行「＋」打开的来源管理，屏幕居中独立模态；侧栏保持展开与
       勾选/滚动位置。Esc 只关模态（侧栏不受影响），模态打开时拦截焦点与后台点击。
       新增来源只经 POST /accounts（与候选确认并列的唯二人工绑定入口），修改/标无效/删除
       走既有 PATCH/DELETE；打开与编辑不触发筛选、跳转或自动查新。 -->
  <div class="source-modal" :style="cssVars" data-testid="source-manager" role="dialog" aria-modal="true" aria-labelledby="source-manager-title">
    <div class="source-modal__mask" data-testid="source-manager-mask"></div>
    <div ref="dialog" class="source-modal__dialog">
      <div class="source-modal__head">
        <span id="source-manager-title" class="source-modal__title" data-testid="source-manager-title">来源管理 · {{ artistName }}</span>
        <button type="button" class="source-modal__btn" data-testid="source-manager-close" @click="$emit('close')">关闭</button>
      </div>

      <ul class="source-modal__list" data-testid="source-manager-accounts">
        <li v-for="account in accounts" :key="account.id" class="source-modal__item" data-testid="source-manager-account">
          <span class="source-modal__field" data-testid="source-manager-platform">{{ account.platform }}</span>
          <span class="source-modal__field" data-testid="source-manager-uid">{{ account.accountUid }}</span>
          <input
            v-if="editingId === account.id"
            v-model="editingName"
            class="source-modal__input"
            data-testid="source-manager-rename-input"
            aria-label="显示名"
          />
          <span v-else class="source-modal__field" data-testid="source-manager-name">{{ account.displayName || '（无显示名）' }}</span>
          <span class="source-modal__field" data-testid="source-manager-status">{{ statusLabel(account) }}</span>
          <div class="source-modal__actions">
            <button v-if="editingId === account.id" type="button" class="source-modal__btn" data-testid="source-manager-rename-save" @click="rename(account.id)">保存</button>
            <button v-else type="button" class="source-modal__btn" data-testid="source-manager-rename" @click="startRename(account)">修改显示名</button>
            <button
              v-if="account.status === 'active'"
              type="button"
              class="source-modal__btn"
              data-testid="source-manager-invalidate"
              @click="changeStatus(account.id, 'pending_archive')"
            >标无效</button>
            <button
              v-if="account.status === 'pending_archive'"
              type="button"
              class="source-modal__btn"
              data-testid="source-manager-restore"
              @click="changeStatus(account.id, 'active')"
            >恢复</button>
            <button
              v-if="isReviewable(account)"
              type="button"
              class="source-modal__btn"
              data-testid="source-manager-review"
              @click="reviewArchived(account.id)"
            >复查恢复</button>
            <button type="button" class="source-modal__btn" data-testid="source-manager-delete" @click="remove(account.id)">删除</button>
          </div>
        </li>
        <li v-if="accounts.length === 0" class="source-modal__empty" data-testid="source-manager-empty">该画师暂无已绑定账号</li>
      </ul>

      <!-- seq 1：缺失来源提醒与暂缓，紧邻「新增来源」。 -->
      <SourceReminders :artist-id="artistId" :accounts="accounts" />

      <form class="source-modal__form" data-testid="source-manager-form" @submit.prevent="add">
        <span class="source-modal__label">新增来源</span>
        <select v-model="form.platform" class="source-modal__input" data-testid="source-manager-new-platform" aria-label="平台">
          <option v-for="site in platforms" :key="site" :value="site">{{ site }}</option>
        </select>
        <input v-model.trim="form.accountUid" class="source-modal__input" data-testid="source-manager-new-uid" placeholder="稳定账号 UID" aria-label="稳定账号 UID" />
        <input v-model.trim="form.displayName" class="source-modal__input" data-testid="source-manager-new-name" placeholder="显示名（可选）" aria-label="显示名" />
        <button type="submit" class="source-modal__btn" data-testid="source-manager-add" :disabled="busy">添加</button>
      </form>

      <div v-if="error" class="source-modal__error" data-testid="source-manager-error" role="alert">{{ error }}</div>
    </div>
  </div>
</template>

<script>
import tokens from '../shell/tokens.json';
import SourceReminders from './SourceReminders.vue';

const STATUS = { active: '正常', pending_archive: '待归档确认', archived: '已归档' };
const FOCUSABLE = 'button, input, select, textarea, a[href]';

export default {
  name: 'SourceManagerModal',
  components: { SourceReminders },
  props: {
    artistId: { type: Number, required: true },
    // 侧栏读取面（同一份数据源，不另建本地副本）。
    panel: { type: Object, default: () => ({ artists: [] }) },
    refresh: { type: Function, default: () => Promise.resolve() },
  },
  data() {
    return { form: { platform: 'P', accountUid: '', displayName: '' }, editingId: null, editingName: '', busy: false, error: '' };
  },
  computed: {
    platforms() {
      return this.panel.bindingSources;
    },
    row() {
      return (this.panel.artists ?? []).find((artist) => artist.artistId === this.artistId) ?? null;
    },
    artistName() {
      return this.row === null ? '' : this.row.name;
    },
    accounts() {
      return this.row === null ? [] : this.row.accounts;
    },
    cssVars() {
      // 与侧栏/日志同一读取点：暗色冷启动与运行时切换都由 $vuetify.theme.dark 取值。
      const palette = this.$vuetify.theme.dark === true ? tokens.colors.dark : tokens.colors.light;
      return {
        '--sm-border': palette.border,
        '--sm-bg': palette.background,
        '--sm-mask': palette.text,
        '--sm-radius': `${tokens.layout.radiusPx}px`,
        '--sm-gap': `${tokens.layout.gapPx}px`,
        // 模态宿主在 App 层，不在侧栏子树内：此处补齐同一组 token 变量（值仍只来自 tokens.json）。
        '--ap-gap': `${tokens.layout.gapPx}px`,
        '--ap-radius': `${tokens.layout.radiusPx}px`,
        '--ap-body-size': `${tokens.layout.bodyFontSizePx}px`,
        '--ap-control-size': `${tokens.layout.controlFontSizePx}px`,
      };
    },
  },
  mounted() {
    window.addEventListener('keydown', this.onKeydown);
    const first = this.$refs.dialog.querySelector(FOCUSABLE);
    if (first) first.focus();
  },
  beforeDestroy() {
    window.removeEventListener('keydown', this.onKeydown);
  },
  methods: {
    statusLabel(account) {
      return this.isReviewable(account) ? STATUS.archived : STATUS[account.status] ?? account.status;
    },
    isReviewable(account) {
      return account.health?.state === 'disabled' && account.archiveConfirmed !== true;
    },
    // Esc 只关本模态；侧栏的延迟收起由 ArtistPanel 在 modalOpen 时暂停（seq 126/127）。
    onKeydown(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        this.$emit('close');
        return;
      }
      if (event.key !== 'Tab') return;
      // 焦点圈定在模态内（首尾循环），后台控件不可达。
      const items = [...this.$refs.dialog.querySelectorAll(FOCUSABLE)].filter((el) => !el.disabled);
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
    startRename(account) {
      this.editingId = account.id;
      this.editingName = account.displayName;
    },
    // 请求体只由调用方传入同源 /api 字面量（fetch 首参为 '/api/…' 字面量，§5.3 守卫口径）。
    send(request, done) {
      this.error = '';
      this.busy = true;
      return request()
        .then((res) => res.json().then((body) => ({ ok: res.ok, body })))
        .then(({ ok, body }) => {
          if (!ok) {
            this.error = `未生效（${body.error ?? 'unknown'}）`;
            return null;
          }
          return this.refresh().then(() => body);
        })
        .catch(() => {
          this.error = '保存失败，请重试。';
          return null;
        })
        .then((body) => {
          this.busy = false;
          if (typeof done === 'function') done(body);
          return body;
        });
    },
    rename(accountId) {
      this.send(() =>
        fetch(`/api/accounts/${accountId}`, {
          method: 'PATCH',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ displayName: this.editingName }),
        }),
        (body) => {
          if (body !== null) this.editingId = null;
        },
      );
    },
    changeStatus(accountId, status) {
      this.send(() =>
        fetch(`/api/accounts/${accountId}`, {
          method: 'PATCH',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ status }),
        }),
      );
    },
    // PF-117/945：归档账号的恢复入口经账号健康域复查决策，不再直写 active。
    reviewArchived(accountId) {
      this.send(
        () => fetch(`/api/accounts/${accountId}/archived-review`, { method: 'POST' }),
        (body) => {
          if (body !== null && body.restored === 0) this.error = '复查未确认恢复，账号保持归档。';
        },
      );
    },
    remove(accountId) {
      this.send(() => fetch(`/api/accounts/${accountId}`, { method: 'DELETE' }));
    },
    // 绑定入口②：人工新增来源（writeBinding，manual；与候选确认同一条写路径）。
    add() {
      if (this.form.accountUid === '') {
        this.error = '请填写稳定账号 UID。';
        return;
      }
      this.send(
        () =>
          fetch('/api/accounts', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              artistId: this.artistId,
              platform: this.form.platform,
              accountUid: this.form.accountUid,
              displayName: this.form.displayName,
            }),
          }),
        (body) => {
          if (body === null) return;
          this.form = { platform: this.form.platform, accountUid: '', displayName: '' };
          this.$emit('added', { artistId: this.artistId, name: this.artistName });
        },
      );
    },
  },
};
</script>

<style scoped>
.source-modal {
  position: fixed;
  inset: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: center;
}
.source-modal__mask {
  position: absolute;
  inset: 0;
  background: var(--sm-mask);
  opacity: 0.35;
}
.source-modal__dialog {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--sm-gap);
  width: min(90vw, 32em);
  max-height: 80vh;
  overflow-y: auto;
  padding: var(--sm-gap);
  border: 1px solid var(--sm-border);
  border-radius: var(--sm-radius);
  background: var(--sm-bg);
  font-size: var(--ap-control-size);
}
.source-modal__head {
  display: flex;
  align-items: center;
  gap: var(--sm-gap);
}
.source-modal__title {
  font-size: var(--ap-body-size);
}
.source-modal__list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: var(--sm-gap);
}
.source-modal__item {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--sm-gap);
  padding: var(--sm-gap);
  border: 1px solid var(--sm-border);
  border-radius: var(--sm-radius);
}
.source-modal__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sm-gap);
  margin-left: auto;
}
.source-modal__form {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--sm-gap);
}
.source-modal__btn {
  padding: 2px 8px;
  font: inherit;
  color: inherit;
  border: 1px solid var(--sm-border);
  border-radius: var(--sm-radius);
  background: transparent;
  cursor: pointer;
}
.source-modal__input {
  padding: 2px 6px;
  font: inherit;
  color: inherit;
  border: 1px solid var(--sm-border);
  border-radius: var(--sm-radius);
  background: var(--sm-bg);
}
.source-modal__field {
  word-break: break-all;
}
.source-modal__empty {
  opacity: 0.7;
}
.source-modal__error {
  color: inherit;
}
</style>
