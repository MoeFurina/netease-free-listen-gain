<script setup lang="ts">
import AppShell from '@/components/AppShell.vue'
</script>

<template>
  <n-message-provider>
    <n-dialog-provider>
      <AppShell />
    </n-dialog-provider>
  </n-message-provider>
</template>