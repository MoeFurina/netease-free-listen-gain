import { computed, reactive, ref } from 'vue'
import {
  clearStoredCookie,
  getStoredCookie,
  setStoredCookie,
} from '@/api/request'
import { fetchAdRights } from '@/api/ad'
import { fetchUserAccount, fetchUserLevel } from '@/api/auth'
import type { AdRightInfo, LevelData, Profile } from '@/types'

/**
 * 全局用户状态 (单例, 免引 pinia)
 * cookie 持久化在 localStorage
 */
const cookie = ref(getStoredCookie())
const profile = ref<Profile | null>(null)
const level = ref<LevelData | null>(null)
const adRights = ref<AdRightInfo | null>(null)
const uid = ref<number>(0)

export function useUser() {
  const isLoggedIn = computed(() => !!cookie.value)

  function setCookie(next: string): void {
    const trimmed = (next ?? '').trim()
    cookie.value = trimmed
    setStoredCookie(trimmed)
  }

  function clearCookie(): void {
    cookie.value = ''
    profile.value = null
    level.value = null
    adRights.value = null
    uid.value = 0
    clearStoredCookie()
  }

  async function refreshProfile(): Promise<void> {
    if (!cookie.value) return
    const p = await fetchUserAccount()
    profile.value = p
    uid.value = p.userId ?? 0
  }

  async function refreshLevel(): Promise<void> {
    if (!cookie.value) return
    try {
      level.value = await fetchUserLevel()
    } catch {
      level.value = null
    }
  }

  async function refreshAdRights(): Promise<void> {
    if (!cookie.value) return
    try {
      adRights.value = await fetchAdRights()
    } catch {
      adRights.value = null
    }
  }

  async function refreshAll(): Promise<void> {
    if (!cookie.value) return
    try {
      await Promise.all([refreshProfile(), refreshLevel(), refreshAdRights()])
    } catch {
      /* 部分接口失败不影响整体 */
    }
  }

  const state = reactive({
    cookie,
    profile,
    level,
    adRights,
    uid,
  })

  return {
    state,
    isLoggedIn,
    setCookie,
    clearCookie,
    refreshProfile,
    refreshLevel,
    refreshAdRights,
    refreshAll,
  }
}