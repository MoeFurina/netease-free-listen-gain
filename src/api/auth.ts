import { apiGet, assertSuccess, type ApiResult } from './request'
import type { LoginStatusData, LevelData, Profile, QrCreateData, QrKeyData } from '@/types'

/** 生成二维码 key (必带时间戳防缓存) */
export async function getQrKey(): Promise<string> {
  const res = await apiGet<QrKeyData>('/login/qr/key', { noCookie: true })
  const data = assertSuccess(res, '获取二维码key')
  const key = (data as QrKeyData).unikey
  if (!key) throw new Error('未能获取 unikey')
  return key
}

/** 根据 key 生成二维码图片 base64 */
export async function createQr(key: string): Promise<QrCreateData> {
  const res = await apiGet<QrCreateData>('/login/qr/create', {
    params: { key, qrimg: true },
    noCookie: false,
  })
  return assertSuccess(res, '生成二维码')
}

/**
 * 轮询扫码状态
 * code 803 授权成功, 此时返回 cookie
 */
export async function checkQr(key: string): Promise<ApiResult<unknown>> {
  return apiGet('/login/qr/check', {
    params: { key, noCookie: true },
    noCookie: false,
  })
}

/** 登录状态 */
export async function fetchLoginStatus(): Promise<LoginStatusData> {
  const res = await apiGet<LoginStatusData>('/login/status')
  return assertSuccess(res, '获取登录状态')
}

/** 获取用户等级信息 */
export async function fetchUserLevel(): Promise<LevelData> {
  const res = await apiGet<LevelData>('/user/level')
  return assertSuccess(res, '获取等级信息')
}

/** 获取账号信息(含 profile) */
export async function fetchUserAccount(): Promise<Profile> {
  const res = await apiGet<Record<string, unknown>>('/user/account')
  assertSuccess(res, '获取账号信息')
  // 兼容两种结构: { profile, account, ... } 或 { data: { profile, ... } }
  const data = (res.data ?? res) as Record<string, unknown>
  return (data.profile as Profile) ?? {}
}

/** 退出登录 */
export async function logout(): Promise<void> {
  await apiGet('/logout')
}

/** 获取用户播放记录 (type=0 all, type=1 week) */
export async function fetchUserRecord(uid: number, type: 0 | 1 = 1): Promise<unknown> {
  const res = await apiGet('/user/record', { params: { uid, type } })
  return assertSuccess(res, '获取播放记录')
}