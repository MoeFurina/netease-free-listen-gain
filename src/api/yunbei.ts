import { apiGet, assertSuccess } from './request'
import type { RecommendSong, YunbeiStatus } from '@/types'

/** 云贝广告任务 - 今日任务状态 */
export async function fetchYunbeiTaskList(): Promise<YunbeiStatus> {
  const res = await apiGet<YunbeiStatus>('/yunbei/task/list/v1')
  return assertSuccess(res, '查询云贝任务状态')
}

/** 云贝广告任务 - 获取推荐歌曲 */
export async function fetchYunbeiRecommendSong(offset = 0, limit = 10): Promise<RecommendSong[]> {
  const res = await apiGet<{ songs?: RecommendSong[] }>('/yunbei/task/recommend/song', {
    params: { offset, limit },
  })
  const data = assertSuccess<{ songs?: RecommendSong[] }>(res, '获取推荐歌曲')
  return data.songs ?? []
}

/** 云贝广告任务 - 完成任务领取云贝 (实测无需真实听歌) */
export async function finishYunbeiTask(yunbeiAmount = 150): Promise<unknown> {
  const res = await apiGet('/yunbei/task/finish/v1', { params: { yunbeiAmount } })
  return assertSuccess(res, '领取云贝')
}