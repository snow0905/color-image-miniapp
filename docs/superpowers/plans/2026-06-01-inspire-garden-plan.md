# 灵感花园（Inspire Garden）实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 构建灵感花园 MVP — 一个用植物生长隐喻管理灵感收藏的 Next.js 全栈 Web 应用

**Architecture:** Next.js App Router 全栈架构，Supabase 做数据存储和认证，通义千问 API 做 AI 意图识别和对话，SVG + Canvas 混合方案做花园可视化，Framer Motion 驱动微动效

**Tech Stack:** Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Framer Motion, Supabase (Auth + PostgreSQL), 通义千问 API, Vercel 部署

**Spec:** `docs/superpowers/specs/2026-05-31-inspire-garden-design.md`

---

## Phase 1: 项目脚手架

### Task 1: 初始化 Next.js 项目

**Files:**
- Create: `inspire-garden/package.json`
- Create: `inspire-garden/next.config.js`
- Create: `inspire-garden/tsconfig.json`
- Create: `inspire-garden/tailwind.config.ts`
- Create: `inspire-garden/postcss.config.js`
- Create: `inspire-garden/.env.local.example`
- Create: `inspire-garden/.gitignore`

- [ ] **Step 1: 创建 package.json**

```json
{
  "name": "inspire-garden",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint"
  },
  "dependencies": {
    "next": "^14.2.0",
    "react": "^18.3.0",
    "react-dom": "^18.3.0",
    "@supabase/supabase-js": "^2.45.0",
    "@supabase/ssr": "^0.5.0",
    "framer-motion": "^11.0.0",
    "swr": "^2.2.0"
  },
  "devDependencies": {
    "typescript": "^5.5.0",
    "@types/node": "^22.0.0",
    "@types/react": "^18.3.0",
    "@types/react-dom": "^18.3.0",
    "tailwindcss": "^3.4.0",
    "postcss": "^8.4.0",
    "autoprefixer": "^10.4.0"
  }
}
```

- [ ] **Step 2: 创建 next.config.js**

```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '**.supabase.co' },
    ],
  },
};

module.exports = nextConfig;
```

- [ ] **Step 3: 创建 tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2017",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

- [ ] **Step 4: 创建 tailwind.config.ts**

```typescript
import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        cream: '#faf6f0',
        'mist-pink': '#f2e4da',
        'warm-brown': '#d9b299',
        'deep-brown': '#947453',
        gold: '#e5c872',
        'dark-gold': '#d3a76d',
        coral: '#ed726e',
        'text-primary': '#69562c',
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        serif: ['var(--font-serif)', 'Georgia', 'serif'],
      },
      borderRadius: {
        capsule: '9999px',
      },
    },
  },
  plugins: [],
};
export default config;
```

- [ ] **Step 5: 创建 postcss.config.js**

```javascript
module.exports = {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
```

- [ ] **Step 6: 创建 .env.local.example**

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
QWEN_API_KEY=your-qwen-api-key
QWEN_BASE_URL=https://dashscope.aliyuncs.com/compatible-mode/v1
```

- [ ] **Step 7: 创建 .gitignore**

```
node_modules/
.next/
.env.local
.env*.local
```

- [ ] **Step 8: 安装依赖**

```bash
cd /Users/fjy/CLAUDE/inspire-garden && npm install
```

- [ ] **Step 9: Commit**

```bash
git add inspire-garden/
git commit -m "feat: init Next.js project scaffold"
```

---

### Task 2: 搭建 Supabase 数据库

**Files:**
- Create: `supabase/migrations/001_initial_schema.sql`

- [ ] **Step 1: 创建数据库迁移脚本**

```sql
-- 001_initial_schema.sql
-- 灵感花园 MVP 数据库初始化

-- 扩展
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 花园类型枚举
CREATE TYPE garden_type AS ENUM ('travel', 'food', 'shopping', 'life', 'aesthetic');
CREATE TYPE source_type AS ENUM ('image', 'link', 'text');
CREATE TYPE plant_stage AS ENUM ('seed', 'sprout', 'growing', 'bloom', 'fruit');
CREATE TYPE emotion_type AS ENUM ('joy', 'sad', 'calm', 'anxious', 'excited', 'neutral');
CREATE TYPE ai_activity AS ENUM ('passive', 'semi', 'active');
CREATE TYPE emotion_source AS ENUM ('chat', 'manual');

-- profiles: 扩展 auth.users
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nickname TEXT,
  garden_name TEXT DEFAULT '我的灵感花园',
  ai_activity ai_activity DEFAULT 'semi',
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- topics: 主题（植物）
CREATE TABLE topics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  garden_type garden_type NOT NULL,
  topic_name TEXT NOT NULL,
  plant_family TEXT DEFAULT 'flower',
  stage plant_stage DEFAULT 'seed',
  growth_score NUMERIC(5,1) DEFAULT 0,
  density_score NUMERIC(5,1) DEFAULT 0,
  completeness_score NUMERIC(5,1) DEFAULT 0,
  structure_score NUMERIC(5,1) DEFAULT 0,
  can_harvest BOOLEAN DEFAULT false,
  tags TEXT[] DEFAULT '{}',
  missing_fields TEXT[] DEFAULT '{}',
  color_variant TEXT DEFAULT '#e5c872',
  fruited_at TIMESTAMPTZ,
  fruited_note TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- seeds: 灵感种子
CREATE TABLE seeds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  topic_id UUID REFERENCES topics(id) ON DELETE SET NULL,
  garden_type garden_type NOT NULL,
  source_type source_type NOT NULL,
  content JSONB NOT NULL DEFAULT '{}',
  source_url TEXT,
  tags TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- chat_sessions: 对话会话
CREATE TABLE chat_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT DEFAULT '新的对话',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- chat_messages: 对话消息
CREATE TABLE chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  emotion emotion_type,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- emotion_logs: 情绪记录
CREATE TABLE emotion_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  emotion emotion_type NOT NULL,
  intensity SMALLINT CHECK (intensity BETWEEN 1 AND 5),
  source emotion_source NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- garden_state: 花园状态快照
CREATE TABLE garden_state (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  total_seeds INT DEFAULT 0,
  total_topics INT DEFAULT 0,
  blooming_count INT DEFAULT 0,
  fruited_count INT DEFAULT 0,
  plants JSONB DEFAULT '[]',
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 索引
CREATE INDEX idx_topics_user ON topics(user_id, garden_type);
CREATE INDEX idx_seeds_user ON seeds(user_id, topic_id);
CREATE INDEX idx_seeds_topic ON seeds(topic_id);
CREATE INDEX idx_messages_session ON chat_messages(session_id, created_at);
CREATE INDEX idx_emotion_logs_user ON emotion_logs(user_id, created_at);

-- RLS 策略
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE seeds ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE emotion_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE garden_state ENABLE ROW LEVEL SECURITY;

-- 用户只能读写自己的数据
CREATE POLICY "Users own profiles" ON profiles FOR ALL USING (auth.uid() = id);
CREATE POLICY "Users own topics" ON topics FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users own seeds" ON seeds FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users own chat_sessions" ON chat_sessions FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users own chat_messages" ON chat_messages FOR ALL
  USING (EXISTS (SELECT 1 FROM chat_sessions WHERE id = chat_messages.session_id AND user_id = auth.uid()));
CREATE POLICY "Users own emotion_logs" ON emotion_logs FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users own garden_state" ON garden_state FOR ALL USING (auth.uid() = user_id);

-- 触发器: 新用户自动创建 profile 和 garden_state
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, nickname) VALUES (NEW.id, NEW.email);
  INSERT INTO garden_state (user_id) VALUES (NEW.id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();
```

- [ ] **Step 2: 在 Supabase Dashboard 中执行迁移**

打开 Supabase SQL Editor，粘贴上述 SQL 并执行。

- [ ] **Step 3: 验证表结构**

在 Supabase Table Editor 中确认所有表创建成功，RLS 策略已启用。

- [ ] **Step 4: Commit**

```bash
git add supabase/
git commit -m "feat: add Supabase schema migration"
```

---

## Phase 2: 核心基础设施

### Task 3: 类型定义和常量

**Files:**
- Create: `src/types/index.ts`
- Create: `src/lib/constants.ts`

- [ ] **Step 1: 创建类型定义**

```typescript
// src/types/index.ts

export type GardenType = 'travel' | 'food' | 'shopping' | 'life' | 'aesthetic';
export type ClassifyResult = GardenType | 'uncategorized';  // AI 分类可能无法归入现有 5 个
export type SourceType = 'image' | 'link' | 'text';
export type PlantStage = 'seed' | 'sprout' | 'growing' | 'bloom' | 'fruit';
export type Emotion = 'joy' | 'sad' | 'calm' | 'anxious' | 'excited' | 'neutral';
export type AiActivity = 'passive' | 'semi' | 'active';
export type PlantFamily = 'tree' | 'flower' | 'fruitTree' | 'herb' | 'vine';
export type HarvestOutputType = 'itinerary' | 'comparison' | 'checklist' | 'moodboard';

export interface Profile {
  id: string;
  nickname: string;
  garden_name: string;
  ai_activity: AiActivity;
  avatar_url?: string;
}

export interface Topic {
  id: string;
  user_id: string;
  garden_type: GardenType;
  topic_name: string;
  plant_family: PlantFamily;
  stage: PlantStage;
  growth_score: number;
  density_score: number;
  completeness_score: number;
  structure_score: number;
  can_harvest: boolean;
  tags: string[];
  missing_fields: string[];
  color_variant: string;
  fruited_at?: string;
  fruited_note?: string;
  created_at: string;
  updated_at: string;
}

export interface Seed {
  id: string;
  user_id: string;
  topic_id?: string;
  garden_type: GardenType;
  source_type: SourceType;
  content: Record<string, string>;
  source_url?: string;
  tags: string[];
  created_at: string;
}

export interface ChatSession {
  id: string;
  user_id: string;
  title: string;
  created_at: string;
}

export interface ChatMessage {
  id: string;
  session_id: string;
  role: 'user' | 'assistant';
  content: string;
  emotion?: Emotion;
  metadata?: Record<string, unknown>;
  created_at: string;
}

export interface EmotionLog {
  id: string;
  user_id: string;
  emotion: Emotion;
  intensity: number;
  source: 'chat' | 'manual';
  created_at: string;
}

export interface GardenState {
  user_id: string;
  total_seeds: number;
  total_topics: number;
  blooming_count: number;
  fruited_count: number;
  plants: Plant[];
}

export interface Plant {
  id: string;
  type: GardenType;
  name: string;
  stage: PlantStage;
  planted_at: string;
  growth_score: number;
  color_variant: string;
}

export interface HomeSummary {
  user: { name: string; avatarUrl: string };
  greeting: { title: string; recentKeywords: string[] };
  gardens: GardenOverview[];
  actionableTopics: ActionableTopic[];
  wateringSeeds: WateringSeed[];
  recentSeeds: RecentItem[];
  recentBloomingTopics: RecentItem[];
  gardenReview: { label: string; count: number };
  gardenObservation: string;
}

export interface GardenOverview {
  gardenId: GardenType;
  name: string;
  icon: string;
  topicCount: number;
  bloomingCount: number;
  latestAction?: string;
}

export interface ActionableTopic {
  topicId: string;
  topicName: string;
  gardenType: GardenType;
}

export interface WateringSeed {
  topicId: string;
  topicName: string;
  missingFields: string[];
}

export interface RecentItem {
  label: string;
  time: string;
}

export interface TopicCard {
  topicId: string;
  topicName: string;
  gardenName: string;
  plantFamily: PlantFamily;
  stage: PlantStage;
  seedCount: number;
  growthScore: number;
  tags: string[];
  missingFields: string[];
  canHarvest: boolean;
}

export type IntentType = 'collect' | 'question' | 'supplement' | 'chat';
```

- [ ] **Step 2: 创建常量文件**

```typescript
// src/lib/constants.ts
import type { GardenType } from '@/types';

export const GARDEN_CONFIG: Record<GardenType, {
  name: string;
  icon: string;
  plantFamily: 'tree' | 'flower' | 'fruitTree' | 'herb' | 'vine';
  fields: string[];
  fieldCount: number;
  structureBranches: string[];
  harvestType: 'itinerary' | 'comparison' | 'checklist' | 'moodboard';
}> = {
  travel: {
    name: '旅行花园',
    icon: '🧳',
    plantFamily: 'tree',
    fields: ['地点', '时间', '预算', '交通', '住宿', '餐厅', '路线', '链接', '备注'],
    fieldCount: 9,
    structureBranches: ['吃', '住', '行', '玩', '买', '避坑'],
    harvestType: 'itinerary',
  },
  food: {
    name: '美食花园',
    icon: '🍜',
    plantFamily: 'herb',
    fields: ['城市', '店名', '人均', '菜系', '适合场景', '营业时间', '地址', '链接'],
    fieldCount: 8,
    structureBranches: ['餐厅', '咖啡', '甜品', '酒吧', '小吃'],
    harvestType: 'comparison',
  },
  shopping: {
    name: '购物种草',
    icon: '🛍️',
    plantFamily: 'flower',
    fields: ['品牌', '品类', '价格', '购买渠道', '适合对象', '风格', '备注'],
    fieldCount: 7,
    structureBranches: ['服饰', '美妆', '家居', '数码', '礼物'],
    harvestType: 'comparison',
  },
  life: {
    name: '生活锦囊',
    icon: '💡',
    plantFamily: 'vine',
    fields: ['场景', '步骤', '要点', '避坑', '来源链接'],
    fieldCount: 5,
    structureBranches: ['步骤', '要点', '避坑', '资源'],
    harvestType: 'checklist',
  },
  aesthetic: {
    name: '审美灵感',
    icon: '🎨',
    plantFamily: 'flower',
    fields: ['图片', '风格标签', '参考来源', '可应用场景'],
    fieldCount: 4,
    structureBranches: ['色彩', '构图', '材质', '氛围'],
    harvestType: 'moodboard',
  },
};

export const DENSITY_SCORE_MAP: [number, number][] = [
  [1, 20],
  [3, 40],
  [7, 65],
  [15, 85],
  [Infinity, 100],
];

export const STRUCTURE_SCORE_MAP: [number, number][] = [
  [0, 0],
  [1, 30],
  [2, 50],
  [4, 75],
  [5, 100],
];

export const STAGE_THRESHOLDS = {
  sprout: 25,
  growing: 45,
  bloom: 75,
} as const;

export const COLORS = {
  cream: '#faf6f0',
  mistPink: '#f2e4da',
  warmBrown: '#d9b299',
  deepBrown: '#947453',
  gold: '#e5c872',
  darkGold: '#d3a76d',
  coral: '#ed726e',
  textPrimary: '#69562c',
} as const;
```

- [ ] **Step 3: Commit**

```bash
git add src/types/index.ts src/lib/constants.ts
git commit -m "feat: add types and constants"
```

---

### Task 4: Supabase 客户端

**Files:**
- Create: `src/lib/supabase/client.ts`
- Create: `src/lib/supabase/server.ts`
- Create: `src/lib/supabase/middleware.ts`
- Create: `src/middleware.ts`

- [ ] **Step 1: 创建浏览器客户端**

```typescript
// src/lib/supabase/client.ts
import { createBrowserClient } from '@supabase/ssr';

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
```

- [ ] **Step 2: 创建服务端客户端**

```typescript
// src/lib/supabase/server.ts
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export async function createServerSupabase() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        },
      },
    }
  );
}
```

- [ ] **Step 3: 创建中间件客户端**

```typescript
// src/lib/supabase/middleware.ts
import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const { data: { user } } = await supabase.auth.getUser();

  // 未登录用户只能访问 /auth
  const isAuthPage = request.nextUrl.pathname.startsWith('/auth');
  if (!user && !isAuthPage) {
    return NextResponse.redirect(new URL('/auth', request.url));
  }

  // 已登录用户访问 /auth 时重定向到首页
  if (user && isAuthPage) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  return supabaseResponse;
}
```

- [ ] **Step 4: 创建 middleware.ts**

```typescript
// src/middleware.ts
import { updateSession } from '@/lib/supabase/middleware';
import type { NextRequest } from 'next/server';

export async function middleware(request: NextRequest) {
  return await updateSession(request);
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
```

- [ ] **Step 5: Commit**

```bash
git add src/lib/supabase/ src/middleware.ts
git commit -m "feat: add Supabase client and auth middleware"
```

---

### Task 5: 花园生长引擎

**Files:**
- Create: `src/lib/garden-engine.ts`

- [ ] **Step 1: 创建花园生长引擎**

```typescript
// src/lib/garden-engine.ts
import type { PlantStage, GardenType, Seed, Topic } from '@/types';
import {
  GARDEN_CONFIG,
  DENSITY_SCORE_MAP,
  STRUCTURE_SCORE_MAP,
  STAGE_THRESHOLDS,
} from './constants';

/**
 * 计算主题密度分（0–100）
 */
export function calcDensityScore(seedCount: number): number {
  for (const [max, score] of DENSITY_SCORE_MAP) {
    if (seedCount <= max) return score;
  }
  return 100;
}

/**
 * 计算信息完整度分（0–100）
 */
export function calcCompletenessScore(
  gardenType: GardenType,
  filledFields: string[]
): number {
  const totalFields = GARDEN_CONFIG[gardenType].fieldCount;
  if (totalFields === 0) return 0;
  return Math.round((filledFields.length / totalFields) * 100);
}

/**
 * 计算主题结构度分（0–100）
 */
export function calcStructureScore(branchCount: number): number {
  for (const [min, score] of STRUCTURE_SCORE_MAP) {
    if (branchCount <= min) return score;
  }
  return 100;
}

/**
 * 计算总生长值（0–100）
 */
export function calcGrowthScore(
  densityScore: number,
  completenessScore: number,
  structureScore: number
): number {
  return Math.round(
    densityScore * 0.35 + completenessScore * 0.35 + structureScore * 0.30
  );
}

/**
 * 根据生长值判定阶段
 */
export function getStage(
  growthScore: number,
  canHarvest: boolean
): PlantStage {
  if (growthScore < STAGE_THRESHOLDS.sprout) return 'seed';
  if (growthScore < STAGE_THRESHOLDS.growing) return 'sprout';
  if (growthScore < STAGE_THRESHOLDS.bloom) return 'growing';
  if (canHarvest) return 'bloom';
  return 'growing'; // 生长值够但 canHarvest 不满足 → 仍为生长中
}

/**
 * 判定是否可采摘（canHarvest）
 */
export function checkCanHarvest(
  gardenType: GardenType,
  branches: string[],
  seeds: Seed[]
): boolean {
  const config = GARDEN_CONFIG[gardenType];

  switch (gardenType) {
    case 'travel':
      return branches.length >= 3;
    case 'food':
      return seeds.length >= 5 && branches.length >= 1;
    case 'shopping':
      return branches.length >= 1;
    case 'life':
      return branches.length >= 2;
    case 'aesthetic':
      return seeds.length >= 3;
    default:
      return false;
  }
}

/**
 * 检测缺失信息字段
 */
export function detectMissingFields(
  gardenType: GardenType,
  existingFields: string[]
): string[] {
  const config = GARDEN_CONFIG[gardenType];
  return config.fields.filter((f) => !existingFields.includes(f));
}

/**
 * 根据种子内容的键提取已识别的字段
 */
export function extractFilledFields(
  gardenType: GardenType,
  content: Record<string, string>
): string[] {
  const config = GARDEN_CONFIG[gardenType];
  return config.fields.filter((field) => {
    const value = content[field];
    return value && value.trim().length > 0;
  });
}

/**
 * 完整生长计算（便捷函数，返回完整 Topic 更新数据）
 */
export function recalcTopic(
  gardenType: GardenType,
  seedCount: number,
  filledFields: string[],
  branchCount: number
): {
  growth_score: number;
  density_score: number;
  completeness_score: number;
  structure_score: number;
  stage: PlantStage;
  can_harvest: boolean;
  missing_fields: string[];
} {
  const density = calcDensityScore(seedCount);
  const completeness = calcCompletenessScore(gardenType, filledFields);
  const structure = calcStructureScore(branchCount);
  const growth = calcGrowthScore(density, completeness, structure);
  const canHarvest = checkCanHarvest(gardenType, [], []); // 简化版，实际需要分支数据和种子数据
  const stage = getStage(growth, canHarvest);
  const missing = detectMissingFields(gardenType, filledFields);

  return {
    growth_score: growth,
    density_score: density,
    completeness_score: completeness,
    structure_score: structure,
    stage,
    can_harvest: canHarvest,
    missing_fields: missing,
  };
}
```

- [ ] **Step 2: Commit**

```bash
git add src/lib/garden-engine.ts
git commit -m "feat: add garden growth engine"
```

---

## Phase 3: 认证系统

### Task 6: 登录/注册页面

**Files:**
- Create: `src/app/auth/page.tsx`
- Create: `src/app/auth/callback/route.ts`

- [ ] **Step 1: 创建认证页面**

```typescript
// src/app/auth/page.tsx
'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';

export default function AuthPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLogin, setIsLogin] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (isLogin) {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setError(error.message);
      } else {
        router.push('/');
        router.refresh();
      }
    } else {
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) {
        setError(error.message);
      } else {
        setError('注册成功！请检查邮箱确认链接（或已直接登录）。');
      }
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #faf6f0 0%, #f2e4da 100%)' }}>
      <div className="w-full max-w-md p-8 bg-white/70 backdrop-blur-sm rounded-3xl shadow-sm">
        <div className="text-center mb-8">
          <div className="text-4xl mb-3">🪷</div>
          <h1 className="text-2xl font-semibold text-[#69562c]">灵感花园</h1>
          <p className="text-sm text-[#947453] mt-1">
            {isLogin ? '欢迎回来，看看你的花园吧' : '种下第一颗灵感种子'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm text-[#69562c] mb-1">邮箱</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-[#d9b299]/30 bg-white/50 text-[#69562c] placeholder-[#947453]/50 focus:outline-none focus:ring-2 focus:ring-[#e5c872]/50"
              placeholder="your@email.com"
              required
            />
          </div>
          <div>
            <label className="block text-sm text-[#69562c] mb-1">密码</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-[#d9b299]/30 bg-white/50 text-[#69562c] placeholder-[#947453]/50 focus:outline-none focus:ring-2 focus:ring-[#e5c872]/50"
              placeholder="至少 6 位"
              required
              minLength={6}
            />
          </div>

          {error && (
            <p className="text-sm text-[#ed726e] bg-[#f2e4da]/50 px-4 py-2 rounded-lg">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-full font-medium text-white transition-all duration-300 disabled:opacity-50"
            style={{ background: 'linear-gradient(135deg, #f2e4da 0%, #ed726e 100%)' }}
          >
            {loading ? '...' : isLogin ? '进入花园' : '注册'}
          </button>
        </form>

        <p className="text-center text-sm text-[#947453] mt-6">
          {isLogin ? '还没有花园？' : '已经有花园了？'}
          <button
            onClick={() => { setIsLogin(!isLogin); setError(''); }}
            className="ml-1 text-[#ed726e] hover:underline"
          >
            {isLogin ? '创建一个' : '去登录'}
          </button>
        </p>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: 创建 auth callback 路由**

```typescript
// src/app/auth/callback/route.ts
import { NextResponse } from 'next/server';
import { createServerSupabase } from '@/lib/supabase/server';

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const next = searchParams.get('next') ?? '/';

  if (code) {
    const supabase = await createServerSupabase();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}/auth?error=auth_callback_error`);
}
```

- [ ] **Step 3: Commit**

```bash
git add src/app/auth/
git commit -m "feat: add auth pages (login/register/callback)"
```

---

## Phase 4: 全局布局

### Task 7: 全局 Layout 和 GardenShell

**Files:**
- Create: `src/app/globals.css`
- Create: `src/app/layout.tsx`
- Create: `src/components/layout/Providers.tsx`
- Create: `src/components/layout/GardenShell.tsx`

- [ ] **Step 1: 创建全局样式**

```css
/* src/app/globals.css */
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  body {
    background-color: #faf6f0;
    color: #69562c;
    font-family: system-ui, -apple-system, sans-serif;
  }
}

@layer components {
  .float-panel {
    background: rgba(255, 255, 255, 0.65);
    backdrop-filter: blur(12px);
    border: 1px solid rgba(217, 178, 153, 0.2);
    border-radius: 16px;
    box-shadow: 0 4px 24px rgba(105, 86, 44, 0.06);
  }

  .capsule-tag {
    display: inline-flex;
    align-items: center;
    padding: 2px 12px;
    border-radius: 9999px;
    font-size: 12px;
    background: rgba(242, 228, 218, 0.5);
    color: #69562c;
  }
}
```

- [ ] **Step 2: 创建 Providers**

```typescript
// src/components/layout/Providers.tsx
'use client';

import { createClient } from '@/lib/supabase/client';
import { useState } from 'react';
import { SWRConfig } from 'swr';

export function Providers({ children }: { children: React.ReactNode }) {
  const [supabase] = useState(() => createClient());

  return (
    <SWRConfig
      value={{
        fetcher: (url: string) => fetch(url).then((res) => res.json()),
        revalidateOnFocus: false,
      }}
    >
      {children}
    </SWRConfig>
  );
}
```

- [ ] **Step 3: 创建根 layout**

```typescript
// src/app/layout.tsx
import type { Metadata } from 'next';
import { Providers } from '@/components/layout/Providers';
import { GardenShell } from '@/components/layout/GardenShell';
import './globals.css';

export const metadata: Metadata = {
  title: '灵感花园',
  description: '用植物生长隐喻管理灵感收藏',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>
        <Providers>
          <GardenShell>
            {children}
          </GardenShell>
        </Providers>
      </body>
    </html>
  );
}
```

- [ ] **Step 4: 创建 GardenShell（侧边栏预留 + 内容区）**

```typescript
// src/components/layout/GardenShell.tsx
'use client';

import { TopNav } from './TopNav';

export function GardenShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'linear-gradient(180deg, #faf6f0 0%, #f2e4da 100%)' }}>
      <TopNav />
      <main className="flex-1 relative">
        {children}
      </main>
    </div>
  );
}
```

- [ ] **Step 5: Commit**

```bash
git add src/app/globals.css src/app/layout.tsx src/components/layout/
git commit -m "feat: add global layout with GardenShell and Providers"
```

---

### Task 8: 顶部导航栏

**Files:**
- Create: `src/components/layout/TopNav.tsx`

- [ ] **Step 1: 创建 TopNav**

```typescript
// src/components/layout/TopNav.tsx
'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { createClient } from '@/lib/supabase/client';

const NAV_ITEMS = [
  { label: '问问花园', href: '/chat' },
  { label: '全部灵感', href: '/seeds' },
  { label: '待补水', href: '/watering' },
  { label: '花园回顾', href: '/review' },
];

export function TopNav() {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/auth');
    router.refresh();
  };

  return (
    <nav className="sticky top-0 z-50 px-6 py-3 flex items-center justify-between"
      style={{ background: 'rgba(250, 246, 240, 0.6)', backdropFilter: 'blur(12px)' }}>
      {/* Logo */}
      <Link href="/" className="flex items-center gap-2 text-lg font-semibold text-[#69562c]">
        <span className="text-2xl">🪷</span>
        <span>灵感花园</span>
      </Link>

      {/* 中间导航 */}
      <div className="flex items-center gap-1">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="relative px-4 py-2 text-sm text-[#69562c] hover:text-[#947453] transition-colors"
            >
              {item.label}
              {isActive && (
                <motion.div
                  layoutId="nav-active"
                  className="absolute inset-0 rounded-full"
                  style={{ background: 'rgba(242, 228, 218, 0.6)' }}
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                />
              )}
              <span className="relative z-10">{item.label}</span>
            </Link>
          );
        })}
      </div>

      {/* 右侧 */}
      <div className="flex items-center gap-3">
        <motion.button
          whileHover={{ scale: 1.02, boxShadow: '0 0 20px rgba(237, 114, 110, 0.3)' }}
          className="px-5 py-2 text-sm font-medium text-white rounded-full transition-all"
          style={{ background: 'linear-gradient(135deg, #f2e4da 0%, #ed726e 100%)' }}
        >
          + 投喂新灵感
        </motion.button>
        <button
          onClick={handleLogout}
          className="w-8 h-8 rounded-full bg-[#d9b299]/30 flex items-center justify-center text-sm text-[#69562c] hover:bg-[#d9b299]/50 transition-colors"
        >
          👤
        </button>
      </div>
    </nav>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/layout/TopNav.tsx
git commit -m "feat: add TopNav with navigation and auth"
```

---

## Phase 5: 首页 Mock 数据

### Task 9: 首页 Mock 数据

**Files:**
- Create: `src/components/home/mock-data.ts`

- [ ] **Step 1: 创建 mock 数据**

```typescript
// src/components/home/mock-data.ts
import type { HomeSummary } from '@/types';

export const mockHomeSummary: HomeSummary = {
  user: { name: 'FJY', avatarUrl: '/assets/avatar.png' },
  greeting: {
    title: '下午好，今天你的灵感花园又长大了一点。',
    recentKeywords: ['东京', '咖啡', '通勤包', '女生独行'],
  },
  gardens: [
    { gardenId: 'travel', name: '旅行花园', icon: '🧳', topicCount: 6, bloomingCount: 2, latestAction: '新增东京旅行计划种子' },
    { gardenId: 'food', name: '美食花园', icon: '🍜', topicCount: 8, bloomingCount: 3, latestAction: '东京美食清单已开花' },
    { gardenId: 'shopping', name: '购物种草', icon: '🛍️', topicCount: 5, bloomingCount: 1, latestAction: '通勤包灵感已种下' },
    { gardenId: 'life', name: '生活锦囊', icon: '💡', topicCount: 7, bloomingCount: 2, latestAction: '整理独自旅行检查表' },
    { gardenId: 'aesthetic', name: '审美灵感', icon: '🎨', topicCount: 6, bloomingCount: 1, latestAction: '收藏夏日穿搭灵感' },
  ],
  actionableTopics: [
    { topicId: 't1', topicName: '东京旅行计划', gardenType: 'travel' },
    { topicId: 't2', topicName: '礼物灵感果树', gardenType: 'shopping' },
    { topicId: 't3', topicName: '独自美食灵感', gardenType: 'food' },
  ],
  wateringSeeds: [
    { topicId: 'w1', topicName: '通勤包灵感', missingFields: ['图片'] },
    { topicId: 'w2', topicName: '装修灵感', missingFields: ['图片'] },
    { topicId: 'w3', topicName: '夏日穿搭', missingFields: ['搭配'] },
  ],
  recentSeeds: [
    { label: '大阪小众美术馆', time: '今天 14:32' },
    { label: '通勤包新配色灵感', time: '昨天 21:18' },
  ],
  recentBloomingTopics: [
    { label: '东京旅行计划', time: '今天 10:15' },
    { label: '独自美食灵感', time: '昨天 19:42' },
  ],
  gardenReview: {
    label: '五月灵感回顾',
    count: 24,
  },
  gardenObservation: '你最近对「东京旅行」「咖啡馆灵感」「通勤包搭配」很感兴趣，灵感正在悄悄生长。',
};
```

- [ ] **Step 2: Commit**

```bash
git add src/components/home/mock-data.ts
git commit -m "feat: add homepage mock data"
```

---

## Phase 6: 首页组件（静态层）

### Task 10: 通用 UI 组件

**Files:**
- Create: `src/components/ui/Button.tsx`
- Create: `src/components/ui/Modal.tsx`
- Create: `src/components/ui/FloatPanel.tsx`

- [ ] **Step 1: 创建 Button**

```typescript
// src/components/ui/Button.tsx
import { motion } from 'framer-motion';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost';
  icon?: ReactNode;
  children: ReactNode;
}

export function Button({ variant = 'primary', icon, children, className = '', ...props }: ButtonProps) {
  const base = 'inline-flex items-center gap-2 text-sm font-medium transition-all duration-200';
  const variants = {
    primary: 'px-5 py-2.5 text-white rounded-full',
    ghost: 'px-4 py-2 text-[#69562c] hover:bg-[#f2e4da]/50 rounded-full',
  };

  if (variant === 'primary') {
    return (
      <motion.button
        whileHover={{ scale: 1.02, boxShadow: '0 0 20px rgba(237, 114, 110, 0.3)' }}
        className={`${base} ${variants.primary} ${className}`}
        style={{ background: 'linear-gradient(135deg, #f2e4da 0%, #ed726e 100%)' }}
        {...(props as any)}
      >
        {icon}{children}
      </motion.button>
    );
  }

  return (
    <button className={`${base} ${variants.ghost} ${className}`} {...props}>
      {icon}{children}
    </button>
  );
}
```

- [ ] **Step 2: 创建 Modal**

```typescript
// src/components/ui/Modal.tsx
'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useEffect } from 'react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
}

export function Modal({ open, onClose, title, children }: ModalProps) {
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-[#69562c]/10 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 20 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            className="relative w-full max-w-lg mx-4 p-6 rounded-2xl bg-white/90 backdrop-blur-md shadow-lg"
          >
            {title && (
              <h2 className="text-lg font-semibold text-[#69562c] mb-4">{title}</h2>
            )}
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
```

- [ ] **Step 3: 创建 FloatPanel**

```typescript
// src/components/ui/FloatPanel.tsx
import { motion } from 'framer-motion';

interface FloatPanelProps {
  title: string;
  children: React.ReactNode;
  className?: string;
  decoration?: boolean;
}

export function FloatPanel({ title, children, className = '', decoration = true }: FloatPanelProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className={`float-panel p-5 ${className}`}
    >
      <div className="flex items-center gap-2 mb-4">
        {decoration && <span className="text-sm">🌸</span>}
        <h3 className="text-sm font-semibold text-[#947453] tracking-wide">{title}</h3>
      </div>
      {children}
    </motion.div>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add src/components/ui/
git commit -m "feat: add UI components (Button, Modal, FloatPanel)"
```

---

### Task 11: 首页欢迎区 + 搜索框

**Files:**
- Create: `src/components/home/WelcomeBar.tsx`
- Create: `src/components/home/SearchBox.tsx`

- [ ] **Step 1: 创建 WelcomeBar**

```typescript
// src/components/home/WelcomeBar.tsx
import { motion } from 'framer-motion';

interface WelcomeBarProps {
  title: string;
  keywords: string[];
}

export function WelcomeBar({ title, keywords }: WelcomeBarProps) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      className="absolute top-4 left-6 z-10"
    >
      <h2 className="text-lg font-medium text-[#69562c] mb-2">{title}</h2>
      <div className="flex items-center gap-1.5 flex-wrap">
        <span className="text-sm text-[#947453]">我发现你最近经常种下：</span>
        {keywords.map((kw) => (
          <span key={kw} className="capsule-tag">{kw}</span>
        ))}
      </div>
    </motion.div>
  );
}
```

- [ ] **Step 2: 创建 SearchBox**

```typescript
// src/components/home/SearchBox.tsx
'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';

export function SearchBox() {
  const [query, setQuery] = useState('');

  const handleSearch = () => {
    // MVP: mock 回答，后续接入 /api/chat
    if (!query.trim()) return;
    alert(`Mock 问问花园: "${query}"\n\n🌿 搜索结果：\n- 你在旅行花园有 3 个相关收藏\n- 美食花园有 1 个相关收藏`);
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.1 }}
      className="absolute top-28 left-6 z-10 flex items-center gap-2"
    >
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
        placeholder="问问你的花园，比如：我之前存过哪些东京酒店？"
        className="w-96 px-5 py-3 bg-white/60 backdrop-blur-sm border border-[#d9b299]/20 rounded-full text-sm text-[#69562c] placeholder-[#947453]/50 focus:outline-none focus:ring-2 focus:ring-[#e5c872]/50"
      />
      <motion.button
        whileHover={{ scale: 1.05 }}
        onClick={handleSearch}
        className="px-5 py-3 text-sm font-medium text-white rounded-full"
        style={{ background: 'linear-gradient(135deg, #e5c872, #d3a76d)' }}
      >
        开始提问 ✦
      </motion.button>
    </motion.div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add src/components/home/WelcomeBar.tsx src/components/home/SearchBox.tsx
git commit -m "feat: add WelcomeBar and SearchBox"
```

---

### Task 12: 花园主场景（PNG + 浮签）

**Files:**
- Create: `src/components/home/GardenCanvas.tsx`
- Create: `src/components/home/FlowerbedOverlay.tsx`
- Create: `src/components/home/FlowerbedTag.tsx`

- [ ] **Step 1: 创建 GardenCanvas（主场景容器）**

```typescript
// src/components/home/GardenCanvas.tsx
import type { GardenOverview } from '@/types';
import { FlowerbedOverlay } from './FlowerbedOverlay';

interface GardenCanvasProps {
  gardens: GardenOverview[];
}

export function GardenCanvas({ gardens }: GardenCanvasProps) {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      {/* Layer 2: 花园背景 PNG */}
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{
          backgroundImage: 'url(/assets/garden-bg.png)',
          opacity: 0.85,
        }}
      />

      {/* Layer 4: 花圃浮签叠加层 */}
      <FlowerbedOverlay gardens={gardens} />

      {/* Layer 5: Canvas 粒子层（预留） */}
      <canvas
        id="garden-particles"
        className="absolute inset-0 pointer-events-none"
        style={{ opacity: 0.4 }}
      />
    </div>
  );
}
```

- [ ] **Step 2: 创建 FlowerbedOverlay（5 个花圃浮签容器）**

```typescript
// src/components/home/FlowerbedOverlay.tsx
import type { GardenOverview } from '@/types';
import { FlowerbedTag } from './FlowerbedTag';

// 5 个花圃在花园场景中的位置坐标（百分比定位）
const POSITIONS = [
  { top: '15%', left: '25%' },   // 旅行花园
  { top: '25%', left: '45%' },   // 美食花园
  { top: '40%', left: '35%' },   // 购物种草
  { top: '30%', left: '58%' },   // 生活锦囊
  { top: '20%', left: '65%' },   // 审美灵感
];

interface FlowerbedOverlayProps {
  gardens: GardenOverview[];
}

export function FlowerbedOverlay({ gardens }: FlowerbedOverlayProps) {
  return (
    <>
      {gardens.map((garden, i) => (
        <FlowerbedTag
          key={garden.gardenId}
          garden={garden}
          style={{ position: 'absolute', ...POSITIONS[i] }}
        />
      ))}
    </>
  );
}
```

- [ ] **Step 3: 创建 FlowerbedTag（单个花圃浮签）**

```typescript
// src/components/home/FlowerbedTag.tsx
'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import type { GardenOverview } from '@/types';

interface FlowerbedTagProps {
  garden: GardenOverview;
  style?: React.CSSProperties;
}

export function FlowerbedTag({ garden, style }: FlowerbedTagProps) {
  return (
    <motion.div
      whileHover={{ y: -4, boxShadow: '0 0 24px rgba(229, 200, 114, 0.25)' }}
      style={style}
    >
      <Link
        href={`/garden/${garden.gardenId}`}
        className="block px-4 py-3 float-panel cursor-pointer transition-colors hover:bg-white/80"
      >
        <div className="flex items-center gap-2 mb-1">
          <span className="text-lg">{garden.icon}</span>
          <span className="text-sm font-medium text-[#69562c]">{garden.name}</span>
        </div>
        <div className="flex items-center gap-3 text-xs text-[#947453]">
          <span>{garden.topicCount} 株主题植物</span>
          <span className="text-[#ed726e]">{garden.bloomingCount} 株开花</span>
        </div>
        <span className="text-xs text-[#d3a76d] mt-1 block">
          进入花园 →
        </span>
      </Link>
    </motion.div>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add src/components/home/GardenCanvas.tsx src/components/home/FlowerbedOverlay.tsx src/components/home/FlowerbedTag.tsx
git commit -m "feat: add GardenCanvas with PNG background and flowerbed tags"
```

---

### Task 13: 左侧导览浮板

**Files:**
- Create: `src/components/home/GardenGuide.tsx`

- [ ] **Step 1: 创建 GardenGuide**

```typescript
// src/components/home/GardenGuide.tsx
'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import type { GardenOverview } from '@/types';
import { FloatPanel } from '@/components/ui/FloatPanel';

interface GardenGuideProps {
  gardens: GardenOverview[];
}

export function GardenGuide({ gardens }: GardenGuideProps) {
  return (
    <FloatPanel title="花园导览" className="absolute left-6 top-1/2 -translate-y-1/2 z-20 w-60">
      <div className="space-y-2">
        {gardens.map((garden) => (
          <motion.div key={garden.gardenId} whileHover={{ x: 4 }}>
            <Link
              href={`/garden/${garden.gardenId}`}
              className="flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-[#f2e4da]/40 transition-colors group"
            >
              <div className="flex items-center gap-2">
                <span className="text-base">{garden.icon}</span>
                <span className="text-sm text-[#69562c]">{garden.name}</span>
              </div>
              <span className="text-xs text-[#947453]">
                {garden.topicCount}株 · {garden.bloomingCount}🌸
              </span>
            </Link>
          </motion.div>
        ))}
      </div>
      <Link
        href="/gardens"
        className="flex items-center justify-center gap-1 mt-3 pt-3 border-t border-[#d9b299]/15 text-xs text-[#947453] hover:text-[#ed726e] transition-colors"
      >
        查看全部花园 →
      </Link>
    </FloatPanel>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/home/GardenGuide.tsx
git commit -m "feat: add GardenGuide floating panel"
```

---

### Task 14: 右侧小园丁信笺板

**Files:**
- Create: `src/components/home/GardenerLetter.tsx`

- [ ] **Step 1: 创建 GardenerLetter**

```typescript
// src/components/home/GardenerLetter.tsx
'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import type { ActionableTopic, WateringSeed } from '@/types';
import { FloatPanel } from '@/components/ui/FloatPanel';

interface GardenerLetterProps {
  actionableTopics: ActionableTopic[];
  wateringSeeds: WateringSeed[];
  observation: string;
}

export function GardenerLetter({ actionableTopics, wateringSeeds, observation }: GardenerLetterProps) {
  return (
    <FloatPanel title="小园丁信笺" className="absolute right-6 top-1/2 -translate-y-1/2 z-20 w-64">
      {/* 1. 今天可以采摘 */}
      {actionableTopics.length > 0 && (
        <div className="mb-4">
          <h4 className="text-xs font-medium text-[#ed726e] mb-2 flex items-center gap-1">
            <span>🌸</span> 今天可以采摘
          </h4>
          <div className="space-y-1.5">
            {actionableTopics.map((topic) => (
              <Link
                key={topic.topicId}
                href={`/garden/${topic.gardenType}/${topic.topicId}`}
                className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-[#f2e4da]/30 transition-colors text-sm"
              >
                <span className="text-[#69562c]">{topic.topicName}</span>
                <span className="text-xs text-[#ed726e]">去采摘</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* 2. 待补水的小苗 */}
      {wateringSeeds.length > 0 && (
        <div className="mb-4">
          <h4 className="text-xs font-medium text-[#d3a76d] mb-2 flex items-center gap-1">
            <span>💧</span> 待补水的小苗
          </h4>
          <div className="space-y-1.5">
            {wateringSeeds.map((seed) => (
              <div key={seed.topicId} className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-[#f2e4da]/30 transition-colors text-sm">
                <span className="text-[#69562c]">{seed.topicName}</span>
                <span className="text-xs text-[#947453]">缺少{seed.missingFields.join('、')}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. 近期灵感观察 */}
      <div className="pt-3 border-t border-[#d9b299]/15">
        <p className="text-xs text-[#947453] leading-relaxed italic">
          💬 {observation}
        </p>
      </div>
    </FloatPanel>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/home/GardenerLetter.tsx
git commit -m "feat: add GardenerLetter floating panel"
```

---

### Task 15: 底部花园日志带

**Files:**
- Create: `src/components/home/GardenLogBar.tsx`

- [ ] **Step 1: 创建 GardenLogBar**

```typescript
// src/components/home/GardenLogBar.tsx
'use client';

import { motion } from 'framer-motion';
import type { RecentItem } from '@/types';

interface GardenLogBarProps {
  recentSeeds: RecentItem[];
  recentBloomingTopics: RecentItem[];
  gardenReview: { label: string; count: number };
}

export function GardenLogBar({ recentSeeds, recentBloomingTopics, gardenReview }: GardenLogBarProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
      className="absolute bottom-0 left-0 right-0 z-20"
    >
      <div className="mx-6 mb-4 px-6 py-4 float-panel flex items-center gap-12">
        {/* 最近种下 */}
        <div className="flex-1">
          <h4 className="text-xs font-medium text-[#947453] mb-2 flex items-center gap-1">
            <span>🌱</span> 最近种下
          </h4>
          <div className="space-y-1">
            {recentSeeds.map((item, i) => (
              <div key={i} className="flex items-center justify-between text-sm">
                <span className="text-[#69562c]">{item.label}</span>
                <span className="text-xs text-[#947453]/60">{item.time}</span>
              </div>
            ))}
          </div>
        </div>

        {/* 最近开花 */}
        <div className="flex-1">
          <h4 className="text-xs font-medium text-[#947453] mb-2 flex items-center gap-1">
            <span>🌸</span> 最近开花
          </h4>
          <div className="space-y-1">
            {recentBloomingTopics.map((item, i) => (
              <div key={i} className="flex items-center justify-between text-sm">
                <span className="text-[#69562c]">{item.label}</span>
                <span className="text-xs text-[#947453]/60">{item.time}</span>
              </div>
            ))}
          </div>
        </div>

        {/* 花园回顾 */}
        <div className="flex-shrink-0 text-right">
          <h4 className="text-xs font-medium text-[#947453] mb-2 flex items-center gap-1 justify-end">
            <span>📊</span> 花园回顾
          </h4>
          <p className="text-sm text-[#69562c]">{gardenReview.label}</p>
          <p className="text-lg font-semibold text-[#e5c872]">
            收获 {gardenReview.count} 条新灵感
          </p>
        </div>
      </div>
    </motion.div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/home/GardenLogBar.tsx
git commit -m "feat: add GardenLogBar at page bottom"
```

---

### Task 16: 投喂灵感 Modal

**Files:**
- Create: `src/components/home/FeedModal.tsx`

- [ ] **Step 1: 创建 FeedModal**

```typescript
// src/components/home/FeedModal.tsx
'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Modal } from '@/components/ui/Modal';

type FeedTab = 'screenshot' | 'link' | 'text';
type FeedState = 'idle' | 'uploading' | 'analyzing' | 'classified' | 'saved';

interface FeedResult {
  gardenType: string;
  topicName: string;
  tags: string[];
  missingFields: string[];
}

const MOCK_RESULT: FeedResult = {
  gardenType: '旅行花园',
  topicName: '东京旅行树',
  tags: ['酒店', '女生独行', '交通便利'],
  missingFields: ['预算', '出行时间'],
};

interface FeedModalProps {
  open: boolean;
  onClose: () => void;
}

export function FeedModal({ open, onClose }: FeedModalProps) {
  const [tab, setTab] = useState<FeedTab>('text');
  const [textInput, setTextInput] = useState('');
  const [linkInput, setLinkInput] = useState('');
  const [state, setState] = useState<FeedState>('idle');
  const [result, setResult] = useState<FeedResult | null>(null);

  const handleSubmit = async () => {
    setState('uploading');
    // 模拟上传延迟
    await new Promise((r) => setTimeout(r, 600));
    setState('analyzing');
    await new Promise((r) => setTimeout(r, 1000));
    setState('classified');
    // Mock 结果
    setResult(MOCK_RESULT);
    await new Promise((r) => setTimeout(r, 400));
    setState('saved');
  };

  const handleClose = () => {
    setState('idle');
    setResult(null);
    setTextInput('');
    setLinkInput('');
    onClose();
  };

  const tabs: { key: FeedTab; label: string; icon: string }[] = [
    { key: 'screenshot', label: '上传截图', icon: '📸' },
    { key: 'link', label: '粘贴链接', icon: '🔗' },
    { key: 'text', label: '输入文字', icon: '✏️' },
  ];

  return (
    <Modal open={open} onClose={handleClose} title="投喂新灵感 🌱">
      {state === 'idle' && (
        <>
          {/* Tab 切换 */}
          <div className="flex gap-2 mb-4">
            {tabs.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`flex items-center gap-1 px-4 py-2 rounded-full text-sm transition-all ${
                  tab === t.key
                    ? 'bg-[#f2e4da] text-[#69562c] font-medium'
                    : 'text-[#947453] hover:bg-[#f2e4da]/30'
                }`}
              >
                {t.icon} {t.label}
              </button>
            ))}
          </div>

          {/* 输入区 */}
          {tab === 'screenshot' && (
            <div className="border-2 border-dashed border-[#d9b299]/30 rounded-xl p-8 text-center text-sm text-[#947453] cursor-pointer hover:border-[#e5c872]/50 transition-colors">
              📸 点击或拖拽上传截图
            </div>
          )}
          {tab === 'link' && (
            <input
              type="url"
              value={linkInput}
              onChange={(e) => setLinkInput(e.target.value)}
              placeholder="粘贴链接..."
              className="w-full px-4 py-3 rounded-xl border border-[#d9b299]/30 bg-white/50 text-sm text-[#69562c] placeholder-[#947453]/50 focus:outline-none focus:ring-2 focus:ring-[#e5c872]/50"
            />
          )}
          {tab === 'text' && (
            <textarea
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="写下你想收藏的灵感..."
              rows={4}
              className="w-full px-4 py-3 rounded-xl border border-[#d9b299]/30 bg-white/50 text-sm text-[#69562c] placeholder-[#947453]/50 focus:outline-none focus:ring-2 focus:ring-[#e5c872]/50 resize-none"
            />
          )}

          <div className="flex justify-end mt-4">
            <button
              onClick={handleSubmit}
              className="px-6 py-2.5 text-sm font-medium text-white rounded-full"
              style={{ background: 'linear-gradient(135deg, #f2e4da 0%, #ed726e 100%)' }}
            >
              种下灵感 ✦
            </button>
          </div>
        </>
      )}

      {/* 识别结果 */}
      {state === 'saved' && result && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center py-4"
        >
          <div className="text-4xl mb-3">🌱</div>
          <p className="text-base font-medium text-[#69562c] mb-1">我帮你种好啦</p>
          <p className="text-sm text-[#947453] mb-3">
            这条灵感已种进：{result.gardenType} &gt; {result.topicName}
          </p>
          <div className="flex justify-center gap-2 mb-3">
            {result.tags.map((tag) => (
              <span key={tag} className="capsule-tag">{tag}</span>
            ))}
          </div>
          {result.missingFields.length > 0 && (
            <p className="text-xs text-[#947453] mb-4">
              缺失信息：{result.missingFields.join('、')}
            </p>
          )}
          <div className="flex justify-center gap-3">
            <button className="px-4 py-2 text-sm rounded-full border border-[#d9b299]/30 text-[#69562c] hover:bg-[#f2e4da]/30 transition-colors">
              补充信息
            </button>
            <button className="px-4 py-2 text-sm rounded-full border border-[#d9b299]/30 text-[#69562c] hover:bg-[#f2e4da]/30 transition-colors">
              查看这株植物
            </button>
            <button onClick={handleClose} className="px-4 py-2 text-sm rounded-full text-white" style={{ background: 'linear-gradient(135deg, #f2e4da 0%, #ed726e 100%)' }}>
              继续投喂
            </button>
          </div>
        </motion.div>
      )}

      {/* 加载中 */}
      {(state === 'uploading' || state === 'analyzing' || state === 'classified') && (
        <div className="flex flex-col items-center py-8">
          <div className="text-3xl animate-bounce mb-3">🌱</div>
          <p className="text-sm text-[#947453]">
            {state === 'uploading' && '正在上传...'}
            {state === 'analyzing' && '正在分析灵感...'}
            {state === 'classified' && '识别完成，正在种入花园...'}
          </p>
        </div>
      )}
    </Modal>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/home/FeedModal.tsx
git commit -m "feat: add FeedModal for inspiration input"
```

---

## Phase 7: 首页组装

### Task 17: 组装首页

**Files:**
- Create: `src/app/page.tsx`

- [ ] **Step 1: 创建首页**

```typescript
// src/app/page.tsx
'use client';

import { useState } from 'react';
import { mockHomeSummary } from '@/components/home/mock-data';
import { WelcomeBar } from '@/components/home/WelcomeBar';
import { SearchBox } from '@/components/home/SearchBox';
import { GardenCanvas } from '@/components/home/GardenCanvas';
import { GardenGuide } from '@/components/home/GardenGuide';
import { GardenerLetter } from '@/components/home/GardenerLetter';
import { GardenLogBar } from '@/components/home/GardenLogBar';
import { FeedModal } from '@/components/home/FeedModal';

export default function HomePage() {
  const [feedModalOpen, setFeedModalOpen] = useState(false);
  const data = mockHomeSummary;

  return (
    <div className="relative min-h-[calc(100vh-64px)]">
      {/* 响应 FeedModal 的按钮通过全局 TopNav 中的按钮打开 */}
      {/* 此处放置内容但 TopNav 中的按钮需要上下文 - MVP 简化：在 TopNav 中直接使用 useState */}

      {/* 欢迎区 */}
      <WelcomeBar title={data.greeting.title} keywords={data.greeting.recentKeywords} />

      {/* 搜索框 */}
      <SearchBox />

      {/* 花园主场景 */}
      <GardenCanvas gardens={data.gardens} />

      {/* 左侧花园导览 */}
      <GardenGuide gardens={data.gardens} />

      {/* 右侧小园丁信笺 */}
      <GardenerLetter
        actionableTopics={data.actionableTopics}
        wateringSeeds={data.wateringSeeds}
        observation={data.gardenObservation}
      />

      {/* 底部花园日志带 */}
      <GardenLogBar
        recentSeeds={data.recentSeeds}
        recentBloomingTopics={data.recentBloomingTopics}
        gardenReview={data.gardenReview}
      />

      {/* 投喂 Modal（由 TopNav 按钮控制，此处作为占位） */}
      <FeedModal open={feedModalOpen} onClose={() => setFeedModalOpen(false)} />
    </div>
  );
}
```

- [ ] **Step 2: 更新 TopNav 接入 FeedModal**

更新 `src/components/layout/GardenShell.tsx`，在其中管理 FeedModal 状态：

```typescript
// src/components/layout/GardenShell.tsx (更新版)
'use client';

import { useState } from 'react';
import { TopNav } from './TopNav';

export function GardenShell({ children }: { children: React.ReactNode }) {
  const [feedModalOpen, setFeedModalOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'linear-gradient(180deg, #faf6f0 0%, #f2e4da 100%)' }}>
      <TopNav onFeedClick={() => setFeedModalOpen(true)} />
      <main className="flex-1 relative">
        {children}
      </main>
    </div>
  );
}
```

更新 `src/components/layout/TopNav.tsx`，接受 `onFeedClick` prop 并调用：

```typescript
// TopNav 中更改投喂按钮
// 将原来的 <motion.button> 改为：
<motion.button
  whileHover={{ scale: 1.02, boxShadow: '0 0 20px rgba(237, 114, 110, 0.3)' }}
  onClick={onFeedClick}
  className="px-5 py-2 text-sm font-medium text-white rounded-full transition-all"
  style={{ background: 'linear-gradient(135deg, #f2e4da 0%, #ed726e 100%)' }}
>
  + 投喂新灵感
</motion.button>

// 需要在 Props 中添加：
interface TopNavProps {
  onFeedClick?: () => void;
}
```

- [ ] **Step 3: 复制背景图和 assets**

```bash
mkdir -p /Users/fjy/CLAUDE/inspire-garden/public/assets
cp /Users/fjy/CLAUDE/inspire-garden/image/首页背景.png /Users/fjy/CLAUDE/inspire-garden/public/assets/garden-bg.png
```

> 背景图来自 `inspire-garden/image/首页背景.png`，已围绕 5 个花圃设计，直接作为首页花园主场景使用。如有 avatar.png 也放入此目录。

- [ ] **Step 4: 验证首页可运行**

```bash
cd /Users/fjy/CLAUDE/inspire-garden && npm run dev
```

打开 `http://localhost:3000`，确认首页 8 大区域显示正常。

- [ ] **Step 5: Commit**

```bash
git add src/app/page.tsx src/components/layout/ public/assets/
git commit -m "feat: assemble homepage with all 8 regions"
```

---

## Phase 8: API Routes

### Task 18: 首页聚合 API

**Files:**
- Create: `src/app/api/home/summary/route.ts`

- [ ] **Step 1: 创建 GET /api/home/summary**

```typescript
// src/app/api/home/summary/route.ts
import { NextResponse } from 'next/server';
import { createServerSupabase } from '@/lib/supabase/server';
import type { HomeSummary } from '@/types';

export async function GET() {
  const supabase = await createServerSupabase();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // 获取用户 profile
  const { data: profile } = await supabase
    .from('profiles')
    .select('nickname, garden_name')
    .eq('id', user.id)
    .single();

  // 获取所有花圃统计
  const gardenTypes = ['travel', 'food', 'shopping', 'life', 'aesthetic'] as const;

  const gardens = await Promise.all(
    gardenTypes.map(async (type) => {
      const { count: topicCount } = await supabase
        .from('topics')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('garden_type', type);

      const { count: bloomingCount } = await supabase
        .from('topics')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('garden_type', type)
        .eq('stage', 'bloom');

      return {
        gardenId: type,
        name: GARDEN_NAMES[type],
        icon: GARDEN_ICONS[type],
        topicCount: topicCount ?? 0,
        bloomingCount: bloomingCount ?? 0,
      };
    })
  );

  // 可采摘主题
  const { data: actionableTopics } = await supabase
    .from('topics')
    .select('id, topic_name, garden_type')
    .eq('user_id', user.id)
    .eq('can_harvest', true)
    .limit(5);

  // 待补水主题
  const { data: wateringTopics } = await supabase
    .from('topics')
    .select('id, topic_name, missing_fields')
    .eq('user_id', user.id)
    .not('missing_fields', 'eq', '{}')
    .limit(5);

  // 最近种下
  const { data: recentSeeds } = await supabase
    .from('seeds')
    .select('tags, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(5);

  // 最近开花
  const { data: recentBlooms } = await supabase
    .from('topics')
    .select('topic_name, updated_at')
    .eq('user_id', user.id)
    .eq('stage', 'bloom')
    .order('updated_at', { ascending: false })
    .limit(5);

  // 本月种子数
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);
  const { count: monthlySeeds } = await supabase
    .from('seeds')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .gte('created_at', startOfMonth.toISOString());

  const summary: HomeSummary = {
    user: {
      name: profile?.nickname ?? '园丁',
      avatarUrl: '/assets/avatar.png',
    },
    greeting: {
      title: getGreeting(),
      recentKeywords: recentSeeds?.slice(0, 4).flatMap((s) => s.tags ?? []) ?? [],
    },
    gardens,
    actionableTopics: (actionableTopics ?? []).map((t) => ({
      topicId: t.id,
      topicName: t.topic_name,
      gardenType: t.garden_type,
    })),
    wateringSeeds: (wateringTopics ?? []).map((t) => ({
      topicId: t.id,
      topicName: t.topic_name,
      missingFields: t.missing_fields,
    })),
    recentSeeds: (recentSeeds ?? []).map((s) => ({
      label: s.tags?.[0] ?? '新种子',
      time: formatRelativeTime(s.created_at),
    })),
    recentBloomingTopics: (recentBlooms ?? []).map((t) => ({
      label: t.topic_name,
      time: formatRelativeTime(t.updated_at),
    })),
    gardenReview: {
      label: `${new Date().getMonth() + 1}月灵感回顾`,
      count: monthlySeeds ?? 0,
    },
    gardenObservation: generateObservation(recentSeeds ?? []),
  };

  return NextResponse.json(summary);
}

// 辅助函数
const GARDEN_NAMES: Record<string, string> = {
  travel: '旅行花园', food: '美食花园', shopping: '购物种草',
  life: '生活锦囊', aesthetic: '审美灵感',
};
const GARDEN_ICONS: Record<string, string> = {
  travel: '🧳', food: '🍜', shopping: '🛍️', life: '💡', aesthetic: '🎨',
};

function getGreeting(): string {
  const h = new Date().getHours();
  const part = h < 12 ? '上午' : h < 18 ? '下午' : '晚上';
  return `${part}好，今天你的灵感花园又长大了一点。`;
}

function formatRelativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return '刚刚';
  if (mins < 60) return `${mins} 分钟前`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} 小时前`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} 天前`;
  return new Date(iso).toLocaleDateString('zh-CN');
}

function generateObservation(seeds: { tags?: string[] }[]): string {
  const tags = seeds?.flatMap((s) => s.tags ?? []).slice(0, 4) ?? [];
  if (tags.length === 0) return '你的花园刚刚开始，种下第一颗种子吧 🌱';
  return `你最近对「${tags.slice(0, 3).join('」「')}」很感兴趣，灵感正在悄悄生长。`;
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/api/home/
git commit -m "feat: add GET /api/home/summary endpoint"
```

---

### Task 19: AI 对话 API

**Files:**
- Create: `src/lib/qwen.ts`
- Create: `src/app/api/chat/route.ts`

- [ ] **Step 1: 创建 Qwen API 封装**

```typescript
// src/lib/qwen.ts
const QWEN_API_KEY = process.env.QWEN_API_KEY!;
const QWEN_BASE_URL = process.env.QWEN_BASE_URL || 'https://dashscope.aliyuncs.com/compatible-mode/v1';

const SYSTEM_PROMPT = `你是「灵感花园」的 AI 小园丁，名叫"芽芽"。

你的行为规则：
1. 用户发截图/链接/文字想收藏 → 识别花圃，提取关键字段，创建种子
2. 用户提问关于已有收藏 → 检索花园内容给出建议
3. 用户补充已有主题信息 → 更新字段，检查生长值变化
4. 用户闲聊或倾诉 → 温暖回应，不过度追问，不强行入库

你的性格：温暖、轻量、不打扰。不制造焦虑，不催促用户。

## 一级花圃（固定 5 个，不可新增）

当前只有 5 个一级花圃，你必须将每条收藏分类到其中之一：
- travel（旅行花园）：旅行相关的一切——目的地、行程、酒店、交通、攻略
- food（美食花园）：美食相关——餐厅、咖啡、甜品、食谱、探店
- shopping（购物种草）：购物相关——商品、品牌、穿搭、礼物、好物推荐
- life（生活锦囊）：生活技巧、检查表、避坑指南、实用步骤
- aesthetic（审美灵感）：视觉灵感——设计、摄影、配色、moodboard、风格参考

**分类规则：**
- 优先匹配最相关的一级花圃，即使内容可能跨多个
- 如果一条内容确实无法归入现有 5 个花圃，标记为 "uncategorized" 并说明理由
- 只有当某类 uncategorized 内容持续增长（≥10 条），且明显不能被现有 5 个花圃承载时，才向用户建议新增第 6 个一级花圃
- 新增一级花圃必须由用户确认，AI 不能自动创建

## 二级主题（由 AI 自动生成）

二级主题在花圃内部自由创建，例如：
- 旅行花园下：东京旅行、大理攻略、周末徒步
- 美食花园下：咖啡馆清单、日料合集、烘焙食谱
- 购物种草下：通勤包对比、夏日穿搭、礼物灵感

二级主题命名要简洁（2-6 个字），能准确概括收藏内容的共性。

你的回复格式（JSON）：
{
  "intent": "collect" | "question" | "supplement" | "chat",
  "reply": "你的回复文本",
  "garden": {  // 仅 intent=collect 时返回
    "gardenType": "travel" | "food" | "shopping" | "life" | "aesthetic" | "uncategorized",
    "topicName": "二级主题名称（2-6字）",
    "fields": { "地点": "东京", ... },
    "tags": ["标签1", "标签2"],
    "missingFields": ["预算", "时间"]
  }
}`;

interface QwenMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export async function chatWithQwen(messages: QwenMessage[]): Promise<string> {
  const response = await fetch(`${QWEN_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${QWEN_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'qwen-plus',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        ...messages,
      ],
      temperature: 0.7,
      max_tokens: 2000,
      response_format: { type: 'json_object' },
    }),
  });

  if (!response.ok) {
    throw new Error(`Qwen API error: ${response.status}`);
  }

  const data = await response.json();
  return data.choices[0].message.content;
}

export async function chatWithQwenStream(
  messages: QwenMessage[]
): Promise<ReadableStream> {
  const response = await fetch(`${QWEN_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${QWEN_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'qwen-plus',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        ...messages,
      ],
      temperature: 0.7,
      max_tokens: 2000,
      stream: true,
    }),
  });

  if (!response.ok) {
    throw new Error(`Qwen API error: ${response.status}`);
  }

  return response.body!;
}
```

- [ ] **Step 2: 创建 POST /api/chat（SSE 流式）**

```typescript
// src/app/api/chat/route.ts
import { NextRequest } from 'next/server';
import { createServerSupabase } from '@/lib/supabase/server';
import { chatWithQwenStream } from '@/lib/qwen';

export async function POST(request: NextRequest) {
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return new Response('Unauthorized', { status: 401 });
  }

  const { sessionId, message, attachments } = await request.json();

  // 获取或创建对话 session
  let chatSessionId = sessionId;
  if (!chatSessionId) {
    const { data: session } = await supabase
      .from('chat_sessions')
      .insert({ user_id: user.id, title: message.slice(0, 30) })
      .select('id')
      .single();
    chatSessionId = session?.id;
  }

  // 保存用户消息
  await supabase.from('chat_messages').insert({
    session_id: chatSessionId,
    role: 'user',
    content: message,
  });

  // 获取历史消息（最近 20 条）
  const { data: history } = await supabase
    .from('chat_messages')
    .select('role, content')
    .eq('session_id', chatSessionId)
    .order('created_at', { ascending: true })
    .limit(20);

  const messages = (history ?? []).map((m) => ({
    role: m.role as 'user' | 'assistant',
    content: m.content,
  }));

  // 调用 Qwen 流式
  try {
    const stream = await chatWithQwenStream(messages);

    // 转发 SSE 流
    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });
  } catch (error) {
    console.error('Qwen API error:', error);
    return new Response(JSON.stringify({ error: 'AI service unavailable' }), {
      status: 502,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
```

- [ ] **Step 3: Commit**

```bash
git add src/lib/qwen.ts src/app/api/chat/
git commit -m "feat: add Qwen API client and chat endpoint"
```

---

### Task 20: 花圃详情 API

**Files:**
- Create: `src/app/api/garden/[gardenId]/route.ts`

- [ ] **Step 1: 创建 GET /api/garden/[gardenId]**

```typescript
// src/app/api/garden/[gardenId]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabase } from '@/lib/supabase/server';
import type { GardenType } from '@/types';

const VALID_GARDENS: GardenType[] = ['travel', 'food', 'shopping', 'life', 'aesthetic'];

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ gardenId: string }> }
) {
  const { gardenId } = await params;

  if (!VALID_GARDENS.includes(gardenId as GardenType)) {
    return NextResponse.json({ error: 'Invalid garden type' }, { status: 400 });
  }

  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { data: topics } = await supabase
    .from('topics')
    .select('*')
    .eq('user_id', user.id)
    .eq('garden_type', gardenId)
    .order('updated_at', { ascending: false });

  return NextResponse.json({ gardenType: gardenId, topics: topics ?? [] });
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/api/garden/
git commit -m "feat: add garden detail API endpoint"
```

---

### Task 21: 种子 CRUD + 采摘 + 结果 API

**Files:**
- Create: `src/app/api/seed/route.ts`
- Create: `src/app/api/seed/[seedId]/route.ts`
- Create: `src/app/api/harvest/route.ts`
- Create: `src/app/api/topic/[topicId]/fruit/route.ts`

- [ ] **Step 1: 创建 POST /api/seed**

```typescript
// src/app/api/seed/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabase } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { gardenType, sourceType, content, sourceUrl, tags, topicId } = await request.json();

  const { data: seed, error } = await supabase
    .from('seeds')
    .insert({
      user_id: user.id,
      garden_type: gardenType,
      source_type: sourceType,
      content: content ?? {},
      source_url: sourceUrl,
      tags: tags ?? [],
      topic_id: topicId,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // 更新 garden_state
  const { data: state } = await supabase
    .from('garden_state')
    .select('total_seeds')
    .eq('user_id', user.id)
    .single();

  await supabase
    .from('garden_state')
    .upsert({
      user_id: user.id,
      total_seeds: (state?.total_seeds ?? 0) + 1,
      updated_at: new Date().toISOString(),
    });

  return NextResponse.json({ seed });
}
```

- [ ] **Step 2: 创建 PATCH /api/seed/[seedId]**

```typescript
// src/app/api/seed/[seedId]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabase } from '@/lib/supabase/server';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ seedId: string }> }
) {
  const { seedId } = await params;
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const updates = await request.json();

  const { data: seed, error } = await supabase
    .from('seeds')
    .update(updates)
    .eq('id', seedId)
    .eq('user_id', user.id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ seed });
}
```

- [ ] **Step 3: 创建 POST /api/harvest（采摘）**

```typescript
// src/app/api/harvest/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabase } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { topicId } = await request.json();

  // 标记主题为已采摘（保持不变，依然开花状态）
  const { error } = await supabase
    .from('topics')
    .update({ updated_at: new Date().toISOString() })
    .eq('id', topicId)
    .eq('user_id', user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true, message: '采摘成功' });
}
```

- [ ] **Step 4: 创建 PATCH /api/topic/[topicId]/fruit（标记结果）**

```typescript
// src/app/api/topic/[topicId]/fruit/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabase } from '@/lib/supabase/server';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ topicId: string }> }
) {
  const { topicId } = await params;
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { note } = await request.json();

  const { error } = await supabase
    .from('topics')
    .update({
      stage: 'fruit',
      fruited_at: new Date().toISOString(),
      fruited_note: note ?? '',
      updated_at: new Date().toISOString(),
    })
    .eq('id', topicId)
    .eq('user_id', user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true, message: '已标记为结果 🍎' });
}
```

- [ ] **Step 5: Commit**

```bash
git add src/app/api/seed/ src/app/api/harvest/ src/app/api/topic/
git commit -m "feat: add seed CRUD, harvest, and fruit API endpoints"
```

---

## Phase 9: 花圃详情页

### Task 22: 花圃详情页 + 二级主题列表

**Files:**
- Create: `src/app/garden/travel/page.tsx`
- Create: `src/app/garden/food/page.tsx`
- Create: `src/app/garden/shopping/page.tsx`
- Create: `src/app/garden/life/page.tsx`
- Create: `src/app/garden/aesthetic/page.tsx`
- Create: `src/components/garden/TopicGrid.tsx`
- Create: `src/components/garden/TopicCard.tsx`

- [ ] **Step 1: 创建 TopicCard**

```typescript
// src/components/garden/TopicCard.tsx
'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import type { TopicCard as TopicCardType } from '@/types';

interface TopicCardProps {
  topic: TopicCardType;
  gardenId: string;
}

const STAGE_ICONS: Record<string, string> = {
  seed: '🌰',
  sprout: '🌱',
  growing: '🌿',
  blooming: '🌸',
  fruiting: '🍎',
};

const STAGE_LABELS: Record<string, string> = {
  seed: '种子',
  sprout: '发芽',
  growing: '生长中',
  blooming: '开花',
  fruiting: '结果',
};

export function TopicCard({ topic, gardenId }: TopicCardProps) {
  return (
    <motion.div
      whileHover={{ y: -4 }}
      className="float-panel p-5 cursor-pointer"
    >
      <Link href={`/garden/${gardenId}/${topic.topicId}`}>
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="text-2xl">{STAGE_ICONS[topic.stage]}</span>
            <div>
              <h3 className="text-base font-medium text-[#69562c]">{topic.topicName}</h3>
              <p className="text-xs text-[#947453]">{topic.gardenName} · {STAGE_LABELS[topic.stage]}</p>
            </div>
          </div>
          <div className="text-right">
            <div className="text-lg font-semibold text-[#e5c872]">{topic.growthScore}</div>
            <div className="text-xs text-[#947453]">生长值</div>
          </div>
        </div>

        {/* 进度条 */}
        <div className="w-full h-1.5 bg-[#f2e4da]/50 rounded-full mb-3 overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${topic.growthScore}%` }}
            className="h-full rounded-full"
            style={{ background: 'linear-gradient(90deg, #e5c872, #d3a76d)' }}
          />
        </div>

        {/* 标签和缺失字段 */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {topic.tags.map((tag) => (
            <span key={tag} className="capsule-tag">{tag}</span>
          ))}
          {topic.canHarvest && (
            <span className="capsule-tag" style={{ background: 'rgba(237, 114, 110, 0.15)', color: '#ed726e' }}>
              可采摘
            </span>
          )}
        </div>

        {topic.missingFields.length > 0 && (
          <p className="text-xs text-[#947453] mt-2">
            待补水：{topic.missingFields.join('、')}
          </p>
        )}
      </Link>
    </motion.div>
  );
}
```

- [ ] **Step 2: 创建 TopicGrid**

```typescript
// src/components/garden/TopicGrid.tsx
import type { TopicCard as TopicCardType } from '@/types';
import { TopicCard } from './TopicCard';

interface TopicGridProps {
  topics: TopicCardType[];
  gardenId: string;
}

export function TopicGrid({ topics, gardenId }: TopicGridProps) {
  if (topics.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-[#947453]">
        <span className="text-5xl mb-4">🌱</span>
        <p className="text-lg">这里还是一片空地</p>
        <p className="text-sm mt-1">投喂几条灵感，让种子发芽吧</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {topics.map((topic) => (
        <TopicCard key={topic.topicId} topic={topic} gardenId={gardenId} />
      ))}
    </div>
  );
}
```

- [ ] **Step 3: 创建各花圃详情页（以 travel 为例，其他同理）**

```typescript
// src/app/garden/travel/page.tsx
'use client';

import useSWR from 'swr';
import { TopicGrid } from '@/components/garden/TopicGrid';
import { GARDEN_CONFIG } from '@/lib/constants';
import type { Topic, TopicCard as TopicCardType } from '@/types';

export default function TravelGardenPage() {
  const { data, error, isLoading } = useSWR('/api/garden/travel');

  const config = GARDEN_CONFIG.travel;

  const topics: TopicCardType[] = (data?.topics ?? []).map((t: Topic) => ({
    topicId: t.id,
    topicName: t.topic_name,
    gardenName: config.name,
    plantFamily: config.plantFamily,
    stage: t.stage,
    seedCount: 0,
    growthScore: t.growth_score,
    tags: t.tags,
    missingFields: t.missing_fields,
    canHarvest: t.can_harvest,
  }));

  return (
    <div className="max-w-6xl mx-auto px-6 py-8">
      <div className="flex items-center gap-3 mb-8">
        <span className="text-3xl">🧳</span>
        <div>
          <h1 className="text-2xl font-semibold text-[#69562c]">{config.name}</h1>
          <p className="text-sm text-[#947453]">{topics.length} 个主题植物</p>
        </div>
      </div>

      {isLoading && <div className="text-center py-12 text-[#947453]">正在加载花园...</div>}
      {error && <div className="text-center py-12 text-[#ed726e]">加载失败，请重试</div>}
      {!isLoading && !error && <TopicGrid topics={topics} gardenId="travel" />}
    </div>
  );
}
```

- [ ] **Step 4: 创建美食花园页**

```typescript
// src/app/garden/food/page.tsx
'use client';
import useSWR from 'swr';
import { TopicGrid } from '@/components/garden/TopicGrid';
import { GARDEN_CONFIG } from '@/lib/constants';
import type { Topic, TopicCard as TopicCardType } from '@/types';

export default function FoodGardenPage() {
  const { data, error, isLoading } = useSWR('/api/garden/food');
  const config = GARDEN_CONFIG.food;
  const topics: TopicCardType[] = (data?.topics ?? []).map((t: Topic) => ({
    topicId: t.id, topicName: t.topic_name, gardenName: config.name,
    plantFamily: config.plantFamily, stage: t.stage, seedCount: 0,
    growthScore: t.growth_score, tags: t.tags, missingFields: t.missing_fields,
    canHarvest: t.can_harvest,
  }));
  return (
    <div className="max-w-6xl mx-auto px-6 py-8">
      <div className="flex items-center gap-3 mb-8">
        <span className="text-3xl">🍜</span>
        <div><h1 className="text-2xl font-semibold text-[#69562c]">{config.name}</h1>
        <p className="text-sm text-[#947453]">{topics.length} 个主题植物</p></div>
      </div>
      {isLoading && <div className="text-center py-12 text-[#947453]">正在加载花园...</div>}
      {error && <div className="text-center py-12 text-[#ed726e]">加载失败，请重试</div>}
      {!isLoading && !error && <TopicGrid topics={topics} gardenId="food" />}
    </div>
  );
}
```

- [ ] **Step 5: 创建购物种草页**

```typescript
// src/app/garden/shopping/page.tsx
'use client';
import useSWR from 'swr';
import { TopicGrid } from '@/components/garden/TopicGrid';
import { GARDEN_CONFIG } from '@/lib/constants';
import type { Topic, TopicCard as TopicCardType } from '@/types';

export default function ShoppingGardenPage() {
  const { data, error, isLoading } = useSWR('/api/garden/shopping');
  const config = GARDEN_CONFIG.shopping;
  const topics: TopicCardType[] = (data?.topics ?? []).map((t: Topic) => ({
    topicId: t.id, topicName: t.topic_name, gardenName: config.name,
    plantFamily: config.plantFamily, stage: t.stage, seedCount: 0,
    growthScore: t.growth_score, tags: t.tags, missingFields: t.missing_fields,
    canHarvest: t.can_harvest,
  }));
  return (
    <div className="max-w-6xl mx-auto px-6 py-8">
      <div className="flex items-center gap-3 mb-8">
        <span className="text-3xl">🛍️</span>
        <div><h1 className="text-2xl font-semibold text-[#69562c]">{config.name}</h1>
        <p className="text-sm text-[#947453]">{topics.length} 个主题植物</p></div>
      </div>
      {isLoading && <div className="text-center py-12 text-[#947453]">正在加载花园...</div>}
      {error && <div className="text-center py-12 text-[#ed726e]">加载失败，请重试</div>}
      {!isLoading && !error && <TopicGrid topics={topics} gardenId="shopping" />}
    </div>
  );
}
```

- [ ] **Step 6: 创建生活锦囊页**

```typescript
// src/app/garden/life/page.tsx
'use client';
import useSWR from 'swr';
import { TopicGrid } from '@/components/garden/TopicGrid';
import { GARDEN_CONFIG } from '@/lib/constants';
import type { Topic, TopicCard as TopicCardType } from '@/types';

export default function LifeGardenPage() {
  const { data, error, isLoading } = useSWR('/api/garden/life');
  const config = GARDEN_CONFIG.life;
  const topics: TopicCardType[] = (data?.topics ?? []).map((t: Topic) => ({
    topicId: t.id, topicName: t.topic_name, gardenName: config.name,
    plantFamily: config.plantFamily, stage: t.stage, seedCount: 0,
    growthScore: t.growth_score, tags: t.tags, missingFields: t.missing_fields,
    canHarvest: t.can_harvest,
  }));
  return (
    <div className="max-w-6xl mx-auto px-6 py-8">
      <div className="flex items-center gap-3 mb-8">
        <span className="text-3xl">💡</span>
        <div><h1 className="text-2xl font-semibold text-[#69562c]">{config.name}</h1>
        <p className="text-sm text-[#947453]">{topics.length} 个主题植物</p></div>
      </div>
      {isLoading && <div className="text-center py-12 text-[#947453]">正在加载花园...</div>}
      {error && <div className="text-center py-12 text-[#ed726e]">加载失败，请重试</div>}
      {!isLoading && !error && <TopicGrid topics={topics} gardenId="life" />}
    </div>
  );
}
```

- [ ] **Step 7: 创建审美灵感页**

```typescript
// src/app/garden/aesthetic/page.tsx
'use client';
import useSWR from 'swr';
import { TopicGrid } from '@/components/garden/TopicGrid';
import { GARDEN_CONFIG } from '@/lib/constants';
import type { Topic, TopicCard as TopicCardType } from '@/types';

export default function AestheticGardenPage() {
  const { data, error, isLoading } = useSWR('/api/garden/aesthetic');
  const config = GARDEN_CONFIG.aesthetic;
  const topics: TopicCardType[] = (data?.topics ?? []).map((t: Topic) => ({
    topicId: t.id, topicName: t.topic_name, gardenName: config.name,
    plantFamily: config.plantFamily, stage: t.stage, seedCount: 0,
    growthScore: t.growth_score, tags: t.tags, missingFields: t.missing_fields,
    canHarvest: t.can_harvest,
  }));
  return (
    <div className="max-w-6xl mx-auto px-6 py-8">
      <div className="flex items-center gap-3 mb-8">
        <span className="text-3xl">🎨</span>
        <div><h1 className="text-2xl font-semibold text-[#69562c]">{config.name}</h1>
        <p className="text-sm text-[#947453]">{topics.length} 个主题植物</p></div>
      </div>
      {isLoading && <div className="text-center py-12 text-[#947453]">正在加载花园...</div>}
      {error && <div className="text-center py-12 text-[#ed726e]">加载失败，请重试</div>}
      {!isLoading && !error && <TopicGrid topics={topics} gardenId="aesthetic" />}
    </div>
  );
}
```

- [ ] **Step 8: Commit**

```bash
git add src/app/garden/ src/components/garden/
git commit -m "feat: add garden detail pages with topic grid"
```

---

### Task 23: 主题详情页

**Files:**
- Create: `src/app/garden/[gardenId]/[topicId]/page.tsx`
- Create: `src/components/garden/TopicDetail.tsx`

- [ ] **Step 1: 创建 TopicDetail**

```typescript
// src/components/garden/TopicDetail.tsx
'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import type { Topic, Seed } from '@/types';
import { GARDEN_CONFIG } from '@/lib/constants';

const STAGE_ORDER = ['seed', 'sprout', 'growing', 'bloom', 'fruit'] as const;
const STAGE_LABELS: Record<string, string> = {
  seed: '🌰 种子',
  sprout: '🌱 发芽',
  growing: '🌿 生长中',
  bloom: '🌸 开花',
  fruit: '🍎 结果',
};

interface TopicDetailProps {
  topic: Topic;
  seeds: Seed[];
}

export function TopicDetail({ topic, seeds }: TopicDetailProps) {
  const [showHarvest, setShowHarvest] = useState(false);
  const config = GARDEN_CONFIG[topic.garden_type];
  const stageIdx = STAGE_ORDER.indexOf(topic.stage);

  const handleHarvest = async () => {
    await fetch('/api/harvest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topicId: topic.id }),
    });
    setShowHarvest(true);
  };

  const handleFruit = async () => {
    await fetch(`/api/topic/${topic.id}/fruit`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ note: '已完成' }),
    });
    window.location.reload();
  };

  return (
    <div className="max-w-4xl mx-auto px-6 py-8">
      <div className="mb-8">
        <span className="text-sm text-[#947453]">{config.icon} {config.name}</span>
        <h1 className="text-2xl font-semibold text-[#69562c] mt-1">{topic.topic_name}</h1>
      </div>

      {/* 生长轨迹 */}
      <div className="float-panel p-6 mb-6">
        <h3 className="text-sm font-semibold text-[#947453] mb-4">生长轨迹</h3>
        <div className="flex items-center gap-1">
          {STAGE_ORDER.map((stage, i) => (
            <div key={stage} className="flex items-center flex-1">
              <div className={`flex flex-col items-center ${i <= stageIdx ? 'opacity-100' : 'opacity-30'}`}>
                <span className="text-2xl">{STAGE_LABELS[stage].split(' ')[0]}</span>
                <span className="text-xs text-[#947453] mt-1">{STAGE_LABELS[stage].split(' ')[1]}</span>
              </div>
              {i < STAGE_ORDER.length - 1 && (
                <div className="flex-1 h-0.5 mx-1 bg-[#d9b299]/20">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: i < stageIdx ? '100%' : '0%' }}
                    className="h-full bg-[#e5c872]"
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* 生长值三围 */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {(['density_score', 'completeness_score', 'structure_score'] as const).map((key) => (
          <div key={key} className="float-panel p-4 text-center">
            <div className="text-2xl font-semibold text-[#e5c872]">{topic[key]}</div>
            <div className="text-xs text-[#947453] mt-1">
              {key === 'density_score' ? '主题密度' : key === 'completeness_score' ? '信息完整度' : '主题结构度'}
            </div>
          </div>
        ))}
      </div>

      {/* 种子列表 */}
      <div className="float-panel p-6 mb-6">
        <h3 className="text-sm font-semibold text-[#947453] mb-4">
          灵感种子 ({seeds.length})
        </h3>
        {seeds.length === 0 ? (
          <p className="text-sm text-[#947453]">暂无种子</p>
        ) : (
          <div className="space-y-3">
            {seeds.map((seed) => (
              <div key={seed.id} className="flex items-center gap-3 px-3 py-2 rounded-lg bg-[#f2e4da]/20">
                <span className="text-lg">
                  {seed.source_type === 'image' ? '📸' : seed.source_type === 'link' ? '🔗' : '✏️'}
                </span>
                <div className="flex-1">
                  <p className="text-sm text-[#69562c]">{Object.values(seed.content).filter(Boolean)[0] ?? '未命名种子'}</p>
                  <div className="flex gap-1 mt-1">
                    {seed.tags?.map((tag) => (
                      <span key={tag} className="text-xs text-[#947453]">{tag}</span>
                    ))}
                  </div>
                </div>
                <span className="text-xs text-[#947453]">{new Date(seed.created_at).toLocaleDateString('zh-CN')}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 操作按钮 */}
      <div className="flex gap-3">
        {topic.can_harvest && topic.stage === 'bloom' && (
          <motion.button
            whileHover={{ scale: 1.02 }}
            onClick={handleHarvest}
            className="px-6 py-3 text-sm font-medium text-white rounded-full"
            style={{ background: 'linear-gradient(135deg, #f2e4da 0%, #ed726e 100%)' }}
          >
            🌸 采摘为{config.harvestType === 'itinerary' ? '行程规划' : config.harvestType === 'comparison' ? '候选对比表' : config.harvestType === 'checklist' ? '检查表' : '灵感集'}
          </motion.button>
        )}
        {topic.stage === 'bloom' && (
          <button
            onClick={handleFruit}
            className="px-6 py-3 text-sm font-medium text-[#69562c] rounded-full border border-[#d9b299]/30 hover:bg-[#f2e4da]/30"
          >
            🍎 标记已完成
          </button>
        )}
      </div>

      {showHarvest && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4 float-panel p-6 text-center"
        >
          <div className="text-4xl mb-3">🌸</div>
          <p className="text-base font-medium text-[#69562c]">采摘成功！</p>
          <p className="text-sm text-[#947453] mt-1">
            已生成{config.harvestType === 'itinerary' ? '行程规划' : config.harvestType === 'comparison' ? '候选对比表' : config.harvestType === 'checklist' ? '检查表' : '灵感集'}
          </p>
        </motion.div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: 创建主题详情页路由**

```typescript
// src/app/garden/[gardenId]/[topicId]/page.tsx
import { createServerSupabase } from '@/lib/supabase/server';
import { notFound } from 'next/navigation';
import { TopicDetail } from '@/components/garden/TopicDetail';
import type { Topic, Seed } from '@/types';

export default async function TopicPage({
  params,
}: {
  params: Promise<{ gardenId: string; topicId: string }>;
}) {
  const { topicId } = await params;
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) notFound();

  const { data: topic } = await supabase
    .from('topics')
    .select('*')
    .eq('id', topicId)
    .eq('user_id', user.id)
    .single();

  if (!topic) notFound();

  const { data: seeds } = await supabase
    .from('seeds')
    .select('*')
    .eq('topic_id', topicId)
    .order('created_at', { ascending: false });

  return (
    <TopicDetail
      topic={topic as Topic}
      seeds={(seeds ?? []) as Seed[]}
    />
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add src/app/garden/\[gardenId\]/ src/components/garden/TopicDetail.tsx
git commit -m "feat: add topic detail page with growth tracker"
```

---

## Phase 10: 集成验证

### Task 24: 端到端验证和修复

- [ ] **Step 1: 安装依赖并验证构建**

```bash
cd /Users/fjy/CLAUDE/inspire-garden && npm install && npm run build
```

修复所有 TypeScript 编译错误和构建警告。

- [ ] **Step 2: 启动开发服务器验证所有页面**

```bash
npm run dev
```

依次验证：
- `http://localhost:3000/` — 首页 8 大区域渲染正常
- `http://localhost:3000/auth` — 登录/注册页正常
- `http://localhost:3000/garden/travel` — 花圃详情页正常
- `http://localhost:3000/garden/travel/test-topic-id` — 主题详情页正常（需先创建测试数据）

- [ ] **Step 3: 配置环境变量**

复制 `.env.local.example` 为 `.env.local`，填入真实的 Supabase 和 Qwen 配置。

- [ ] **Step 4: 执行 Supabase 迁移**

在 Supabase SQL Editor 中执行 `supabase/migrations/001_initial_schema.sql`。

- [ ] **Step 5: 验证认证流程**

注册新用户 → 登录 → 访问首页 → 登出 → 验证重定向。

- [ ] **Step 6: 验证 API 端点**

```bash
# 测试首页 API
curl http://localhost:3000/api/home/summary

# 测试花园 API
curl http://localhost:3000/api/garden/travel
```

- [ ] **Step 7: Commit 所有修复**

```bash
git add -A && git commit -m "fix: integration fixes and verification"
```

---

## 总结

**预计创建文件：** ~50 个  
**预计修改文件：** 0 个（全新建项目）  
**关键风险：** Qwen API 连通性、花园背景 PNG 设计资产需要设计师产出  
**后续迭代：** 问花园搜索 RAG、Canvas 粒子层、公众号接入、小程序入口
