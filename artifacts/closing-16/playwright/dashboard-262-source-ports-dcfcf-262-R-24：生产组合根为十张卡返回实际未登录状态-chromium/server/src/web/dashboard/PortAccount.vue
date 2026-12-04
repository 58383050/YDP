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
    <DanbooruCookieImport v-if="source === 'D' && loaded" :disabled="busy"
      :submit-cookie="importCookie" :refresh="readAccount" @pending="busy = $event" />
    <form v-if="account && !account.email" class="port-account__note" @submit.prevent="saveNote">
      <v-text-field v-model="note" aria-label="账号备注" placeholder="账号备注" dense hide-details :disabled="busy" />
      <v-btn text small type="submit" :disabled="busy || note === (account.note ?? '')">保存备注</v-btn>
    </form>
    <span v-if="message" class="port-account__message" role="status">{{ message }}</span>
  </section>
</template>

<script>
import { VTextField } from 'vuetify/lib/components';
import { requestPortAccount, waitForLogin } from '../api.js';
import DanbooruCookieImport from '../platform/DanbooruCookieImport.vue';

export default {
  name: 'PortAccount',
  components: { VTextField, DanbooruCookieImport },
  props: {
    port: { type: Number, required: true },
    source: { type: String, default: null },
  },
  data: () => ({ account: null, note: '', loaded: false, busy: false, message: '', controller: new AbortController() }),
  mounted() {
    this.loadAccount();
  },
  beforeDestroy() {
    this.controller.abort();
  },
  methods: {
    importCookie(cookie, signal) {
      return requestPortAccount(this.port, 'POST', signal, { cookie });
    },
    loadAccount() {
      return this.run(() => this.readAccount());
    },
    requestAccount(method = 'GET', body) {
      return requestPortAccount(this.port, method, this.controller.signal, body);
    },
    async readAccount() {
      this.account = await this.requestAccount();
      this.note = this.account?.note ?? '';
      this.loaded = true;
    },
    saveNote() {
      return this.run(async () => {
        const { note } = await this.requestAccount('PATCH', { accountUid: this.account.accountUid, note: this.note });
        this.account = { ...this.account, note };
      });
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
.port-account__note {
  display: flex;
  flex: 1 1 10em;
  align-items: center;
  gap: var(--dash-gap);
  min-width: 0;
}
.port-account__note .v-input {
  min-width: 0;
}
.port-account__message {
  flex-basis: 100%;
  overflow-wrap: anywhere;
}
</style>
