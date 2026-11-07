<template>
  <v-app-bar app flat dense color="appBar">
    <v-btn text data-testid="panel-toggle" @click="togglePanel">画师</v-btn>
  </v-app-bar>
</template>

<script>
import { togglePanel } from '../shell/store.js';

export default {
  name: 'AppBar',
  methods: { togglePanel },
};
</script>
