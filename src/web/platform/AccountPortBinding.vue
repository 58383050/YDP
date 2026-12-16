<template>
  <div class="account-binding">
    <div class="account-binding__controls">
      <v-btn text small type="button" :aria-expanded="open" :disabled="busy || account.enabled === false" @click="toggle">端口绑定</v-btn>
      <v-btn v-for="port in boundPorts" :key="port" text small :disabled="busy" @click="unbind(port)">解绑 {{ portLabel(port) }}</v-btn>
    </div>
    <form v-if="open" class="account-binding__controls" @submit.prevent="bind">
      <template v-if="creating">
        <input v-model.number="newPort" type="number" required min="1" max="65535" aria-label="新端口号" placeholder="新端口号" />
        <v-btn text small type="submit" :disabled="busy">新建并绑定</v-btn>
      </template>
      <template v-else>
        <select v-if="ports.length" v-model="selected" aria-label="已有端口">
          <option v-for="entry in ports" :key="entry.port" :value="entry.port" :disabled="!!entry.savedAccountUid">{{ portLabel(entry.port) }}{{ entry.savedAccountUid ? '（已绑定）' : '' }}</option>
        </select>
        <span v-else>本站暂无端口</span>
        <v-btn text small type="submit" :disabled="busy || !available">绑定</v-btn>
      </template>
      <v-btn text small type="button" :disabled="busy" @click="creating = !creating">{{ creating ? '返回' : '新建端口' }}</v-btn>
    </form>
    <span v-if="message" role="status">{{ message }}</span>
  </div>
</template>

<script>
import { requestPortAccount } from '../api.js';
import { portLabel } from '../../shared/site-egress.js';

const REASONS = Object.freeze({
  port_occupied: '该端口已占用',
  port_account_occupied: '该端口已有会话。若要替换，请先解绑该端口。',
  port_account_changed: '端口绑定已变更',
  login_in_progress: '该端口正在登录，请稍后重试',
  no_credential: '账号缺少可用的保存凭据，请重新登录',
  account_not_found: '该账号已不存在',
});

export default {
  name: 'AccountPortBinding',
  props: {
    account: { type: Object, required: true },
    ports: { type: Array, required: true },
    refresh: { type: Function, required: true },
  },
  data: () => ({ open: false, creating: false, newPort: '', selected: null, busy: false, message: '', controller: new AbortController() }),
  computed: {
    available() { return this.ports.some(entry => entry.port === this.selected && !entry.savedAccountUid); },
    boundPorts() {
      return this.ports.filter(({ savedAccountUid }) => savedAccountUid === this.account.accountUid).map(({ port }) => port);
    },
  },
  beforeDestroy() {
    this.controller.abort();
  },
  methods: {
    portLabel,
    toggle() {
      this.open = !this.open;
      this.creating = false;
      this.message = this.newPort = '';
      this.selected = this.ports.find(entry => !entry.savedAccountUid)?.port;
      if (this.open) this.refresh();
    },
    bind() {
      if (this.creating) return this.update(this.newPort, 'PUT', '新建并绑定', true);
      if (this.available) return this.update(this.selected, 'PUT', '绑定');
    },
    unbind(port) {
      return this.update(port, 'DELETE', '解绑');
    },
    async update(port, method, action, create) {
      if (this.busy) return;
      this.busy = true;
      this.message = '';
      const { signal } = this.controller;
      const { platform, accountUid } = this.account;
      try {
        await requestPortAccount(port, method, signal, { platform, accountUid, create });
        this.open = false;
        this.message = `已${action}端口 ${portLabel(port)}`;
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
.account-binding__controls input, .account-binding__controls select {
  color: inherit;
  border: 1px solid currentColor;
  border-radius: 4px;
  padding: 6px 10px;
}
</style>
