# CLAUDE.md — 色彩图片小程序

## 项目概述

一款微信小程序，用户上传图片后自动提取主色调，将纯色块与上传图片上下拼接生成成品图。纯前端应用，无后端依赖。

## 技术栈

- **框架**：原生微信小程序（WXML + WXSS + JS）
- **API**：Canvas 2D（新版 API，`<canvas type="2d">`）
- **图片处理**：纯前端 Canvas 像素采样 + K-means 聚类提取主色调
- **状态管理**：Page data 单一数据源，无外部状态库
- **后端**：无
- **依赖**：零外部依赖

## 目录结构

```
color-image-miniapp/
├── app.js / app.json / app.wxss    # 入口
├── pages/editor/                   # 主编辑页（单页应用）
├── components/                     # UI 组件
│   ├── color-picker/               # 配色方案选择 + 明暗/饱和度滑块
│   ├── text-editor/                # 文字输入 + 字体/颜色/排版模板
│   ├── ratio-selector/             # 比例选择（预设 + 自定义）
│   └── export-panel/               # 分辨率选择 + 下载
├── utils/
│   ├── color-extractor.js          # K-means 主色调提取
│   ├── canvas-renderer.js          # Canvas 渲染器（离屏 Canvas）
│   └── image-exporter.js           # Canvas 导出 + 保存到相册
└── assets/                         # 无字体文件（系统字体）
```

## 开发方式

使用微信开发者工具打开 `color-image-miniapp/` 目录即可开发和调试。

```bash
# 无构建步骤，直接在微信开发者工具中打开
# 通过微信开发者工具预览/真机调试
```

## 关键规范

- Canvas 使用新版 2D API，不使用旧版 `<canvas canvas-id="xxx">`
- 所有颜色使用 HEX 格式（#RRGGBB）
- K-means 聚类 k=5，像素采样尺寸 100x100
- Canvas 离屏渲染避免闪烁，参数变化时全量重绘
- 包体积目标 < 2MB
- 目标系统：iOS 12+ / Android 8+ / 微信 7.0+
