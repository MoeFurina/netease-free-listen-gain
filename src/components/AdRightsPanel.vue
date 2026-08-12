<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useMessage, useDialog } from 'naive-ui'
import { useTaskRunner } from '@/composables/useTaskRunner'
import { useUser } from '@/composables/useUser'
import { fetchAdRights, gainAdRight } from '@/api/ad'
import type { AdRightInfo } from '@/types'
import { formatRemaining } from '@/utils/format'
import TaskRunnerView from '@/components/TaskRunnerView.vue'

const message = useMessage()
const dialog = useDialog()
const { isLoggedIn } = useUser()
const runner = useTaskRunner()

const rights = ref<AdRightInfo | null>(null)
const loadingRights = ref(false)

/* ------------------------- 免费听时长倒计时 ------------------------- */
const remainingMs = ref(0)
let baseMs = 0
let baseAt = 0
let ticker: ReturnType<typeof setInterval> | null = null

/** 从接口返回值同步剩余时长(毫秒) */
function syncRemaining(): void {
  const raw = rights.value?.rightsRemainingTime
  const num = Number(raw)
  if (Number.isFinite(num) && num > 0) {
    baseMs = Math.floor(num)
    baseAt = Date.now()
  } else {
    baseMs = 0
  }
  tick()
}

/** 按 Date.now() 差值计算剩余, 避免 setInterval 漂移 */
function tick(): void {
  remainingMs.value = baseMs > 0 ? Math.max(0, baseMs - (Date.now() - baseAt)) : 0
}

function stopTicker(): void {
  if (ticker !== null) {
    clearInterval(ticker)
    ticker = null
  }
}

onMounted(() => {
  stopTicker()
  ticker = setInterval(tick, 1000)
  tick()
})
onUnmounted(stopTicker)
/* ------------------------------------------------------------------ */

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
const concurrency = ref(1)

async function refreshRights(): Promise<void> {
  if (!isLoggedIn.value) {
    message.warning('先登录再说')
    return
  }
  loadingRights.value = true
  try {
    rights.value = await fetchAdRights()
    syncRemaining()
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

/** 计时器标题, 取接口 title, 兜底文案 */
const rightsTitle = computed(() =>
  typeof rights.value?.title === 'string' ? rights.value.title : '免费听时长剩余',
)

/** 领取按钮文案, 如 "领30分钟" */
const actionTitle = computed(() =>
  typeof rights.value?.actionTitle === 'string' ? rights.value.actionTitle : '',
)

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
    concurrency: concurrency.value,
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
        <div v-if="rights" class="timer-box">
          <div class="timer-title">{{ rightsTitle }}</div>
          <div class="timer-value">{{ formatRemaining(remainingMs) }}</div>
          <div class="timer-meta">
            <n-tag v-if="actionTitle" size="small" type="info" round :bordered="false">
              {{ actionTitle }}
            </n-tag>
          </div>
        </div>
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
        <n-grid :cols="3" :x-gap="12" responsive="screen">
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
          <n-grid-item>
            <n-form-item label="并发数">
              <n-input-number v-model:value="concurrency" :min="1" :max="10" style="width: 100%" />
            </n-form-item>
          </n-grid-item>
        </n-grid>
        <n-alert type="warning" :bordered="false" title="注意">
          通过接口领取广告权益有风险, 请自行承担后果。并发建议不超过 3。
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
.timer-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 16px 12px;
  border-radius: 8px;
  background: linear-gradient(135deg, #36ad6a, #18a058);
  color: #fff;
}
.timer-title {
  font-size: 13px;
  opacity: 0.92;
}
.timer-value {
  font-size: 28px;
  font-weight: 700;
  letter-spacing: 1px;
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
}
.timer-meta {
  display: flex;
  align-items: center;
  justify-content: center;
}
.rights-pre {
  margin: 0;
  font-size: 13px;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-all;
}
</style>