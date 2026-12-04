<template>
  <div class="local-library-import">
    <v-btn v-if="!open" small outlined @click="show">导入本地目录</v-btn>
    <template v-else>
      <div v-if="root" class="local-library-import__root">
        当前图库目录：<span data-testid="local-library-root">{{ root }}</span>
      </div>
      <div v-if="root">扫描会收录新目录，并同步移除已从磁盘删除的画师目录记录。</div>
      <div class="local-library-import__actions">
        <v-btn v-if="root" small outlined :disabled="busy" @click="scan">扫描并导入</v-btn>
        <v-btn small text :disabled="busy" aria-label="关闭目录导入" @click="open = false">关闭</v-btn>
      </div>
      <div v-if="message" role="status">{{ message }}</div>
    </template>
  </div>
</template>

<script>
async function readLibraryResponse(response) {
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? `HTTP ${response.status}`);
  return data;
}

export default {
  name: 'LocalLibraryImport',
  props: { refresh: { type: Function, required: true } },
  data() {
    return { open: false, busy: false, root: '', message: '' };
  },
  methods: {
    async show() {
      this.open = true;
      this.busy = true;
      this.root = '';
      this.message = '正在读取图库目录…';
      try {
        const { status } = await readLibraryResponse(await fetch('/api/library/status'));
        this.root = status.root;
        this.message = '';
      } catch (error) {
        this.message = `无法读取图库目录：${error.message}`;
      } finally {
        this.busy = false;
      }
    },
    async scan() {
      this.busy = true;
      this.message = '正在扫描图库目录…';
      try {
        const { scan } = await readLibraryResponse(await fetch('/api/library/rescan', { method: 'POST' }));
        if (scan.frozen) {
          this.message = '图库目录不可访问，导入未执行。';
          return;
        }
        await this.refresh();
        this.message = `扫描完成，新增 ${scan.added.length} 个画师目录。`;
      } catch (error) {
        this.message = `扫描失败：${error.message}`;
      } finally {
        this.busy = false;
      }
    },
  },
};
</script>

<style scoped>
.local-library-import {
  font-size: var(--ap-control-size);
}
.local-library-import__root {
  overflow-wrap: anywhere;
}
.local-library-import__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ap-gap);
}
</style>
