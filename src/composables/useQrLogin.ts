import { onUnmounted, ref, type Ref } from 'vue'
import { checkQr, createQr, getQrKey } from '@/api/auth'
import { useUser } from '@/composables/useUser'

export type QrLoginStatus = 'idle' | 'loading' | 'waiting' | 'success' | 'expired' | 'error'

export interface QrLogin {
  key: Ref<string>
  qrimg: Ref<string>
  status: Ref<QrLoginStatus>
  message: Ref<string>
  start: () => Promise<void>
  stop: () => void
  reset: () => void
  isWaiting: () => boolean
}

/**
 * 二维码登录流程:
 * 生成 key -> 生成二维码(展示 base64) -> 轮询扫码状态
 * 803 授权成功, 取出 cookie 交给 useUser
 */
export function useQrLogin(): QrLogin {
  const { setCookie } = useUser()
  const key = ref('')
  const qrimg = ref('')
  const status = ref<QrLoginStatus>('idle')
  const message = ref('')
  let timer: ReturnType<typeof setTimeout> | null = null
  let disposed = false

  const isWaiting = () => status.value === 'waiting' || status.value === 'loading'

  function clearTimer(): void {
    if (timer !== null) {
      clearTimeout(timer)
      timer = null
    }
  }

  function stop(): void {
    clearTimer()
    disposed = true
  }

  function reset(): void {
    clearTimer()
    key.value = ''
    qrimg.value = ''
    status.value = 'idle'
    message.value = ''
    disposed = false
  }

  async function start(): Promise<void> {
    if (status.value === 'loading') return
    clearTimer()
    disposed = false
    status.value = 'loading'
    message.value = '正在生成二维码…'
    try {
      const k = await getQrKey()
      key.value = k
      const data = await createQr(k)
      qrimg.value = data.qrimg ?? ''
      status.value = 'waiting'
      message.value = '等待扫码…'
      poll()
    } catch (err) {
      status.value = 'error'
      message.value = `生成二维码失败: ${(err as Error).message}`
    }
  }

  async function poll(): Promise<void> {
    if (disposed) return
    try {
      const res = await checkQr(key.value)
      const code = res.code
      if (code === 803) {
        const ck = (res.cookie as string) || ''
        if (!ck) throw new Error('授权成功但未返回 cookie')
        setCookie(ck)
        status.value = 'success'
        message.value = '登录成功!'
        return
      }
      if (code === 800) {
        status.value = 'expired'
        message.value = '二维码已过期'
        return
      }
      if (code === 801) {
        message.value = '等待扫码…'
      } else if (code === 802) {
        message.value = '已扫码, 请在手机上确认'
      } else if (code === 502) {
        message.value = '扫码服务异常, 重试中…'
      } else {
        message.value = `未知状态码 ${code}`
      }
      timer = setTimeout(poll, 2000)
    } catch (err) {
      status.value = 'error'
      message.value = `查询扫码状态失败: ${(err as Error).message}`
    }
  }

  onUnmounted(stop)

  return { key, qrimg, status, message, start, stop, reset, isWaiting }
}