<template>
  <div data-testid="account-panel" class="account-panel">
    <!-- B02 账号管理（seq 1096/1097/1098/1099/1044）：
         - 身份恰三字段：登录平台、稳定身份标识、平台当前用户名（1096，无备注/改名控件），
           另示逐账号真实登录状态（504）；
         - P/D 登录打开系统默认浏览器，会话由用户导入后校验（CLOSING-16）；
         - 停用需二次确认（1097），失败必须明示（§5 api.js）。
         网络逻辑全部在 web/api.js（fetch /api 相对路径），本组件只调 api 函数（裁定三）。
         样式逐条取冻结原件 63/66 行构件（与 ReviewWorkbench 同型），不新造视觉体系。 -->
    <div data-testid="account-list" class="account-panel__list">
      <h2 class="account-panel__head">全平台账号</h2>
      <div v-if="accounts === null && !message" role="status">正在读取账号状态</div>
      <section v-for="group in groups" :key="group.platform" :aria-labelledby="'account-group-' + group.platform">
        <h3 :id="'account-group-' + group.platform" class="account-panel__head">{{ group.name }}</h3>
        <div v-for="acc in group.accounts" :key="acc.accountUid" data-testid="account-row" class="account-panel__row" :class="{ 'gallery-row': group.gallery }">
          <span class="account-panel__platform" :data-testid="'account-platform-' + acc.platform">{{ group.name }}</span>
          <span :data-testid="'account-uid-' + acc.platform">{{ acc.accountUid || '未知' }}</span>
          <span v-if="!group.gallery" :data-testid="'account-name-' + acc.platform">{{ acc.platformUsername || '未知' }}</span>
          <span class="account-panel__badge" data-testid="account-state">{{ acc.enabled === false ? '已停用' : stateLabels[acc.loginState] }}</span>
          <span v-if="group.gallery" class="account-panel__actions">
            <button type="button" class="account-panel__btn" :disabled="busy || !acc.enabled" @click="manage(acc, 'verify')">校验</button>
            <button type="button" class="account-panel__btn" :disabled="busy" @click="manage(acc, 'PATCH')">{{ acc.enabled ? '停用' : '启用' }}</button>
            <button type="button" class="account-panel__btn" :disabled="busy" @click="manage(acc, 'DELETE')">删除</button>
          </span>
          <span v-else class="account-panel__actions">
            <button type="button" class="account-panel__btn" @click="refreshAccount(acc)">刷新</button>
            <a href="#" class="account-panel__btn" :data-testid="'account-login-' + acc.platform"
              @click.prevent="platform = acc.platform; loginControl(acc.platform).start()">重新登录</a>
            <a href="#" class="account-panel__btn" :data-testid="'account-disable-' + acc.platform"
              @click.prevent="confirmTarget = acc">停用</a>
          </span>
          <AccountPortBinding :account="acc" :ports="group.ports" :refresh="refresh" />
        </div>
        <div v-if="group.accounts && group.accounts.length === 0" class="account-panel__empty">暂无已保存的平台账号</div>
      </section>
    </div>

    <section data-testid="account-new-login" class="account-panel__list account-panel__login"
      aria-labelledby="account-new-login-title">
      <h2 id="account-new-login-title" class="account-panel__head">导入账号</h2>
      <div class="account-panel__proxy">
        <label for="account-site">导入平台</label>
        <select id="account-site" v-model="platform" @change="message = ''">
          <option v-for="site in choices" :key="site.platform" :value="site.platform">{{ site.name }}{{ site.recommended ? '（推荐登录）' : '' }}</option>
        </select>
        <v-btn text small type="button" :data-testid="'login-' + platform" :disabled="loginBusy[platform] || Boolean(loginFlows[platform])" @click="openSelected">登录</v-btn>
      </div>
      <div v-for="group in nativeGroups" v-show="group.platform === platform" :key="group.platform" class="account-panel__login-group" :data-testid="'account-login-group-' + group.platform">

        <div class="account-panel__start">
          <label class="account-panel__proxy">
            {{ group.name }} 校验代理
            <select v-model="proxyPorts[group.platform]" :disabled="loginBusy[group.platform] || Boolean(loginFlows[group.platform])">
              <option :value="undefined">自动（环境 / Windows 系统代理）</option>
              <option v-for="{ port } in group.ports" :key="port" :value="port">{{ port }}</option>
              <option value="custom">自定义本地代理</option>
            </select>
          </label>
          <label v-if="proxyPorts[group.platform] === 'custom'" class="account-panel__proxy">
            {{ group.name }} 本地 HTTP 代理端口
            <input v-model.number="customProxyPorts[group.platform]" type="number" min="1" max="65535"
              placeholder="7897" :disabled="loginBusy[group.platform] || Boolean(loginFlows[group.platform])" />
          </label>

          <BrowserLogin :ref="'browser-login-' + group.platform" direct-import :platform-name="group.name"
            :submit="(data, signal) => submitLogin(group.platform, data, signal)" :refresh="refresh"
            @flow="updateFlow(group.platform, $event)" @busy="loginBusy[group.platform] = $event" />
        </div>
      </div>
      <GalleryAccounts v-if="formats[platform]" :key="platform" :platform="platform" :format="formats[platform]" @saved="refresh" />
      <div v-if="message" data-testid="account-message" class="account-panel__feedback" aria-live="polite">{{ message }}</div>
    </section>



    <!-- 1097 (1)：二次确认对话框；确认后才发起停用；无输入控件 -->
    <div v-if="confirmTarget" class="account-panel__overlay" @click.self="confirmTarget = null">
      <div data-testid="disable-confirm" class="account-panel__dialog">
        <div class="account-panel__dialog-title">停用账号</div>
        <div class="account-panel__dialog-body">
          将移除本地保存的登录凭据并停用该账号（{{ confirmTarget.platform }}）。远端账号与项目历史资源不受影响。
        </div>
        <div class="account-panel__dialog-actions">
          <a href="#" class="account-panel__btn" data-testid="disable-cancel" @click.prevent="confirmTarget = null">取消</a>
          <a href="#" class="account-panel__btn" data-testid="disable-ok" @click.prevent="disableAccount">确认停用</a>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import {
  fetchGalleryAccounts, changeGalleryAccount, verifyGalleryAccount, fetchAccountPorts, fetchAccounts, requestAccountRefresh, requestDisable, requestLogin,
} from '../api.js';
import { STATE_LABELS } from './login-state.js';
import AccountPortBinding from './AccountPortBinding.vue';
import BrowserLogin from './BrowserLogin.vue';
import GalleryAccounts from './GalleryAccounts.vue';

const PLATFORMS = Object.freeze([
  { platform: 'P', name: 'Pixiv' },
  { platform: 'D', name: 'Danbooru' },
]);

export default {
  name: 'AccountPanel',
  components: { AccountPortBinding, BrowserLogin, GalleryAccounts },
  data: () => ({
    stateLabels: STATE_LABELS,
    accounts: null,
    platform: 'P', formats: {}, gallery: [], busy: false,
    ports: [],
    proxyPorts: { P: undefined, D: undefined },
    customProxyPorts: { P: '', D: '' },
    loginFlows: {},
    loginBusy: { P: false, D: false },
    confirmTarget: null,
    message: '',
  }),
  computed: {
    platforms() {
      const names = { G: 'Gelbooru (G)', R34: 'Rule34.xxx (R34)' };
      return [...PLATFORMS, ...Object.keys(this.formats).map(platform => ({ platform, name: names[platform] || platform, gallery: true }))];
    },
    choices() {
      return this.platforms
        .map(site => ({ ...site, recommended: ['P', 'D', 'G', 'R34', 'TWITTER', 'WEIBO'].includes(site.platform) }))
        .sort((left, right) => left.name.localeCompare(right.name, 'en'));
    },
    nativeGroups() { return this.groups.filter(group => !group.gallery); },
    groups() {
      return this.platforms.map((group) => {
        const ports = this.ports.filter(({ platform }) => platform === group.platform);
        return {
          ...group,
          accounts: (group.gallery ? this.gallery : this.accounts)?.filter((account) => account.platform === group.platform),
          ports,
        };
      }).filter(group => !group.gallery || group.accounts.length);
    },
  },
  created() {
    this.$root.$on('platform-accounts-changed', this.refresh);
    this.refresh();
  },
  beforeDestroy() {
    this.$root.$off('platform-accounts-changed', this.refresh);
  },
  methods: {
    async openSelected() {
      const site = this.platform;
      if (!this.formats[site]) return this.loginControl(site).start();
      this.$set(this.loginBusy, site, true);
      try {
        const result = await requestLogin(site);
        if (site === this.platform) this.message = result.openError ? `无法打开隐私窗口，请手动访问 ${result.loginUrl}` : '已请求打开隐私窗口';
      } catch (error) {
        if (site === this.platform) this.message = `登录失败：${error.message}`;
      } finally {
        this.loginBusy[site] = false;
      }
    },
    loginControl(platform) {
      return this.$refs['browser-login-' + platform][0];
    },
    updateFlow(platform, flow) {
      this.$set(this.loginFlows, platform, flow);
      if (!flow) return;
      const port = flow.proxyPort;
      if (port === undefined || this.ports.some((entry) => entry.platform === platform && entry.port === port)) {
        this.proxyPorts[platform] = port;
      } else {
        this.proxyPorts[platform] = 'custom';
        this.customProxyPorts[platform] = port;
      }
    },
    submitLogin(platform, data, signal) {
      const choice = this.proxyPorts[platform];
      const proxyPort = choice === 'custom' ? this.customProxyPorts[platform] : choice;
      if (proxyPort === '') throw new Error('请输入本地 HTTP 代理端口');
      return requestLogin(platform, { ...data, signal, proxyPort });
    },
    async manage(row, action) {
      if (action === 'DELETE' && !window.confirm(`删除 ${row.platform} 的 ${row.accountUid} 及本地凭证？`)) return;
      this.busy = true;
      this.message = '';
      try {
        const result = action === 'verify' ? await verifyGalleryAccount(row.id)
          : await changeGalleryAccount(row.id, action, action === 'PATCH' ? { enabled: !row.enabled } : undefined);
        if (result?.loginState === 'unknown') this.message = '无法确认登录状态，请检查网络或平台响应后重试。';
        await this.refresh();
      } catch (error) {
        this.message = `账号操作失败（${error.message}）`;
      } finally {
        this.busy = false;
      }
    },
    refresh() {
      const request = Promise.allSettled([fetchAccounts(), fetchAccountPorts(), fetchGalleryAccounts()]);
      this.accountListRequest = request;
      return request.then(([accounts, ports, gallery]) => {
        if (this.accountListRequest !== request) return;
        if (gallery.status === 'fulfilled') {
          this.formats = gallery.value.formats;
          this.gallery = gallery.value.accounts;
        } else this.message = `平台凭证列表读取失败：${gallery.reason.message}`;
        if (accounts.status === 'fulfilled') this.accounts = accounts.value;
        else this.message = `账号列表读取失败：${accounts.reason.message}`;
        if (ports.status === 'fulfilled') {
          this.ports = ports.value;
          this.$root.$emit('account-ports-loaded', this.ports);
        } else this.message = `代理端口读取失败：${ports.reason.message}`;
      });
    },
    async refreshAccount({ platform, accountUid }) {
      try {
        const result = await requestAccountRefresh(platform, accountUid);
        this.message = result.ok ? `账号 ${accountUid} 的登录状态已刷新` : `登录状态刷新失败：${result.reason}`;
      } catch (error) {
        this.message = `登录状态刷新失败：${error.message}`;
      }
      await this.refresh();
    },
    disableAccount() {
      const target = this.confirmTarget;
      this.confirmTarget = null;
      if (!target) return;
      // 稳定账号标识沿链传递（1096 (2)「稳定身份标识」；二审 r4 D3）：platform＋accountUid
      // 定位唯一账号——同平台另一账号不受影响，服务端按该标识解析。
      requestDisable(target.platform, target.accountUid, { confirm: true })
        .then(() => {
          this.loginControl(target.platform).clear();
          return this.refresh();
        })
        .catch((err) => {
          this.message = `停用失败：${err.message}`;
        });
    },
  },
};
</script>

<style scoped>
/* 样式出处逐条对冻结原件（sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js）：
   不新造配色/圆角/间距刻度；tokens.json 值经既有键同值字面（与 ReviewWorkbench 同型）。 */
.account-panel {
  padding: 8px; /* 原件 66 行 customStyle `.posts-image-card{margin-bottom:8px}` 同一 8px 间距节奏 */
  font-size: 14px; /* 原件 66 行 `.posts-image-wh{font-size:14px}` */
  background: #e9eef6; /* 原件 66 行 `.theme--light.v-list{background:#e9eef6!important}`（列表容器构件） */
  color: inherit;
}
.theme--dark .account-panel {
  background: #121212; /* tokens.json colors.dark.background（既有键） */
}
.account-panel__head {
  margin: 8px; /* 8px 间距节奏 */
  font-size: 13px; /* 原件 63 行 prepareStyle `#enter-masonry{font-size:13px}`（辅助文字） */
  color: #5f6368; /* 原件 66 行 `.theme--light .v-app-bar .v-icon{color:#5f6368!important}`（次级灰） */
}
.theme--dark .account-panel__head {
  color: inherit; /* B08：原件暗色未定义次级灰，继承主题文字色（不新造色值） */
}
.account-panel__list {
  margin: 0 8px;
  border-radius: 4px; /* 原件 66 行 `.virtual-waterfall .posts-image-card{border-radius:4px!important}`（构件圆角） */
  background: #eaf1fb; /* 原件 66 行 `.app-bar-tag-input .v-input input{background-color:#eaf1fb}` */
}
.theme--dark .account-panel__list {
  background: #1e1e1e; /* tokens.json colors.dark.surface（既有键） */
}
.account-panel__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px; /* 原件 66 行 `.justified-container{gap:8px}` */
  padding: 6px 10px; /* 原件 63 行 prepareStyle `#enter-masonry{padding:6px 10px}`（行内构件） */
}
.account-panel__login {
  margin-top: 8px;
  padding-bottom: 8px;
}
.account-panel__login-group {
  padding: 0 8px;
}
.account-panel__proxy {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.account-panel__proxy select,
.account-panel__proxy input {
  color: inherit;
  border: 1px solid currentColor;
  border-radius: 4px;
  padding: 6px 10px;
}
.account-panel__row + .account-panel__row {
  border-top: 1px solid rgba(0, 0, 0, 0.2); /* tokens.json colors.light.border（既有键同值字面） */
}
.theme--dark .account-panel__row + .account-panel__row {
  border-top-color: rgba(255, 255, 255, 0.3); /* tokens.json colors.dark.border（既有键） */
}
.account-panel__platform {
  min-width: 24px;
  font-weight: 500;
}
.account-panel__badge {
  border-radius: 4px;
  border: 1px solid currentColor;
  padding: 0 8px;
}
.account-panel__empty {
  padding: 6px 10px;
  font-size: 13px;
  color: #5f6368;
}
.theme--dark .account-panel__empty {
  color: inherit;
}
.account-panel__actions {
  margin-left: auto;
  display: inline-flex;
  flex-wrap: wrap;
  gap: 8px;
}
.account-panel__start {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 8px;
}
.account-panel__btn {
  display: inline-flex;
  align-items: center;
  min-height: 32px; /* 原件 66 行 `.sel_menu_btn{min-height:32px}`（控件高度） */
  padding: 6px 10px; /* 原件 63 行 prepareStyle `#enter-masonry{padding:6px 10px}`（按钮构件） */
  font: inherit;
  border: 0;
  border-radius: 10px; /* 原件 66 行 `.theme--light .v-btn{border-radius:10px}` */
  background-color: #c2e7ff; /* 原件 66 行 `.theme--light .v-btn{background-color:#c2e7ff}` */
  color: #001d35; /* 原件 66 行 `.theme--light .v-btn{color:#001d35}` */
  cursor: pointer;
  text-decoration: none;
  transition: 0.4s; /* 原件 66 行 `.posts-image-actions{transition:.4s}` 同一缓动 */
}
.account-panel__btn:hover {
  opacity: 0.8; /* 原件 63 行 prepareStyle `#enter-masonry:hover{opacity:.8}` */
}
.account-panel__btn:disabled {
  opacity: 0.8;
  cursor: default;
}
.theme--dark .account-panel__btn {
  background-color: #ba68c8b3; /* 原件 66 行暗色按钮构件 `.theme--dark .img_detail_btn_color .v-btn` */
  color: inherit;
}
.account-panel__feedback {
  margin: 0 8px 8px;
  padding: 6px 10px;
  border-radius: 4px;
  background: #eaf1fb; /* 原件 66 行 `.app-bar-tag-input input{background-color:#eaf1fb}` */
}
.theme--dark .account-panel__feedback {
  background: #1e1e1e; /* tokens.json colors.dark.surface（既有键） */
}
/* 二次确认对话框：遮罩 + 卡片（4px 构件圆角、8px 间距、原件按钮构件） */
.account-panel__overlay {
  position: fixed;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.4); /* 半透明遮罩（中性，不引入新色相） */
  z-index: 1000;
}
.account-panel__dialog {
  width: min(calc(100% - 16px), 360px);
  padding: 8px;
  border-radius: 4px; /* 构件圆角 */
  background: #eaf1fb;
}
.theme--dark .account-panel__dialog {
  background: #1e1e1e; /* tokens.json colors.dark.surface（既有键） */
}
.account-panel__dialog-title {
  font-size: 14px;
  font-weight: 500;
  padding: 6px 10px;
}
.account-panel__dialog-body {
  padding: 6px 10px;
  font-size: 13px;
  color: #5f6368;
}
.theme--dark .account-panel__dialog-body {
  color: inherit;
}
.account-panel__dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding: 6px 10px 0;
}
</style>
