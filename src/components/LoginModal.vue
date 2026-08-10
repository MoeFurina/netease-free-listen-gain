<script setup lang="ts">
import { ref, watch } from 'vue'
import { useMessage } from 'naive-ui'
import { useQrLogin, type QrLoginStatus } from '@/composables/useQrLogin'
import { useUser } from '@/composables/useUser'

const props = defineProps<{ show: boolean }>()
const emit = defineEmits<{
  (e: 'update:show', value: boolean): void
  (e: 'success'): void
}>()

const message = useMessage()
const qr = useQrLogin()
const { setCookie } = useUser()

const activeTab = ref<'qr' | 'cookie'>('qr')
const cookieInput = ref('')

watch(
  () => props.show,
  (v) => {
    if (v) {
      activeTab.value = 'qr'
      qr.reset()
      cookieInput.value = ''
    }
  },
)

watch(
  () => qr.status.value,
  (s: QrLoginStatus) => {
    if (s === 'success') {
      message.success('登录成功')
      emit('success')
      emit('update:show', false)
    }
  },
)

function handleGenerateQr(): void {
  void qr.start()
}

function handleSaveCookie(): void {
  const c = cookieInput.value.trim()
  if (!c) {
    message.warning('请粘贴 Cookie')
    return
  }
  if (!/MUSIC_U=/i.test(c)) {
    message.warning('Cookie 中未包含 MUSIC_U 字段, 可能会登录失败', { duration: 4000 })
  }
  setCookie(c)
  message.success('Cookie 已保存')
  emit('success')
  emit('update:show', false)
}

const qrStatusText: Record<QrLoginStatus, string> = {
  idle: '点击下方按钮生成二维码',
  loading: '正在生成二维码…',
  waiting: '请使用网易云音乐 App 扫码',
  success: '登录成功!',
  expired: '二维码已过期, 请重新生成',
  error: '二维码加载失败',
}
</script>

<template>
  <n-modal
    :show="props.show"
    :mask-closable="false"
    preset="card"
    style="width: 400px; max-width: 92vw"
    :title="'登录'"
    @update:show="emit('update:show', $event)"
  >
    <n-tabs v-model:value="activeTab" type="line" animated>
      <n-tab-pane name="qr" tab="二维码登录">
        <div class="qr-box">
          <n-spin :show="qr.status.value === 'loading'">
            <template v-if="qr.status.value === 'waiting' && qr.qrimg.value">
              <div class="qr-img-wrap">
                <img :src="qr.qrimg.value" alt="登录二维码" class="qr-img" />
                <n-tag
                  v-if="qr.status.value === 'waiting'"
                  type="info"
                  size="small"
                  class="qr-tip"
                >
                  {{ qr.message.value }}
                </n-tag>
              </div>
            </template>
            <n-empty
              v-else-if="qr.status.value === 'idle'"
              :description="qrStatusText.idle"
              style="padding: 24px 0"
            />
            <div v-else class="qr-msg">
              <n-text :type="qr.status.value === 'error' ? 'error' : 'warning'">
                {{ qr.message.value || qrStatusText[qr.status.value] }}
              </n-text>
            </div>
          </n-spin>
          <n-button
            block
            type="primary"
            :loading="qr.status.value === 'loading'"
            :disabled="qr.status.value === 'waiting'"
            @click="handleGenerateQr"
          >
            {{
              qr.status.value === 'expired' || qr.status.value === 'error'
                ? '重新生成'
                : '生成二维码'
            }}
          </n-button>
        </div>
      </n-tab-pane>
      <n-tab-pane name="cookie" tab="手动 Cookie">
        <n-space vertical :size="12">
          <n-alert type="info" :bordered="false">
            从浏览器网易云登录后的请求中复制 Cookie, 仅需其中
            <n-text code>MUSIC_U</n-text> 即可。
          </n-alert>
          <n-input
            v-model:value="cookieInput"
            type="textarea"
            :rows="4"
            placeholder="MUSIC_U=xxxx; __csrf=xxxx"
          />
          <n-button block type="primary" @click="handleSaveCookie">
            保存 Cookie
          </n-button>
        </n-space>
      </n-tab-pane>
    </n-tabs>
  </n-modal>
</template>

<style scoped>
.qr-box {
  display: flex;
  flex-direction: column;
  gap: 16px;
  align-items: center;
}
.qr-img-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 12px 0;
}
.qr-img {
  width: 240px;
  height: 240px;
  object-fit: contain;
  border-radius: 8px;
  border: 1px solid var(--app-border-color, #e5e5e5);
}
.qr-msg {
  padding: 32px 0;
  text-align: center;
}
</style>