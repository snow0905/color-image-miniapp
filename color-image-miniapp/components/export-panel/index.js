const { exportImage, saveToPhotosAlbum, RESOLUTIONS } = require('../../utils/image-exporter');

Component({
  properties: {
    canvas: { type: Object, value: null },
    outputRatio: { type: Object, value: { w: 16, h: 9 } }
  },

  lifetimes: {
    attached() {
      this._destroyed = false;
    },
    detached() {
      this._destroyed = true;
    }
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
      if (this._destroyed) return;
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
        if (this._destroyed) return;
        const msg = (err && err.errMsg) || '';
        if (!msg.includes('auth deny')) {
          wx.showToast({ title: '保存失败，请重试', icon: 'none' });
        }
      } finally {
        if (!this._destroyed) {
          this.setData({ exporting: false });
        }
      }
    }
  }
});
