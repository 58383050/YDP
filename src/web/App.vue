<template>
  <v-app data-testid="app-shell">
    <AppBar />
    <v-main>
      <!-- 内容槽：B05 接入瀑布流，不改本布局骨架；M3 账号按钮面挂在此处 -->
      <div data-testid="content-slot">
        <SourceButtons :accounts="accounts" />
      </div>
    </v-main>
    <!-- 面板宿主：M5 建 ArtistPanel 覆盖层挂在这里 -->
    <div data-testid="panel-host"></div>
    <!-- 模态宿主 -->
    <div data-testid="modal-host"></div>
  </v-app>
</template>

<script>
import AppBar from './shell/AppBar.vue';
import SourceButtons from './artist-panel/SourceButtons.vue';

export default {
  name: 'App',
  components: { AppBar, SourceButtons },
  // 账号记录由入口从既有本地读取面取得后经 props 下发；本组件不做网络逻辑（裁定三）。
  props: { accounts: { type: Array, default: () => [] } },
};
</script>
