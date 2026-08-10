# netease-free-listen-gain

网易云音乐刷时长前端页面, 基于 [api-enhanced](https://github.com/NeteaseCloudMusicApiEnhanced/api-enhanced) 后端接口。

## 功能

- **登录**: 二维码登录 / 手动填写 Cookie
- **云贝刷取**: 自动完成云贝广告任务并领取云贝(单日上限 10 次)
- **听歌打卡**: 通过歌单或自定义歌曲列表批量上报播放, 刷听歌排行/等级
- **免费听时长**: 领取看广告权益, 查看剩余免费听时长

## 环境要求

- Node.js 18+ (推荐 20+)
- 一个可访问的 api-enhanced 后端实例

## 快速开始

```bash
# 1. 安装依赖 (包管理器: pnpm)
pnpm install

# 2. 配置后端 API 地址 (复制 .env.example 为 .env 并修改)
#    VITE_API_BASE_URL=http://localhost:3000

# 3. 启动开发服务器
pnpm run dev
```

## 环境变量

| 变量 | 说明 | 示例 |
| --- | --- | --- |
| `VITE_API_BASE_URL` | api-enhanced 后端地址 | `http://localhost:3000` |

## 构建

```bash
pnpm run build
```

构建产物输出到 `dist/`。

## 技术栈

Vue 3 · Vite · TypeScript · naive-ui · axios

## 免责声明

本工具仅供学习与技术交流使用, 请遵守网易云音乐服务条款。通过接口进行刷取操作存在账号风控风险, 一切后果由使用者自行承担。