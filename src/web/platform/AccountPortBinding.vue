<template>
  <div class="account-binding">
    <form class="account-binding__controls" @submit.prevent="bind">
      <v-text-field v-model.trim="portText" inputmode="numeric" aria-label="本地代理端口"
        placeholder="本地代理端口" dense hide-details :disabled="busy" />
      <v-btn text small type="submit" :disabled="busy || !portText">绑定</v-btn>
      <v-btn v-for="port in boundPorts" :key="port" text small :disabled="busy" @click="unbind(port)">
        解绑 {{ port }}
      </v-btn>
    </form>
    <span v-if="message" role="status">{{ message }}</span>
  </div>
</template>

<script>
import { VTextField } from 'vuetify/lib/components';
import { requestPortAccount } from '../api.js';

const REASONS = Object.freeze({
  port_account_occupied: '该端口已有会话。若要替换，请先在仪表盘退出该端口账号。',
  port_account_changed: '端口绑定已变更',
  login_in_progress: '该端口正在登录，请稍后重试',
  no_credential: '账号缺少可用的保存凭据，请重新登录',
  account_not_found: '该账号已不存在',
});

export default {
  name: 'AccountPortBinding',
  components: { VTextField },
  props: {
    account: { type: Object, required: true },
    ports: { type: Array, required: true },
    refresh: { type: Function, required: true },
  },
  data: () => ({ portText: '', busy: false, message: '', controller: new AbortController() }),
  computed: {
    boundPorts() {
      return this.ports.filter(({ savedAccountUid }) => savedAccountUid === this.account.accountUid).map(({ port }) => port);
    },
  },
  beforeDestroy() {
    this.controller.abort();
  },
  methods: {
    bind() {
      const port = this.ports.find(({ port }) => String(port) === this.portText);
      if (!port) {
        this.message = '请输入与该平台匹配的本地代理端口';
        return;
      }
      return this.update(port.port, 'PUT', '绑定');
    },
    unbind(port) {
      return this.update(port, 'DELETE', '解绑');
    },
    async update(port, method, action) {
      if (this.busy) return;
      this.busy = true;
      this.message = '';
      const { signal } = this.controller;
      const { platform, accountUid } = this.account;
      try {
        await requestPortAccount(port, method, signal, { platform, accountUid });
        this.message = `已${action}端口 ${port}`;
      } catch (error) {
        if (!signal.aborted) this.message = `${action}失败：${REASONS[error.message] ?? error.message}`;
      } finally {
        if (!signal.aborted) {
          await this.refresh();
          this.busy = false;
        }
      }
    },
  },
};
</script>

<style scoped>
.account-binding {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-width: 100%;
}
.account-binding__controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.account-binding__controls .v-input {
  flex: 0 1 8em;
  min-width: 0;
}
</style>
