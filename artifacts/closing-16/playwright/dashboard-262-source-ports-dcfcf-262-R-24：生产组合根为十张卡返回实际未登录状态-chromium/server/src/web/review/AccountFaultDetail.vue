<template>
  <div class="review-workbench__feedback" data-testid="review-account-fault">
    <strong>{{ accountFault.platform }} · {{ accountFault.displayName || accountFault.accountUid }}</strong>
    <span>{{ accountFault.issue }} · {{ accountFault.state === 'open' ? '待处理' : '已解决' }}</span>
    <ul>
      <li v-for="event in accountFault.events" :key="event.id">
        {{ new Date(event.at).toLocaleString('zh-CN') }} · {{ event.detail }}
      </li>
    </ul>
    <slot />
  </div>
</template>

<script>
export default {
  name: 'AccountFaultDetail',
  props: {
    accountFault: { type: Object, required: true },
  },
};
</script>
