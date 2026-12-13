<template>
  <section class="port-account" data-testid="port-account" aria-label="端口账号">
    <span v-if="account" class="port-account__identity" :title="account.email || account.accountUid">
      {{ account.email || account.accountUid }}
    </span>
    <span v-if="account" class="port-account__identity" :title="account.name">{{ account.name }}</span>
    <span v-else-if="loaded">尚未登录</span>
    <span v-else-if="busy">正在读取端口账号</span>
    <v-btn v-if="!loaded && message" text small @click="loadAccount">重试读取</v-btn>
    <template v-else-if="account && account.bound">
      <span>平台绑定 · {{ stateLabels[account.savedLoginState] }}</span>
      <v-btn text small :disabled="busy" @click="logout">解绑</v-btn>
    </template>
    <template v-else-if="loaded">
      <BrowserLogin ref="browserLogin" :label="account ? '重新登录' : '登录'" :platform-name="platformName"
        :disabled="busy" :submit="submitLogin" :refresh="accountChanged" />
      <v-btn text small :disabled="busy || !account" @click="logout">退出</v-btn>
    </template>
    <form v-if="account && !account.email" class="port-account__note" @submit.prevent="saveNote">
      <v-text-field v-model="note" aria-label="账号备注" placeholder="账号备注" dense hide-details :disabled="busy" />
      <v-btn text small type="submit" :disabled="busy || note === (account.note ?? '')">保存备注</v-btn>
    </form>
    <span v-if="message" class="port-account__message" role="status">{{ message }}</span>
  </section>
</template>

<script>
import { VTextField } from 'vuetify/lib/components';
import { requestPortAccount } from '../api.js';
import { STATE_LABELS } from '../platform/login-state.js';
import BrowserLogin from '../platform/BrowserLogin.vue';

const PLATFORM_NAMES = Object.freeze({ P: 'Pixiv', D: 'Danbooru', Y: 'Yande.re' });

export default {
  name: 'PortAccount',
  components: { VTextField, BrowserLogin },
  props: {
    port: { type: Number, required: true },
    source: { type: String, default: null },
  },
  data: () => ({ stateLabels: STATE_LABELS, account: null, note: '', loaded: false, busy: false, message: '', controller: new AbortController() }),
  computed: {
    platform() { return this.source ?? 'P'; },
    platformName() { return PLATFORM_NAMES[this.platform]; },
  },
  mounted() {
    this.$root.$on('account-ports-loaded', this.syncBinding);
    this.$root.$on('platform-accounts-changed', this.syncCredential);
    this.loadAccount();
  },
  beforeDestroy() {
    this.$root.$off('account-ports-loaded', this.syncBinding);
    this.$root.$off('platform-accounts-changed', this.syncCredential);
    this.controller.abort();
  },
  methods: {
    syncBinding(ports) {
      const entry = ports.find(({ port }) => port === this.port);
      if (entry && (entry.savedAccountUid || this.account?.bound || !this.loaded)) this.loadAccount();
    },
    syncCredential({ port, platform, accountUid }) {
      if (port !== this.port && platform === this.platform && accountUid && this.account?.accountUid === accountUid) {
        this.loadAccount();
      }
    },
    async accountChanged() {
      await this.readAccount();
      if (this.platform !== 'Y') {
        this.$root.$emit('platform-accounts-changed', {
          port: this.port, platform: this.platform, accountUid: this.account?.accountUid,
        });
      }
    },
    submitLogin(data, signal) {
      return requestPortAccount(this.port, 'POST', signal, data);
    },
    loadAccount() {
      return this.run(() => this.readAccount());
    },
    requestAccount(method = 'GET', body) {
      return requestPortAccount(this.port, method, this.controller.signal, body);
    },
    async readAccount() {
      const request = this.requestAccount();
      this.latestRead = request;
      const account = await request;
      if (this.latestRead !== request) return;
      if (!account || account.accountUid !== this.account?.accountUid || this.note === (this.account?.note ?? '')) {
        this.note = account?.note ?? '';
      }
      this.account = account;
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
    logout() {
      return this.run(async () => {
        const binding = this.account.bound
          ? { platform: this.platform, accountUid: this.account.accountUid } : undefined;
        await this.requestAccount('DELETE', binding);
        this.$refs.browserLogin?.clear();
        await this.accountChanged();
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
