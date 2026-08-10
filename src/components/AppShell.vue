<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useMessage } from 'naive-ui'
import { useUser } from '@/composables/useUser'
import { useTheme } from '@/composables/useTheme'
import LoginModal from '@/components/LoginModal.vue'
import UserCard from '@/components/UserCard.vue'
import YunbeiPanel from '@/components/YunbeiPanel.vue'
import ScrobblePanel from '@/components/ScrobblePanel.vue'
import AdRightsPanel from '@/components/AdRightsPanel.vue'

const message = useMessage()
const { state, isLoggedIn, clearCookie, refreshAll } = useUser()
const { isDark, toggleTheme } = useTheme()

const showLogin = ref(false)
const activeTab = ref('ad')

onMounted(() => {
  if (isLoggedIn.value) void refreshAll()
})

async function handleLoginSuccess(): Promise<void> {
  await refreshAll()
  message.success('欢迎回来')
}

function handleLogout(): void {
  clearCookie()
  message.info('已退出登录')
}
</script>

<template>
  <n-layout position="absolute">
    <n-layout-header bordered class="app-header">
      <n-space justify="space-between" align="center" :wrap="false">
        <n-space align="center" :size="8" :wrap="false">
          <svg
            class="logo"
            viewBox="0 0 24 24"
            width="20"
            height="20"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M9 18V5l12-2v13" />
            <circle cx="6" cy="18" r="3" />
            <circle cx="18" cy="16" r="3" />
          </svg>
          <span class="title">网易云刷时长工具</span>
        </n-space>
        <n-space align="center" :size="10" :wrap="false">
          <n-button text :type="isDark ? 'primary' : 'default'" @click="toggleTheme">
            {{ isDark ? '浅色模式' : '深色模式' }}
          </n-button>
          <template v-if="isLoggedIn">
            <n-avatar v-if="state.profile?.avatarUrl" round :size="26" :src="state.profile.avatarUrl">
              <template #fallback>{{ state.profile?.nickname?.slice(0, 1) ?? '?' }}</template>
            </n-avatar>
            <n-avatar v-else round :size="26">
              {{ state.profile?.nickname?.slice(0, 1) ?? '?' }}
            </n-avatar>
            <span class="nickname">{{ state.profile?.nickname ?? '已登录' }}</span>
            <n-button text type="error" @click="handleLogout">退出</n-button>
          </template>
          <n-button v-else type="primary" size="small" @click="showLogin = true">
            登录
          </n-button>
        </n-space>
      </n-space>
    </n-layout-header>

    <n-layout-content class="app-content" :native-scrollbar="false">
      <n-grid cols="1 l:5" item-responsive :x-gap="16" :y-gap="16" responsive="screen">
        <n-grid-item span="4">
          <n-tabs v-model:value="activeTab" type="line" animated class="main-tabs">
            <n-tab-pane name="ad" tab="免费听时长">
              <AdRightsPanel />
            </n-tab-pane>
            <n-tab-pane name="yunbei" tab="云贝刷取">
              <YunbeiPanel />
            </n-tab-pane>
            <n-tab-pane name="scrobble" tab="听歌打卡">
              <ScrobblePanel />
            </n-tab-pane>
          </n-tabs>
        </n-grid-item>
        <n-grid-item span="1">
          <n-space vertical :size="12">
            <UserCard />
            <n-alert type="warning" :bordered="false" title="免责">
              本工具仅供学习与技术交流, 请遵守网易云音乐服务条款, 刷取风险自负。
            </n-alert>
          </n-space>
        </n-grid-item>
      </n-grid>
    </n-layout-content>

    <LoginModal v-model:show="showLogin" @success="handleLoginSuccess" />
  </n-layout>
</template>

<style scoped>
.app-header {
  display: flex;
  align-items: center;
  height: 52px;
  padding: 0 24px;
}
.logo {
  display: block;
  color: var(--app-text);
}
.title {
  font-size: 16px;
  font-weight: 600;
}
.nickname {
  max-width: 120px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
}
.app-content {
  padding: 20px 24px;
}
.app-footer {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 40px;
}
.main-tabs {
  :deep(.n-tabs-nav) {
    margin-bottom: 16px;
  }
}
</style>