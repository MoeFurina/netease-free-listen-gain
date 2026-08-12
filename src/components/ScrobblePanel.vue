<script setup lang="ts">
import { computed, ref } from 'vue'
import type { DataTableColumns } from 'naive-ui'
import { useMessage } from 'naive-ui'
import { useTaskRunner } from '@/composables/useTaskRunner'
import { useUser } from '@/composables/useUser'
import { fetchPlaylistAllTracks, fetchSongDetail, scrobble } from '@/api/scrobble'
import type { Song } from '@/types'
import { formatClock } from '@/utils/format'
import TaskRunnerView from '@/components/TaskRunnerView.vue'

const message = useMessage()
const { isLoggedIn } = useUser()
const runner = useTaskRunner()

type SourceMode = 'playlist' | 'custom'
const mode = ref<SourceMode>('playlist')
const playlistId = ref<number | null>(null)
const customIds = ref('')
const customSourceId = ref<number | null>(null)

const songs = ref<Song[]>([])
const loading = ref(false)
const checkedRowKeys = ref<number[]>([])

const timeRatio = ref(80)
const fixedSeconds = ref(0)
const repeatTimes = ref(1)
const intervalMs = ref(800)
const concurrency = ref(1)

const columns: DataTableColumns<Song> = [
  { type: 'selection', multiple: true },
  { title: '歌曲', key: 'name', ellipsis: { tooltip: true }, minWidth: 160 },
  {
    title: '歌手',
    key: 'artists',
    ellipsis: { tooltip: true },
    minWidth: 120,
    render: (row) => row.ar?.map((a) => a.name).filter(Boolean).join(' / ') ?? '-',
  },
  {
    title: '时长',
    key: 'dt',
    width: 90,
    render: (row) => formatClock(row.dt ?? 0),
  },
]

const customIdList = computed(() =>
  customIds.value
    .split(/[,，\s\n]+/)
    .map((n) => Number(n))
    .filter((n) => Number.isFinite(n) && n > 0),
)

/** 保留额外字段(如 ar/al), 仅保证 id 有效 */
function toSong(t: Partial<Song>): Song {
  return { ...(t as Song), id: t.id ?? 0 }
}

async function loadSongs(): Promise<void> {
  if (!isLoggedIn.value) {
    message.warning('先登录再说')
    return
  }
  if (mode.value === 'playlist' && !playlistId.value) {
    message.warning('请填写歌单 id')
    return
  }
  if (mode.value === 'custom' && !customIdList.value.length) {
    message.warning('请填写歌曲 id')
    return
  }
  loading.value = true
  try {
    if (mode.value === 'playlist') {
      const list = await fetchPlaylistAllTracks(playlistId.value as number)
      songs.value = list.map((t) => toSong(t)).filter((s) => s.id)
    } else {
      const detail = await fetchSongDetail(customIdList.value)
      songs.value = detail.map((s) => toSong(s)).filter((s) => s.id)
    }
    checkedRowKeys.value = songs.value.map((s) => s.id)
    message.success(`已加载 ${songs.value.length} 首歌曲`)
  } catch (err) {
    message.error((err as Error).message)
  } finally {
    loading.value = false
  }
}

function calcTime(song: Song): number {
  if (fixedSeconds.value > 0) return fixedSeconds.value
  if (song.dt && song.dt > 0) {
    return Math.max(30, Math.round((song.dt / 1000) * (timeRatio.value / 100)))
  }
  return 120
}

function startRun(): void {
  if (!isLoggedIn.value) {
    message.warning('先登录再说')
    return
  }
  const selected = songs.value.filter((s) => checkedRowKeys.value.includes(s.id))
  if (!selected.length) {
    message.warning('请先勾选歌曲')
    return
  }
  const repeats = Math.max(1, repeatTimes.value)
  const sourceId =
    mode.value === 'playlist' ? (playlistId.value ?? undefined) : (customSourceId.value ?? undefined)
  runner.start({
    total: selected.length * repeats,
    interval: intervalMs.value,
    concurrency: concurrency.value,
    run: async (i) => {
      const song = selected[(i - 1) % selected.length]
      const time = calcTime(song)
      await scrobble(
        song.id,
        time,
        sourceId,
        { name: song.name, source: mode.value === 'playlist' ? 'playlist' : 'custom' },
      )
      runner.addLog('success', `打卡 #${song.id} ${song.name ?? ''} (${time}s)`)
      return true
    },
    onFinish: () => {
      message.success('听歌打卡结束')
    },
  })
}
</script>

<template>
  <n-space vertical :size="12">
    <n-card size="small" title="歌曲来源" :bordered="true">
      <n-space vertical :size="12">
        <n-radio-group v-model:value="mode">
          <n-radio-button value="playlist">歌单</n-radio-button>
          <n-radio-button value="custom">自定义歌曲 id</n-radio-button>
        </n-radio-group>

        <template v-if="mode === 'playlist'">
          <n-space :size="8">
            <n-input-number
              v-model:value="playlistId"
              placeholder="歌单 id"
              style="width: 220px"
              :show-button="false"
            />
            <n-button type="primary" secondary :loading="loading" @click="loadSongs">
              加载歌单歌曲
            </n-button>
          </n-space>
        </template>

        <template v-else>
          <n-input
            v-model:value="customIds"
            type="textarea"
            :rows="2"
            placeholder="歌曲 id, 逗号或换行分隔, 如: 33894312,347230,1824020871"
          />
          <n-space :size="8">
            <n-input-number
              v-model:value="customSourceId"
              placeholder="来源 id(可选)"
              style="width: 220px"
              :show-button="false"
            />
            <n-button type="primary" secondary :loading="loading" @click="loadSongs">
              加载歌曲
            </n-button>
          </n-space>
        </template>

        <n-alert v-if="songs.length" type="info" :bordered="false">
          已加载 {{ songs.length }} 首, 勾选需要打卡的歌曲, 默认全选。
        </n-alert>
      </n-space>
    </n-card>

    <n-card v-if="songs.length" size="small" title="歌曲列表" :bordered="true">
      <n-data-table
        :columns="columns"
        :data="songs"
        :row-key="(row: Song) => row.id"
        v-model:checked-row-keys="checkedRowKeys"
        :max-height="320"
        :scroll-x="360"
        size="small"
      />
    </n-card>

    <n-card size="small" title="打卡设置" :bordered="true">
      <n-space vertical :size="10">
        <n-grid :cols="4" :x-gap="12" responsive="screen">
          <n-grid-item>
            <n-form-item label="时长比例(%)">
              <n-input-number v-model:value="timeRatio" :min="10" :max="200" style="width: 100%" />
            </n-form-item>
          </n-grid-item>
          <n-grid-item>
            <n-form-item label="固定秒数(0=用比例)">
              <n-input-number v-model:value="fixedSeconds" :min="0" style="width: 100%" />
            </n-form-item>
          </n-grid-item>
          <n-grid-item>
            <n-form-item label="每首重复">
              <n-input-number v-model:value="repeatTimes" :min="1" :max="50" style="width: 100%" />
            </n-form-item>
          </n-grid-item>
          <n-grid-item>
            <n-form-item label="间隔(毫秒)">
              <n-input-number v-model:value="intervalMs" :min="200" :step="200" style="width: 100%" />
            </n-form-item>
          </n-grid-item>
          <n-grid-item>
            <n-form-item label="并发数">
              <n-input-number v-model:value="concurrency" :min="1" :max="10" style="width: 100%" />
            </n-form-item>
          </n-grid-item>
        </n-grid>
        <n-alert type="warning" :bordered="false" title="注意">
          打卡使用 {{ timeRatio }}% 时长比例, 并发数建议不超过 3, 刷太快容易被风控哦。
        </n-alert>
        <n-space>
          <n-button type="primary" :disabled="runner.running.value" @click="startRun">
            开始打卡
          </n-button>
        </n-space>
      </n-space>
    </n-card>

    <TaskRunnerView :runner="runner" />
  </n-space>
</template>