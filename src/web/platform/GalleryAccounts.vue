<template>
  <section class="account-panel__list account-panel__login" data-testid="gallery-accounts">
    <h2>一手平台与 Booru 账号</h2>
    <form @submit.prevent="save">
      <label>平台
        <select v-model="platform" required @change="clearInput">
          <option v-for="(_, site) in formats" :key="site" :value="site">{{ siteNames[site] || site }}</option>
        </select>
      </label>
      <input v-model.trim="accountUid" aria-label="账号标识" :placeholder="siteNames[platform] ? 'user_id' : '账号标识'" required maxlength="200" />
      <textarea v-model="credential" aria-label="登录凭证" rows="2" autocomplete="off" :placeholder="siteNames[platform] ? 'api_key' : '粘贴凭证'" />
      <label>导入文件 <input ref="file" type="file" accept=".txt,.cookies,text/plain" @change="credential = ''" /></label>
      <button :disabled="busy">保存凭证</button>
    </form>
    <p>{{ formats[platform] }}。相同平台和账号会更新凭证并启用，首次抓取前自动校验。</p>
    <div v-for="row in accounts" :key="row.id" class="gallery-row">
      <strong>{{ row.platform }}</strong><span>{{ row.accountUid }}</span>
      <span>{{ row.enabled ? labels[row.loginState] : '已停用' }}</span>
      <button type="button" :disabled="busy" @click="run(() => verify(row.id))">校验</button>
      <button type="button" :disabled="busy" @click="toggle(row)">{{ row.enabled ? '停用' : '启用' }}</button>
      <button type="button" :disabled="busy" @click="remove(row)">删除</button>
    </div>
    <p role="status">{{ busy ? '处理中…' : message }}</p>
  </section>
</template>

<script>
import { fetchGalleryAccounts, saveGalleryAccount, changeGalleryAccount, verifyGalleryAccount } from '../api.js';
import { STATE_LABELS } from './login-state.js';

export default {
  name: 'GalleryAccounts',
  data: () => ({ siteNames: { G: 'Gelbooru (G)', R34: 'Rule34.xxx (R34)' }, formats: {}, accounts: [], labels: STATE_LABELS, platform: '', accountUid: '',
    credential: '', message: '', busy: false }),
  mounted() { this.run(); },
  methods: {
    verify: verifyGalleryAccount,
    async run(action) {
      this.busy = true;
      this.message = '';
      try {
        const result = await action?.();
        const data = await fetchGalleryAccounts();
        this.formats = data.formats;
        this.accounts = data.accounts;
        if (!this.platform) this.platform = Object.keys(data.formats)[0];
        if (result?.loginState === 'unknown') this.message = '无法确认登录状态，请检查网络或平台响应后重试。';
      } catch (error) {
        this.message = `账号操作失败（${error.message}）`;
      } finally {
        this.busy = false;
      }
    },
    clearInput() {
      this.credential = this.accountUid = '';
      this.$refs.file.value = '';
    },
    save() {
      this.run(async () => {
        const { platform, accountUid } = this;
        const credential = this.credential || await this.$refs.file.files[0]?.text();
        if (!credential) throw new Error('请粘贴凭证或选择文件');
        await saveGalleryAccount({ platform, accountUid, credential });
        this.clearInput();
      });
    },
    toggle(row) {
      this.run(() => changeGalleryAccount(row.id, 'PATCH', { enabled: !row.enabled }));
    },
    remove(row) {
      if (window.confirm(`删除 ${row.platform} 的 ${row.accountUid} 及本地凭证？`)) {
        this.run(() => changeGalleryAccount(row.id, 'DELETE'));
      }
    },
  },
};
</script>

<style scoped>
h2, p { font-size: 13px; margin: 8px; }
form, .gallery-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 6px 10px; }
input, select, button { color: inherit; max-width: 100%; padding: 6px 10px; border-radius: 4px; }
input, select { border: 1px solid currentColor; }
button:hover { text-decoration: underline; }
span { overflow-wrap: anywhere; }
</style>
