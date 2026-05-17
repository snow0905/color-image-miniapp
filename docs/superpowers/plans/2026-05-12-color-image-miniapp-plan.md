# 色彩图片小程序 — 实现计划

> **For agentic workers:** 使用 superpowers:subagent-driven-development（推荐）或 superpowers:executing-plans 来逐任务执行此计划。步骤使用 checkbox (`- [ ]`) 语法进行追踪。

**目标：** 构建一款微信小程序，用户上传图片后自动提取主色调，将纯色块与图片上下拼接生成成品图。

**架构：** 原生微信小程序单页应用，Canvas 2D API 处理图片渲染和颜色提取，Page data 单一状态源驱动 UI。四个功能性组件（配色选择、文字编辑、比例选择、导出）通过 triggerEvent 向主编辑页通信。

**技术栈：** 原生微信小程序（WXML + WXSS + JS），Canvas 2D API，零外部依赖。

---

## 文件职责总览

| 文件 | 职责 |
|---|---|
| `app.js` | 入口，无全局逻辑 |
| `app.json` | 页面注册、窗口配置、权限声明 |
| `app.wxss` | CSS 变量、全局样式 |
| `utils/color-extractor.js` | Canvas 像素采样 + K-means 聚类，返回 Top K 主色 HSL 数组 |
| `utils/canvas-renderer.js` | 接收参数对象，在 Canvas 上绘制纯色块 + 图片 + 文字 + 分割线 |
| `utils/image-exporter.js` | Canvas.toTempFilePath 导出，调用 wx.saveImageToPhotosAlbum |
| `components/color-picker/` | 展示 3-5 个配色圆点 + 选中态 + 明暗/饱和度滑块 |
| `components/text-editor/` | 文字输入框 + 字体选择 + 颜色选择 + 排版模板选择 |
| `components/ratio-selector/` | 预设比例列表 + 自定义宽高输入 |
| `components/export-panel/` | 分辨率下拉 + 下载按钮 |
| `pages/editor/` | 主编辑页，Canvas 预览区 + 分割线拖动 + 图片手势 + 组件编排 |

---

### 任务 1：微信小程序骨架搭建

**文件：**
- 创建：`color-image-miniapp/app.js`
- 创建：`color-image-miniapp/app.json`
- 创建：`color-image-miniapp/app.wxss`
- 创建：`color-image-miniapp/project.config.json`
- 创建：`color-image-miniapp/sitemap.json`

- [ ] **Step 1: 编写 app.js 入口文件**

```js
App({
  onLaunch() {
    const systemInfo = wx.getSystemInfoSync();
    this.globalData.systemInfo = systemInfo;
    this.globalData.pixelRatio = systemInfo.pixelRatio || 2;
  },
  globalData: {
    systemInfo: null,
    pixelRatio: 2
  }
});
```

- [ ] **Step 2: 编写 app.json 全局配置**

```json
{
  "pages": [
    "pages/editor/index"
  ],
  "window": {
    "navigationBarTitleText": "色彩图片",
    "navigationBarBackgroundColor": "#F9F8F6",
    "navigationBarTextStyle": "black",
    "backgroundColor": "#F9F8F6"
  },
  "sitemapLocation": "sitemap.json"
}
```

- [ ] **Step 3: 编写 app.wxss 全局样式**

```css
page {
  --bg-primary: #F9F8F6;
  --bg-card: #FFFFFF;
  --text-primary: #333333;
  --text-secondary: #999999;
  --accent-pink: #F2A7B3;
  --accent-lavender: #C9B8D4;
  --accent-mint: #A8D5BA;
  --accent-coral: #F5C1A1;
  --radius-lg: 20rpx;
  --radius-btn: 48rpx;
  --shadow-card: 0 4rpx 20rpx rgba(0, 0, 0, 0.04);
  --font-ios: 'PingFang SC', -apple-system, sans-serif;
  --font-android: 'Noto Sans SC', sans-serif;

  font-family: var(--font-ios);
  background-color: var(--bg-primary);
  color: var(--text-primary);
  font-size: 28rpx;
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
  box-sizing: border-box;
}
```

- [ ] **Step 4: 编写 project.config.json**

```json
{
  "description": "色彩图片小程序",
  "packOptions": { "ignore": [".git", "*.md"] },
  "setting": {
    "urlCheck": true,
    "es6": true,
    "enhance": true,
    "postcss": true,
    "minified": true,
    "newFeature": true,
    "coverView": true,
    "autoAudits": false,
    "checkInvalidKey": true,
    "checkSiteMap": true,
    "uploadWithSourceMap": true,
    "useCompilerModule": false,
    "userConfirmedBundleSwitch": false,
    "compileHotReLoad": false,
    "lazyloadPlaceholderEnable": false,
    "useMultiFrameRuntime": true,
    "ignoreDevUnusedFiles": false,
    "bigPackageSizeSupport": true
  },
  "compileType": "miniprogram",
  "libVersion": "3.0.0",
  "appid": "",
  "projectname": "color-image-miniapp",
  "condition": {}
}
```

- [ ] **Step 5: 编写 sitemap.json**

```json
{
  "rules": [{
    "action": "allow",
    "page": "*"
  }]
}
```

- [ ] **Step 6: 验证 — 用微信开发者工具打开项目**

用微信开发者工具打开 `color-image-miniapp/` 目录，确认项目正常加载无报错。

- [ ] **Step 7: 提交**

```bash
cd color-image-miniapp && git add app.js app.json app.wxss project.config.json sitemap.json && git commit -m "feat: 初始化微信小程序项目骨架"
```

---

### 任务 2：主色调提取工具模块

**文件：**
- 创建：`color-image-miniapp/utils/color-extractor.js`

- [ ] **Step 1: 编写颜色转换辅助函数和核心提取逻辑**

```js
/**
 * 主色调提取 — Canvas 像素采样 + K-means 聚类
 */

function rgbToHex(r, g, b) {
  return '#' + [r, g, b].map(c => c.toString(16).padStart(2, '0')).join('');
}

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0, l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function hslToHex(h, s, l) {
  s /= 100; l /= 100;
  const a = s * Math.min(l, 1 - l);
  const f = n => {
    const k = (n + h / 30) % 12;
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color).toString(16).padStart(2, '0');
  };
  return '#' + f(0) + f(8) + f(4);
}

function adjustColor(hsl, brightnessDelta = 0, saturationDelta = 0) {
  return {
    h: hsl.h,
    s: Math.max(0, Math.min(100, hsl.s + saturationDelta)),
    l: Math.max(0, Math.min(100, hsl.l + brightnessDelta)),
    hex: hslToHex(
      hsl.h,
      Math.max(0, Math.min(100, hsl.s + saturationDelta)),
      Math.max(0, Math.min(100, hsl.l + brightnessDelta))
    )
  };
}

function kmeans(pixels, k = 5, maxIter = 10) {
  const sampleSize = Math.min(pixels.length, 5000);
  const sampled = [];
  const step = Math.floor(pixels.length / sampleSize) || 1;
  for (let i = 0; i < pixels.length; i += step) {
    sampled.push(pixels[i]);
    if (sampled.length >= sampleSize) break;
  }

  let centroids = sampled.slice(0, k).map(p => [...p]);

  for (let iter = 0; iter < maxIter; iter++) {
    const clusters = Array.from({ length: k }, () => []);
    for (const pixel of sampled) {
      let minDist = Infinity, minIdx = 0;
      for (let i = 0; i < k; i++) {
        const dr = pixel[0] - centroids[i][0];
        const dg = pixel[1] - centroids[i][1];
        const db = pixel[2] - centroids[i][2];
        const dist = dr * dr + dg * dg + db * db;
        if (dist < minDist) { minDist = dist; minIdx = i; }
      }
      clusters[minIdx].push(pixel);
    }

    let changed = false;
    for (let i = 0; i < k; i++) {
      if (clusters[i].length === 0) continue;
      const avg = clusters[i].reduce(
        (acc, p) => { acc[0] += p[0]; acc[1] += p[1]; acc[2] += p[2]; return acc; },
        [0, 0, 0]
      );
      const newCentroid = [
        Math.round(avg[0] / clusters[i].length),
        Math.round(avg[1] / clusters[i].length),
        Math.round(avg[2] / clusters[i].length)
      ];
      if (newCentroid[0] !== centroids[i][0] ||
          newCentroid[1] !== centroids[i][1] ||
          newCentroid[2] !== centroids[i][2]) {
        changed = true;
      }
      centroids[i] = newCentroid;
    }
    if (!changed) break;
  }

  const results = centroids.map(c => ({
    hex: rgbToHex(c[0], c[1], c[2]),
    hsl: rgbToHsl(c[0], c[1], c[2])
  }));

  results.sort((a, b) => b.hsl.s - a.hsl.s || b.hsl.l - a.hsl.l);
  return results;
}

function extractColors(imagePath, k = 5) {
  return new Promise((resolve, reject) => {
    wx.getImageInfo({
      src: imagePath,
      success: (imgInfo) => {
        const canvas = wx.createOffscreenCanvas({ type: '2d', width: 100, height: 100 });
        const ctx = canvas.getContext('2d');
        const img = canvas.createImage();

        img.onload = () => {
          const scale = Math.min(100 / img.width, 100 / img.height);
          const dw = img.width * scale;
          const dh = img.height * scale;
          const dx = (100 - dw) / 2;
          const dy = (100 - dh) / 2;
          ctx.drawImage(img, dx, dy, dw, dh);

          const imageData = ctx.getImageData(0, 0, 100, 100);
          const pixels = [];
          for (let i = 0; i < imageData.data.length; i += 4) {
            pixels.push([imageData.data[i], imageData.data[i + 1], imageData.data[i + 2]]);
          }

          const colors = kmeans(pixels, k);
          resolve(colors);
        };

        img.onerror = () => reject(new Error('图片加载失败'));
        img.src = imagePath;
      },
      fail: (err) => reject(err)
    });
  });
}

module.exports = { extractColors, adjustColor };
```

- [ ] **Step 2: 验证 — 在微信开发者工具中测试**

在控制台调用验证：
```js
const { extractColors } = require('../../utils/color-extractor');
// 选择一张图片后调用 extractColors 检查返回颜色数组
```

- [ ] **Step 3: 提交**

```bash
cd color-image-miniapp && git add utils/color-extractor.js && git commit -m "feat: 添加主色调提取工具模块（K-means 聚类）"
```

---

### 任务 3：Canvas 渲染器工具模块

**文件：**
- 创建：`color-image-miniapp/utils/canvas-renderer.js`

- [ ] **Step 1: 编写 Canvas 渲染器**

```js
/**
 * Canvas 渲染器 — 负责根据参数在 Canvas 上绘制成品图
 * params = {
 *   canvas,           // Canvas 节点对象（2d 类型）
 *   imagePath,        // 用户上传图片路径
 *   imageTransform,   // { scale, offsetX, offsetY }
 *   colorHex,         // 上半纯色 HEX
 *   text,             // 文字内容
 *   textStyle,        // { font, size, color, alignment, template }
 *   splitRatio,       // 分割线位置 0.3-0.7
 *   outputRatio,      // { w, h } 输出比例
 *   canvasWidth,      // 画布实际宽度 px
 *   canvasHeight,     // 画布实际高度 px
 * }
 */

function render(params) {
  const {
    canvas, imagePath, imageTransform, colorHex,
    text, textStyle, splitRatio, outputRatio,
    canvasWidth, canvasHeight
  } = params;

  const ctx = canvas.getContext('2d');
  const splitY = Math.round(canvasHeight * splitRatio);

  // 1. 清空画布
  ctx.clearRect(0, 0, canvasWidth, canvasHeight);

  // 2. 绘制上半纯色区域
  ctx.fillStyle = colorHex;
  ctx.fillRect(0, 0, canvasWidth, splitY);

  // 3. 绘制分割线装饰
  ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.fillRect(0, splitY - 1, canvasWidth, 2);

  // 4. 绘制下半图片区域
  if (imagePath) {
    const img = canvas.createImage();
    img.onload = () => {
      const scale = imageTransform ? imageTransform.scale : 1;
      const ox = imageTransform ? imageTransform.offsetX : 0;
      const oy = imageTransform ? imageTransform.offsetY : 0;

      const imgAspect = img.width / img.height;
      const areaWidth = canvasWidth;
      const areaHeight = canvasHeight - splitY;

      let drawW, drawH;
      if (imgAspect > areaWidth / areaHeight) {
        drawH = areaHeight;
        drawW = areaHeight * imgAspect;
      } else {
        drawW = areaWidth;
        drawH = areaWidth / imgAspect;
      }

      drawW *= scale;
      drawH *= scale;

      const dx = (areaWidth - drawW) / 2 + ox;
      const dy = splitY + (areaHeight - drawH) / 2 + oy;

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, splitY, canvasWidth, areaHeight);
      ctx.clip();
      ctx.drawImage(img, dx, dy, drawW, drawH);
      ctx.restore();

      // 重绘分割线（确保在图片上方）
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.fillRect(0, splitY - 1, canvasWidth, 2);
    };
    img.onerror = () => {
      // 图片加载失败静默处理，纯色区域仍然可见
    };
    img.src = imagePath;
  }

  // 5. 绘制文字（仅在上半纯色区域）
  if (text && text.trim() !== '') {
    drawText(ctx, text, textStyle, canvasWidth, splitY);
  }
}

function drawText(ctx, text, textStyle, maxWidth, maxHeight) {
  const {
    font = 'sans-serif',
    size = 36,
    color = '#FFFFFF',
    alignment = 'center',  // 'center' | 'left' | 'right'
    template = 'center'    // 'top' | 'center' | 'bottom'
  } = textStyle || {};

  ctx.save();
  ctx.fillStyle = color;
  ctx.font = `${size}px "${font}"`;
  ctx.textAlign = alignment;
  ctx.textBaseline = 'middle';

  let x;
  switch (alignment) {
    case 'left': x = 24; break;
    case 'right': x = maxWidth - 24; break;
    default: x = maxWidth / 2;
  }

  let y;
  switch (template) {
    case 'top': y = size / 2 + 24; break;
    case 'bottom': y = maxHeight - size / 2 - 24; break;
    default: y = maxHeight / 2;
  }

  const lines = text.split('\n');
  const lineHeight = size * 1.5;
  const totalHeight = lines.length * lineHeight;
  const startY = y - totalHeight / 2 + lineHeight / 2;

  lines.forEach((line, i) => {
    const lineY = startY + i * lineHeight;
    if (lineY > 0 && lineY < maxHeight) {
      ctx.fillText(line, x, lineY);
    }
  });

  ctx.restore();
}

module.exports = { render };
```

- [ ] **Step 2: 验证 — 在开发者工具控制台确认模块可正常引入**

```js
const { render } = require('../../utils/canvas-renderer');
console.log(typeof render); // 应输出 "function"
```

- [ ] **Step 3: 提交**

```bash
cd color-image-miniapp && git add utils/canvas-renderer.js && git commit -m "feat: 添加 Canvas 渲染器模块"
```

---

### 任务 4：图片导出工具模块

**文件：**
- 创建：`color-image-miniapp/utils/image-exporter.js`

- [ ] **Step 1: 编写图片导出和保存逻辑**

```js
/**
 * 图片导出 — Canvas 导出 + 保存到相册
 */

function exportImage(canvas, width, height) {
  return new Promise((resolve, reject) => {
    wx.canvasToTempFilePath({
      canvas: canvas,
      destWidth: width,
      destHeight: height,
      fileType: 'jpg',
      quality: 0.95,
      success: (res) => resolve(res.tempFilePath),
      fail: (err) => reject(err)
    });
  });
}

function saveToPhotosAlbum(filePath) {
  return new Promise((resolve, reject) => {
    wx.saveImageToPhotosAlbum({
      filePath: filePath,
      success: () => resolve(),
      fail: (err) => {
        if (err.errMsg.includes('auth deny') || err.errMsg.includes('authorize')) {
          wx.showModal({
            title: '需要相册权限',
            content: '请在设置中允许小程序访问你的相册',
            confirmText: '去设置',
            success: (modalRes) => {
              if (modalRes.confirm) {
                wx.openSetting();
              }
            }
          });
        }
        reject(err);
      }
    });
  });
}

const RESOLUTIONS = [
  { label: '1080p (1920×1080)', w: 1920, h: 1080 },
  { label: '2K (2560×1440)', w: 2560, h: 1440 },
  { label: '超清 (3840×2160)', w: 3840, h: 2160 },
  { label: '朋友圈 (1080×1080)', w: 1080, h: 1080 },
  { label: '小红书 (1080×1440)', w: 1080, h: 1440 }
];

module.exports = { exportImage, saveToPhotosAlbum, RESOLUTIONS };
```

- [ ] **Step 2: 验证 — 确认模块引入无报错**

```js
const { RESOLUTIONS } = require('../../utils/image-exporter');
console.log(RESOLUTIONS); // 应输出分辨率数组
```

- [ ] **Step 3: 提交**

```bash
cd color-image-miniapp && git add utils/image-exporter.js && git commit -m "feat: 添加图片导出工具模块"
```

---

### 任务 5：配色方案选择组件

**文件：**
- 创建：`color-image-miniapp/components/color-picker/index.js`
- 创建：`color-image-miniapp/components/color-picker/index.json`
- 创建：`color-image-miniapp/components/color-picker/index.wxml`
- 创建：`color-image-miniapp/components/color-picker/index.wxss`

- [ ] **Step 1: 编写组件 JS 逻辑**

```js
Component({
  properties: {
    colorSchemes: {
      type: Array,
      value: [],
      observer: 'onSchemesChange'
    },
    selectedIndex: {
      type: Number,
      value: 0
    },
    brightness: { type: Number, value: 0 },
    saturation: { type: Number, value: 0 }
  },

  data: {
    expanded: false
  },

  methods: {
    onSchemesChange(newVal) {
      if (newVal.length > 0 && this.data.selectedIndex >= newVal.length) {
        this.setData({ selectedIndex: 0 });
        this.triggerEvent('select', { index: 0, color: newVal[0] });
      }
    },

    onSelectColor(e) {
      const index = e.currentTarget.dataset.index;
      this.setData({ selectedIndex: index });
      this.triggerEvent('select', { index, color: this.properties.colorSchemes[index] });
    },

    onBrightnessChange(e) {
      this.triggerEvent('adjust', {
        brightness: e.detail.value,
        saturation: this.properties.saturation
      });
    },

    onSaturationChange(e) {
      this.triggerEvent('adjust', {
        brightness: this.properties.brightness,
        saturation: e.detail.value
      });
    },

    onToggleExpand() {
      this.setData({ expanded: !this.data.expanded });
    }
  }
});
```

- [ ] **Step 2: 编写组件 JSON 配置**

```json
{
  "component": true,
  "usingComponents": {}
}
```

- [ ] **Step 3: 编写组件 WXML 模板**

```xml
<view class="color-picker">
  <view class="section-header" bindtap="onToggleExpand">
    <text class="section-title">配色方案</text>
    <text class="arrow">{{expanded ? '▾' : '▸'}}</text>
  </view>

  <view class="color-dots" wx:if="{{expanded}}">
    <view
      wx:for="{{colorSchemes}}"
      wx:key="index"
      class="color-dot {{selectedIndex === index ? 'selected' : ''}}"
      style="background-color: {{item.hex}}"
      data-index="{{index}}"
      bindtap="onSelectColor"
    >
      <view wx:if="{{selectedIndex === index}}" class="check-mark">✓</view>
    </view>
  </view>

  <view class="sliders" wx:if="{{expanded}}">
    <view class="slider-group">
      <text class="slider-label">亮度</text>
      <slider
        min="-20" max="20" value="{{brightness}}" step="1"
        activeColor="#F2A7B3" backgroundColor="#E8E8E8"
        block-size="20" bindchange="onBrightnessChange"
      />
    </view>
    <view class="slider-group">
      <text class="slider-label">饱和度</text>
      <slider
        min="-20" max="20" value="{{saturation}}" step="1"
        activeColor="#C9B8D4" backgroundColor="#E8E8E8"
        block-size="20" bindchange="onSaturationChange"
      />
    </view>
  </view>
</view>
```

- [ ] **Step 4: 编写组件 WXSS 样式**

```css
.color-picker {
  padding: 24rpx;
  background: var(--bg-card);
  border-radius: var(--radius-lg);
  margin: 16rpx 24rpx;
  box-shadow: var(--shadow-card);
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.section-title {
  font-size: 28rpx;
  font-weight: 500;
  color: var(--text-primary);
}

.arrow {
  font-size: 24rpx;
  color: var(--text-secondary);
}

.color-dots {
  display: flex;
  gap: 24rpx;
  margin-top: 20rpx;
  justify-content: center;
}

.color-dot {
  width: 64rpx;
  height: 64rpx;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.2s ease;
  border: 4rpx solid transparent;
}

.color-dot.selected {
  transform: scale(1.15);
  border-color: var(--text-primary);
}

.check-mark {
  color: #fff;
  font-size: 28rpx;
  text-shadow: 0 1rpx 2rpx rgba(0,0,0,0.3);
}

.sliders {
  margin-top: 24rpx;
}

.slider-group {
  display: flex;
  align-items: center;
  gap: 16rpx;
  margin-top: 16rpx;
}

.slider-label {
  font-size: 24rpx;
  color: var(--text-secondary);
  width: 80rpx;
  flex-shrink: 0;
}

.slider-group slider {
  flex: 1;
}
```

- [ ] **Step 5: 提交**

```bash
cd color-image-miniapp && git add components/color-picker/ && git commit -m "feat: 添加配色方案选择组件"
```

---

### 任务 6：文字编辑组件

**文件：**
- 创建：`color-image-miniapp/components/text-editor/index.js`
- 创建：`color-image-miniapp/components/text-editor/index.json`
- 创建：`color-image-miniapp/components/text-editor/index.wxml`
- 创建：`color-image-miniapp/components/text-editor/index.wxss`

- [ ] **Step 1: 编写组件 JS 逻辑**

```js
Component({
  properties: {
    text: { type: String, value: '' },
    fontSize: { type: Number, value: 36 },
    fontColor: { type: String, value: '#FFFFFF' },
    fontFamily: { type: String, value: 'sans-serif' },
    alignment: { type: String, value: 'center' },
    template: { type: String, value: 'center' }
  },

  data: {
    expanded: false,
    fonts: [
      { label: '黑体', value: 'sans-serif' },
      { label: '宋体', value: 'serif' },
      { label: '楷体', value: 'KaiTi, cursive' },
      { label: '系统默认', value: 'system-ui' }
    ],
    templates: [
      { label: '居中', value: 'center' },
      { label: '居上', value: 'top' },
      { label: '居下', value: 'bottom' }
    ],
    colorPalette: ['#FFFFFF', '#333333', '#F2A7B3', '#C9B8D4', '#A8D5BA', '#F5C1A1', '#8ECAE6', '#FFD166']
  },

  methods: {
    onTextInput(e) {
      this.triggerEvent('update', { text: e.detail.value });
    },

    onFontChange(e) {
      const font = this.data.fonts[e.detail.value];
      this.triggerEvent('fontChange', { fontFamily: font.value });
    },

    onFontSizeChange(e) {
      this.triggerEvent('fontSizeChange', { fontSize: e.detail.value });
    },

    onColorSelect(e) {
      this.triggerEvent('colorChange', { fontColor: e.currentTarget.dataset.color });
    },

    onTemplateSelect(e) {
      this.triggerEvent('templateChange', { template: e.currentTarget.dataset.template });
    },

    onAlignmentChange(e) {
      this.triggerEvent('alignmentChange', { alignment: e.currentTarget.dataset.alignment });
    },

    onToggleExpand() {
      this.setData({ expanded: !this.data.expanded });
    }
  }
});
```

- [ ] **Step 2: 编写组件 JSON**

```json
{
  "component": true,
  "usingComponents": {}
}
```

- [ ] **Step 3: 编写组件 WXML 模板**

```xml
<view class="text-editor">
  <view class="section-header" bindtap="onToggleExpand">
    <text class="section-title">文字编辑</text>
    <text class="arrow">{{expanded ? '▾' : '▸'}}</text>
  </view>

  <view wx:if="{{expanded}}" class="editor-body">
    <textarea
      class="text-input"
      value="{{text}}"
      placeholder="输入文字..."
      maxlength="100"
      auto-height
      bindinput="onTextInput"
    />

    <view class="font-selector">
      <text class="option-label">字体</text>
      <picker mode="selector" range="{{fonts}}" range-key="label" bindchange="onFontChange">
        <view class="picker-value">{{fonts[0].label}}</view>
      </picker>
    </view>

    <view class="font-size-row">
      <text class="option-label">字号 {{fontSize}}px</text>
      <slider
        min="16" max="72" value="{{fontSize}}" step="2"
        activeColor="#F2A7B3" backgroundColor="#E8E8E8"
        block-size="20" bindchange="onFontSizeChange"
      />
    </view>

    <view class="template-row">
      <text class="option-label">位置</text>
      <view class="template-btns">
        <view
          wx:for="{{templates}}" wx:key="value"
          class="template-btn {{template === item.value ? 'active' : ''}}"
          data-template="{{item.value}}"
          bindtap="onTemplateSelect"
        >{{item.label}}</view>
      </view>
    </view>

    <view class="option-row">
      <text class="option-label">对齐</text>
      <view class="align-btns">
        <view class="align-btn {{alignment === 'left' ? 'active' : ''}}" data-alignment="left" bindtap="onAlignmentChange">左</view>
        <view class="align-btn {{alignment === 'center' ? 'active' : ''}}" data-alignment="center" bindtap="onAlignmentChange">中</view>
        <view class="align-btn {{alignment === 'right' ? 'active' : ''}}" data-alignment="right" bindtap="onAlignmentChange">右</view>
      </view>
    </view>

    <view class="color-palette">
      <text class="option-label">文字颜色</text>
      <view class="color-row">
        <view
          wx:for="{{colorPalette}}" wx:key="*this"
          class="font-color-dot {{fontColor === item ? 'selected' : ''}}"
          style="background-color: {{item}}"
          data-color="{{item}}"
          bindtap="onColorSelect"
        />
      </view>
    </view>
  </view>
</view>
```

- [ ] **Step 4: 编写组件 WXSS 样式**

```css
.text-editor {
  padding: 24rpx;
  background: var(--bg-card);
  border-radius: var(--radius-lg);
  margin: 16rpx 24rpx;
  box-shadow: var(--shadow-card);
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.section-title {
  font-size: 28rpx;
  font-weight: 500;
}

.arrow { font-size: 24rpx; color: var(--text-secondary); }

.editor-body { margin-top: 20rpx; }

.text-input {
  width: 100%;
  min-height: 80rpx;
  padding: 16rpx;
  background: var(--bg-primary);
  border-radius: 12rpx;
  font-size: 28rpx;
  box-sizing: border-box;
}

.option-label {
  font-size: 24rpx;
  color: var(--text-secondary);
  margin-right: 16rpx;
  flex-shrink: 0;
}

.font-selector, .font-size-row, .template-row, .option-row, .color-palette {
  margin-top: 20rpx;
  display: flex;
  align-items: center;
}

.font-size-row, .template-row, .option-row, .color-palette {
  flex-wrap: wrap;
}

.font-size-row slider { flex: 1; }

.picker-value {
  font-size: 26rpx;
  color: var(--accent-pink);
  padding: 8rpx 20rpx;
  background: var(--bg-primary);
  border-radius: 24rpx;
}

.template-btns, .align-btns {
  display: flex;
  gap: 12rpx;
}

.template-btn, .align-btn {
  padding: 8rpx 24rpx;
  font-size: 24rpx;
  border-radius: 24rpx;
  background: var(--bg-primary);
  color: var(--text-secondary);
  transition: all 0.2s ease;
}

.template-btn.active, .align-btn.active {
  background: var(--accent-pink);
  color: #fff;
}

.color-row {
  display: flex;
  gap: 16rpx;
  flex-wrap: wrap;
  margin-top: 12rpx;
}

.font-color-dot {
  width: 44rpx;
  height: 44rpx;
  border-radius: 50%;
  border: 3rpx solid transparent;
  transition: transform 0.2s ease;
}

.font-color-dot.selected {
  transform: scale(1.2);
  border-color: var(--text-primary);
}
```

- [ ] **Step 5: 提交**

```bash
cd color-image-miniapp && git add components/text-editor/ && git commit -m "feat: 添加文字编辑组件"
```

---

### 任务 7：比例选择和导出组件

**文件：**
- 创建：`color-image-miniapp/components/ratio-selector/index.js`
- 创建：`color-image-miniapp/components/ratio-selector/index.json`
- 创建：`color-image-miniapp/components/ratio-selector/index.wxml`
- 创建：`color-image-miniapp/components/ratio-selector/index.wxss`
- 创建：`color-image-miniapp/components/export-panel/index.js`
- 创建：`color-image-miniapp/components/export-panel/index.json`
- 创建：`color-image-miniapp/components/export-panel/index.wxml`
- 创建：`color-image-miniapp/components/export-panel/index.wxss`

- [ ] **Step 1: 编写比例选择组件 JS**

```js
Component({
  properties: {
    selectedRatio: { type: Object, value: { w: 16, h: 9 } }
  },

  data: {
    expanded: false,
    ratios: [
      { label: '16:9 (默认)', w: 16, h: 9 },
      { label: '1:1', w: 1, h: 1 },
      { label: '4:3', w: 4, h: 3 },
      { label: '3:4', w: 3, h: 4 },
      { label: '9:16', w: 9, h: 16 },
      { label: '自定义', w: 0, h: 0 }
    ],
    showCustom: false,
    customW: '',
    customH: ''
  },

  methods: {
    onToggleExpand() {
      this.setData({ expanded: !this.data.expanded });
    },

    onSelectRatio(e) {
      const index = e.currentTarget.dataset.index;
      const ratio = this.data.ratios[index];

      if (ratio.w === 0) {
        this.setData({ showCustom: true });
        return;
      }

      this.setData({ showCustom: false });
      this.triggerEvent('change', { ratio: { w: ratio.w, h: ratio.h } });
    },

    onCustomWInput(e) { this.setData({ customW: e.detail.value }); },
    onCustomHInput(e) { this.setData({ customH: e.detail.value }); },

    onConfirmCustom() {
      const w = parseInt(this.data.customW) || 16;
      const h = parseInt(this.data.customH) || 9;
      this.setData({ showCustom: false });
      this.triggerEvent('change', { ratio: { w, h } });
    }
  }
});
```

- [ ] **Step 2: 编写比例选择组件 JSON**

```json
{ "component": true, "usingComponents": {} }
```

- [ ] **Step 3: 编写比例选择组件 WXML 模板**

```xml
<view class="ratio-selector">
  <view class="section-header" bindtap="onToggleExpand">
    <text class="section-title">图片比例</text>
    <text class="arrow">{{expanded ? '▾' : '▸'}}</text>
  </view>

  <view wx:if="{{expanded}}" class="ratio-grid">
    <view
      wx:for="{{ratios}}" wx:key="index"
      class="ratio-item {{selectedRatio.w === item.w && selectedRatio.h === item.h ? 'active' : ''}}"
      data-index="{{index}}"
      bindtap="onSelectRatio"
    >{{item.label}}</view>
  </view>

  <view wx:if="{{showCustom}}" class="custom-ratio">
    <input class="custom-input" type="number" placeholder="宽" value="{{customW}}" bindinput="onCustomWInput"/>
    <text class="ratio-sep">:</text>
    <input class="custom-input" type="number" placeholder="高" value="{{customH}}" bindinput="onCustomHInput"/>
    <view class="confirm-btn" bindtap="onConfirmCustom">确定</view>
  </view>
</view>
```

- [ ] **Step 4: 编写比例选择组件 WXSS**

```css
.ratio-selector {
  padding: 24rpx;
  background: var(--bg-card);
  border-radius: var(--radius-lg);
  margin: 16rpx 24rpx;
  box-shadow: var(--shadow-card);
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.section-title { font-size: 28rpx; font-weight: 500; }
.arrow { font-size: 24rpx; color: var(--text-secondary); }

.ratio-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
  margin-top: 20rpx;
}

.ratio-item {
  padding: 12rpx 28rpx;
  font-size: 24rpx;
  background: var(--bg-primary);
  border-radius: 24rpx;
  color: var(--text-secondary);
  transition: all 0.2s ease;
}

.ratio-item.active {
  background: var(--accent-lavender);
  color: #fff;
}

.custom-ratio {
  display: flex;
  align-items: center;
  gap: 12rpx;
  margin-top: 16rpx;
}

.custom-input {
  width: 120rpx;
  padding: 12rpx 16rpx;
  background: var(--bg-primary);
  border-radius: 12rpx;
  font-size: 26rpx;
  text-align: center;
}

.ratio-sep { font-size: 28rpx; color: var(--text-secondary); }

.confirm-btn {
  padding: 12rpx 32rpx;
  font-size: 24rpx;
  background: var(--accent-mint);
  color: #fff;
  border-radius: 24rpx;
}
```

- [ ] **Step 5: 编写导出组件 JS**

```js
const { exportImage, saveToPhotosAlbum, RESOLUTIONS } = require('../../utils/image-exporter');

Component({
  properties: {
    canvas: { type: Object, value: null },
    outputRatio: { type: Object, value: { w: 16, h: 9 } }
  },

  data: {
    expanded: false,
    resolutions: RESOLUTIONS,
    selectedResIndex: 0,
    exporting: false
  },

  methods: {
    onToggleExpand() {
      this.setData({ expanded: !this.data.expanded });
    },

    onSelectResolution(e) {
      this.setData({ selectedResIndex: e.detail.value });
    },

    async onExport() {
      if (this.data.exporting) return;
      this.setData({ exporting: true });

      try {
        const res = this.data.resolutions[this.data.selectedResIndex];
        const ratio = this.properties.outputRatio;
        let width = res.w;
        let height = res.h;

        if (ratio.w !== 16 || ratio.h !== 9) {
          height = Math.round(width * (ratio.h / ratio.w));
        }

        wx.showLoading({ title: '生成中...' });
        const filePath = await exportImage(this.properties.canvas, width, height);
        wx.hideLoading();

        await saveToPhotosAlbum(filePath);
        wx.showToast({ title: '已保存到相册', icon: 'success' });
      } catch (err) {
        wx.hideLoading();
        if (!err.errMsg || !err.errMsg.includes('auth deny')) {
          wx.showToast({ title: '保存失败，请重试', icon: 'none' });
        }
      } finally {
        this.setData({ exporting: false });
      }
    }
  }
});
```

- [ ] **Step 6: 编写导出组件 JSON、WXML、WXSS**

`index.json`:
```json
{ "component": true, "usingComponents": {} }
```

`index.wxml`:
```xml
<view class="export-panel">
  <view class="section-header" bindtap="onToggleExpand">
    <text class="section-title">导出设置</text>
    <text class="arrow">{{expanded ? '▾' : '▸'}}</text>
  </view>

  <view wx:if="{{expanded}}" class="export-body">
    <view class="res-selector">
      <text class="option-label">分辨率</text>
      <picker mode="selector" range="{{resolutions}}" range-key="label" value="{{selectedResIndex}}" bindchange="onSelectResolution">
        <view class="picker-value">{{resolutions[selectedResIndex].label}}</view>
      </picker>
    </view>

    <view class="export-btn {{exporting ? 'disabled' : ''}}" bindtap="onExport">
      <text>{{exporting ? '生成中...' : '保存到相册'}}</text>
    </view>
  </view>
</view>
```

`index.wxss`:
```css
.export-panel {
  padding: 24rpx;
  background: var(--bg-card);
  border-radius: var(--radius-lg);
  margin: 16rpx 24rpx;
  box-shadow: var(--shadow-card);
}

.section-header { display: flex; justify-content: space-between; align-items: center; }
.section-title { font-size: 28rpx; font-weight: 500; }
.arrow { font-size: 24rpx; color: var(--text-secondary); }

.export-body { margin-top: 20rpx; }

.res-selector {
  display: flex;
  align-items: center;
  margin-bottom: 24rpx;
}

.option-label {
  font-size: 24rpx;
  color: var(--text-secondary);
  margin-right: 16rpx;
}

.picker-value {
  font-size: 26rpx;
  color: var(--accent-pink);
  padding: 8rpx 20rpx;
  background: var(--bg-primary);
  border-radius: 24rpx;
}

.export-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24rpx;
  background: linear-gradient(135deg, #F2A7B3, #C9B8D4);
  border-radius: var(--radius-btn);
  color: #fff;
  font-size: 30rpx;
  font-weight: 500;
  box-shadow: 0 8rpx 24rpx rgba(242, 167, 179, 0.3);
}

.export-btn.disabled { opacity: 0.6; }
```

- [ ] **Step 7: 提交**

```bash
cd color-image-miniapp && git add components/ratio-selector/ components/export-panel/ && git commit -m "feat: 添加比例选择和导出组件"
```

---

### 任务 8：主编辑页面

**文件：**
- 创建：`color-image-miniapp/pages/editor/index.js`
- 创建：`color-image-miniapp/pages/editor/index.json`
- 创建：`color-image-miniapp/pages/editor/index.wxml`
- 创建：`color-image-miniapp/pages/editor/index.wxss`

- [ ] **Step 1: 创建页面 JSON 配置，注册所有组件**

```json
{
  "usingComponents": {
    "color-picker": "../../components/color-picker/index",
    "text-editor": "../../components/text-editor/index",
    "ratio-selector": "../../components/ratio-selector/index",
    "export-panel": "../../components/export-panel/index"
  },
  "navigationBarTitleText": "色彩图片",
  "disableScroll": false
}
```

- [ ] **Step 2: 编写页面 JS 核心逻辑**

```js
const { extractColors, adjustColor } = require('../../utils/color-extractor');
const { render } = require('../../utils/canvas-renderer');

Page({
  data: {
    // 图片
    imagePath: '',
    imageTransform: { scale: 1, offsetX: 0, offsetY: 0 },

    // 配色
    colorSchemes: [],
    selectedColorIndex: 0,
    selectedColor: { hex: '#D4A5B9', hsl: { h: 330, s: 30, l: 75 } },
    brightness: 0,
    saturation: 0,

    // 文字
    text: '',
    textStyle: {
      font: 'sans-serif',
      size: 36,
      color: '#FFFFFF',
      alignment: 'center',
      template: 'center'
    },

    // 布局
    splitRatio: 0.5,
    outputRatio: { w: 16, h: 9 },

    // Canvas
    canvasWidth: 375,
    canvasHeight: 211,
    canvasReady: false,

    // 手势
    isDraggingSplit: false,
    isTransformingImage: false
  },

  onReady() {
    this.initCanvas();
  },

  initCanvas() {
    const query = wx.createSelectorQuery();
    query.select('#mainCanvas')
      .fields({ node: true, size: true })
      .exec((res) => {
        if (!res[0]) {
          wx.showModal({
            title: '提示',
            content: '当前微信版本过低，请升级后使用',
            showCancel: false
          });
          return;
        }

        const canvas = res[0].node;
        const width = res[0].width;
        const height = res[0].height;
        const dpr = getApp().globalData.pixelRatio;

        canvas.width = width * dpr;
        canvas.height = height * dpr;
        const ctx = canvas.getContext('2d');
        ctx.scale(dpr, dpr);

        this.canvas = canvas;
        this.setData({
          canvasWidth: width,
          canvasHeight: height,
          canvasReady: true
        }, () => {
          this.refreshCanvas();
        });
      });
  },

  refreshCanvas() {
    if (!this.canvas || !this.data.canvasReady) return;

    const currentColor = adjustColor(
      this.data.selectedColor.hsl,
      this.data.brightness,
      this.data.saturation
    );

    render({
      canvas: this.canvas,
      imagePath: this.data.imagePath,
      imageTransform: this.data.imageTransform,
      colorHex: currentColor.hex,
      text: this.data.text,
      textStyle: this.data.textStyle,
      splitRatio: this.data.splitRatio,
      outputRatio: this.data.outputRatio,
      canvasWidth: this.data.canvasWidth,
      canvasHeight: this.data.canvasHeight
    });
  },

  // ===== 图片上传 =====
  async onChooseImage() {
    try {
      const res = await wx.chooseMedia({
        count: 1,
        mediaType: ['image'],
        sourceType: ['album', 'camera'],
        sizeType: ['compressed']
      });

      const tempFilePath = res.tempFiles[0].tempFilePath;

      this.setData({
        imagePath: tempFilePath,
        imageTransform: { scale: 1, offsetX: 0, offsetY: 0 }
      });

      wx.showLoading({ title: '分析颜色中...' });

      const colors = await extractColors(tempFilePath, 5);
      const schemes = colors.map(c => ({ hex: c.hex, hsl: c.hsl }));

      this.setData({
        colorSchemes: schemes,
        selectedColorIndex: 0,
        selectedColor: schemes[0],
        brightness: 0,
        saturation: 0
      }, () => {
        wx.hideLoading();
        this.refreshCanvas();
      });
    } catch (err) {
      wx.hideLoading();
      if (err.errMsg && err.errMsg.includes('cancel')) return;
      wx.showToast({ title: '图片加载失败，请重试', icon: 'none' });
    }
  },

  // ===== 配色事件 =====
  onColorSelect(e) {
    const { index, color } = e.detail;
    this.setData({
      selectedColorIndex: index,
      selectedColor: { hex: color.hex, hsl: color.hsl }
    }, () => this.refreshCanvas());
  },

  onColorAdjust(e) {
    this.setData({
      brightness: e.detail.brightness,
      saturation: e.detail.saturation
    }, () => this.refreshCanvas());
  },

  // ===== 文字事件 =====
  onTextUpdate(e) {
    this.setData({ text: e.detail.text }, () => this.refreshCanvas());
  },

  onFontChange(e) {
    this.setData({ 'textStyle.font': e.detail.fontFamily }, () => this.refreshCanvas());
  },

  onFontSizeChange(e) {
    this.setData({ 'textStyle.size': e.detail.fontSize }, () => this.refreshCanvas());
  },

  onTextColorChange(e) {
    this.setData({ 'textStyle.color': e.detail.fontColor }, () => this.refreshCanvas());
  },

  onTemplateChange(e) {
    this.setData({ 'textStyle.template': e.detail.template }, () => this.refreshCanvas());
  },

  onAlignmentChange(e) {
    this.setData({ 'textStyle.alignment': e.detail.alignment }, () => this.refreshCanvas());
  },

  // ===== 比例事件 =====
  onRatioChange(e) {
    this.setData({ outputRatio: e.detail.ratio }, () => this.refreshCanvas());
  },

  // ===== 分割线拖动 =====
  onSplitTouchStart(e) {
    this.setData({ isDraggingSplit: true });
  },

  onSplitTouchMove(e) {
    if (!this.data.isDraggingSplit) return;
    const touch = e.touches[0];
    const query = wx.createSelectorQuery();
    query.select('.canvas-wrapper').boundingClientRect((rect) => {
      if (!rect) return;
      const relativeY = touch.clientY - rect.top;
      const ratio = Math.max(0.2, Math.min(0.8, relativeY / rect.height));
      this.setData({ splitRatio: Math.round(ratio * 100) / 100 }, () => this.refreshCanvas());
    }).exec();
  },

  onSplitTouchEnd() {
    this.setData({ isDraggingSplit: false });
  },

  // ===== 图片手势（下半区域） =====
  onImageTouchStart(e) {
    if (e.touches.length === 2) {
      this.setData({ isTransformingImage: true });
    }
  },

  onImageTouchMove(e) {
    if (!this.data.isTransformingImage) return;

    if (e.touches.length === 2) {
      const t0 = e.touches[0], t1 = e.touches[1];
      const currentDist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);

      if (this._lastPinchDist) {
        const scaleDelta = currentDist / this._lastPinchDist;
        const newScale = Math.max(0.5, Math.min(3, this.data.imageTransform.scale * scaleDelta));
        this.setData({ 'imageTransform.scale': Math.round(newScale * 100) / 100 }, () => this.refreshCanvas());
      }
      this._lastPinchDist = currentDist;
    } else if (e.touches.length === 1 && this._lastTouch) {
      const dx = e.touches[0].clientX - this._lastTouch.clientX;
      const dy = e.touches[0].clientY - this._lastTouch.clientY;
      this.setData({
        'imageTransform.offsetX': this.data.imageTransform.offsetX + dx,
        'imageTransform.offsetY': this.data.imageTransform.offsetY + dy
      }, () => this.refreshCanvas());
      this._lastTouch = e.touches[0];
    }
  },

  onImageTouchEnd() {
    this.setData({ isTransformingImage: false });
    this._lastPinchDist = null;
    this._lastTouch = null;
  }
});
```

- [ ] **Step 3: 编写页面 WXML 模板**

```xml
<view class="editor-page">
  <!-- Canvas 预览区 -->
  <view class="canvas-wrapper">
    <canvas
      id="mainCanvas"
      type="2d"
      class="preview-canvas"
      style="width: 100%; height: {{canvasHeight}}px;"
    />

    <!-- 上半区域点击 → 选择图片（初始状态） -->
    <view
      wx:if="{{!imagePath}}"
      class="upload-overlay"
      bindtap="onChooseImage"
    >
      <view class="upload-icon">+</view>
      <text class="upload-text">上传图片</text>
      <text class="upload-hint">支持静态图和 Live Photo</text>
    </view>

    <!-- 分割线拖动条 -->
    <view
      wx:if="{{imagePath}}"
      class="split-handle"
      style="top: {{splitRatio * 100}}%"
      bindtouchstart="onSplitTouchStart"
      bindtouchmove="onSplitTouchMove"
      bindtouchend="onSplitTouchEnd"
    >
      <view class="split-line"></view>
      <view class="split-knob"></view>
    </view>

    <!-- 下半区域图片手势操作 -->
    <view
      wx:if="{{imagePath}}"
      class="image-gesture-zone"
      style="top: {{splitRatio * 100}}%; height: {{(1 - splitRatio) * 100}}%"
      bindtouchstart="onImageTouchStart"
      bindtouchmove="onImageTouchMove"
      bindtouchend="onImageTouchEnd"
    />

    <!-- 重新选图按钮 -->
    <view wx:if="{{imagePath}}" class="rechoose-btn" bindtap="onChooseImage">
      <text>换图</text>
    </view>
  </view>

  <!-- 底部操作面板（可滚动） -->
  <scroll-view
    class="control-panel"
    scroll-y
    enhanced
    show-scrollbar="{{false}}"
  >
    <color-picker
      colorSchemes="{{colorSchemes}}"
      selectedIndex="{{selectedColorIndex}}"
      brightness="{{brightness}}"
      saturation="{{saturation}}"
      bind:select="onColorSelect"
      bind:adjust="onColorAdjust"
    />

    <text-editor
      text="{{text}}"
      fontSize="{{textStyle.size}}"
      fontColor="{{textStyle.color}}"
      fontFamily="{{textStyle.font}}"
      alignment="{{textStyle.alignment}}"
      template="{{textStyle.template}}"
      bind:update="onTextUpdate"
      bind:fontChange="onFontChange"
      bind:fontSizeChange="onFontSizeChange"
      bind:colorChange="onTextColorChange"
      bind:templateChange="onTemplateChange"
      bind:alignmentChange="onAlignmentChange"
    />

    <ratio-selector
      selectedRatio="{{outputRatio}}"
      bind:change="onRatioChange"
    />

    <export-panel
      canvas="{{canvas}}"
      outputRatio="{{outputRatio}}"
    />

    <!-- 底部安全区 -->
    <view class="bottom-safe" />
  </scroll-view>
</view>
```

- [ ] **Step 4: 编写页面 WXSS 样式**

```css
.editor-page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: var(--bg-primary);
}

/* Canvas 预览区 */
.canvas-wrapper {
  position: relative;
  width: 100%;
  background: #fff;
  flex-shrink: 0;
}

.preview-canvas {
  display: block;
  width: 100%;
}

/* 上传覆盖层 */
.upload-overlay {
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: rgba(249, 248, 246, 0.9);
  backdrop-filter: blur(10px);
}

.upload-icon {
  width: 120rpx;
  height: 120rpx;
  border-radius: 50%;
  border: 4rpx dashed #ccc;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 56rpx;
  color: #ccc;
  margin-bottom: 24rpx;
}

.upload-text {
  font-size: 32rpx;
  color: var(--text-primary);
  margin-bottom: 8rpx;
}

.upload-hint {
  font-size: 24rpx;
  color: var(--text-secondary);
}

/* 分割线 */
.split-handle {
  position: absolute;
  left: 0; right: 0;
  height: 40rpx;
  transform: translateY(-50%);
  z-index: 10;
  display: flex;
  align-items: center;
  justify-content: center;
}

.split-line {
  position: absolute;
  left: 0; right: 0;
  height: 2rpx;
  background: rgba(255, 255, 255, 0.7);
}

.split-knob {
  width: 48rpx;
  height: 12rpx;
  border-radius: 6rpx;
  background: rgba(255, 255, 255, 0.9);
  box-shadow: 0 2rpx 8rpx rgba(0,0,0,0.15);
  z-index: 1;
}

/* 图片手势区 */
.image-gesture-zone {
  position: absolute;
  left: 0; right: 0;
  z-index: 5;
}

/* 重新选图按钮 */
.rechoose-btn {
  position: absolute;
  top: 16rpx;
  right: 16rpx;
  padding: 8rpx 20rpx;
  background: rgba(0, 0, 0, 0.4);
  border-radius: 24rpx;
  color: #fff;
  font-size: 22rpx;
  z-index: 15;
}

/* 底部操作面板 */
.control-panel {
  flex: 1;
  padding-top: 16rpx;
  padding-bottom: constant(safe-area-inset-bottom);
  padding-bottom: env(safe-area-inset-bottom);
}

.bottom-safe {
  height: 32rpx;
}
```

- [ ] **Step 5: 更新 app.json 配置（已在任务 1 完成，确认 pages/editor/index 在 pages 数组中）**

- [ ] **Step 6: 验证 — 在微信开发者工具中预览**

确认以下流程正常工作：
1. 打开页面，显示上传覆盖层
2. 点击上传，选择图片
3. 显示 Canvas 预览 + 配色方案
4. 拖动分割线
5. 编辑文字
6. 切换比例
7. 点击保存到相册

- [ ] **Step 7: 提交**

```bash
cd color-image-miniapp && git add pages/editor/ && git commit -m "feat: 添加主编辑页面（Canvas 预览 + 操作面板 + 手势交互）"
```

---

### 任务 9：整体联调与打磨

**文件：**
- 修改：`color-image-miniapp/pages/editor/index.js` — 修复联调中发现的问题
- 修改：根据需要调整其他文件

- [ ] **Step 1: 修复 Canvas 尺寸自适应**

在 editor/index.js 中添加 onResize 处理：

```js
onReady() {
  this.initCanvas();
  // 监听屏幕旋转
  wx.onWindowResize((res) => {
    this.initCanvas();
  });
},
```

- [ ] **Step 2: 修复分割线拖动和图片手势的触摸冲突**

将分割线拖动改为仅在分割线把手区域触发，图片手势仅在下半区域触发。已在 WXML 中通过独立的触摸区域处理。

- [ ] **Step 3: 验证 Live Photo 选择**

确认 `wx.chooseMedia` 在选择 Live Photo 时正常返回封面帧 tempFilePath。

- [ ] **Step 4: 验证不同比例下的渲染**

切换 1:1、4:3、9:16 比例，确认 Canvas 尺寸和渲染结果正确。

- [ ] **Step 5: 验证下载流程完整路径**

选择图片 → 调色 → 添加文字 → 选比例 → 导出，确认最终图片保存到相册且内容正确。

- [ ] **Step 6: 提交**

```bash
cd color-image-miniapp && git add -A && git commit -m "fix: 联调修复与打磨"
```

---

## 实施顺序

```
任务 1 (骨架) → 任务 2 (颜色提取) → 任务 3 (渲染器) → 任务 4 (导出)
                                                                    ↓
任务 8 (主页面) ← 任务 7 (比例+导出组件) ← 任务 6 (文字组件) ← 任务 5 (配色组件)
       ↓
任务 9 (联调打磨)
```

任务 2、3、4 可以并行开发（无依赖关系），任务 5、6、7 可以并行开发。
