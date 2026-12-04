<template>
  <form class="cookie-import" :aria-label="`${platformName} Cookie 导入`" @submit.prevent="submit">
    <v-text-field v-model="cookie" :aria-label="`${platformName} Cookie`" :placeholder="`粘贴 ${platformName} Cookie`"
      type="password" autocomplete="off" dense hide-details :disabled="disabled || pending" />
    <input ref="file" type="file" accept=".txt,text/plain" :aria-label="`${platformName} Cookie 文件`"
      hidden :disabled="disabled || pending" @change="selectFile" />
    <v-btn text small type="button" :disabled="disabled || pending" @click="$refs.file.click()">选择 Cookie 文件</v-btn>
    <span v-if="file">{{ file.name }}</span>
    <v-btn text small type="submit" :disabled="disabled || pending || (!file && !cookie.trim())">导入并校验</v-btn>
    <span v-if="message" class="cookie-import__status" role="status">{{ message }}</span>
  </form>
</template>

<script>
import { VTextField } from 'vuetify/lib/components';

const REASONS = Object.freeze({
  invalid_cookie: 'Cookie 格式无效',
  invalid_login_proxy_port: '校验代理端口无效，请输入 1 至 65535 之间且未分配给其他平台的端口',
  requires_login: 'Cookie 已失效，请重新登录后导出',
  identity_mismatch: '无法确认平台登录身份',
  status_403: '平台拒绝会话校验（HTTP 403）',
  timeout: '会话校验超时',
  connection: '无法建立会话校验连接',
  verify_failed: '无法完成会话校验',
  login_in_progress: '当前已有登录操作，请完成后重试',
});

export default {
  name: 'CookieImport',
  components: { VTextField },
  props: {
    disabled: Boolean,
    platformName: { type: String, required: true },
    submitCookie: { type: Function, required: true },
    refresh: { type: Function, required: true },
  },
  data: () => ({ cookie: '', file: null, pending: false, message: '' }),
  created() {
    this.controller = new AbortController();
  },
  beforeDestroy() {
    this.controller.abort();
  },
  methods: {
    selectFile(event) {
      this.file = event.target.files[0] ?? null;
      if (this.file) this.cookie = '';
      event.target.value = '';
    },
    async submit() {
      if (this.disabled || this.pending || (!this.file && !this.cookie.trim())) return;
      const { signal } = this.controller;
      this.pending = true;
      this.$emit('pending', true);
      this.message = '正在校验 Cookie';
      try {
        const cookie = this.cookie.trim() || (await this.file.text()).trim();
        signal.throwIfAborted();
        const result = await this.submitCookie(cookie, signal);
        signal.throwIfAborted();
        if (result.status !== 'success') throw new Error(result.detail ?? result.reason);
        this.cookie = '';
        this.file = null;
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
