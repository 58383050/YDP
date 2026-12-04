<template>
  <section data-testid="port-account" aria-label="端口账号">
    <div v-if="account">
      <div>名字：{{ account.name || '未知' }}</div>
      <div>邮箱：{{ account.email || '未获取' }}</div>
    </div>
    <div v-else>{{ loaded ? '尚未登录' : '正在读取端口账号' }}</div>
    <v-btn text small :disabled="busy || !loaded || !!account" @click="login">登录</v-btn>
    <v-btn text small :disabled="busy || !account" @click="logout">退出</v-btn>
    <div v-if="message" role="status">{{ message }}</div>
  </section>
</template>

<script>
import { waitForLogin } from '../api.js';

export default {
  name: 'PortAccount',
  props: { port: { type: Number, required: true } },
  data: () => ({ account: null, loaded: false, busy: false, message: '', controller: new AbortController() }),
  mounted() {
    this.run(() => this.readAccount());
  },
  beforeDestroy() {
    this.controller.abort();
  },
  methods: {
    async requestAccount(method = 'GET') {
      const response = await fetch(`/api/platform/ports/${this.port}/account`, {
        method,
        signal: this.controller.signal,
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || `HTTP ${response.status}`);
      return body;
    },
    async readAccount() {
      this.account = await this.requestAccount();
      this.loaded = true;
    },
    async run(action) {
      this.busy = true;
      this.message = '';
      try {
        await action();
      } catch (error) {
        if (!this.controller.signal.aborted) this.message = `端口账号操作失败（${error.message}）`;
      } finally {
        this.busy = false;
      }
    },
    login() {
      return this.run(async () => {
        const started = await this.requestAccount('POST');
        this.message = '请在打开的浏览器中完成登录';
        const flow = await waitForLogin(started, this.controller.signal);
        if (flow.status === 'failed') throw new Error(flow.reason);
        await this.readAccount();
        this.message = '';
      });
    },
    logout() {
      return this.run(async () => {
        await this.requestAccount('DELETE');
        await this.readAccount();
      });
    },
  },
};
</script>
