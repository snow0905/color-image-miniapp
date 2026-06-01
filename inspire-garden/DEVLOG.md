# 灵感花园 开发日志

## 2026-06-01

### 项目初始化
- 完成产品设计说明书（spec）和实现计划（plan）
- 确定技术栈：Next.js 14 + React 18 + Tailwind CSS + Supabase + Qwen + Vercel
- 初始化 Next.js 项目脚手架（package.json, tsconfig, tailwind.config 等）
- npm install 完成，123 个依赖包
- 创建 CLAUDE.md 项目开发规范
- 色彩系统 Token 定义完成：cream, mist-pink, warm-brown, gold, coral, text-primary
- 背景图 `首页背景.png` 已就位（2.6MB，5 花圃 2.5D 场景）

### 设计决策
- 一级花圃固定 5 个（旅行/美食/购物/生活锦囊/审美灵感），不可 AI 自动新增
- 二级主题 AI 自由生成，命名 2-6 字
- 花园生长值公式：密度×0.35 + 完整度×0.35 + 结构度×0.30
- 不做游戏化压力机制（枯萎/打卡/排行榜）
- 首页五层叠加结构：背景色 → PNG → 浮板 → 动态内容 → 粒子层
