# CLAUDE.md

## 项目概述

备忘录 PWA 应用。暖奶油色基调，月日历 + 列表双视图，未完成事项自动流转，系统级定时提醒，离线可用。

## 技术栈

- **HTML5 + CSS3 (Custom Properties)** — 零依赖
- **Vanilla JS (ES Modules)** — 无框架
- **localStorage** — 数据持久化
- **Service Worker** — 离线缓存 + 后台通知
- **Notification API** — 系统级提醒
- **Web App Manifest** — PWA 安装

## 开发

```bash
cd memo-app && python3 -m http.server 8080
# 打开 http://localhost:8080
```

PWA 功能（SW + 通知）仅 localhost 或 HTTPS 下可用。

## 文件结构

```
memo-app/
├── index.html          # 主页面（所有 DOM 结构）
├── css/style.css       # 全量样式（CSS 变量 + 组件）
├── js/
│   ├── app.js          # 入口：store 初始化 + 视图切换 + 事件监听
│   ├── utils.js        # 日期格式化、ID 生成
│   ├── store.js        # localStorage CRUD + 流转 + 清理
│   ├── list.js         # 列表视图渲染（待办/已完成）
│   ├── confetti.js     # Canvas 礼花动画
│   ├── calendar.js     # 日历月网格 + 日期交互
│   ├── form.js         # 底部抽屉表单
│   └── notifications.js # 通知调度 + SW 通信
├── sw.js               # Service Worker
├── manifest.json       # PWA 清单
└── icons/              # PWA 图标
```

## 数据模型

localStorage key: `memo_items` — JSON 数组

```json
{
  "id": "uniq-str",
  "title": "事项标题",
  "dueDate": "YYYY-MM-DD",
  "dueTime": "HH:MM",
  "color": "peach|mint|lavender|sky|warm",
  "completed": false,
  "completedAt": "ISO-8601 or null",
  "createdAt": "ISO-8601"
}
```

## 核心业务规则

1. 每次打开应用时，未完成且 dueDate < 今天的事项 → dueDate 改为今天
2. completed=true 且 completedAt > 3 天前的事项 → 自动删除
3. 提醒在 dueDate + dueTime 时触发
4. 主线程每 10 分钟扫描一次即将到期事项，补推给 SW

## 设计规范

参考 `docs/superpowers/specs/2026-05-13-memo-app-design.md`
