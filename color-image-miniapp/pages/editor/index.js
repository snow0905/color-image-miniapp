const { extractColors, adjustColor } = require('../../utils/color-extractor');
const { render } = require('../../utils/canvas-renderer');
const { exportImage, saveToPhotosAlbum, RESOLUTIONS } = require('../../utils/image-exporter');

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
    canvasHeight: 667,
    canvasReady: false,

    // 手势
    isDraggingSplit: false,
    isTransformingImage: false,

    // 底部面板
    activePanel: '',       // 'text' | 'ratio' | 'color' | ''
    panelHeight: 0,

    // 导出
    showExport: false,
    resolutions: RESOLUTIONS,
    selectedResIndex: 0,
    exporting: false,

    // 状态栏高度
    statusBarHeight: 44
  },

  onLoad(options) {
    const sysInfo = getApp().globalData.systemInfo;
    this.setData({ statusBarHeight: sysInfo.statusBarHeight || 44 });

    if (options.imagePath) {
      const imagePath = decodeURIComponent(options.imagePath);
      this.setData({ imagePath });
    }
  },

  onReady() {
    this.initCanvas(() => {
      if (this.data.imagePath) {
        this.processImage(this.data.imagePath);
      }
    });
    wx.onWindowResize(() => {
      this.resizeCanvas();
    });
  },

  onUnload() {
    wx.offWindowResize();
  },

  // ===== Canvas 初始化 =====
  initCanvas(callback) {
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
          if (callback) callback();
        });
      });
  },

  resizeCanvas() {
    const query = wx.createSelectorQuery();
    query.select('.canvas-area').boundingClientRect((rect) => {
      if (!rect) return;
      const width = rect.width;
      const height = rect.height;
      this.setData({ canvasWidth: width, canvasHeight: height }, () => {
        const query2 = wx.createSelectorQuery();
        query2.select('#mainCanvas')
          .fields({ node: true, size: true })
          .exec((res2) => {
            if (!res2[0]) return;
            const canvas = res2[0].node;
            const dpr = getApp().globalData.pixelRatio;
            canvas.width = width * dpr;
            canvas.height = height * dpr;
            const ctx = canvas.getContext('2d');
            ctx.scale(dpr, dpr);
            this.canvas = canvas;
            this.refreshCanvas();
          });
      });
    }).exec();
  },

  refreshCanvas() {
    if (!this.canvas || !this.data.canvasReady) return;
    if (!this.data.selectedColor) return;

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
    }).catch(() => {
      wx.showToast({ title: '渲染失败，请重试', icon: 'none' });
    });
  },

  // ===== 图片处理 =====
  async processImage(imagePath) {
    wx.showLoading({ title: '分析颜色中...' });
    try {
      const colors = await extractColors(imagePath, 5);
      const schemes = colors.map(c => ({ hex: c.hex, hsl: c.hsl }));

      if (schemes.length === 0) {
        wx.hideLoading();
        wx.showToast({ title: '未能提取颜色，请换一张图片', icon: 'none' });
        return;
      }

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
      wx.showToast({ title: '图片加载失败，请重试', icon: 'none' });
    }
  },

  // ===== 底部面板 =====
  onTogglePanel(e) {
    const panel = e.currentTarget.dataset.panel;
    this.setData({
      activePanel: this.data.activePanel === panel ? '' : panel
    });
  },

  onClosePanel() {
    this.setData({ activePanel: '' });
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
    this.setData({ outputRatio: e.detail.ratio }, () => {
      this.refreshCanvas();
    });
  },

  // ===== 导出 =====
  onToggleExport() {
    this.setData({ showExport: !this.data.showExport });
  },

  onSelectResolution(e) {
    this.setData({ selectedResIndex: e.detail.value });
  },

  async onExport() {
    if (this.data.exporting) return;
    this.setData({ exporting: true });

    try {
      const res = this.data.resolutions[this.data.selectedResIndex];
      const ratio = this.data.outputRatio;
      let width = res.width;
      let height = res.height;

      if (ratio.w !== 16 || ratio.h !== 9) {
        height = Math.round(width * (ratio.h / ratio.w));
      }

      wx.showLoading({ title: '生成中...' });
      const filePath = await exportImage(this.canvas, width, height);
      wx.hideLoading();

      await saveToPhotosAlbum(filePath);
      wx.showToast({ title: '已保存到相册', icon: 'success' });
      this.setData({ showExport: false });
    } catch (err) {
      wx.hideLoading();
      const msg = (err && err.errMsg) || '';
      if (!msg.includes('auth deny')) {
        wx.showToast({ title: '保存失败，请重试', icon: 'none' });
      }
    } finally {
      this.setData({ exporting: false });
    }
  },

  // ===== 换图 =====
  async onChangeImage() {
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
      this.processImage(tempFilePath);
    } catch (err) {
      if (err.errMsg && err.errMsg.includes('cancel')) return;
      wx.showToast({ title: '图片加载失败，请重试', icon: 'none' });
    }
  },

  // ===== 返回 =====
  onBack() {
    wx.navigateBack();
  },

  // ===== 分割线拖动 =====
  onSplitTouchStart(e) {
    this.setData({ isDraggingSplit: true });
  },

  onSplitTouchMove(e) {
    if (!this.data.isDraggingSplit) return;

    const now = Date.now();
    if (this._lastSplitUpdate && now - this._lastSplitUpdate < 33) return;
    this._lastSplitUpdate = now;

    const touch = e.touches[0];
    const query = wx.createSelectorQuery();
    query.select('.canvas-area').boundingClientRect((rect) => {
      if (!rect) return;
      const relativeY = touch.clientY - rect.top;
      const ratio = Math.max(0.2, Math.min(0.8, relativeY / rect.height));
      this.setData({ splitRatio: Math.round(ratio * 100) / 100 }, () => this.refreshCanvas());
    }).exec();
  },

  onSplitTouchEnd() {
    this.setData({ isDraggingSplit: false });
    this._lastSplitUpdate = null;
  },

  // ===== 图片手势（下半区域） =====
  onImageTouchStart(e) {
    if (e.touches.length === 2) {
      this.setData({ isTransformingImage: true });
    } else if (e.touches.length === 1) {
      this._lastTouch = e.touches[0];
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
