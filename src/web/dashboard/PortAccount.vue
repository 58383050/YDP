<template>
  <section class="port-account" data-testid="port-account" aria-label="端口账号">
    <span v-if="account" class="port-account__identity" :title="account.email || account.accountUid">
      {{ account.email || account.accountUid }}
    </span>
    <span v-if="account" class="port-account__identity" :title="account.name">{{ account.name }}</span>
    <span v-else-if="loaded">尚未登录</span>
    <span v-else-if="busy">正在读取端口账号</span>
    <v-btn v-if="!loaded && message" text small @click="loadAccount">重试读取</v-btn>
    <template v-else>
      <v-btn text small :disabled="busy || !loaded" @click="login">{{ account ? '重新登录' : '登录' }}</v-btn>
      <v-btn text small :disabled="busy || !account" @click="logout">退出</v-btn>
    </template>
    <span v-if="message" class="port-account__message" role="status">{{ message }}</span>
  </section>
</template>

<script>
import { requestPortAccount, waitForLogin } from '../api.js';

export default {
  name: 'PortAccount',
  props: { port: { type: Number, required: true } },
  data: () => ({ account: null, loaded: false, busy: false, message: '', controller: new AbortController() }),
  mounted() {
    this.loadAccount();
  },
  beforeDestroy() {
    this.controller.abort();
  },
  methods: {
    loadAccount() {
      return this.run(() => this.readAccount());
    },
    async requestAccount(method = 'GET') {
      return requestPortAccount(this.port, method, this.controller.signal);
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
        if (flow.status === 'failed') {
          if (flow.reason === 'status_403') {
            this.message = '代理端口会话校验被拒绝（HTTP 403）';
            return;
          }
          throw new Error(flow.reason === 'timeout' ? '代理端口会话校验超时' : flow.reason);
        }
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

<style scoped>
.port-account {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0 var(--dash-gap);
  min-width: 0;
  font-size: var(--dash-control-size);
}
.port-account__identity {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.port-account__message {
  flex-basis: 100%;
  overflow-wrap: anywhere;
}
</style>
