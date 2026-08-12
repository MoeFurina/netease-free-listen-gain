import { computed, ref, type Ref } from 'vue'
import type { RunLog } from '@/types'

/** useTaskRunner 的返回值类型, 供组件 props 使用 */
export interface TaskRunner {
  running: Ref<boolean>
  current: Ref<number>
  total: Ref<number>
  successCount: Ref<number>
  failCount: Ref<number>
  elapsed: Ref<number>
  progress: Ref<number>
  logs: Ref<RunLog[]>
  addLog: (type: RunLog['type'], content: string) => void
  clearLogs: () => void
  reset: () => void
  stop: () => void
  start: (config: TaskConfig) => Promise<void>
}

export interface TaskConfig<T = boolean> {
  /** 目标执行次数 */
  total: number
  /** 批间间隔(毫秒) */
  interval?: number
  /** 并发数(每批同时执行的任务数), 默认 1 即串行 */
  concurrency?: number
  /** 执行单个任务, 返回表示成功与否; 抛异常视为失败 */
  run: (index: number) => Promise<T>
  /** 每次任务后回调, 返回 true 则提前终止(视为完成) */
  shouldStop?: (result: T, index: number) => boolean
  /** 自定义失败日志(此时索引) */
  onError?: (index: number, err: Error) => void
  /** 全部完成或停止后的回调 */
  onFinish?: (summary: { success: number; failed: number }) => void
}

/**
 * 通用批量循环任务执行器
 * 支持: 进度/成功失败计数/可中断间隔/停止/重置/日志
 */
export function useTaskRunner<T = boolean>() {
  const running = ref(false)
  const current = ref(0)
  const total = ref(0)
  const successCount = ref(0)
  const failCount = ref(0)
  const startedAt = ref(0)
  const logs = ref<RunLog[]>([])

  let stopFlag = false

  /** 每秒跳动的心跳, 驱动 elapsed 重新计算 */
  const nowTick = ref(Date.now())
  let ticker: ReturnType<typeof setInterval> | null = null

  const elapsed = computed(() =>
    running.value ? nowTick.value - startedAt.value : 0,
  )

  const progress = computed(() =>
    total.value === 0 ? 0 : Math.min(100, Math.round((current.value / total.value) * 100)),
  )

  function addLog(type: RunLog['type'], content: string): void {
    logs.value.push({ time: Date.now(), type, content })
    if (logs.value.length > 500) logs.value.splice(0, logs.value.length - 500)
  }

  /** 启动每秒心跳, 让 "已用" 计时器走动 */
  function startTicker(): void {
    stopTicker()
    nowTick.value = Date.now()
    ticker = setInterval(() => {
      nowTick.value = Date.now()
    }, 1000)
  }

  function stopTicker(): void {
    if (ticker !== null) {
      clearInterval(ticker)
      ticker = null
    }
  }

  function clearLogs(): void {
    logs.value = []
  }

  function reset(): void {
    stopFlag = true
    stopTicker()
    current.value = 0
    total.value = 0
    successCount.value = 0
    failCount.value = 0
    logs.value = []
    running.value = false
  }

  function stop(): void {
    stopFlag = true
  }

  /** 可中断的间隔等待, stop 后最快 200ms 内退出 */
  function interruptibleSleep(ms: number): Promise<void> {
    return new Promise((resolve) => {
      const step = 200
      let waited = 0
      const timer = setInterval(() => {
        waited += step
        if (waited >= ms || stopFlag) {
          clearInterval(timer)
          resolve()
        }
      }, step)
    })
  }

  async function start(config: TaskConfig<T>): Promise<void> {
    if (running.value) return
    stopFlag = false
    running.value = true
    total.value = config.total
    current.value = 0
    successCount.value = 0
    failCount.value = 0
    startedAt.value = Date.now()
    startTicker()
    const interval = config.interval ?? 1000
    const concurrency = Math.max(1, Math.floor(config.concurrency ?? 1))

    /** 执行单个任务并记录结果, 返回是否触发停止 */
    const executeOne = async (index: number): Promise<boolean> => {
      try {
        const result = await config.run(index)
        successCount.value++
        if (config.shouldStop?.(result, index)) {
          addLog('info', `第 ${index} 次触发停止条件, 提前结束`)
          return true
        }
        return false
      } catch (err) {
        failCount.value++
        const message = (err as Error).message || String(err)
        addLog('error', `第 ${index} 次执行失败: ${message}`)
        config.onError?.(index, err as Error)
        return false
      }
    }

    try {
      let done = 0
      while (done < config.total && !stopFlag) {
        const batchSize = Math.min(concurrency, config.total - done)
        const batch: Promise<boolean>[] = []
        for (let j = 0; j < batchSize; j++) {
          const index = done + j + 1
          batch.push(executeOne(index))
        }
        const results = await Promise.all(batch)
        done += batchSize
        current.value = done
        // 本批任一任务要求停止, 则整批结束后终止
        if (results.includes(true)) break
        if (done < config.total && !stopFlag) await interruptibleSleep(interval)
      }
    } finally {
      running.value = false
      stopFlag = true
      stopTicker()
      config.onFinish?.({ success: successCount.value, failed: failCount.value })
    }
  }

  return {
    running,
    current,
    total,
    successCount,
    failCount,
    elapsed,
    progress,
    logs,
    addLog,
    clearLogs,
    reset,
    stop,
    start,
  }
}