# 色彩图片小程序 — 设计文档

## 概述

一款微信小程序，用户上传图片后自动提取主色调，将纯色块与用户图片上下拼接生成成品图。目标用户为 20-35 岁女性，UI 风格参考小红书 / 轻颜（清新少女感）。

## 功能范围

### 核心功能
- **图片上传**：支持静态图，Live Photo 自动取封面帧转为静态图
- **主色调提取**：Canvas 像素采样 + K-means 聚类（k=5），返回 Top 5 主色
- **配色方案**：展示 Top 3-5 主色供选择，选中后可微调明暗 / 饱和度
- **图片拼接**：Canvas 渲染，上半纯色 + 下半用户图片，默认 16:9 输出
- **分割线拖动**：默认 50:50，用户可拖动分割线调整上下比例
- **文字编辑**：多行文字，仅加在上半纯色区域，支持预设排版模板（居上/居中/居下 + 左/中/右对齐）、字体选择（系统字体）、颜色选择
- **比例选择**：1:1 / 4:3 / 3:4 / 9:16 / 自定义
- **分辨率选择**：固定几档（1080p、2K 等），下拉菜单选择
- **图片下载**：导出到相册

### 图片适配
- 用户上传图片在下半区域等比缩放，支持手势缩放和拖动选择可见范围
- 最终成品图按所选比例输出，画布外区域裁剪

## 技术栈

| 层 | 选型 |
|---|---|
| 框架 | 原生微信小程序（WXML + WXSS + JS） |
| 图片处理 | Canvas 2D API（新版） |
| 主色调提取 | 前端 Canvas 像素采样 + K-means 聚类 |
| 状态管理 | Page data 对象，单一数据源 |
| 后端 | 无（纯前端应用） |
| 云服务 | 无（不依赖微信云开发） |

## 项目结构

```
color-image-miniapp/
├── app.js                    # 入口
├── app.json                  # 全局配置
├── app.wxss                  # 全局样式
├── pages/
│   └── editor/
│       ├── index.js          # 主编辑页逻辑
│       ├── index.json        # 页面配置
│       ├── index.wxml        # 页面模板
│       └── index.wxss        # 页面样式
├── components/
│   ├── color-picker/         # 配色方案选择组件
│   ├── text-editor/          # 文字编辑组件
│   ├── ratio-selector/       # 比例选择组件
│   └── export-panel/         # 导出组件
├── utils/
│   ├── color-extractor.js    # 主色调提取
│   ├── canvas-renderer.js    # Canvas 渲染器
│   └── image-exporter.js     # 图片导出
└── assets/
    └── (无字体文件，使用系统字体)
```

## 核心数据流

```
用户操作 → Page.setData → Canvas.draw() 重新渲染
  ↑
单一 state 对象：
{
  imagePath,        // 用户上传图片路径
  imageTransform,   // 图片缩放/位移参数
  selectedColor,    // 当前选中配色 { hex, h, s, l }
  colorSchemes,     // Top 3-5 主色列表
  brightness,       // 亮度微调 ±20
  saturation,       // 饱和度微调 ±20
  text,             // 文字内容
  textStyle,        // { font, size, color, alignment, template }
  splitRatio,       // 分割线位置 0.3-0.7
  outputRatio,      // 输出比例 w:h
  outputResolution  // 输出分辨率
}
```

## UI 设计要点

| 要素 | 规范 |
|---|---|
| 背景色 | `#F9F8F6` 柔白 |
| 卡片 | 圆角 16-20px，浅阴影 `rgba(0,0,0,0.04)` |
| 主按钮 | 胶囊形，圆角 24px，马卡龙色系 |
| 字体 | PingFang SC (iOS) / 系统黑体 (Android) |
| 动效 | 配色切换 200ms ease 过渡 |
| 手势 | 分割线拖动、图片双指缩放/拖动 |
| 安全区 | 底部 safe-area-inset-bottom |

## 错误处理

| 场景 | 策略 |
|---|---|
| 图片加载失败 | Toast："图片加载失败，请重试" |
| Canvas 不支持 | 模态框："当前微信版本过低，请升级" |
| 保存到相册权限被拒 | 引导用户打开设置重新授权 |
| 图片过大（>4096px） | 自动压缩到 2048px 内 |

## 非功能需求

- 包体积 < 2MB（无字体文件、无第三方依赖）
- Canvas 渲染帧率 >= 30fps（拖动分割线时）
- 主色调提取耗时 < 500ms
- 支持 iOS 12+ / Android 8+ / 微信 7.0+
