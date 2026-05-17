const { render } = require('../../utils/canvas-renderer');

// ============================================================
// 示例图配置 — 替换为你的真实照片 URL
// 开发者工具中无域名限制，可直接测试；真机需在小程序后台配置 downloadFile 合法域名
// ============================================================
const EXAMPLE_PHOTOS = [
  {
    url: '/assets/sunset-orange-sea.jpg',
    color: '#E88D4A',
    label: '橘子海'
  },
  {
    url: '/assets/forest.png',
    color: '#6B9B75',
    label: '草原绿'
  },
  {
    url: '/assets/mountain.png',
    color: '#5EAB9B',
    label: '远山青'
  }
];

Page({
  data: {
    examples: []
  },

  onLoad() {
    this.generateExamples();
  },

  async generateExamples() {
    const dpr = getApp().globalData.pixelRatio || 2;
    const cw = 240;
    const ch = 320;
    const splitRatio = 0.55;

    const items = [];

    for (const def of EXAMPLE_PHOTOS) {
      try {
        // 1. 加载图片路径（网络图片下载，本地文件转 base64 以兼容 canvas）
        let imagePath;
        if (def.url.startsWith('http://') || def.url.startsWith('https://')) {
          const info = await new Promise((resolve, reject) => {
            wx.getImageInfo({ src: def.url, success: resolve, fail: reject });
          });
          imagePath = info.path;
        } else {
          const fs = wx.getFileSystemManager();
          const data = fs.readFileSync(def.url);
          const base64 = wx.arrayBufferToBase64(data);
          const ext = def.url.split('.').pop().toLowerCase();
          const mime = ext === 'png' ? 'image/png' : 'image/jpeg';
          imagePath = 'data:' + mime + ';base64,' + base64;
        }

        // 2. 离屏 Canvas 渲染成品图（上半色块 + 下半照片）
        const oc = wx.createOffscreenCanvas({
          type: '2d',
          width: cw * dpr,
          height: ch * dpr
        });
        const ctx = oc.getContext('2d');
        ctx.scale(dpr, dpr);

        await render({
          canvas: oc,
          imagePath: imagePath,
          imageTransform: { scale: 1.2, offsetX: 0, offsetY: 0 },
          colorHex: def.color,
          text: def.label,
          textStyle: {
            font: 'sans-serif',
            size: Math.round(cw * 0.08),
            color: '#FFFFFF',
            alignment: 'center',
            template: 'center'
          },
          splitRatio: splitRatio,
          outputRatio: { w: cw, h: ch },
          canvasWidth: cw,
          canvasHeight: ch
        });

        // 3. 导出为临时图片用于展示
        const exportRes = await new Promise((resolve, reject) => {
          wx.canvasToTempFilePath({
            canvas: oc,
            x: 0, y: 0,
            width: cw * dpr, height: ch * dpr,
            destWidth: cw * dpr, destHeight: ch * dpr,
            fileType: 'jpg', quality: 0.9,
            success: resolve, fail: reject
          });
        });

        items.push({ path: exportRes.tempFilePath, label: def.label });
      } catch (e) {
        console.error('示例生成失败:', def.label, e);
        // 降级：纯色占位
        items.push({ path: '', label: def.label, color: def.color });
      }
    }

    this.setData({ examples: items });
  },

  async onImport() {
    try {
      const res = await wx.chooseMedia({
        count: 1,
        mediaType: ['image'],
        sourceType: ['album', 'camera'],
        sizeType: ['compressed']
      });

      const imagePath = res.tempFiles[0].tempFilePath;
      wx.navigateTo({
        url: '/pages/editor/index?imagePath=' + encodeURIComponent(imagePath)
      });
    } catch (err) {
      if (err.errMsg && err.errMsg.includes('cancel')) return;
      wx.showToast({ title: '图片加载失败，请重试', icon: 'none' });
    }
  }
});
