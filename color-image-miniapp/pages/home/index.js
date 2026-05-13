Page({
  data: {
    // 示例图色块（模拟成品效果）
    examples: [
      { top: '#E8C5A3', bottom: '#C9B8D4' },
      { top: '#A8D5BA', bottom: '#F5C1A1' },
      { top: '#8ECAE6', bottom: '#F2A7B3' },
      { top: '#FFD166', bottom: '#C9B8D4' }
    ]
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
