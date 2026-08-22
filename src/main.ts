import { createApp } from 'vue'
import naive from 'naive-ui'
import { inject } from '@vercel/analytics'
import App from './App.vue'
import { initThemeEarly } from '@/composables/useTheme'
import './style.css'

// 应用挂载前先应用主题 class, 避免首屏主题闪烁
initThemeEarly()

const app = createApp(App)
app.use(naive)
app.mount('#app')

// 初始化 Vercel Web Analytics
inject()