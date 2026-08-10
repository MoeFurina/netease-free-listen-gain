import { apiGet, assertSuccess } from './request'
import type { AdRightInfo } from '@/types'

/** 获取广告 */
export async function fetchAd(): Promise<unknown> {
  const res = await apiGet('/ad/get')
  return assertSuccess(res, '获取广告')
}

/** 获取免费听时长状态 */
export async function fetchAdRights(): Promise<AdRightInfo> {
  const res = await apiGet<AdRightInfo>('/ad/listening/rights')
  return assertSuccess(res, '获取免费听时长状态')
}

/**
 * 看广告领取权益 (免费听歌时长 / 云贝等)
 *
 * @param reqUid 广告请求 ID, 不传则自动获取
 * @param rightsGainMethod 1曝光 2曝光+点击(默认) 3曝光+下载 4点击+停留 5曝光或点击停留 6拉新分段
 */
export async function gainAdRight(reqUid?: string, rightsGainMethod = 2): Promise<unknown> {
  const params: Record<string, unknown> = { rightsGainMethod }
  if (reqUid) params.reqUid = reqUid
  const res = await apiGet('/ad/listening/rights/gain', { params })
  return assertSuccess(res, '领取免费听时长')
}