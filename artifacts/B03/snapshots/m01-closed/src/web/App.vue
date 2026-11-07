<template>
  <v-app data-testid="app-shell">
    <AppBar />
    <v-main>
      <!-- 内容槽：B05 接入瀑布流，不改本布局骨架 -->
      <div data-testid="content-slot"></div>
    </v-main>
    <!-- 面板宿主：M5 建 ArtistPanel 覆盖层挂在这里 -->
    <div data-testid="panel-host"></div>
    <!-- 模态宿主 -->
    <div data-testid="modal-host"></div>
  </v-app>
</template>

<script>
import AppBar from './shell/AppBar.vue';

export default {
  name: 'App',
  components: { AppBar },
};
</script>
