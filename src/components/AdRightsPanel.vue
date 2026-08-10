<script setup lang="ts">
import { computed, ref } from 'vue'
import { useMessage, useDialog } from 'naive-ui'
import { useTaskRunner } from '@/composables/useTaskRunner'
import { useUser } from '@/composables/useUser'
import { fetchAdRights, gainAdRight } from '@/api/ad'
import type { AdRightInfo } from '@/types'
import TaskRunnerView from '@/components/TaskRunnerView.vue'

const message = useMessage()
const dialog = useDialog()
const { isLoggedIn } = useUser()
const runner = useTaskRunner()

const rights = ref<AdRightInfo | null>(null)
const loadingRights = ref(false)

const methodOptions = [
  { label: '1 曝光', value: 1 },
  { label: '2 曝光+点击(默认)', value: 2 },
  { label: '3 曝光+下载', value: 3 },
  { label: '4 点击+停留', value: 4 },
  { label: '5 曝光或点击停留', value: 5 },
  { label: '6 拉新曝光/下载分段', value: 6 },
]
const method = ref(2)
const targetTimes = ref(5)
const intervalMs = ref(1200)

async function refreshRights(): Promise<void> {
  if (!isLoggedIn.value) {
    message.warning('先登录再说')
    return
  }
  loadingRights.value = true
  try {
    rights.value = await fetchAdRights()
  } catch (err) {
    message.error((err as Error).message)
  } finally {
    loadingRights.value = false
  }
}

const rightsText = computed(() => {
  const r = rights.value
  if (!r) return ''
  const rows: string[] = []
  for (const [k, v] of Object.entries(r)) {
    if (v === null || v === undefined) continue
    const str = typeof v === 'object' ? JSON.stringify(v) : String(v)
    rows.push(`${k}: ${str}`)
  }
  return rows.join('\n')
})

function startRun(): void {
  if (!isLoggedIn.value) {
    message.warning('先登录再说')
    return
  }
  if (method.value === 6) {
    dialog.warning({
      title: '确认',
      content: '方式 6 为拉新分段权益(看视频得云贝), 可能较敏感。仍然继续?',
      positiveText: '继续',
      negativeText: '取消',
      onPositiveClick: () => doRun(),
    })
  } else {
    doRun()
  }
}

function doRun(): void {
  const m = method.value
  runner.start({
    total: targetTimes.value,
    interval: intervalMs.value,
    run: async (i) => {
      await gainAdRight(undefined, m)
      runner.addLog('success', `第 ${i} 次领取成功 (方式 ${m})`)
      return true
    },
    onError: (i, err) => {
      if (/上限|用完|不能|已/i.test(err.message)) {
        runner.addLog('warn', `第 ${i} 次: ${err.message}`)
        runner.stop()
      }
    },
    onFinish: () => {
      message.success('领取结束')
      void refreshRights()
    },
  })
}
</script>

<template>
  <n-space vertical :size="12">
    <n-card size="small" title="免费听剩余时长" :bordered="true">
      <n-space vertical :size="10">
        <n-alert v-if="rightsText" type="success" :bordered="false">
          <pre class="rights-pre">{{ rightsText }}</pre>
        </n-alert>
        <n-alert v-else type="info" :bordered="false">
          暂无数据, 点击下方按钮刷新获取免费听时长状态。
        </n-alert>
        <n-button size="small" type="primary" secondary :loading="loadingRights" @click="refreshRights">
          刷新状态
        </n-button>
      </n-space>
    </n-card>

    <n-card size="small" title="领取设置" :bordered="true">
      <n-space vertical :size="10">
        <n-form-item label="领取方式">
          <n-select v-model:value="method" :options="methodOptions" />
        </n-form-item>
        <n-grid :cols="2" :x-gap="12" responsive="screen">
          <n-grid-item>
            <n-form-item label="领取次数">
              <n-input-number v-model:value="targetTimes" :min="1" :max="100" style="width: 100%" />
            </n-form-item>
          </n-grid-item>
          <n-grid-item>
            <n-form-item label="间隔(毫秒)">
              <n-input-number v-model:value="intervalMs" :min="300" :step="200" style="width: 100%" />
            </n-form-item>
          </n-grid-item>
        </n-grid>
        <n-alert type="warning" :bordered="false" title="注意">
          通过接口领取广告权益有风险, 请自行承担后果。建议间隔不要太短。
        </n-alert>
        <n-space>
          <n-button type="primary" :disabled="runner.running.value" @click="startRun">
            开始领取
          </n-button>
        </n-space>
      </n-space>
    </n-card>

    <TaskRunnerView :runner="runner" />
  </n-space>
</template>

<style scoped>
.rights-pre {
  margin: 0;
  font-size: 13px;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-all;
}
</style>