<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useMessage } from 'naive-ui'
import { useTaskRunner } from '@/composables/useTaskRunner'
import { useUser } from '@/composables/useUser'
import { fetchYunbeiRecommendSong, fetchYunbeiTaskList, finishYunbeiTask } from '@/api/yunbei'
import type { RecommendSong, YunbeiStatus } from '@/types'
import TaskRunnerView from '@/components/TaskRunnerView.vue'

const message = useMessage()
const { isLoggedIn } = useUser()
const runner = useTaskRunner()

const status = ref<YunbeiStatus | null>(null)
const songs = ref<RecommendSong[]>([])
const loadingSongs = ref(false)
const songOffset = ref(0)
const songLimit = 10

const yunbeiAmount = ref(150)
const intervalMs = ref(1000)
const targetTimes = ref(10)
const concurrency = ref(1)

const doneToday = computed(() => status.value?.times ?? 0)
const singleAmount = computed(() => status.value?.singleAmount ?? 150)
const totalToday = computed(() => status.value?.amount ?? 0)
const remainTimes = computed(() => Math.max(0, 10 - doneToday.value))

async function refreshStatus(): Promise<void> {
  if (!isLoggedIn.value) {
    message.warning('先登录再说')
    return
  }
  try {
    status.value = await fetchYunbeiTaskList()
    targetTimes.value = remainTimes.value
  } catch (err) {
    message.error((err as Error).message)
  }
}

async function loadSongs(): Promise<void> {
  if (!isLoggedIn.value) return
  loadingSongs.value = true
  try {
    songs.value = await fetchYunbeiRecommendSong(songOffset.value, songLimit)
    songOffset.value += songLimit
  } catch (err) {
    message.error((err as Error).message)
  } finally {
    loadingSongs.value = false
  }
}

function startRun(): void {
  if (!isLoggedIn.value) {
    message.warning('先登录再说')
    return
  }
  if (status.value === null) {
    message.warning('先刷新今日云贝状态')
    return
  }
  const times = targetTimes.value
  if (times <= 0) {
    message.warning('次数必须大于 0')
    return
  }
  const amount = yunbeiAmount.value
  runner.start({
    total: times,
    interval: intervalMs.value,
    concurrency: concurrency.value,
    run: async (i) => {
      await finishYunbeiTask(amount)
      runner.addLog('success', `第 ${i} 次领取成功 +${amount || singleAmount.value} 云贝`)
      return true
    },
    shouldStop: (_, i) => {
      // 达到单日上限时接口本身会抛 400, 这里兜底
      return i >= 10
    },
    onError: (i, err) => {
      if (/上限|已达/i.test(err.message)) {
        runner.addLog('warn', `第 ${i} 次: 今日上限, 自动停止`)
        runner.stop()
      }
    },
    onFinish: () => {
      message.success('云贝任务结束')
      void refreshStatus()
    },
  })
}

const songColumnsTitle = ['#', '封面', '歌曲', '歌手', '算法']
const albumUrl = (s: RecommendSong) => (s.albumUrl ? `${s.albumUrl}?param=40y40` : undefined)

onMounted(() => {
  if (isLoggedIn.value) void refreshStatus()
})
</script>

<template>
  <n-space vertical :size="12">
    <n-card size="small" title="今日云贝任务状态" :bordered="true">
      <n-space vertical :size="10">
        <n-grid :cols="4" :x-gap="8" responsive="screen">
          <n-grid-item>
            <n-statistic label="已完成" :value="doneToday" />
          </n-grid-item>
          <n-grid-item>
            <n-statistic label="今日累积" :value="`${totalToday} 云贝`" />
          </n-grid-item>
          <n-grid-item>
            <n-statistic label="单次可得" :value="singleAmount" />
          </n-grid-item>
          <n-grid-item>
            <n-statistic label="剩余次数" :value="remainTimes" />
          </n-grid-item>
        </n-grid>
        <n-space>
          <n-button size="small" type="primary" secondary @click="refreshStatus">
            刷新状态
          </n-button>
          <n-button size="small" type="info" secondary :loading="loadingSongs" @click="loadSongs">
            拉取推荐歌曲
          </n-button>
        </n-space>
      </n-space>
    </n-card>

    <n-card v-if="songs.length" size="small" title="推荐歌曲 (打卡/参考)" :bordered="true">
      <div class="song-table-wrap">
        <n-table size="small" :single-line="false">
          <thead>
            <tr>
              <th v-for="h in songColumnsTitle" :key="h">{{ h }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(s, idx) in songs" :key="s.songId ?? idx">
              <td>{{ idx + 1 }}</td>
              <td>
                <n-avatar round :size="32" :src="albumUrl(s)" />
              </td>
              <td>{{ s.songName ?? '-' }}</td>
              <td>{{ s.artistName ?? '-' }}</td>
              <td>
                <n-tag size="small" type="info">{{ s.alg ?? '-' }}</n-tag>
              </td>
            </tr>
          </tbody>
        </n-table>
      </div>
    </n-card>

    <n-card size="small" title="刷取设置" :bordered="true">
      <n-space vertical :size="10">
        <n-grid :cols="4" :x-gap="12" responsive="screen">
          <n-grid-item>
            <n-form-item label="每次云贝数" :show-feedback="false">
              <n-input-number v-model:value="yunbeiAmount" :min="1" :max="10000" style="width: 100%" />
            </n-form-item>
          </n-grid-item>
          <n-grid-item>
            <n-form-item label="目标次数" :show-feedback="false">
              <n-input-number v-model:value="targetTimes" :min="0" :max="100" style="width: 100%" />
            </n-form-item>
          </n-grid-item>
          <n-grid-item>
            <n-form-item label="间隔(毫秒)" :show-feedback="false">
              <n-input-number v-model:value="intervalMs" :min="200" :step="200" style="width: 100%" />
            </n-form-item>
          </n-grid-item>
          <n-grid-item>
            <n-form-item label="并发数" :show-feedback="false">
              <n-input-number v-model:value="concurrency" :min="1" :max="10" style="width: 100%" />
            </n-form-item>
          </n-grid-item>
        </n-grid>
        <n-alert type="warning" :bordered="false" title="注意">
          单日上限 10 次, 建议间隔不小于 1 秒, 并发过高容易触发风控。刷取失败时出现的任何问题自负哦。
        </n-alert>
        <n-space>
          <n-button type="primary" :disabled="runner.running.value" @click="startRun">
            开始刷取
          </n-button>
        </n-space>
      </n-space>
    </n-card>

    <TaskRunnerView :runner="runner" />
  </n-space>
</template>

<style scoped>
.song-table-wrap {
  max-height: 320px;
  overflow: auto;
}
</style>