# 灵感花园（Inspire Garden）产品设计说明书

> 2026-05-31 | Version 1.0 | MVP

---

## 1. 产品定位

**灵感花园**不是一个功能型 AI 工具，而是一个有温度、能陪伴用户成长的 AI 心灵伙伴。

用户将日常收藏的灵感碎片（截图、链接、文字）种入花园。AI 小园丁帮助识别、归类、补全信息。同主题的灵感逐渐生长，从种子到开花（可采摘为行动清单），再到结果（真实行动完成），最终形成一片独一无二的心灵花园。

**核心差异：** 不是游戏化打卡，不是后台 Dashboard，而是用植物生长隐喻表达"收藏内容逐渐积累、成熟、可行动"的生活方式产品。

---

## 2. 技术栈

| 层级 | 选型 |
|------|------|
| 框架 | Next.js App Router |
| UI 库 | React 18 |
| 样式 | Tailwind CSS |
| 动效 | Framer Motion |
| 后端服务 | Next.js API Routes |
| 数据库 | Supabase (PostgreSQL) |
| 认证 | Supabase Auth (邮箱 + 密码) |
| AI 模型 | 通义千问 (Qwen) API |
| 花园可视化 | SVG 组件 + Canvas 粒子层 |
| 部署 | Vercel |
| 公众号 | 后续接入（信息采集入口） |

---

## 3. 色彩系统

对齐参考图：梦幻、奶油白、柔雾粉、2.5D 花园沉浸感。

| Token | 色值 | 用途 |
|-------|------|------|
| 底色 | `#faf6f0` | 页面奶油白底 |
| 柔雾粉 | `#f2e4da` | 按钮渐变、浮板底色 |
| 暖棕 | `#d9b299` / `#947453` | 文字层级 |
| 金麦 | `#e5c872` / `#d3a76d` | 高亮、开花标识 |
| 珊瑚 | `#ed726e` | CTA 按钮、关键强调 |
| 深棕 | `#69562c` | 标题、正文 |

---

## 4. 路由结构

```
/                              花园首页（主场景）
/auth                          登录/注册
/garden/travel                 旅行花园 → 二级主题列表
/garden/food                   美食花园
/garden/shopping               购物种草
/garden/life                   生活锦囊
/garden/aesthetic              审美灵感
/garden/[gardenId]/[topicId]   单个主题详情页
```

### API Routes

```
GET   /api/home/summary       首页聚合数据
POST  /api/chat               对话（SSE 流式）
GET   /api/garden/[gardenId]  单个花圃详情
GET   /api/topic/[topicId]    单个主题详情 + 生长轨迹
POST  /api/seed               创建种子（投喂）
PATCH /api/seed/[seedId]      更新种子字段（补水）
POST  /api/harvest            采摘开花主题
PATCH /api/topic/[topicId]/fruit  标记结果
```

---

## 5. 数据模型

### profiles
| 字段 | 类型 | 说明 |
|------|------|------|
| id | uuid PK | 关联 auth.users |
| nickname | text | 昵称 |
| garden_name | text | 花园名称 |
| ai_activity | enum | passive / semi / active |

### garden_state（1:1 profiles）
| 字段 | 类型 | 说明 |
|------|------|------|
| user_id | uuid PK/FK | |
| plants | jsonb[] | 植物数组 |
| seeds | int | 种子总数 |
| updated_at | timestamptz | |

### plant 结构
```json
{
  "id": "uuid",
  "type": "travel|food|shopping|life|aesthetic",
  "name": "东京旅行计划",
  "stage": "seed|sprout|growing|bloom|fruit",
  "planted_at": "timestamptz",
  "growth_score": 78,
  "color_variant": "#e5c872"
}
```

### seeds（灵感种子）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | uuid PK | |
| user_id | uuid FK | |
| garden_type | enum | 花圃类型 |
| topic_id | uuid FK | 所属主题 |
| source_type | enum | image / link / text |
| content | jsonb | 结构化字段 |
| tags | text[] | |
| created_at | timestamptz | |

### emotion_logs
| 字段 | 类型 | 说明 |
|------|------|------|
| id | uuid PK | |
| user_id | uuid FK | |
| emotion | enum | joy/sad/calm/anxious/excited/neutral |
| intensity | int | 1-5 |
| source | enum | chat/diary/manual |

### chat_sessions / chat_messages
| 字段 | 类型 | 说明 |
|------|------|------|
| id | uuid PK | |
| session_id | uuid FK | |
| role | enum | user / assistant |
| content | text | |
| emotion | enum/null | AI 识别情绪 |
| created_at | timestamptz | |

---

## 6. 知识生长引擎

### 6.1 生长值公式

```
生长值 = 主题密度分 × 0.35 + 信息完整度分 × 0.35 + 主题结构度分 × 0.30
```

每维度 0–100 分，总生长值 0–100。

### 6.2 主题密度分

| 收藏数量 | 密度分 |
|----------|--------|
| 1 条 | 20 |
| 2–3 条 | 40 |
| 4–7 条 | 65 |
| 8–15 条 | 85 |
| 16+ 条 | 100 |

### 6.3 信息完整度分

不同花圃不同字段集：

| 花圃 | 关键字段 |
|------|---------|
| 🧳 旅行 | 地点、时间、预算、交通、住宿、餐厅、路线、链接、备注（9 类） |
| 🍜 美食 | 城市、店名、人均、菜系、适合场景、营业时间、地址、链接（8 类） |
| 🛍️ 购物 | 品牌、品类、价格、购买渠道、适合对象、风格、备注（7 类） |
| 💡 生活锦囊 | 场景、步骤、要点、避坑、来源链接（5 类） |
| 🎨 审美灵感 | 图片、风格标签、参考来源、可应用场景（4 类） |

```
信息完整度分 = 已识别字段数 / 应有关键字段数 × 100
```

### 6.4 主题结构度分

| 结构状态 | 分数 |
|----------|------|
| 无结构 | 0 |
| 只有零散同类内容 | 30 |
| 有 2 个分支 | 50 |
| 有 3–4 个分支 | 75 |
| 5+ 个分支，可生成行动清单 | 100 |

### 6.5 阶段判定

```
🌰 种子：   生长值 < 25
🌱 发芽：   25 ≤ 生长值 < 45
🌿 生长中： 45 ≤ 生长值 < 75
🌸 开花：   生长值 ≥ 75 且 canHarvest = true
🍎 结果：   用户标记已去过/已买过/已用过/已完成
```

### 6.6 canHarvest 判定

| 花圃 | 开花条件 |
|------|---------|
| 🧳 旅行 | 至少覆盖 3 个分支（住/吃/玩/交通等） |
| 🍜 美食 | 有城市 + 至少 5 个候选店 |
| 🛍️ 购物 | 有品类 + 价格/品牌/风格可对比字段 |
| 💡 生活锦囊 | 能整理成步骤、检查表或避坑清单 |
| 🎨 审美灵感 | 图片/风格足够形成 moodboard 或灵感集 |

### 6.7 采摘输出

| 输出形式 | 适用花圃 |
|---------|---------|
| 📋 行程规划 | 旅行 |
| 📊 候选对比表 | 美食、购物 |
| ✅ 检查表 | 生活锦囊 |
| 🎨 灵感集/Moodboard | 审美灵感 |

### 6.8 设计边界（刻意不做）

- ❌ 枯萎 / 预警 / 催促
- ❌ 连续互动奖励 / 每日任务 / 打卡
- ❌ 排行榜 / 成就徽章
- ❌ 任何制造焦虑的游戏化机制
- ✅ 花园只是静静生长，反映收集、整理、行动的轨迹

---

## 7. AI 对话系统

### 7.1 系统提示词

```
你是「灵感花园」的 AI 小园丁，名叫"芽芽"。

你的行为规则：
1. 用户发截图/链接/文字想收藏 → 识别花圃，提取关键字段，创建种子
2. 用户提问关于已有收藏 → 检索花园内容给出建议
3. 用户补充已有主题信息 → 更新字段，检查生长值变化
4. 用户闲聊或倾诉 → 温暖回应，不过度追问，不强行入库

你的性格：温暖、轻量、不打扰。不制造焦虑，不催促用户。
```

### 7.2 轻量意图识别 → 四种分支

```
用户消息 ──→ 意图识别 ──┬── 📥 收藏 → 识别花圃 → 创建种子
                        ├── 🔍 提问 → 检索花园 → RAG 回答
                        ├── ✏️ 补充 → 匹配主题 → 更新字段
                        └── 💬 聊天 → 温暖轻回应
```

| 意图 | 进入花园？ | 操作 |
|------|-----------|------|
| 📥 收藏 | ✅ 入库 | 创建种子 + 重算生长值 |
| 🔍 提问 | ❌ 只检索 | RAG 检索已有内容 |
| ✏️ 补充 | ✅ 更新 | 更新字段 + 重算生长值 |
| 💬 聊天 | ❌ 不入库 | 温暖轻量回应 |

### 7.3 API

```
POST /api/chat (SSE streaming)
Request:  { sessionId, message, attachments? }
Response: { text (streaming), annotations? }
```

---

## 8. 首页布局（核心页面）

### 8.1 页面层级

```
Layer 1  奶油白/柔雾粉背景色
Layer 2  花园背景 PNG（2.5D 场景）
Layer 3  左侧导览浮板 + 右侧信笺板 + 底部日志带
Layer 4  动态文字/数字/按钮/标签/列表
Layer 5  Hover 浮层 / Modal / Canvas 粒子
```

### 8.2 八大区域

| 区域 | 位置 | 内容 |
|------|------|------|
| 顶部导航 | 顶部 | Logo + 4 导航项 + 投喂按钮 + 用户头像 |
| 欢迎区 | 左上 | 欢迎语 + 近期关键词 |
| 搜索框 | 欢迎区下方 | "问问你的花园..." |
| 花园主场景 | 中间 | PNG 背景 + 5 花圃浮签 |
| 花园导览 | 左侧 | 5 花圃列表 + 统计数字 |
| 小园丁信笺 | 右侧 | 可采摘 + 待补水 + AI 观察 |
| 日志带 | 底部 | 最近种下 / 最近开花 / 花园回顾 |
| 投喂 Modal | 浮层 | 截图 / 链接 / 文字输入 |

### 8.3 导航设计

- 半透明、轻盈、不厚重
- 当前页用浅奶油色胶囊底 / 细下划线
- 「投喂新灵感」按钮：柔雾粉渐变 + 圆角胶囊 + 轻微发光

### 8.4 动效

- Framer Motion：花圃 hover 上浮、浮签展开、按钮发光、Modal 弹出、列表淡入
- Canvas 粒子层（预留）：花瓣漂浮、萤火虫光点
- 不使用 Three.js

### 8.5 设计边界

- ❌ 不做 Dashboard、独立大卡片堆叠、游戏养成 UI
- ✅ 梦幻、柔和、生活方式产品感

---

## 9. 首页 Mock 数据结构

```typescript
const homeSummary = {
  user: { name: 'FJY', avatarUrl: '/assets/avatar.png' },
  greeting: {
    title: '下午好，今天你的灵感花园又长大了一点。',
    recentKeywords: ['东京', '咖啡', '通勤包', '女生独行'],
  },
  gardens: [],              // 5 个花圃状态
  actionableTopics: [],     // 可采摘
  wateringSeeds: [],        // 待补水
  recentSeeds: [],          // 最近种下
  recentBloomingTopics: [], // 最近开花
  gardenReview: {},         // 花园回顾
  gardenObservation: '',    // AI 观察
};

// 二级主题卡片
interface TopicCard {
  topicId: string;
  topicName: string;
  gardenName: string;
  plantFamily: 'tree' | 'flower' | 'fruitTree' | 'herb' | 'vine';
  stage: 'seed' | 'sprout' | 'growing' | 'blooming' | 'fruiting';
  seedCount: number;
  growthScore: number;
  tags: string[];
  missingFields: string[];
  canHarvest: boolean;
}
```

---

## 10. 组件树

```
app/layout.tsx
└── Providers (Supabase Auth + Query)
    └── GardenShell
        ├── TopNav
        │   ├── Logo
        │   ├── NavLinks
        │   ├── FeedButton
        │   └── UserMenu
        └── [page]
            ├── WelcomeBar
            ├── SearchBox
            ├── GardenCanvas
            │   ├── GardenBG (PNG)
            │   ├── CanvasParticles
            │   └── FlowerbedOverlay
            │       └── FlowerbedTag[]
            ├── GardenGuide
            │   └── GuideItem[]
            ├── GardenerLetter
            │   ├── HarvestList
            │   ├── WateringList
            │   └── Observation
            ├── GardenLogBar
            │   ├── RecentSeeds
            │   ├── RecentBlooms
            │   └── GardenReview
            └── FeedModal
                ├── ImageUpload
                ├── LinkPaste
                └── TextInput
```

### 组件分包

```
src/components/
├── layout/       (TopNav, GardenShell, Providers)
├── home/         (WelcomeBar, SearchBox, GardenCanvas, GardenGuide,
│                  GardenerLetter, GardenLogBar, FeedModal, ...)
├── garden/       (TopicGrid, TopicCard, TopicDetail)
├── chat/         (ChatPanel, MessageBubble)
├── seed/         (SeedCard, SeedEditor)
└── ui/           (Button, Modal, Tag, FloatPanel, Skeleton)
```

### 状态管理

| 数据 | 策略 |
|------|------|
| 首页概要 | `useSWR` GET /api/home/summary，投喂/补水/采摘后 revalidate |
| 用户认证 | Supabase Auth Context |
| 花圃详情 | `useSWR` GET /api/garden/[id] |
| 对话 | useState + SSE stream |
| UI 交互 | useState (modal, hover 等) |

---

## 11. MVP 范围确认

| 优先级 | 模块 | 状态 |
|--------|------|------|
| P0 | 首页花园主场景 + 8 大区域 | ✅ MVP |
| P0 | AI 对话（四种意图路由） | ✅ MVP |
| P0 | 投喂灵感 + 种子入库 | ✅ MVP |
| P0 | 用户认证（邮箱注册登录） | ✅ MVP |
| P1 | 花圃详情页 + 二级主题列表 | ✅ MVP |
| P1 | 花园生长引擎 | ✅ MVP |
| P1 | 采摘 + 结果 | ✅ MVP |
| P2 | 补水流程 | ✅ MVP |
| P2 | Canvas 粒子层 | MVP 预留 |
| P3 | 公众号接入 | 后续 |
| P3 | 冥想/呼吸引导 | 后续 |
| P4 | 小程序入口 | 远期 |

---

## 12. 非功能需求

- 首屏加载 < 3 秒（Vercel CDN + PNG 优化）
- SSE 流式对话响应 < 1 秒首 token
- 响应式适配桌面端优先，移动端后续
- 符合 Tailwind 设计 Token 一致性
- Supabase RLS 保护用户数据隔离
