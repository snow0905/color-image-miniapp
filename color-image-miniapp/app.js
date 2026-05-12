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
