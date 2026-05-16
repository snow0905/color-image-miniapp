# 备忘录 PWA 实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 构建一个 PWA 备忘录应用，支持月日历 + 列表双视图，未完成事项自动流转，系统级定时提醒，离线可用。

**Architecture:** 多文件 Vanilla JS（ES Modules），零依赖。localStorage 数据层，Service Worker 处理离线缓存和定时通知。暖奶油色基调配合 5 色卡片标签系统。

**Tech Stack:** HTML5 + CSS3 (Custom Properties) + Vanilla JS (ES Modules) + Service Worker + Notification API + Web App Manifest

**Spec:** `docs/superpowers/specs/2026-05-13-memo-app-design.md`

---

## 文件结构

```
memo-app/
├── index.html
├── css/style.css
├── js/
│   ├── app.js          # 入口：初始化 store + 视图切换 + 全局状态
│   ├── utils.js        # 日期格式化、ID 生成等纯函数
│   ├── store.js        # localStorage 数据层 CRUD + 流转 + 清理
│   ├── list.js         # 列表视图：待办/已完成 Tab + 卡片渲染 + 礼花
│   ├── calendar.js     # 日历视图：月网格 + 日期选择 + 事项展示
│   ├── form.js         # 底部抽屉表单：新增/编辑
│   └── notifications.js # 通知调度 + SW 通信 + 定时扫描
├── sw.js               # Service Worker：离线缓存 + 定时提醒
├── manifest.json       # PWA 清单
├── icons/
│   ├── icon-192.png
│   └── icon-512.png
└── CLAUDE.md
```

## 模块接口

| 模块 | 导出 | 用途 |
|------|------|------|
| `utils.js` | `today(), tomorrow(), daysAgo(n), formatDate(d), formatDateShort(d), generateId(), parseDateTime(d,t), isPast(d), isToday(d)` | 纯工具函数 |
| `store.js` | `getAll(), add(item), update(id, changes), remove(id), toggleComplete(id), rollover(), cleanup()` | 数据层，封装 localStorage |
| `list.js` | `renderList(view, subTab)` | 渲染列表视图内容 |
| `calendar.js` | `renderCalendar(container, year, month, onSelect)` | 渲染日历网格 + 日期事项 |
| `form.js` | `openForm(item?), closeForm()` | 表单抽屉 |
| `notifications.js` | `initNotifications(), scheduleNotification(item), cancelNotification(id)` | 通知管理 |
| `app.js` | 初始化入口 | 组装所有模块 |

---

### Task 1: 项目目录 + HTML 骨架

**Files:**
- Create: `memo-app/index.html`
- Create: `memo-app/css/style.css`（占位文件）
- Create: `memo-app/js/utils.js`（空文件，占位）
- Create: `memo-app/js/store.js`（空文件，占位）
- Create: `memo-app/js/list.js`（空文件，占位）
- Create: `memo-app/js/calendar.js`（空文件，占位）
- Create: `memo-app/js/form.js`（空文件，占位）
- Create: `memo-app/js/notifications.js`（空文件，占位）
- Create: `memo-app/js/app.js`（空文件，占位）

- [ ] **Step 1: 创建目录结构**

```bash
mkdir -p memo-app/css memo-app/js memo-app/icons
```

- [ ] **Step 2: 编写 index.html 完整骨架**

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <meta name="theme-color" content="#fefaf3">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-status-bar-style" content="default">
  <title>备忘录</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,500;0,8..60,600;1,8..60,400&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="css/style.css">
  <link rel="manifest" href="manifest.json">
</head>
<body>
  <div class="app">
    <!-- 顶栏 -->
    <header class="header">
      <h1 class="header__title">备忘录</h1>
    </header>

    <!-- 第一层 Tab：列表视图 / 日历视图 -->
    <nav class="view-tabs">
      <button class="view-tab view-tab--active" data-view="list">列表视图</button>
      <button class="view-tab" data-view="calendar">日历视图</button>
    </nav>

    <!-- 第二层 Tab：待办 / 已完成（仅列表视图下显示） -->
    <nav class="sub-tabs" id="subTabs">
      <button class="sub-tab sub-tab--active" data-subtab="todo">待办</button>
      <button class="sub-tab" data-subtab="done">已完成</button>
    </nav>

    <!-- 日历容器（日历视图下显示） -->
    <div class="calendar-container" id="calendarContainer" hidden>
      <div class="calendar__header">
        <button class="calendar__nav" id="calPrev" aria-label="上月">&lsaquo;</button>
        <span class="calendar__month-label" id="calLabel"></span>
        <button class="calendar__nav" id="calNext" aria-label="下月">&rsaquo;</button>
      </div>
      <div class="calendar__grid" id="calGrid"></div>
    </div>

    <!-- 内容区 -->
    <main class="content" id="content"></main>

    <!-- 底部浮动新增按钮 -->
    <button class="fab" id="fabBtn" aria-label="新增事项">+</button>

    <!-- 表单抽屉遮罩 -->
    <div class="drawer-overlay" id="drawerOverlay" hidden></div>

    <!-- 表单抽屉 -->
    <div class="drawer" id="drawer" hidden>
      <div class="drawer__header">
        <h2 class="drawer__title" id="drawerTitle">新增备忘</h2>
        <button class="drawer__close" id="drawerClose" aria-label="关闭">&times;</button>
      </div>
      <div class="drawer__body">
        <label class="field">
          <span class="field__label">事项标题</span>
          <input type="text" class="field__input" id="formTitle" placeholder="输入标题..." maxlength="200" required>
        </label>
        <div class="field-row">
          <label class="field field--half">
            <span class="field__label">执行日期</span>
            <input type="date" class="field__input" id="formDate" required>
          </label>
          <label class="field field--half">
            <span class="field__label">执行时间</span>
            <input type="time" class="field__input" id="formTime" required>
          </label>
        </div>
        <fieldset class="color-picker">
          <legend class="field__label">颜色标签</legend>
          <div class="color-picker__options">
            <label class="color-option"><input type="radio" name="color" value="peach" checked><span class="color-dot color-dot--peach"></span><span class="color-name">桃</span></label>
            <label class="color-option"><input type="radio" name="color" value="mint"><span class="color-dot color-dot--mint"></span><span class="color-name">薄</span></label>
            <label class="color-option"><input type="radio" name="color" value="lavender"><span class="color-dot color-dot--lavender"></span><span class="color-name">薰</span></label>
            <label class="color-option"><input type="radio" name="color" value="sky"><span class="color-dot color-dot--sky"></span><span class="color-name">天</span></label>
            <label class="color-option"><input type="radio" name="color" value="warm"><span class="color-dot color-dot--warm"></span><span class="color-name">暖</span></label>
          </div>
        </fieldset>
        <button class="btn-save" id="btnSave" disabled>保存</button>
      </div>
    </div>

    <!-- 礼花画布 -->
    <canvas class="confetti-canvas" id="confettiCanvas" aria-hidden="true"></canvas>
  </div>

  <script type="module" src="js/app.js"></script>
</body>
</html>
```

- [ ] **Step 3: 验证 — 在浏览器中打开检查 DOM 结构**

```bash
cd memo-app && python3 -m http.server 8080
# 浏览器打开 http://localhost:8080，检查元素面板确认所有 DOM 节点存在
```

- [ ] **Step 4: 提交**

```bash
git add memo-app/
git commit -m "feat: 添加项目目录结构和 HTML 骨架"
```

---

### Task 2: CSS 设计系统（变量 + 基础样式）

**Files:**
- Modify: `memo-app/css/style.css`

- [ ] **Step 1: 编写 CSS 变量 + 重置 + 基础布局样式**

```css
/* === CSS Custom Properties === */
:root {
  --canvas: #fefaf3;
  --surface: #f5f0e6;
  --ink: #1f1d19;
  --body: #4f4b45;
  --muted: #8c887f;
  --hairline: #e6e1d7;

  --color-peach: #fce4d4;
  --color-mint: #d6eee0;
  --color-lavender: #e4dcf8;
  --color-sky: #d4e6fa;
  --color-warm: #fdf0d1;

  --font-display: 'DM Sans', sans-serif;
  --font-body: 'Source Serif 4', serif;

  --rounded-sm: 6px;
  --rounded-md: 8px;
  --rounded-lg: 12px;
  --rounded-xl: 16px;
  --rounded-pill: 9999px;

  --space-xs: 4px;
  --space-sm: 8px;
  --space-md: 12px;
  --space-lg: 16px;
  --space-xl: 20px;
  --space-xxl: 24px;

  --header-h: 52px;
  --view-tabs-h: 44px;
  --sub-tabs-h: 40px;
}

/* === Reset === */
*, *::before, *::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

html {
  font-size: 16px;
  -webkit-text-size-adjust: 100%;
  -webkit-tap-highlight-color: transparent;
}

body {
  font-family: var(--font-body);
  color: var(--ink);
  background: var(--canvas);
  line-height: 1.5;
  min-height: 100dvh;
  overscroll-behavior: none;
}

input, button, select {
  font: inherit;
  color: inherit;
  border: none;
  background: none;
  outline: none;
}

button {
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

/* === App Shell === */
.app {
  max-width: 480px;
  margin: 0 auto;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  position: relative;
}

/* === Header === */
.header {
  padding: var(--space-sm) var(--space-lg);
  height: var(--header-h);
  display: flex;
  align-items: center;
}

.header__title {
  font-family: var(--font-display);
  font-size: 1.25rem;
  font-weight: 600;
  color: var(--ink);
  letter-spacing: -0.3px;
}

/* === View Tabs === */
.view-tabs {
  display: flex;
  gap: var(--space-xs);
  padding: 0 var(--space-lg);
  margin-bottom: var(--space-sm);
}

.view-tab {
  flex: 1;
  padding: 10px 0;
  font-family: var(--font-display);
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--muted);
  background: var(--surface);
  border-radius: var(--rounded-pill);
  text-align: center;
  transition: all 0.2s ease;
}

.view-tab--active {
  background: var(--ink);
  color: var(--canvas);
}

/* === Sub Tabs === */
.sub-tabs {
  display: flex;
  gap: var(--space-xs);
  padding: 0 var(--space-lg);
  margin-bottom: var(--space-md);
}

.sub-tabs[hidden] {
  display: none;
}

.sub-tab {
  padding: 6px 16px;
  font-family: var(--font-display);
  font-size: 0.8125rem;
  font-weight: 500;
  color: var(--muted);
  border-radius: var(--rounded-pill);
  transition: all 0.2s ease;
}

.sub-tab--active {
  background: var(--ink);
  color: var(--canvas);
}

/* === Content Area === */
.content {
  flex: 1;
  padding: 0 var(--space-lg);
  padding-bottom: 80px;
  overflow-y: auto;
}
```

- [ ] **Step 2: 验证 — 浏览器检查变量加载和基础布局**

```bash
# 打开 http://localhost:8080，检查 Computed 面板确认 CSS 变量生效
# 确认 Header、Tab 切换、内容区布局正确
```

- [ ] **Step 3: 提交**

```bash
git add memo-app/css/style.css
git commit -m "feat: 添加 CSS 设计系统变量和基础布局"
```

---

### Task 3: CSS 组件样式（卡片 + 日历网格 + 表单抽屉 + 礼花 + FAB + 日期分组）

**Files:**
- Modify: `memo-app/css/style.css`

- [ ] **Step 1: 追加组件样式到 style.css**

```css
/* === Date Group Header === */
.date-group {
  margin-bottom: var(--space-lg);
}

.date-group__label {
  display: flex;
  align-items: baseline;
  gap: var(--space-sm);
  font-family: var(--font-display);
  font-size: 0.9375rem;
  font-weight: 500;
  color: var(--ink);
  margin-bottom: var(--space-sm);
  padding-left: 2px;
}

.date-group__weekday {
  font-size: 0.8125rem;
  color: var(--muted);
  font-weight: 400;
}

/* === Item Card === */
.card {
  background: var(--surface);
  border-radius: var(--rounded-lg);
  padding: var(--space-md) var(--space-lg);
  margin-bottom: var(--space-sm);
  display: flex;
  align-items: center;
  gap: var(--space-md);
  border-left: 4px solid transparent;
  transition: transform 0.15s ease, opacity 0.3s ease;
}

.card--peach { border-left-color: var(--color-peach); }
.card--mint { border-left-color: var(--color-mint); }
.card--lavender { border-left-color: var(--color-lavender); }
.card--sky { border-left-color: var(--color-sky); }
.card--warm { border-left-color: var(--color-warm); }

.card__body {
  flex: 1;
  min-width: 0;
}

.card__title {
  font-size: 1rem;
  font-weight: 500;
  color: var(--ink);
  line-height: 1.4;
  word-break: break-word;
}

.card__time {
  font-family: var(--font-display);
  font-size: 0.8125rem;
  color: var(--muted);
  margin-top: 2px;
}

.card--done .card__title {
  text-decoration: line-through;
  color: var(--muted);
}

.card__check {
  flex-shrink: 0;
  width: 28px;
  height: 28px;
  border: 2px solid var(--hairline);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: transparent;
  font-size: 0.75rem;
  transition: all 0.2s ease;
  cursor: pointer;
}

.card__check:hover {
  border-color: var(--muted);
}

.card--done .card__check {
  background: var(--color-mint);
  border-color: var(--color-mint);
  color: #2d6a4f;
}

.card__done-label {
  font-size: 0.75rem;
  color: var(--muted);
  margin-top: 2px;
}

/* === Empty State === */
.empty-state {
  text-align: center;
  padding: 48px var(--space-lg);
  color: var(--muted);
}

.empty-state__icon {
  font-size: 2.5rem;
  margin-bottom: var(--space-md);
  opacity: 0.5;
}

.empty-state__text {
  font-size: 0.9375rem;
}

/* === FAB === */
.fab {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  width: 52px;
  height: 52px;
  border-radius: 50%;
  background: var(--ink);
  color: var(--canvas);
  font-size: 1.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 16px rgba(31, 29, 25, 0.18);
  z-index: 100;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.fab:active {
  transform: translateX(-50%) scale(0.94);
  box-shadow: 0 2px 8px rgba(31, 29, 25, 0.12);
}

/* === Drawer Overlay === */
.drawer-overlay {
  position: fixed;
  inset: 0;
  background: rgba(31, 29, 25, 0.4);
  z-index: 200;
  opacity: 0;
  transition: opacity 0.25s ease;
}

.drawer-overlay--visible {
  opacity: 1;
}

.drawer-overlay[hidden] {
  display: block !important;
  pointer-events: none;
  opacity: 0;
}

/* === Drawer === */
.drawer {
  position: fixed;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%) translateY(100%);
  width: 100%;
  max-width: 480px;
  background: var(--canvas);
  border-radius: var(--rounded-xl) var(--rounded-xl) 0 0;
  z-index: 201;
  padding: 0 0 env(safe-area-inset-bottom, 16px);
  transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  max-height: 85dvh;
  overflow-y: auto;
}

.drawer--open {
  transform: translateX(-50%) translateY(0);
}

.drawer[hidden] {
  display: block !important;
  pointer-events: none;
}

.drawer__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-lg);
  border-bottom: 1px solid var(--hairline);
}

.drawer__title {
  font-family: var(--font-display);
  font-size: 1.0625rem;
  font-weight: 600;
}

.drawer__close {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.25rem;
  color: var(--muted);
  transition: background 0.15s ease;
}

.drawer__close:active {
  background: var(--surface);
}

.drawer__body {
  padding: var(--space-lg);
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
}

/* === Form Fields === */
.field {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.field__label {
  font-family: var(--font-display);
  font-size: 0.8125rem;
  font-weight: 500;
  color: var(--body);
}

.field__input {
  padding: 12px 14px;
  background: var(--surface);
  border: 1px solid var(--hairline);
  border-radius: var(--rounded-md);
  font-family: var(--font-display);
  font-size: 0.9375rem;
  color: var(--ink);
  transition: border-color 0.15s ease;
  width: 100%;
}

.field__input:focus {
  border-color: var(--ink);
}

.field__input::placeholder {
  color: var(--muted);
}

.field-row {
  display: flex;
  gap: var(--space-md);
}

.field--half {
  flex: 1;
}

/* === Color Picker === */
.color-picker {
  border: none;
}

.color-picker__options {
  display: flex;
  gap: var(--space-md);
  margin-top: var(--space-xs);
}

.color-option {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  cursor: pointer;
}

.color-option input[type="radio"] {
  position: absolute;
  opacity: 0;
  width: 0;
  height: 0;
}

.color-dot {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: 2px solid transparent;
  transition: border-color 0.15s ease, transform 0.15s ease;
}

.color-option input:checked + .color-dot {
  border-color: var(--ink);
  transform: scale(1.1);
}

.color-dot--peach { background: var(--color-peach); }
.color-dot--mint { background: var(--color-mint); }
.color-dot--lavender { background: var(--color-lavender); }
.color-dot--sky { background: var(--color-sky); }
.color-dot--warm { background: var(--color-warm); }

.color-name {
  font-size: 0.6875rem;
  color: var(--muted);
  font-family: var(--font-display);
}

/* === Save Button === */
.btn-save {
  width: 100%;
  padding: 14px;
  background: var(--ink);
  color: var(--canvas);
  border-radius: var(--rounded-md);
  font-family: var(--font-display);
  font-size: 0.9375rem;
  font-weight: 600;
  transition: opacity 0.15s ease;
  margin-top: var(--space-sm);
}

.btn-save:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.btn-save:not(:disabled):active {
  opacity: 0.8;
}

/* === Calendar === */
.calendar-container {
  padding: 0 var(--space-lg);
  margin-bottom: var(--space-md);
}

.calendar-container[hidden] {
  display: none;
}

.calendar__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--space-sm);
}

.calendar__month-label {
  font-family: var(--font-display);
  font-size: 0.9375rem;
  font-weight: 600;
  color: var(--ink);
}

.calendar__nav {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.25rem;
  color: var(--body);
  transition: background 0.15s ease;
}

.calendar__nav:active {
  background: var(--surface);
}

.calendar__grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 2px;
}

.calendar__day-header {
  font-family: var(--font-display);
  font-size: 0.6875rem;
  font-weight: 500;
  color: var(--muted);
  text-align: center;
  padding: var(--space-sm) 0;
  text-transform: uppercase;
}

.calendar__day {
  aspect-ratio: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  font-family: var(--font-display);
  font-size: 0.8125rem;
  color: var(--body);
  border-radius: var(--rounded-md);
  cursor: pointer;
  position: relative;
  transition: background 0.15s ease;
  gap: 2px;
}

.calendar__day:hover {
  background: var(--surface);
}

.calendar__day--other {
  color: var(--hairline);
  cursor: default;
}

.calendar__day--today {
  color: var(--canvas);
  background: var(--ink);
  border-radius: 50%;
  width: 36px;
  height: 36px;
}

.calendar__day--selected {
  background: var(--surface);
  font-weight: 600;
}

.calendar__day--today.calendar__day--selected {
  background: var(--ink);
  color: var(--canvas);
}

.calendar__dots {
  display: flex;
  gap: 3px;
}

.calendar__dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
}

.calendar__dot--peach { background: #e8b89d; }
.calendar__dot--mint { background: #7dbf9a; }
.calendar__dot--lavender { background: #b0a0e0; }
.calendar__dot--sky { background: #8db8e0; }
.calendar__dot--warm { background: #dcc880; }

.calendar__more {
  font-size: 0.625rem;
  color: var(--muted);
}

/* === Confetti Canvas === */
.confetti-canvas {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 999;
}

/* === Responsive === */
@media (min-width: 481px) {
  .app {
    border-left: 1px solid var(--hairline);
    border-right: 1px solid var(--hairline);
  }
}
```

- [ ] **Step 2: 验证 — 浏览器检查各组件样式**

打开 `http://localhost:8080`，通过开发者工具强制显示各组件确认样式正确。确认 view-tab 切换激活态、card 颜色类生效。

- [ ] **Step 3: 提交**

```bash
git add memo-app/css/style.css
git commit -m "feat: 添加完整 CSS 组件样式"
```

---

### Task 4: 工具函数 + 数据存储层

**Files:**
- Modify: `memo-app/js/utils.js`
- Modify: `memo-app/js/store.js`

- [ ] **Step 1: 编写 utils.js**

```js
// memo-app/js/utils.js

export function today() {
  const d = new Date();
  return toDateStr(d);
}

export function tomorrow() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return toDateStr(d);
}

export function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return toDateStr(d);
}

export function toDateStr(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function generateId() {
  return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
}

export function formatDate(dateStr) {
  const d = parseDate(dateStr);
  const days = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const m = d.getMonth() + 1;
  const day = d.getDate();
  const w = days[d.getDay()];
  return `${m}月${day}日 ${w}`;
}

export function formatDateShort(dateStr) {
  const d = parseDate(dateStr);
  return `${d.getMonth() + 1}月${d.getDate()}日`;
}

export function parseDate(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function parseDateTime(dateStr, timeStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [h, min] = timeStr.split(':').map(Number);
  return new Date(y, m - 1, d, h, min);
}

export function isToday(dateStr) {
  return dateStr === today();
}

export function isPast(dateStr) {
  return dateStr < today();
}
```

- [ ] **Step 2: 编写 store.js**

```js
// memo-app/js/store.js
import { today, daysAgo, generateId } from './utils.js';

const KEY = 'memo_items';

function read() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || [];
  } catch {
    return [];
  }
}

function write(items) {
  localStorage.setItem(KEY, JSON.stringify(items));
}

export function getAll() {
  return read();
}

export function getByDate(dateStr) {
  return read().filter(item => item.dueDate === dateStr);
}

export function getIncompleteByDates(dates) {
  return read().filter(item => !item.completed && dates.includes(item.dueDate));
}

export function getCompletedRecent() {
  const cutoff = daysAgo(3);
  return read().filter(item => item.completed && item.dueDate >= cutoff);
}

export function add(item) {
  const items = read();
  const newItem = {
    id: generateId(),
    title: item.title,
    dueDate: item.dueDate,
    dueTime: item.dueTime,
    color: item.color || 'peach',
    completed: false,
    completedAt: null,
    createdAt: new Date().toISOString(),
  };
  items.push(newItem);
  write(items);
  return newItem;
}

export function update(id, changes) {
  const items = read();
  const idx = items.findIndex(i => i.id === id);
  if (idx === -1) return null;
  items[idx] = { ...items[idx], ...changes };
  write(items);
  return items[idx];
}

export function remove(id) {
  const items = read();
  write(items.filter(i => i.id !== id));
}

export function toggleComplete(id) {
  const items = read();
  const idx = items.findIndex(i => i.id === id);
  if (idx === -1) return null;
  const item = items[idx];
  if (item.completed) {
    item.completed = false;
    item.completedAt = null;
  } else {
    item.completed = true;
    item.completedAt = new Date().toISOString();
  }
  write(items);
  return item;
}

export function rollover() {
  const todayStr = today();
  const items = read();
  let changed = false;
  for (const item of items) {
    if (!item.completed && item.dueDate < todayStr) {
      item.dueDate = todayStr;
      changed = true;
    }
  }
  if (changed) write(items);
  return changed;
}

export function cleanup() {
  const cutoff = daysAgo(3);
  const items = read();
  const filtered = items.filter(item => {
    if (item.completed && item.completedAt) {
      const completedDate = item.completedAt.slice(0, 10);
      return completedDate >= cutoff;
    }
    return true;
  });
  if (filtered.length !== items.length) {
    write(filtered);
    return items.length - filtered.length;
  }
  return 0;
}
```

- [ ] **Step 3: 验证 — console 测试数据层**

在浏览器 console 中：

```js
import('./js/store.js').then(s => {
  s.add({ title: '测试事项', dueDate: '2026-05-13', dueTime: '17:30', color: 'peach' });
  s.add({ title: '旧事项', dueDate: '2020-01-01', dueTime: '09:00', color: 'mint' });
  console.log('全部:', s.getAll());
  s.rollover();
  console.log('流转后:', s.getAll());
  s.toggleComplete(s.getAll()[0].id);
  console.log('完成后:', s.getAll());
  s.cleanup();
  console.log('清理后:', s.getAll());
});
```

确认 rollover 将旧事项日期改为今天、toggleComplete 正确翻转、cleanup 只删除超过 3 天的已完成事项。

- [ ] **Step 4: 提交**

```bash
git add memo-app/js/utils.js memo-app/js/store.js
git commit -m "feat: 添加工具函数和数据存储层"
```

---

### Task 5: App 入口 + 视图切换

**Files:**
- Modify: `memo-app/js/app.js`

- [ ] **Step 1: 编写 app.js**

```js
// memo-app/js/app.js
import { rollover, cleanup } from './store.js';
import { renderList } from './list.js';
import { renderCalendar } from './calendar.js';
import { openForm } from './form.js';

let currentView = 'list';
let currentSubTab = 'todo';
let selectedDate = null;

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

function init() {
  rollover();
  cleanup();

  // View tabs
  $$('.view-tab').forEach(btn => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  // Sub tabs
  $$('.sub-tab').forEach(btn => {
    btn.addEventListener('click', () => switchSubTab(btn.dataset.subtab));
  });

  // FAB
  $('#fabBtn').addEventListener('click', () => openForm(null));

  renderCurrent();
}

function switchView(view) {
  currentView = view;
  $$('.view-tab').forEach(b => {
    b.classList.toggle('view-tab--active', b.dataset.view === view);
  });

  const subTabs = $('#subTabs');
  const calContainer = $('#calendarContainer');

  if (view === 'list') {
    subTabs.hidden = false;
    calContainer.hidden = true;
  } else {
    subTabs.hidden = true;
    calContainer.hidden = false;
    renderCalendar($('#calendarContainer'), new Date().getFullYear(), new Date().getMonth() + 1, onDateSelect);
  }

  renderCurrent();
}

function switchSubTab(subtab) {
  currentSubTab = subtab;
  $$('.sub-tab').forEach(b => {
    b.classList.toggle('sub-tab--active', b.dataset.subtab === subtab);
  });
  renderContent();
}

function onDateSelect(dateStr) {
  selectedDate = dateStr;
  renderContent();
}

function renderCurrent() {
  if (currentView === 'list') {
    renderContent();
  } else {
    renderCalendar($('#calendarContainer'), new Date().getFullYear(), new Date().getMonth() + 1, onDateSelect);
    renderContent();
  }
}

function renderContent() {
  const container = $('#content');
  if (currentView === 'list') {
    renderList(container, currentSubTab);
  } else {
    if (selectedDate) {
      renderList(container, 'calendar-date', selectedDate);
    } else {
      container.innerHTML = '<div class="empty-state"><div class="empty-state__icon">&#128197;</div><div class="empty-state__text">点击日历中的日期查看事项</div></div>';
    }
  }
}

init();
```

- [ ] **Step 2: 验证 — 页面加载无 JS 报错**

浏览器打开 `http://localhost:8080`，查看 console 无错误。点击 Tab 切换按钮确认切换激活态。

- [ ] **Step 3: 提交**

```bash
git add memo-app/js/app.js
git commit -m "feat: 添加 App 入口和视图切换逻辑"
```

---

### Task 6: 列表视图 — 待办 + 已完成渲染

**Files:**
- Modify: `memo-app/js/list.js`

- [ ] **Step 1: 编写 list.js**

```js
// memo-app/js/list.js
import { today, tomorrow, formatDate, formatDateShort } from './utils.js';
import { getIncompleteByDates, getCompletedRecent, getByDate, toggleComplete } from './store.js';
import { launchConfetti } from './confetti.js';

export function renderList(container, subTab, dateOverride) {
  let items = [];

  if (subTab === 'todo') {
    const dates = [today(), tomorrow()];
    items = getIncompleteByDates(dates);
  } else if (subTab === 'done') {
    items = getCompletedRecent();
  } else if (subTab === 'calendar-date') {
    items = getByDate(dateOverride);
  }

  if (items.length === 0) {
    container.innerHTML = renderEmpty(subTab);
    return;
  }

  if (subTab === 'todo') {
    container.innerHTML = renderGrouped(items, 'todo');
  } else if (subTab === 'done') {
    container.innerHTML = renderGrouped(items, 'done');
  } else if (subTab === 'calendar-date') {
    container.innerHTML = renderGrouped(items, 'calendar');
  }

  bindCardEvents(container);
}

function renderEmpty(subTab) {
  if (subTab === 'todo') {
    return `<div class="empty-state"><div class="empty-state__icon">&#9749;</div><div class="empty-state__text">暂无待办事项</div></div>`;
  }
  if (subTab === 'done') {
    return `<div class="empty-state"><div class="empty-state__icon">&#127881;</div><div class="empty-state__text">暂无已完成事项</div></div>`;
  }
  return `<div class="empty-state"><div class="empty-state__icon">&#128203;</div><div class="empty-state__text">当天没有事项</div></div>`;
}

function renderGrouped(items, mode) {
  if (mode === 'todo') {
    return groupByDate(items, true).map(([date, groupItems]) => {
      const label = date === today() ? '今天' : '明天';
      return renderDateGroup(date, groupItems, label, false);
    }).join('');
  }

  if (mode === 'done') {
    return groupByDate(items, false).map(([date, groupItems]) => {
      return renderDateGroup(date, groupItems, null, true);
    }).join('');
  }

  // calendar mode: show both incomplete and completed separately
  const incomplete = items.filter(i => !i.completed);
  const complete = items.filter(i => i.completed);
  let html = '';
  if (incomplete.length > 0) {
    html += `<div style="font-family:var(--font-display);font-size:0.8125rem;font-weight:600;color:var(--body);margin-bottom:var(--space-sm);padding-left:2px;">待办</div>`;
    html += incomplete.map(i => renderCard(i, false)).join('');
  }
  if (complete.length > 0) {
    html += `<div style="font-family:var(--font-display);font-size:0.8125rem;font-weight:600;color:var(--body);margin:var(--space-lg) 0 var(--space-sm);padding-left:2px;">已完成</div>`;
    html += complete.map(i => renderCard(i, true)).join('');
  }
  return html;
}

function renderDateGroup(date, items, labelOverride, isDone) {
  const label = labelOverride || formatDate(date);
  const cards = items.map(i => renderCard(i, isDone)).join('');
  return `
    <div class="date-group">
      <div class="date-group__label">
        ${label}
        ${!labelOverride ? `<span class="date-group__weekday">${formatDate(date)}</span>` : ''}
      </div>
      ${cards}
    </div>`;
}

function groupByDate(items, asc) {
  const map = new Map();
  for (const item of items) {
    const key = item.dueDate;
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(item);
  }
  const entries = [...map.entries()];
  entries.sort((a, b) => asc ? a[0].localeCompare(b[0]) : b[0].localeCompare(a[0]));
  for (const [, arr] of entries) {
    arr.sort((a, b) => a.dueTime.localeCompare(b.dueTime));
  }
  return entries;
}

function renderCard(item, isDone) {
  const timeStr = item.dueTime;
  const colorClass = `card--${item.color}`;
  const doneClass = isDone ? ' card--done' : '';
  const checkContent = isDone ? '&#10003;' : '';
  const doneInfo = isDone && item.completedAt
    ? `<div class="card__done-label">完成于 ${formatDateShort(item.completedAt.slice(0, 10))} ${item.completedAt.slice(11, 16)}</div>`
    : '';

  return `
    <div class="card ${colorClass}${doneClass}" data-id="${item.id}">
      <div class="card__body">
        <div class="card__title">${escapeHtml(item.title)}</div>
        <div class="card__time">${timeStr}${doneInfo ? ' · ' + doneInfo.replace('完成于 ', '') : ''}</div>
      </div>
      <button class="card__check" data-action="toggle">${checkContent}</button>
    </div>`;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function bindCardEvents(container) {
  container.querySelectorAll('[data-action="toggle"]').forEach(btn => {
    btn.addEventListener('click', () => {
      const card = btn.closest('.card');
      const id = card.dataset.id;
      const result = toggleComplete(id);
      if (result && result.completed) {
        launchConfetti();
      }
      // Re-render triggered by caller
      btn.dispatchEvent(new CustomEvent('card-toggled', { bubbles: true }));
    });
  });
}
```

- [ ] **Step 2: 编写 confetti.js 礼花模块**

Create `memo-app/js/confetti.js`:

```js
// memo-app/js/confetti.js

export function launchConfetti() {
  const canvas = document.getElementById('confettiCanvas');
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const colors = ['#fce4d4', '#d6eee0', '#e4dcf8', '#d4e6fa', '#fdf0d1', '#ffb084', '#ff6b5a', '#22c55e', '#b8a4ed', '#ff4d8b'];
  const particles = [];

  for (let i = 0; i < 80; i++) {
    particles.push({
      x: canvas.width / 2 + (Math.random() - 0.5) * 200,
      y: canvas.height / 2 - 100,
      vx: (Math.random() - 0.5) * 12,
      vy: -Math.random() * 14 - 4,
      size: Math.random() * 8 + 4,
      color: colors[Math.floor(Math.random() * colors.length)],
      rotation: Math.random() * 360,
      rotSpeed: (Math.random() - 0.5) * 15,
      opacity: 1,
      gravity: 0.25,
    });
  }

  let frame = 0;

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let alive = false;

    for (const p of particles) {
      p.x += p.vx;
      p.vy += p.gravity;
      p.y += p.vy;
      p.rotation += p.rotSpeed;
      p.opacity -= 0.012;
      p.vx *= 0.99;

      if (p.opacity > 0) {
        alive = true;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.opacity);
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
        ctx.restore();
      }
    }

    frame++;
    if (alive && frame < 90) {
      requestAnimationFrame(draw);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  requestAnimationFrame(draw);
}
```

- [ ] **Step 3: 更新 app.js 以处理卡片状态变更后刷新**

在 `memo-app/js/app.js` 的 `init()` 函数末尾追加：

```js
  // Listen for card toggle to re-render
  $('#content').addEventListener('card-toggled', () => {
    rollover();
    cleanup();
    renderContent();
  });
```

- [ ] **Step 4: 验证 — 手动测试列表视图**

浏览器中手动添加数据（通过 console 调用 `store.add()`），或先跳到 Task 8（表单）后再回测。

当前可通过 console：

```js
import('./js/store.js').then(s => {
  s.add({ title: '提交周报', dueDate: '2026-05-13', dueTime: '17:30', color: 'peach' });
  s.add({ title: '买生日礼物', dueDate: '2026-05-13', dueTime: '19:00', color: 'sky' });
  s.add({ title: '团队站会', dueDate: '2026-05-14', dueTime: '09:00', color: 'lavender' });
  s.add({ title: '旧事项测试', dueDate: '2026-05-10', dueTime: '10:00', color: 'mint' });
  location.reload();
});
```

确认：待办 Tab 显示今天+明天事项、旧事项自动流转到今日、打勾后显示礼花动效、已完成 Tab 看到完成事项。

- [ ] **Step 5: 提交**

```bash
git add memo-app/js/list.js memo-app/js/confetti.js memo-app/js/app.js
git commit -m "feat: 添加列表视图渲染和礼花动效"
```

---

### Task 7: 日历视图

**Files:**
- Modify: `memo-app/js/calendar.js`

- [ ] **Step 1: 编写 calendar.js**

```js
// memo-app/js/calendar.js
import { today, toDateStr } from './utils.js';
import { getAll } from './store.js';

let currentYear, currentMonth, onSelectCallback;

export function renderCalendar(container, year, month, onSelect) {
  currentYear = year;
  currentMonth = month;
  onSelectCallback = onSelect;

  const label = `${year}年${month}月`;
  container.querySelector('#calLabel').textContent = label;

  // Remove old listeners by cloning
  const prevBtn = container.querySelector('#calPrev');
  const nextBtn = container.querySelector('#calNext');
  const newPrev = prevBtn.cloneNode(true);
  const newNext = nextBtn.cloneNode(true);
  prevBtn.replaceWith(newPrev);
  nextBtn.replaceWith(newNext);

  newPrev.addEventListener('click', () => {
    const m = currentMonth - 1;
    if (m === 0) {
      renderCalendar(container, currentYear - 1, 12, onSelectCallback);
    } else {
      renderCalendar(container, currentYear, m, onSelectCallback);
    }
  });

  newNext.addEventListener('click', () => {
    const m = currentMonth + 1;
    if (m === 13) {
      renderCalendar(container, currentYear + 1, 1, onSelectCallback);
    } else {
      renderCalendar(container, currentYear, m, onSelectCallback);
    }
  });

  const grid = container.querySelector('#calGrid');
  grid.innerHTML = buildGrid(year, month);
  bindDayClicks(grid);
}

function buildGrid(year, month) {
  const todayStr = today();
  const allItems = getAll();
  const itemCountByDate = new Map();
  const itemColorsByDate = new Map();

  for (const item of allItems) {
    const d = item.dueDate;
    itemCountByDate.set(d, (itemCountByDate.get(d) || 0) + 1);
    if (!itemColorsByDate.has(d)) itemColorsByDate.set(d, new Set());
    itemColorsByDate.get(d).add(item.color);
  }

  const dayHeaders = ['一', '二', '三', '四', '五', '六', '日'];
  let html = dayHeaders.map(d => `<div class="calendar__day-header">${d}</div>`).join('');

  const firstDay = new Date(year, month - 1, 1);
  const startDayOfWeek = firstDay.getDay() || 7; // Mon=1 .. Sun=7
  const daysInMonth = new Date(year, month, 0).getDate();
  const daysInPrevMonth = new Date(year, month - 1, 0).getDate();

  // Previous month fill
  for (let i = startDayOfWeek - 1; i > 0; i--) {
    const d = daysInPrevMonth - i + 1;
    html += `<div class="calendar__day calendar__day--other" data-date="">${d}</div>`;
  }

  // Current month
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = toDateStr(new Date(year, month - 1, d));
    const isToday = dateStr === todayStr;
    const dotColors = itemColorsByDate.get(dateStr);
    const count = itemCountByDate.get(dateStr) || 0;

    let todayClass = isToday ? ' calendar__day--today' : '';
    let dotsHtml = '';
    if (dotColors && dotColors.size > 0) {
      const colors = [...dotColors].slice(0, 3);
      dotsHtml = `<div class="calendar__dots">${colors.map(c => `<span class="calendar__dot calendar__dot--${c}"></span>`).join('')}</div>`;
      if (dotColors.size > 3) {
        dotsHtml += `<span class="calendar__more">+${dotColors.size - 3}</span>`;
      }
    }

    html += `<div class="calendar__day${todayClass}" data-date="${dateStr}"><span>${d}</span>${dotsHtml}</div>`;
  }

  // Next month fill
  const remaining = 7 - ((startDayOfWeek - 1 + daysInMonth) % 7);
  if (remaining < 7) {
    for (let d = 1; d <= remaining; d++) {
      html += `<div class="calendar__day calendar__day--other" data-date="">${d}</div>`;
    }
  }

  return html;
}

function bindDayClicks(grid) {
  grid.querySelectorAll('.calendar__day:not(.calendar__day--other)').forEach(day => {
    day.addEventListener('click', () => {
      grid.querySelectorAll('.calendar__day--selected').forEach(d => d.classList.remove('calendar__day--selected'));
      day.classList.add('calendar__day--selected');
      const dateStr = day.dataset.date;
      if (dateStr && onSelectCallback) {
        onSelectCallback(dateStr);
      }
    });
  });
}
```

- [ ] **Step 2: 验证 — 日历视图交互**

浏览器中：
1. 切换到日历视图，确认当月日历正确渲染
2. 确保今天有高亮标记
3. 有事项的日期显示颜色圆点
4. 点击某天，下方加载该天事项
5. 左右箭头切换月份正常
6. 上月/下月日期灰显

- [ ] **Step 3: 提交**

```bash
git add memo-app/js/calendar.js
git commit -m "feat: 添加日历视图"
```

---

### Task 8: 新增/编辑表单抽屉

**Files:**
- Modify: `memo-app/js/form.js`

- [ ] **Step 1: 编写 form.js**

```js
// memo-app/js/form.js
import { today, generateId } from './utils.js';
import { add, update } from './store.js';

let editingId = null;
let hasChanges = false;

const $ = (sel) => document.querySelector(sel);

export function openForm(item) {
  editingId = item ? item.id : null;
  hasChanges = false;
  $('#drawerTitle').textContent = item ? '编辑备忘' : '新增备忘';

  const titleInput = $('#formTitle');
  const dateInput = $('#formDate');
  const timeInput = $('#formTime');

  if (item) {
    titleInput.value = item.title;
    dateInput.value = item.dueDate;
    timeInput.value = item.dueTime;
    document.querySelector(`input[name="color"][value="${item.color}"]`).checked = true;
  } else {
    titleInput.value = '';
    dateInput.value = today();
    timeInput.value = '09:00';
    document.querySelector('input[name="color"][value="peach"]').checked = true;
  }

  updateSaveButton();
  showDrawer();
  titleInput.focus();
}

export function closeForm() {
  if (hasChanges && !confirm('有未保存的内容，确定关闭吗？')) return;
  hideDrawer();
  editingId = null;
  hasChanges = false;
}

function showDrawer() {
  const overlay = $('#drawerOverlay');
  const drawer = $('#drawer');
  overlay.hidden = false;
  drawer.hidden = false;
  requestAnimationFrame(() => {
    overlay.classList.add('drawer-overlay--visible');
    drawer.classList.add('drawer--open');
  });
}

function hideDrawer() {
  const overlay = $('#drawerOverlay');
  const drawer = $('#drawer');
  overlay.classList.remove('drawer-overlay--visible');
  drawer.classList.remove('drawer--open');
  setTimeout(() => {
    overlay.hidden = true;
    drawer.hidden = true;
  }, 300);
}

function updateSaveButton() {
  const title = $('#formTitle').value.trim();
  $('#btnSave').disabled = !title;
}

function handleSubmit() {
  const title = $('#formTitle').value.trim();
  const dueDate = $('#formDate').value;
  const dueTime = $('#formTime').value;
  const color = document.querySelector('input[name="color"]:checked').value;

  if (!title || !dueDate || !dueTime) return;

  if (editingId) {
    update(editingId, { title, dueDate, dueTime, color });
  } else {
    const newItem = add({ title, dueDate, dueTime, color });
    // Schedule notification for new item
    import('./notifications.js').then(n => n.scheduleNotification(newItem));
  }

  hasChanges = false;
  hideDrawer();
  editingId = null;

  // Trigger re-render
  window.dispatchEvent(new CustomEvent('items-changed'));
}

function init() {
  $('#fabBtn').addEventListener('click', () => openForm(null));
  $('#drawerClose').addEventListener('click', closeForm);
  $('#drawerOverlay').addEventListener('click', closeForm);
  $('#formTitle').addEventListener('input', () => {
    hasChanges = true;
    updateSaveButton();
  });
  document.querySelectorAll('input[name="color"]').forEach(radio => {
    radio.addEventListener('change', () => { hasChanges = true; });
  });
  $('#formDate').addEventListener('change', () => { hasChanges = true; });
  $('#formTime').addEventListener('change', () => { hasChanges = true; });
  $('#btnSave').addEventListener('click', handleSubmit);
}

init();
```

- [ ] **Step 2: 更新 app.js 中添加 items-changed 监听和编辑入口**

在 `memo-app/js/app.js` 的 `init()` 末尾追加：

```js
  // Re-render on data changes
  window.addEventListener('items-changed', () => {
    rollover();
    cleanup();
    renderCurrent();
  });
```

同时需要让卡片在日历视图下可点击进行编辑——更新 `list.js` 的 `bindCardEvents` 函数，在 `container.querySelectorAll('.card__body')` 上添加点击事件打开编辑表单：

在 `memo-app/js/list.js` 的 `bindCardEvents` 函数末尾追加：

```js
  container.querySelectorAll('.card__body').forEach(body => {
    body.addEventListener('click', () => {
      const card = body.closest('.card');
      const id = card.dataset.id;
      const items = import('./store.js').then(({ getAll }) => {
        const item = getAll().find(i => i.id === id);
        if (item) {
          import('./form.js').then(f => f.openForm(item));
        }
      });
    });
  });
```

- [ ] **Step 3: 验证 — 新增和编辑事项**

浏览器中：
1. 点击底部 ＋ 按钮 → 抽屉滑入
2. 填写标题、选日期时间、选颜色 → 保存
3. 切换待办/已完成 Tab 确认事项出现
4. 点击事项卡片标题区域 → 编辑抽屉打开，预填数据
5. 修改后保存，确认数据更新
6. 空标题时保存按钮禁用
7. 点击遮罩关闭 → 确认提示

- [ ] **Step 4: 提交**

```bash
git add memo-app/js/form.js memo-app/js/list.js memo-app/js/app.js
git commit -m "feat: 添加新增/编辑表单抽屉"
```

---

### Task 9: PWA — Manifest + Service Worker + 通知 + 图标

**Files:**
- Create: `memo-app/manifest.json`
- Create: `memo-app/sw.js`
- Modify: `memo-app/js/notifications.js`
- Modify: `memo-app/index.html`（注册 SW）
- Create: `memo-app/icons/icon-192.png`
- Create: `memo-app/icons/icon-512.png`

- [ ] **Step 1: 编写 manifest.json**

```json
{
  "name": "备忘录",
  "short_name": "备忘",
  "start_url": "./",
  "display": "standalone",
  "background_color": "#fefaf3",
  "theme_color": "#fefaf3",
  "description": "一个简洁的备忘录 PWA 应用",
  "icons": [
    { "src": "icons/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "icons/icon-512.png", "sizes": "512x512", "type": "image/png" }
  ],
  "lang": "zh-CN"
}
```

- [ ] **Step 2: 编写 sw.js**

```js
// memo-app/sw.js
const CACHE_NAME = 'memo-v1';
const STATIC_ASSETS = [
  './',
  './index.html',
  './css/style.css',
  './js/utils.js',
  './js/store.js',
  './js/confetti.js',
  './js/list.js',
  './js/calendar.js',
  './js/form.js',
  './js/notifications.js',
  './js/app.js',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

const GOOGLE_FONTS = [
  'https://fonts.googleapis.com',
  'https://fonts.gstatic.com',
];

// Install: pre-cache static assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting();
});

// Activate: clean old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Fetch: cache-first for static, network-first for fonts
self.addEventListener('fetch', (event) => {
  const url = event.request.url;

  if (GOOGLE_FONTS.some((origin) => url.startsWith(origin))) {
    event.respondWith(
      caches.match(event.request).then((cached) => cached || fetch(event.request))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});

// Message: handle notification scheduling
const timers = new Map();

self.addEventListener('message', (event) => {
  const data = event.data;

  if (data.type === 'schedule') {
    const { id, title, dueTime, timestamp } = data;
    const delay = timestamp - Date.now();

    if (delay <= 0) {
      showNotification(title, dueTime);
      return;
    }

    if (timers.has(id)) clearTimeout(timers.get(id));

    const timer = setTimeout(() => {
      showNotification(title, dueTime);
      timers.delete(id);
    }, delay);

    timers.set(id, timer);
  }

  if (data.type === 'cancel') {
    if (timers.has(data.id)) {
      clearTimeout(timers.get(data.id));
      timers.delete(data.id);
    }
  }
});

function showNotification(title, dueTime) {
  self.registration.showNotification('⏰ 到时间了', {
    body: `${title} — ${dueTime}`,
    icon: './icons/icon-192.png',
    badge: './icons/icon-192.png',
    vibrate: [200, 100, 200],
    requireInteraction: true,
    tag: 'memo-reminder',
  });
}
```

- [ ] **Step 3: 编写 notifications.js**

```js
// memo-app/js/notifications.js
import { getAll } from './store.js';
import { parseDateTime, today, toDateStr } from './utils.js';

let permission = 'default';

export async function initNotifications() {
  if (!('Notification' in window)) return;
  permission = Notification.permission;
  if (permission === 'default') {
    permission = await Notification.requestPermission();
  }
}

export function scheduleNotification(item) {
  if (!('serviceWorker' in navigator)) return;
  const dt = parseDateTime(item.dueDate, item.dueTime);
  const timestamp = dt.getTime();

  navigator.serviceWorker.ready.then((reg) => {
    reg.active.postMessage({
      type: 'schedule',
      id: item.id,
      title: item.title,
      dueTime: item.dueTime,
      timestamp,
    });
  });
}

export function cancelNotification(id) {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.ready.then((reg) => {
    reg.active.postMessage({ type: 'cancel', id });
  });
}

export function scanAndReschedule() {
  const now = new Date();
  const windowEnd = new Date(now.getTime() + 15 * 60 * 1000);

  const items = getAll().filter((item) => {
    if (item.completed) return false;
    const dt = parseDateTime(item.dueDate, item.dueTime);
    return dt >= now && dt <= windowEnd;
  });

  for (const item of items) {
    scheduleNotification(item);
  }
}
```

- [ ] **Step 4: 更新 index.html 注册 SW**

在 `index.html` 的 `</body>` 前，`<script type="module">` 之前添加：

```html
  <script>
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js');
    }
  </script>
```

- [ ] **Step 5: 更新 app.js 启动通知扫描**

在 `memo-app/js/app.js` 的 `init()` 末尾追加：

```js
  // Initialize notifications
  import('./notifications.js').then(n => {
    n.initNotifications();
    n.scanAndReschedule();
    setInterval(() => n.scanAndReschedule(), 10 * 60 * 1000);
  });
```

- [ ] **Step 6: 生成 PWA 图标**

用 Canvas 生成简单的 SVG 到 PNG 图标。创建 `memo-app/icons/generate-icons.html`（临时文件，用于生成图标后删除）：

```html
<!DOCTYPE html>
<html><body>
<canvas id="c192" width="192" height="192"></canvas>
<canvas id="c512" width="512" height="512"></canvas>
<script>
function drawIcon(canvas) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  // Background
  ctx.fillStyle = '#fefaf3';
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, w * 0.18);
  ctx.fill();
  // Checkmark circle
  const cx = w / 2, cy = h / 2, r = w * 0.32;
  ctx.fillStyle = '#1f1d19';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  // Checkmark
  ctx.strokeStyle = '#fefaf3';
  ctx.lineWidth = w * 0.08;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.5, cy);
  ctx.lineTo(cx - r * 0.1, cy + r * 0.4);
  ctx.lineTo(cx + r * 0.55, cy - r * 0.35);
  ctx.stroke();
}
drawIcon(document.getElementById('c192'));
drawIcon(document.getElementById('c512'));
</script>
</body></html>
```

在浏览器中打开此文件，右键保存 canvas 为 `icon-192.png` 和 `icon-512.png`。

- [ ] **Step 7: 验证 — PWA 完整测试**

```bash
cd memo-app && python3 -m http.server 8080
```

1. 浏览器打开 `http://localhost:8080`
2. Chrome DevTools → Application → Manifest 确认无错误
3. Application → Service Workers 确认 SW 已注册
4. 关闭服务器，确认页面仍可离线打开
5. 添加一个 1 分钟后到期的测试事项，确认到时弹出系统通知
6. 安卓手机 Chrome 打开 → 添加到主屏幕 → 以 standalone 模式打开

- [ ] **Step 8: 清理临时图标生成文件**

```bash
rm memo-app/icons/generate-icons.html
```

- [ ] **Step 9: 提交**

```bash
git add memo-app/manifest.json memo-app/sw.js memo-app/js/notifications.js memo-app/index.html memo-app/js/app.js memo-app/icons/
git commit -m "feat: 添加 PWA 支持（Manifest + Service Worker + 通知 + 图标)"
```

---

### Task 10: 项目文档更新 CLAUDE.md

**Files:**
- Modify: `memo-app/CLAUDE.md`
- Modify: `memo-app/DEVELOPMENT_LOG.md`（新建）

- [ ] **Step 1: 创建 CLAUDE.md**

```markdown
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
```

- [ ] **Step 2: 创建开发日志**

```markdown
# 备忘录 PWA 开发日志

## 2026-05-13

- [x] 需求讨论与设计文档完成
- [x] 实现计划完成
- [ ] Task 1-10 实现
```

- [ ] **Step 3: 提交**

```bash
git add memo-app/CLAUDE.md memo-app/DEVELOPMENT_LOG.md
git commit -m "docs: 添加项目 CLAUDE.md 和开发日志"
```

---

## 计划自查

### 1. Spec 覆盖检查

| 需求 | 覆盖任务 |
|------|---------|
| 新增备忘（日期时间+颜色） | Task 8 |
| 列表视图待办（今天+明天） | Task 6 |
| 列表视图已完成（过去3天） | Task 6 |
| 打勾完成 + 礼花动效 | Task 6 |
| 未完成事项自动流转 | Task 4 + Task 5 |
| 3天自动清理 | Task 4 + Task 5 |
| 日历视图月网格 | Task 7 |
| 日历点击加载 | Task 7 |
| 双视图切换 | Task 5 |
| 表单抽屉 | Task 8 |
| 编辑备忘 | Task 8 |
| PWA manifest | Task 9 |
| Service Worker 离线缓存 | Task 9 |
| 系统通知提醒 | Task 9 |
| 10分钟定时扫描 | Task 9 |
| 配色/字体/CSS变量 | Task 2 + Task 3 |
| CLAUDE.md | Task 10 |
| 开发日志 | Task 10 |

### 2. Placeholder 扫描

无 TBD/TODO。所有步骤包含完整代码。

### 3. 类型一致性检查

- `store.js` 导出 `add()` 返回 `newItem` → `form.js` 调用 `add()` 后获取 `newItem.id` 给 `scheduleNotification` → 一致 ✓
- `store.js` 导出 `toggleComplete(id)` → `list.js` 调用 → 一致 ✓
- `utils.js` 导出 `today(), tomorrow(), formatDate()` → `list.js` 调用 → 一致 ✓
- `calendar.js` 导出 `renderCalendar(container, year, month, onSelect)` → `app.js` 调用格式一致 ✓
- HTML 中 id 与 JS 中 selector 匹配：`calPrev`, `calNext`, `calGrid`, `calLabel`, `drawerOverlay`, `drawer`, `drawerClose`, `drawerTitle`, `formTitle`, `formDate`, `formTime`, `btnSave`, `fabBtn`, `content`, `subTabs`, `calendarContainer`, `confettiCanvas` → 全部匹配 ✓
- CSS 类名与 HTML 中 class 一致 → ✓

所有检查通过。
