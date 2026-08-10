/**
 * 通用业务类型定义
 * 字段与 api-enhanced 文档保持一致, 允许扩展字段
 */

export interface Profile {
  userId?: number
  nickname?: string
  avatarUrl?: string
  signature?: string
  gender?: number
  [key: string]: unknown
}

export interface AccountInfo {
  id?: number
  userName?: string
  [key: string]: unknown
}

export interface LoginStatusData {
  code?: number
  account?: AccountInfo
  profile?: Profile
  [key: string]: unknown
}

export interface QrKeyData {
  code?: number
  unikey?: string
  [key: string]: unknown
}

export interface QrCreateData {
  qrurl?: string
  qrimg?: string
  [key: string]: unknown
}

export interface LevelData {
  /** 当前等级 (接口字段为 level) */
  level?: number
  /** 等级进度 0~1 (接口返回 progress) */
  progress?: number
  nowPlayCount?: number
  nextPlayCount?: number
  /** 当前登录天数 (接口字段为 nowLoginCount) */
  nowLoginCount?: number
  nextLoginCount?: number
  /** 兼容旧字段名 */
  currentLevel?: number
  currentLoginCount?: number
  [key: string]: unknown
}

export interface YunbeiStatus {
  /** 今日已完成次数 */
  times?: number
  /** 今日累计云贝 */
  amount?: number
  /** 单次可得云贝 */
  singleAmount?: number
  [key: string]: unknown
}

export interface RecommendSong {
  songId?: number
  songName?: string
  artistName?: string
  albumUrl?: string
  songChorusStartTime?: number
  likeFlag?: number
  alg?: string
  [key: string]: unknown
}

export interface SongArtist {
  id?: number
  name?: string
  [key: string]: unknown
}

export interface Song {
  id: number
  name?: string
  /** 歌曲时长(毫秒) */
  dt?: number
  ar?: SongArtist[]
  al?: { id?: number; name?: string; picUrl?: string; [key: string]: unknown }
  fee?: number
  [key: string]: unknown
}

export interface PlaylistTrack {
  id?: number
  name?: string
  dt?: number
  [key: string]: unknown
}

/** 免费听时长相关, 字段随接口返回灵活取用 */
export interface AdRightInfo {
  [key: string]: unknown
}

export interface RunLog {
  /** 时间戳 */
  time: number
  /** 日志级别 */
  type: 'info' | 'success' | 'error' | 'warn'
  content: string
}