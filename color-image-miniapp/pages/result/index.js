Page({
  data: {
    imagePath: '',
    statusBarHeight: 44
  },

  onLoad() {
    const sysInfo = getApp().globalData.systemInfo;
    this.setData({
      statusBarHeight: sysInfo.statusBarHeight || 44,
      imagePath: getApp().globalData.exportedImage || ''
    });
  },

  onMakeAnother() {
    wx.reLaunch({ url: '/pages/home/index' });
  },

  onShare() {
    if (!this.data.imagePath) return;
    wx.shareFileMessage({
      filePath: this.data.imagePath,
      success: () => {
        wx.showToast({ title: '已发送', icon: 'success' });
      },
      fail: (err) => {
        if (err.errMsg && err.errMsg.includes('cancel')) return;
        wx.showToast({ title: '分享失败', icon: 'none' });
      }
    });
  }
});
