import axios from 'axios'
import type { AxiosRequestConfig } from 'axios'

/**
 * api-enhanced 后端地址, 来自环境变量 VITE_API_BASE_URL
 */
export const API_BASE_URL: string =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'

const COOKIE_STORAGE_KEY = 'ncm:cookie'
const RANDOM_CNIP_KEY = 'ncm:randomCNIP'

/* ------------------------------ 本地状态 ------------------------------ */

export function getStoredCookie(): string {
  try {
    return localStorage.getItem(COOKIE_STORAGE_KEY) ?? ''
  } catch {
    return ''
  }
}

export function setStoredCookie(cookie: string): void {
  try {
    localStorage.setItem(COOKIE_STORAGE_KEY, cookie)
  } catch {
    /* ignore */
  }
}

export function clearStoredCookie(): void {
  try {
    localStorage.removeItem(COOKIE_STORAGE_KEY)
  } catch {
    /* ignore */
  }
}

/** 是否启用 randomCNIP(随机中国 IP 防限流), 默认开启 */
export function getRandomCNIP(): boolean {
  try {
    return localStorage.getItem(RANDOM_CNIP_KEY) !== '0'
  } catch {
    return true
  }
}

export function setRandomCNIP(on: boolean): void {
  try {
    localStorage.setItem(RANDOM_CNIP_KEY, on ? '1' : '0')
  } catch {
    /* ignore */
  }
}

/* ------------------------------ 响应类型 ------------------------------ */

export interface ApiResult<T = unknown> {
  code?: number
  message?: string
  data?: T
  [key: string]: unknown
}

export class ApiBizError extends Error {
  code?: number
  constructor(message: string, code?: number) {
    super(message)
    this.name = 'ApiBizError'
    this.code = code
  }
}

/**
 * 校验响应: code===200 视为成功, 返回 data;
 * 部分接口无 code 但带 data 也兼容; 否则抛出业务错误
 */
export function assertSuccess<T>(res: ApiResult<T>, label?: string): T {
  if (res.code === 200) return (res.data ?? {}) as T
  if (res.code === undefined && 'data' in res) return res.data as T
  const msg = res.message || res.code || '未知错误'
  throw new ApiBizError(`${label ? label + ' ' : ''}失败: ${msg}`, res.code)
}

/* ------------------------------ 请求封装 ------------------------------ */

export interface RequestOptions extends AxiosRequestConfig {
  /** 关闭自动附加 timestamp 防缓存(默认开启) */
  noCache?: boolean
  /** 关闭自动附带 cookie 参数(默认携带) */
  noCookie?: boolean
  /** 关闭 randomCNIP(默认开启) */
  noRandomIP?: boolean
}

const http = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30_000,
  paramsSerializer: {
    serialize: (params: Record<string, unknown>) => {
      const sp = new URLSearchParams()
      for (const [key, value] of Object.entries(params)) {
        if (value === undefined || value === null) continue
        if (Array.isArray(value)) {
          // 数组参数以 JSON 字符串形式传递, 如 type_ids=["400002_0"]
          sp.append(key, JSON.stringify(value))
        } else {
          sp.append(key, String(value))
        }
      }
      return sp.toString()
    },
  },
})

function buildParams(options: RequestOptions): Record<string, unknown> {
  const params: Record<string, unknown> = { ...(options.params ?? {}) }
  // api-enhanced 相同 URL 两分钟内只请求一次网易服务器, 刷取类接口必须加时间戳防缓存
  if (options.noCache !== true) params.timestamp = Date.now()
  const cookie = getStoredCookie()
  if (options.noCookie !== true && cookie) params.cookie = cookie
  if (options.noRandomIP !== true && getRandomCNIP()) params.randomCNIP = true
  return params
}

export async function apiGet<T = unknown>(
  url: string,
  options: RequestOptions = {},
): Promise<ApiResult<T>> {
  const res = await http.get<ApiResult<T>>(url, { ...options, params: buildParams(options) })
  return (res.data ?? res) as ApiResult<T>
}

export async function apiPost<T = unknown>(
  url: string,
  options: RequestOptions = {},
): Promise<ApiResult<T>> {
  const res = await http.post<ApiResult<T>>(url, options.data, {
    ...options,
    params: buildParams(options),
  })
  return (res.data ?? res) as ApiResult<T>
}