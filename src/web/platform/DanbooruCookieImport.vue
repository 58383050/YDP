<template>
  <form class="cookie-import" @submit.prevent="submit">
    <v-text-field v-model="cookie" aria-label="Danbooru Cookie" placeholder="粘贴 Danbooru Cookie"
      type="password" autocomplete="off" dense hide-details :disabled="disabled || pending" />
    <v-btn text small type="submit" :disabled="disabled || pending || !cookie.trim()">导入 Cookie</v-btn>
    <span v-if="message" class="cookie-import__status" role="status">{{ message }}</span>
  </form>
</template>

<script>
import { VTextField } from 'vuetify/lib/components';

const REASONS = Object.freeze({
  invalid_cookie: 'Cookie 格式无效',
  requires_login: 'Cookie 已失效，请重新登录 Danbooru 后复制',
  identity_mismatch: '无法确认 Danbooru 登录身份',
  status_403: 'Danbooru 拒绝会话校验（HTTP 403）',
  timeout: '会话校验超时',
  login_in_progress: '当前已有登录操作，请完成后重试',
});

export default {
  name: 'DanbooruCookieImport',
  components: { VTextField },
  props: {
    disabled: Boolean,
    submitCookie: { type: Function, required: true },
    refresh: { type: Function, required: true },
  },
  data: () => ({ cookie: '', pending: false, message: '' }),
  created() {
    this.controller = new AbortController();
  },
  beforeDestroy() {
    this.controller.abort();
  },
  methods: {
    async submit() {
      if (this.disabled || this.pending || !this.cookie.trim()) return;
      const { signal } = this.controller;
      this.pending = true;
      this.$emit('pending', true);
      this.message = '正在校验 Cookie';
      try {
        const result = await this.submitCookie(this.cookie, signal);
        signal.throwIfAborted();
        if (result.status !== 'success') throw new Error(result.reason);
        this.cookie = '';
        this.message = 'Cookie 已导入';
        try {
          await this.refresh();
        } catch (error) {
          if (!signal.aborted) this.message = `Cookie 已导入，账号状态刷新失败：${error.message}`;
        }
      } catch (error) {
        if (!signal.aborted) this.message = `导入失败：${REASONS[error.message] ?? error.message}`;
      } finally {
        this.pending = false;
        if (!signal.aborted) this.$emit('pending', false);
      }
    },
  },
};
</script>

<style scoped>
.cookie-import {
  display: flex;
  flex: 1 1 100%;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.cookie-import .v-input { min-width: 0; }
.cookie-import__status { flex-basis: 100%; }
</style>
