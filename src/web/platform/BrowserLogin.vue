<template>
  <div class="browser-login" :class="{ 'browser-login--expanded': directImport || flow }">
    <v-btn text small type="button" :data-testid="testId"
      :disabled="disabled || busy || importing || Boolean(flow)" @click="start">{{ label }}</v-btn>
    <div v-if="flow" class="browser-login__link">
      <code>{{ flow.loginUrl }}</code>
      <v-btn text small type="button" :disabled="busy" @click="operate('copy')">复制链接</v-btn>
      <v-btn text small type="button" :disabled="busy" @click="operate('reopen')">重新打开</v-btn>
      <v-btn text small type="button" :disabled="busy" @click="operate('cancel')">取消登录</v-btn>
    </div>
    <p v-if="directImport || flow" class="browser-login__guide">在系统浏览器登录后，请选择 Cookie 文件或粘贴 Cookie，再点击「导入并校验」。</p>
    <details v-if="directImport || flow" class="browser-login__guide">
      <summary>如何复制 Cookie</summary>
      登录后，在目标站点打开开发者工具的「网络」面板并刷新页面。选择一条发往该站点的请求，从「请求标头」复制 Cookie 的值，再回到这里粘贴。
    </details>
    <CookieImport v-if="directImport || flow" :platform-name="platformName" :disabled="disabled || busy"
      :submit-cookie="importCookie" :refresh="completeImport" @pending="importing = $event" />
    <span v-if="message" class="browser-login__status" data-testid="browser-login-message" role="status">{{ message }}</span>
  </div>
</template>

<script>
import { cancelBrowserLogin, reopenLogin } from '../api.js';
import CookieImport from './CookieImport.vue';

export default {
  name: 'BrowserLogin',
  components: { CookieImport },
  props: {
    disabled: Boolean,
    directImport: Boolean,
    testId: String,
    label: { type: String, required: true },
    platformName: { type: String, required: true },
    submit: { type: Function, required: true },
    refresh: { type: Function, required: true },
  },
  data: () => ({ flow: null, busy: false, importing: false, message: '', controller: new AbortController() }),
  watch: {
    flow(value) { this.$emit('flow', value); },
    busy(value) { this.$emit('busy', value); },
  },
  beforeDestroy() { this.controller.abort(); },
  methods: {
    clear() {
      this.flow = null;
      this.message = '';
      this.importing = false;
    },
    importCookie(cookie, signal) {
      return this.submit({ cookie, flowId: this.flow?.flowId }, signal);
    },
    async completeImport() {
      try {
        await this.refresh();
      } finally {
        this.clear();
      }
    },
    feedback({ openError }) {
      this.message = openError ? '无法打开无痕窗口，请复制登录链接到无痕窗口或重试' : '已请求打开无痕窗口，请在登录后导入 Cookie';
    },
    start() {
      if (this.disabled || this.busy || this.importing || this.flow) return;
      return this.run(async (signal) => {
        const flow = await this.submit({}, signal);
        if (flow.status === 'failed') throw new Error(flow.reason);
        this.flow = flow;
        this.feedback(flow);
      });
    },
    operate(action) {
      const { flowId, loginUrl } = this.flow;
      return this.run(async (signal) => {
        if (action === 'copy') {
          await navigator.clipboard.writeText(loginUrl);
          this.message = '已复制登录链接';
        } else if (action === 'cancel') {
          await cancelBrowserLogin(flowId, signal);
          this.clear();
          this.message = '已取消登录';
        } else {
          this.feedback(await reopenLogin(flowId, signal));
        }
      });
    },
    async run(action) {
      const { signal } = this.controller;
      this.busy = true;
      try {
        await action(signal);
      } catch (error) {
        if (signal.aborted) return;
        if (error.message === 'login_finished') this.clear();
        this.message = `登录操作失败：${error.message}`;
      } finally {
        this.busy = false;
      }
    },
  },
};
</script>

<style scoped>
.browser-login, .browser-login__link { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; min-width: 0; }
.browser-login--expanded { flex-basis: 100%; }
.browser-login__link, .browser-login__guide, .browser-login__status { flex-basis: 100%; }
.browser-login__link { overflow-wrap: anywhere; }
.browser-login__guide { margin: 0; }
</style>
