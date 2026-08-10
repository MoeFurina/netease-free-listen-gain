import { apiGet, assertSuccess } from './request'
import type { PlaylistTrack, Song } from '@/types'

/**
 * 听歌打卡(V2 NCBL 加密版)
 * @param id 歌曲 id
 * @param time 播放时长(秒)
 * @param sourceid 来源列表 id (歌单或专辑 id)
 * @param extra 额外可选字段 (name/artist/bitrate/level/total/source)
 */
export async function scrobble(
  id: number,
  time: number,
  sourceid?: number,
  extra: Record<string, unknown> = {},
): Promise<unknown> {
  const params: Record<string, unknown> = { id, time, ...extra }
  if (sourceid) params.sourceid = sourceid
  const res = await apiGet('/scrobble/v1', { params })
  return assertSuccess(res, '听歌打卡')
}

/** 获取歌单所有歌曲 (自带 dt 时长) */
export async function fetchPlaylistAllTracks(playlistId: number): Promise<PlaylistTrack[]> {
  const res = await apiGet<{ songs?: PlaylistTrack[] }>('/playlist/track/all', {
    params: { id: playlistId },
  })
  const data = assertSuccess<{ songs?: PlaylistTrack[] }>(res, '获取歌单歌曲')
  return data.songs ?? []
}

/** 获取歌曲详情 (补 dt 时长等字段) */
export async function fetchSongDetail(ids: number[]): Promise<Song[]> {
  const res = await apiGet<{ songs?: Song[] }>('/song/detail', {
    params: { ids: ids.join(',') },
  })
  const data = assertSuccess<{ songs?: Song[] }>(res, '获取歌曲详情')
  return data.songs ?? []
}

/** 最近听歌列表 */
export async function fetchRecentListen(): Promise<PlaylistTrack[]> {
  const res = await apiGet<{ list?: PlaylistTrack[] }>('/recent/listen/list')
  const data = assertSuccess<{ list?: PlaylistTrack[] }>(res, '获取最近听歌')
  return data.list ?? []
}