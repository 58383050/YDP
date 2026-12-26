<template>
  <form data-testid="gallery-accounts" @submit.prevent="save">
    <input v-model.trim="accountUid" aria-label="账号标识" :placeholder="booru ? 'user_id（链接可留空）' : '账号标识'"
      :required="!booru" maxlength="200" :disabled="busy" />
    <input v-model="credential" type="password" aria-label="登录凭证" autocomplete="off" :disabled="busy"
      :placeholder="booru ? '完整链接、参数串或 api_key' : '粘贴凭证'" />
    <label>导入文件 <input ref="file" type="file" :disabled="busy" accept=".txt,.cookies,text/plain" @change="credential = ''" /></label>
    <button class="yd-action" :disabled="busy">保存凭证</button>
    <span>{{ format }}。同一账号再次导入会更新凭证并启用。</span>
    <span v-if="message" role="status">{{ message }}</span>
  </form>
</template>

<script>
import { saveGalleryAccount } from '../api.js';
import { galleryBooruOrigin } from '../../shared/gallery-booru.js';

export default {
  name: 'GalleryAccounts',
  props: { platform: String, format: String },
  data: () => ({ accountUid: '', credential: '', message: '', busy: false }),
  computed: { booru() { return galleryBooruOrigin(this.platform); } },
  methods: {
    async save() {
      this.busy = true;
      this.message = '';
      const file = this.$refs.file;
      try {
        const credential = this.credential || await file.files[0]?.text();
        if (!credential) throw new Error('请粘贴凭证或选择文件');
        await saveGalleryAccount({ platform: this.platform, accountUid: this.accountUid, credential });
        this.credential = this.accountUid = file.value = '';
        this.$emit('saved');
      } catch (error) {
        this.message = error.message === 'invalid_api_credentials' ? '请检查站点、user_id 和 api_key 是否完整且一致' : error.message;
      } finally {
        this.busy = false;
      }
    },
  },
};
</script>

<style scoped>
form { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 6px 10px; }
input { color: inherit; max-width: 100%; padding: 6px 10px; border-radius: 4px; }
input { border: 1px solid currentColor; }
button:hover { text-decoration: underline; }
span { overflow-wrap: anywhere; }
</style>
