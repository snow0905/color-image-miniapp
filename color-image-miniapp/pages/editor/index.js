const { extractColors, extractColorsFromRegion, adjustColor, generateSchemesFromColor, rgbToHex } = require('../../utils/color-extractor');
const { render, getVisibleSourceRect, getImageSize } = require('../../utils/canvas-renderer');
const { saveToPhotosAlbum } = require('../../utils/image-exporter');

Page({
  data: {
    // 图片
    imagePath: '',
    imageTransform: { scale: 1.3, offsetX: 0, offsetY: 0 },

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
      template: 'center',
      x: null,
      y: null
    },

    // 布局
    splitRatio: 0.5,
    outputRatio: { w: 3, h: 4 },

    // Canvas
    canvasWidth: 375,
    canvasHeight: 667,
    canvasDisplayWidth: 375,
    canvasDisplayHeight: 667,
    canvasReady: false,

    // 手势
    isDraggingSplit: false,
    isTransformingImage: false,
    isDraggingText: false,

    // 底部面板
    activePanel: '',       // 'text' | 'ratio' | 'color' | ''
    canvasSnapshot: '',    // 面板打开时的 Canvas 快照，用于覆盖原生组件层级问题
    panelHeight: 0,

    // 导出
    exporting: false,

    // 吸色模式
    eyedropperActive: false,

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
  _computeDisplay(areaWidth, areaHeight) {
    const { w, h } = this.data.outputRatio;
    const targetAspect = w / h;
    const areaAspect = areaWidth / areaHeight;
    if (areaAspect > targetAspect) {
      return { width: Math.round(areaHeight * targetAspect), height: Math.round(areaHeight) };
    }
    return { width: Math.round(areaWidth), height: Math.round(areaWidth / targetAspect) };
  },

  initCanvas(callback) {
    const query = wx.createSelectorQuery();
    query.select('.canvas-area').boundingClientRect();
    query.select('#mainCanvas').fields({ node: true });
    query.exec((res) => {
      const areaRect = res[0];
      const canvasInfo = res[1];

      if (!areaRect) return;
      if (!canvasInfo || !canvasInfo.node) {
        wx.showModal({
          title: '提示',
          content: '当前微信版本过低，请升级后使用',
          showCancel: false
        });
        return;
      }

      const canvas = canvasInfo.node;
      const dpr = getApp().globalData.pixelRatio;
      const display = this._computeDisplay(areaRect.width, areaRect.height);

      canvas.width = display.width * dpr;
      canvas.height = display.height * dpr;
      const ctx = canvas.getContext('2d');
      ctx.scale(dpr, dpr);

      this.canvas = canvas;
      this.setData({
        canvasWidth: display.width,
        canvasHeight: display.height,
        canvasDisplayWidth: display.width,
        canvasDisplayHeight: display.height,
        canvasReady: true
      }, () => {
        this.refreshCanvas();
        if (callback) callback();
      });
    });
  },

  resizeCanvas() {
    const query = wx.createSelectorQuery();
    query.select('.canvas-area').boundingClientRect();
    query.select('#mainCanvas').fields({ node: true });
    query.exec((res) => {
      const areaRect = res[0];
      const canvasInfo = res[1];
      if (!areaRect || !canvasInfo || !canvasInfo.node) return;

      const canvas = canvasInfo.node;
      const dpr = getApp().globalData.pixelRatio;
      const display = this._computeDisplay(areaRect.width, areaRect.height);

      canvas.width = display.width * dpr;
      canvas.height = display.height * dpr;
      const ctx = canvas.getContext('2d');
      ctx.scale(dpr, dpr);

      this.canvas = canvas;
      this.setData({
        canvasWidth: display.width,
        canvasHeight: display.height,
        canvasDisplayWidth: display.width,
        canvasDisplayHeight: display.height
      }, () => {
        this.refreshCanvas();
      });
    });
  },

  refreshCanvas() {
    if (!this.canvas || !this.data.canvasReady) return Promise.resolve();
    if (!this.data.selectedColor) return Promise.resolve();

    const currentColor = adjustColor(
      this.data.selectedColor.hsl,
      this.data.brightness,
      this.data.saturation
    );

    return render({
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
        this.refreshCanvas().then(() => {
          this.updateColorsFromVisibleRegion();
        });
      });
    } catch (err) {
      wx.hideLoading();
      wx.showToast({ title: '图片加载失败，请重试', icon: 'none' });
    }
  },

  // ===== 动态取色（图片拖动 / 分割线移动时重新提取可见区域主色调）=====
  updateColorsFromVisibleRegion() {
    if (this._colorExtractTimer) return;
    this._colorExtractTimer = setTimeout(() => {
      this._colorExtractTimer = null;
      this._doExtractFromVisibleRegion();
    }, 200);
  },

  async _doExtractFromVisibleRegion() {
    const sourceRect = getVisibleSourceRect({
      imagePath: this.data.imagePath,
      imageTransform: this.data.imageTransform,
      canvasWidth: this.data.canvasWidth,
      canvasHeight: this.data.canvasHeight,
      splitRatio: this.data.splitRatio
    });

    if (!sourceRect) return;

    try {
      const colors = await extractColorsFromRegion(this.data.imagePath, sourceRect, 5);
      if (!colors || colors.length === 0) return;

      const schemes = colors.map(c => ({ hex: c.hex, hsl: c.hsl }));
      this.setData({
        colorSchemes: schemes,
        selectedColorIndex: 0,
        selectedColor: schemes[0],
        brightness: 0,
        saturation: 0
      }, () => this.refreshCanvas());
    } catch (_) {
      // 拖动中提取失败静默忽略
    }
  },

  // ===== 底部面板 =====
  _openPanel(panel) {
    if (this.canvas && this.data.canvasReady) {
      wx.canvasToTempFilePath({
        canvas: this.canvas,
        success: (res) => {
          this.setData({ canvasSnapshot: res.tempFilePath, activePanel: panel });
        },
        fail: () => {
          this.setData({ activePanel: panel });
        }
      });
    } else {
      this.setData({ activePanel: panel });
    }
  },

  onTogglePanel(e) {
    const panel = e.currentTarget.dataset.panel;
    const currentPanel = this.data.activePanel;
    const newPanel = currentPanel === panel ? '' : panel;

    if (newPanel && !currentPanel) {
      this._openPanel(newPanel);
    } else if (!newPanel) {
      this.setData({ activePanel: '', canvasSnapshot: '' }, () => {
        this.initCanvas(() => {
          this.refreshCanvas();
        });
      });
    } else {
      this.setData({ activePanel: newPanel });
    }
  },

  onClosePanel() {
    this.setData({ activePanel: '', canvasSnapshot: '' }, () => {
      this.initCanvas(() => {
        this.refreshCanvas();
      });
    });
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
    const newBrightness = e.detail.brightness;
    const newSaturation = e.detail.saturation;
    this.setData({
      brightness: newBrightness,
      saturation: newSaturation
    });

    if (this.data.canvasSnapshot && this.data.activePanel === 'color') {
      this.refreshCanvas();
      this._debouncedSnapshotUpdate();
    } else {
      this.refreshCanvas();
    }
  },

  _debouncedSnapshotUpdate() {
    if (this._snapshotTimer) clearTimeout(this._snapshotTimer);
    this._snapshotTimer = setTimeout(async () => {
      this._snapshotTimer = null;
      try {
        const path = await this._renderToOffscreenAndExport();
        this.setData({ canvasSnapshot: path });
      } catch (_) {}
    }, 100);
  },

  _renderToOffscreenAndExport() {
    const dpr = getApp().globalData.pixelRatio;
    const { canvasWidth, canvasHeight } = this.data;
    const oc = wx.createOffscreenCanvas({
      type: '2d',
      width: canvasWidth * dpr,
      height: canvasHeight * dpr
    });
    const ctx = oc.getContext('2d');
    ctx.scale(dpr, dpr);

    const currentColor = adjustColor(
      this.data.selectedColor.hsl,
      this.data.brightness,
      this.data.saturation
    );

    return render({
      canvas: oc,
      imagePath: this.data.imagePath,
      imageTransform: this.data.imageTransform,
      colorHex: currentColor.hex,
      text: this.data.text,
      textStyle: this.data.textStyle,
      splitRatio: this.data.splitRatio,
      outputRatio: this.data.outputRatio,
      canvasWidth,
      canvasHeight
    }).then(() => {
      return new Promise((resolve, reject) => {
        wx.canvasToTempFilePath({
          canvas: oc,
          width: canvasWidth * dpr,
          height: canvasHeight * dpr,
          success: (res) => resolve(res.tempFilePath),
          fail: reject
        });
      });
    });
  },

  // ===== 吸色 =====
  onEyedropper() {
    this.setData({ activePanel: '', canvasSnapshot: '', eyedropperActive: true }, () => {
      this.initCanvas(() => {
        this.refreshCanvas();
      });
    });
  },

  onEyedropperCancel() {
    this.setData({ eyedropperActive: false });
  },

  async onEyedropperPick(e) {
    if (!this.data.eyedropperActive) return;

    const touch = e.touches[0];
    const query = wx.createSelectorQuery();
    query.select('.canvas-area').boundingClientRect((rect) => {
      if (!rect) return;
      const canvasX = touch.clientX - rect.left;
      const canvasY = touch.clientY - rect.top;
      this._pickColor(canvasX, canvasY);
    }).exec();
  },

  async _pickColor(canvasX, canvasY) {
    wx.showLoading({ title: '吸取中...' });
    try {
      const hex = await this._getColorAtPoint(canvasX, canvasY);
      const schemes = generateSchemesFromColor(hex);

      this.setData({
        colorSchemes: schemes,
        selectedColorIndex: 0,
        selectedColor: schemes[0],
        brightness: 0,
        saturation: 0,
        eyedropperActive: false
      }, () => {
        wx.hideLoading();
        this.refreshCanvas().then(() => {
          this._openPanel('color');
        });
      });
    } catch (_) {
      wx.hideLoading();
      this.setData({ eyedropperActive: false });
    }
  },

  _getColorAtPoint(canvasX, canvasY) {
    const splitY = this.data.canvasHeight * this.data.splitRatio;

    // 上半纯色区域：直接用当前颜色
    if (canvasY < splitY) {
      const currentColor = adjustColor(
        this.data.selectedColor.hsl,
        this.data.brightness,
        this.data.saturation
      );
      return Promise.resolve(currentColor.hex);
    }

    // 下半图片区域：从原图提取像素
    const size = getImageSize(this.data.imagePath);
    if (!size) return Promise.resolve(this.data.selectedColor.hex);

    const { width: imgWidth, height: imgHeight } = size;
    const { scale, offsetX, offsetY } = this.data.imageTransform;
    const areaWidth = this.data.canvasWidth;
    const areaHeight = this.data.canvasHeight - splitY;

    const imgAspect = imgWidth / imgHeight;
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

    const dx = (areaWidth - drawW) / 2 + offsetX;
    const dy = splitY + (areaHeight - drawH) / 2 + offsetY;

    const imgX = Math.floor((canvasX - dx) / drawW * imgWidth);
    const imgY = Math.floor((canvasY - dy) / drawH * imgHeight);

    if (imgX < 0 || imgX >= imgWidth || imgY < 0 || imgY >= imgHeight) {
      return Promise.resolve(this.data.selectedColor.hex);
    }

    return new Promise((resolve, reject) => {
      const sampleSize = 100;
      const scale2 = Math.min(sampleSize / imgWidth, sampleSize / imgHeight);
      const sw = Math.round(imgWidth * scale2);
      const sh = Math.round(imgHeight * scale2);

      const oc = wx.createOffscreenCanvas({ type: '2d', width: sw, height: sh });
      const ctx = oc.getContext('2d');
      const img = oc.createImage();
      img.onload = () => {
        ctx.drawImage(img, 0, 0, sw, sh);
        const sx = Math.round(imgX * scale2);
        const sy = Math.round(imgY * scale2);
        const imageData = ctx.getImageData(Math.min(sx, sw - 1), Math.min(sy, sh - 1), 1, 1);
        if (imageData && imageData.data) {
          resolve(rgbToHex(imageData.data[0], imageData.data[1], imageData.data[2]));
        } else {
          resolve(this.data.selectedColor.hex);
        }
      };
      img.onerror = () => reject(new Error('load failed'));
      img.src = this.data.imagePath;
    });
  },

  // ===== 文字事件 =====
  onTextUpdate(e) {
    this.setData({ text: e.detail.text }, () => {
      this.refreshCanvas();
      if (this.data.canvasSnapshot && this.data.activePanel === 'text') {
        this._debouncedSnapshotUpdate();
      }
    });
  },

  onFontChange(e) {
    this.setData({ 'textStyle.font': e.detail.fontFamily }, () => {
      this.refreshCanvas();
      if (this.data.canvasSnapshot && this.data.activePanel === 'text') {
        this._debouncedSnapshotUpdate();
      }
    });
  },

  onFontSizeChange(e) {
    this.setData({ 'textStyle.size': e.detail.fontSize }, () => {
      this.refreshCanvas();
      if (this.data.canvasSnapshot && this.data.activePanel === 'text') {
        this._debouncedSnapshotUpdate();
      }
    });
  },

  onTextColorChange(e) {
    this.setData({ 'textStyle.color': e.detail.fontColor }, () => {
      this.refreshCanvas();
      if (this.data.canvasSnapshot && this.data.activePanel === 'text') {
        this._debouncedSnapshotUpdate();
      }
    });
  },

  // ===== 文字拖动 / 点击唤出编辑 =====
  onTextDragStart(e) {
    this._textHasMoved = false;
    const touch = e.touches[0];
    const query = wx.createSelectorQuery();
    query.select('.canvas-area').boundingClientRect((rect) => {
      if (!rect) return;

      let startX, startY;
      const ts = this.data.textStyle;
      if (ts.x != null && ts.y != null) {
        startX = ts.x;
        startY = ts.y;
      } else {
        const w = this.data.canvasWidth;
        const h = this.data.canvasHeight * this.data.splitRatio;
        startX = ts.alignment === 'left' ? 24 : ts.alignment === 'right' ? w - 24 : w / 2;
        startY = ts.template === 'top' ? ts.size / 2 + 24 :
                 ts.template === 'bottom' ? h - ts.size / 2 - 24 : h / 2;
      }

      this._textDragStart = {
        touchX: touch.clientX,
        touchY: touch.clientY,
        textX: startX,
        textY: startY
      };
      this.setData({ isDraggingText: true });
    }).exec();
  },

  onTextDragMove(e) {
    if (!this.data.isDraggingText) return;
    const touch = e.touches[0];
    if (!this._textDragStart) return;

    const dx = touch.clientX - this._textDragStart.touchX;
    const dy = touch.clientY - this._textDragStart.touchY;

    if (Math.abs(dx) < 4 && Math.abs(dy) < 4) return;

    this._textHasMoved = true;

    const maxY = this.data.canvasHeight * this.data.splitRatio;
    const newX = Math.max(24, Math.min(this.data.canvasWidth - 24, this._textDragStart.textX + dx));
    const newY = Math.max(24, Math.min(maxY - 24, this._textDragStart.textY + dy));

    this.setData({
      'textStyle.x': Math.round(newX),
      'textStyle.y': Math.round(newY)
    }, () => this.refreshCanvas());
  },

  onTextDragEnd() {
    if (!this._textHasMoved && this.data.text) {
      this._openPanel('text');
    }
    this.setData({ isDraggingText: false });
    this._textDragStart = null;
    this._textHasMoved = false;
  },

  // ===== 比例事件 =====
  onRatioChange(e) {
    const newRatio = e.detail.ratio;
    if (this.data.canvasSnapshot && this.data.activePanel === 'ratio') {
      // 面板打开时 canvas 被快照隐藏，需先恢复再 resize
      this.setData({ outputRatio: newRatio, canvasSnapshot: '' }, () => {
        this.initCanvas(() => {
          wx.canvasToTempFilePath({
            canvas: this.canvas,
            success: (res) => {
              this.setData({ canvasSnapshot: res.tempFilePath });
            }
          });
        });
      });
    } else {
      this.setData({ outputRatio: newRatio }, () => {
        this.resizeCanvas();
      });
    }
  },

  // ===== 导出 =====
  async onExport() {
    if (this.data.exporting) return;
    this.setData({ exporting: true });

    try {
      wx.showLoading({ title: '生成中...' });
      const dpr = getApp().globalData.pixelRatio;
      const w = this.data.canvasWidth;
      const h = this.data.canvasHeight;

      // 步骤1: 离屏 Canvas 高清渲染
      const dpr2 = getApp().globalData.pixelRatio;
      const cw = this.data.canvasWidth;
      const ch = this.data.canvasHeight;
      const oc = wx.createOffscreenCanvas({
        type: '2d',
        width: cw * dpr2,
        height: ch * dpr2
      });
      const offCtx = oc.getContext('2d');
      offCtx.scale(dpr2, dpr2);

      const exportColor = adjustColor(
        this.data.selectedColor.hsl,
        this.data.brightness,
        this.data.saturation
      );

      try {
        await render({
          canvas: oc,
          imagePath: this.data.imagePath,
          imageTransform: this.data.imageTransform,
          colorHex: exportColor.hex,
          text: this.data.text,
          textStyle: this.data.textStyle,
          splitRatio: this.data.splitRatio,
          outputRatio: this.data.outputRatio,
          canvasWidth: cw,
          canvasHeight: ch
        });
      } catch (e) {
        wx.hideLoading();
        wx.showToast({ title: '渲染失败(' + (e.errMsg || '') + ')', icon: 'none' });
        this.setData({ exporting: false });
        return;
      }

      // 步骤2: 同时获取展示路径和保存路径
      wx.hideLoading();
      let displayPath, savePath;
      try {
        // 并行获取：canvasToTempFilePath（展示用） + toDataURL（保存用）
        const [tempRes, dataURL] = await Promise.all([
          new Promise((resolve, reject) => {
            wx.canvasToTempFilePath({
              canvas: oc, x: 0, y: 0,
              width: cw * dpr2, height: ch * dpr2,
              destWidth: cw * dpr2, destHeight: ch * dpr2,
              fileType: 'jpg', quality: 0.95,
              success: resolve, fail: reject
            });
          }),
          Promise.resolve().then(() => oc.toDataURL('image/jpeg', 0.95))
        ]);
        displayPath = tempRes.tempFilePath;
        const base64 = dataURL.split(',')[1];
        savePath = `${wx.env.USER_DATA_PATH}/export_${Date.now()}.jpg`;
        const fs = wx.getFileSystemManager();
        await new Promise((resolve, reject) => {
          fs.writeFile({
            filePath: savePath, data: base64, encoding: 'base64',
            success: resolve, fail: reject
          });
        });
      } catch (e) {
        wx.showToast({ title: '图片处理失败(' + (e.errMsg || '') + ')', icon: 'none' });
        this.setData({ exporting: false });
        return;
      }

      // 步骤3: 保存到相册，展示用 displayPath
      await saveToPhotosAlbum(savePath);
      getApp().globalData.exportedImage = displayPath;
      wx.navigateTo({ url: '/pages/result/index' });
    } catch (err) {
      wx.hideLoading();
      console.error('导出失败:', err);
      const msg = (err && err.errMsg) || '';
      if (msg.includes('auth deny') || msg.includes('authorize')) {
        this.setData({ exporting: false });
        return;
      }
      wx.showToast({ title: '保存失败(' + msg + ')', icon: 'none' });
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
        imageTransform: { scale: 1.3, offsetX: 0, offsetY: 0 }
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
      this.setData({ splitRatio: Math.round(ratio * 100) / 100 }, () => {
        this.refreshCanvas();
      });
      this.updateColorsFromVisibleRegion();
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
        this.setData({ 'imageTransform.scale': Math.round(newScale * 100) / 100 }, () => {
          this.refreshCanvas();
          this.updateColorsFromVisibleRegion();
        });
      }
      this._lastPinchDist = currentDist;
    } else if (e.touches.length === 1 && this._lastTouch) {
      const dx = e.touches[0].clientX - this._lastTouch.clientX;
      const dy = e.touches[0].clientY - this._lastTouch.clientY;
      this.setData({
        'imageTransform.offsetX': this.data.imageTransform.offsetX + dx,
        'imageTransform.offsetY': this.data.imageTransform.offsetY + dy
      }, () => {
        this.refreshCanvas();
        this.updateColorsFromVisibleRegion();
      });
      this._lastTouch = e.touches[0];
    }
  },

  onImageTouchEnd() {
    this.setData({ isTransformingImage: false });
    this._lastPinchDist = null;
    this._lastTouch = null;
  }
});
