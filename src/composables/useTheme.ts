import { ref } from 'vue'

const THEME_KEY = 'ncm:theme'

const isDark = ref(false)
let initialized = false

/** 把 dark class 挂到 <html> 上, 供 CSS 变量切换 */
function applyTheme(): void {
  document.documentElement.classList.toggle('dark', isDark.value)
}

function safeGet(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function safeSet(key: string, value: string): void {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* ignore */
  }
}

/**
 * 初始化主题: 优先读 localStorage, 否则跟随系统 prefers-color-scheme;
 * 系统主题变化时, 若用户未手动设置过则自动跟随
 */
function initTheme(): void {
  if (initialized) return
  initialized = true
  const saved = safeGet(THEME_KEY)
  if (saved === 'dark' || saved === 'light') {
    isDark.value = saved === 'dark'
  } else if (window.matchMedia) {
    isDark.value = window.matchMedia('(prefers-color-scheme: dark)').matches
  }
  applyTheme()
  if (window.matchMedia) {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
      if (!safeGet(THEME_KEY)) isDark.value = e.matches
    })
  }
}

function toggleTheme(): void {
  isDark.value = !isDark.value
  safeSet(THEME_KEY, isDark.value ? 'dark' : 'light')
  applyTheme()
}

export function useTheme() {
  initTheme()
  return { isDark, toggleTheme }
}

/** 供 main.ts 在应用挂载前调用, 避免首屏主题闪烁 */
export function initThemeEarly(): void {
  initTheme()
}
