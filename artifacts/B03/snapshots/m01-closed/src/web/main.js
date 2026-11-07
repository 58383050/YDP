import Vue from 'vue';
import App from './App.vue';
import { createVuetify } from './shell/theme.js';
import 'vuetify/dist/vuetify.min.css';

Vue.config.productionTip = false;

new Vue({
  vuetify: createVuetify(),
  render: (h) => h(App),
}).$mount('#app');
