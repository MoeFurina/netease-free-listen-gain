<script setup lang="ts">
import { computed } from 'vue'
import { useUser } from '@/composables/useUser'

const { state, isLoggedIn, refreshAll } = useUser()

const profile = computed(() => state.profile)
const level = computed(() => state.level)

/** 免费听时长原始返回, 转成可读文本 */
const rightsText = computed(() => {
  const r = state.adRights
  if (!r) return ''
  const rows: string[] = []
  for (const [k, v] of Object.entries(r)) {
    if (v === null || v === undefined) continue
    const str = typeof v === 'object' ? JSON.stringify(v) : String(v)
    rows.push(`${k}: ${str}`)
  }
  return rows.join('\n')
})

const levelPercent = computed(() => {
  const lv = level.value
  if (!lv) return 0
  const p = Number(lv.progress)
  if (!Number.isFinite(p) || p <= 0) return 0
  // 接口 progress 为 0~1 小数, n-progress 需要 0~100, 兼容两种值域
  return p <= 1 ? Math.round(p * 100) : Math.round(p)
})

interface LevelText {
  label: string
  value: string
}

const levelItems = computed<LevelText[]>(() => {
  const lv = level.value
  if (!lv) return []
  return [
    { label: '当前等级', value: String(lv.level ?? lv.currentLevel ?? '-') },
    { label: '听歌次数', value: `${lv.nowPlayCount ?? 0} / ${lv.nextPlayCount ?? 0}` },
    {
      label: '登录天数',
      value: `${lv.nowLoginCount ?? lv.currentLoginCount ?? 0} / ${lv.nextLoginCount ?? 0}`,
    },
  ]
})
</script>

<template>
  <n-card size="small" title="账号信息" :bordered="true">
    <template v-if="isLoggedIn">
      <div v-if="profile" class="user-head">
        <n-avatar v-if="profile.avatarUrl" round :size="56" :src="profile.avatarUrl">
          <template #fallback>{{ profile.nickname?.slice(0, 1) ?? '?' }}</template>
        </n-avatar>
        <n-avatar v-else round :size="56">
          {{ profile.nickname?.slice(0, 1) ?? '?' }}
        </n-avatar>
        <div class="user-meta">
          <div class="nickname">{{ profile.nickname ?? '-' }}</div>
          <n-text depth="3" class="uid">UID: {{ profile.userId ?? '-' }}</n-text>
        </div>
      </div>
      <n-divider style="margin: 12px 0" />
      <n-space vertical :size="10">
        <n-descriptions
          v-if="levelItems.length"
          label-placement="left"
          :column="1"
          size="small"
          bordered
          class="level-desc"
        >
          <n-descriptions-item
            v-for="item in levelItems"
            :key="item.label"
            :label="item.label"
          >
            {{ item.value }}
          </n-descriptions-item>
        </n-descriptions>
        <div v-if="level">
          <div class="level-label">等级进度</div>
          <n-progress
            type="line"
            :percentage="levelPercent"
            :height="8"
            :show-indicator="true"
          />
        </div>
        <n-collapse v-if="rightsText" size="small">
          <n-collapse-item name="rights" title="免费听时长原始数据">
            <pre class="rights-pre">{{ rightsText }}</pre>
          </n-collapse-item>
        </n-collapse>
        <n-button block size="small" @click="refreshAll()">刷新信息</n-button>
      </n-space>
    </template>
    <n-empty v-else description="尚未登录, 点击右上角登录" style="padding: 16px 0" />
  </n-card>
</template>

<style scoped>
.user-head {
  display: flex;
  align-items: center;
  gap: 12px;
}
.user-meta {
  min-width: 0;
}
.nickname {
  font-size: 16px;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.uid {
  font-size: 12px;
}
.level-desc {
  :deep(td) {
    word-break: break-all;
  }
}
.level-label {
  font-size: 12px;
  color: var(--app-text-secondary, #999);
  margin-bottom: 4px;
}
.rights-pre {
  margin: 0;
  font-size: 12px;
  line-height: 1.5;
  white-space: pre-wrap;
  word-break: break-all;
}
</style>