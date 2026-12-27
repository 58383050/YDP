<template>
  <section class="port-account" data-testid="port-account" aria-label="端口账号">
    <span v-if="account" class="port-account__identity" :title="account.email || account.accountUid">
      {{ account.email || account.accountUid }}
    </span>
    <span v-if="account && account.name" class="port-account__identity" :title="account.name">{{ account.name }}</span>
    <span v-else-if="!account && loaded">{{ platformName ? '尚未登录' : '未绑定账号' }}</span>
    <span v-else-if="!loaded && busy">正在读取端口账号</span>
    <v-btn v-if="!loaded && message" text @click="loadAccount">重试读取</v-btn>
    <span v-else-if="account && account.bound">平台绑定 · {{ account.enabled === false ? '已停用' : stateLabels[account.savedLoginState] }}</span>
    <template v-else-if="loaded && platformName">
      <BrowserLogin ref="browserLogin" :label="account ? '重新登录' : '登录'" :platform-name="platformName"
        :disabled="busy" :submit="submitLogin" :refresh="accountChanged" />
      <v-btn text :disabled="busy || !account" @click="logout">退出</v-btn>
    </template>
    <div v-if="account && (account.bound || !account.email)" class="port-account__actions">
      <v-btn v-if="account.bound" text :disabled="busy" @click="logout">解绑</v-btn>
      <form v-if="!account.email" class="port-account__note" @submit.prevent="saveNote">
        <v-text-field v-model="note" aria-label="账号备注" placeholder="账号备注" dense hide-details :disabled="busy" />
        <button class="yd-action" type="submit" :disabled="busy || note === (account.note ?? '')">保存备注</button>
      </form>
    </div>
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
  inject: ['readPortSnapshot'],
  components: { VTextField, BrowserLogin },
  props: {
    port: { type: Number, required: true },
    source: { type: String, required: true },
  },
  data: () => ({ stateLabels: STATE_LABELS, account: null, note: '', loaded: false, busy: false, message: '', controller: new AbortController() }),
  computed: {
    platformName() { return PLATFORM_NAMES[this.source]; },
  },
  mounted() {
    this.$root.$on('account-ports-loaded', this.syncBinding);
    this.$root.$on('platform-accounts-changed', this.syncCredential);
    this.readSnapshot();
  },
  beforeDestroy() {
    this.$root.$off('account-ports-loaded', this.syncBinding);
    this.$root.$off('platform-accounts-changed', this.syncCredential);
    this.controller.abort();
  },
  methods: {
    syncBinding(ports) {
      const entry = ports.find(({ platform, port }) => platform === this.source && port === this.port);
      if (entry && (entry.savedAccountUid || this.account?.bound || !this.loaded)) this.readSnapshot();
    },
    syncCredential({ port, platform, accountUid }) {
      if (port !== this.port && platform === this.source && accountUid && this.account?.accountUid === accountUid) {
        this.readSnapshot();
      }
    },
    async accountChanged() {
      await this.readAccount();
      if (this.source !== 'Y') {
        this.$root.$emit('platform-accounts-changed', {
          port: this.port, platform: this.source, accountUid: this.account?.accountUid,
        });
      }
    },
    submitLogin(data, signal) {
      return requestPortAccount(this.port, 'POST', signal, data);
    },
    readSnapshot() {
      return this.run(() => this.readAccount(this.readPortSnapshot(this.source, this.port)));
    },
    loadAccount() {
      return this.run(() => this.readAccount());
    },
    requestAccount(method = 'GET', body) {
      const platform = method === 'GET' && !this.platformName ? this.source : undefined;
      return requestPortAccount(this.port, method, this.controller.signal, body, platform);
    },
    async readAccount(request = this.requestAccount()) {
      this.latestRead = request;
      const account = await request;
      if (this.latestRead !== request || this.controller.signal.aborted) return;
      if (!account || account.accountUid !== this.account?.accountUid || this.note === (this.account?.note ?? '')) {
        this.note = account?.note ?? '';
      }
      this.account = account;
      this.loaded = true;
    },
    saveNote() {
      return this.run(async () => {
        const { accountUid } = this.account;
        const { note } = await this.requestAccount('PATCH', { platform: this.source, accountUid, note: this.note });
        if (this.account?.accountUid === accountUid) this.account = { ...this.account, note };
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
          ? { platform: this.source, accountUid: this.account.accountUid } : undefined;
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
  gap: var(--dash-gap);
  min-width: 0;
  font-size: var(--dash-control-size);
}
.port-account__identity {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.port-account__actions,
.port-account__note {
  display: flex;
  flex: 1 1 auto;
  align-items: center;
  gap: var(--dash-gap);
  min-width: 0;
}
.port-account__note .v-input {
  min-width: 0;
}
.port-account__note button { flex-shrink: 0; }
.port-account__message {
  flex-basis: 100%;
  overflow-wrap: anywhere;
}
</style>
