<script setup lang="ts">
import { computed } from 'vue'
import type { TaskRunner } from '@/composables/useTaskRunner'
import { formatElapsed, formatTime } from '@/utils/format'

const props = defineProps<{ runner: TaskRunner }>()

const logText = computed(() =>
  props.runner.logs.value
    .map((l) => `[${formatTime(l.time)}] [${l.type}] ${l.content}`)
    .join('\n'),
)
</script>

<template>
  <n-card size="small" :bordered="true" class="runner-card">
    <template #header>运行状态</template>
    <n-space vertical :size="12">
      <n-progress
        type="line"
        :percentage="runner.progress.value"
        :status="runner.running.value ? 'success' : 'default'"
        :show-indicator="true"
        :height="14"
      />
      <n-grid cols="4" :x-gap="8" responsive="screen">
        <n-grid-item>
          <n-statistic label="进度" :value="`${runner.current.value} / ${runner.total.value}`" />
        </n-grid-item>
        <n-grid-item>
          <n-statistic label="成功" :value="runner.successCount.value" />
        </n-grid-item>
        <n-grid-item>
          <n-statistic label="失败" :value="runner.failCount.value" />
        </n-grid-item>
        <n-grid-item>
          <n-statistic label="已用" :value="formatElapsed(runner.elapsed.value)" />
        </n-grid-item>
      </n-grid>
      <n-space>
        <n-button
          v-if="runner.running.value"
          type="error"
          size="small"
          @click="runner.stop()"
        >
          停止
        </n-button>
        <n-button v-else size="small" disabled>空闲</n-button>
        <n-button size="small" @click="runner.reset()">重置</n-button>
        <n-button size="small" @click="runner.clearLogs()">清空日志</n-button>
      </n-space>
      <n-log :rows="10" :log="logText" trim />
    </n-space>
  </n-card>
</template>

<style scoped>
/* 卡片背景交给 naive-ui 主题管理, 浅色/深色自动适配 */
/* 任务日志: 统一深色终端底色, 深色模式下更深, 文字始终浅色 */
.runner-card :deep(.n-log) {
  background-color: var(--log-bg, #101014);
  color: var(--log-text, rgba(255, 255, 255, 0.85));
  border-radius: 4px;
  padding: 6px 10px;
}
</style>