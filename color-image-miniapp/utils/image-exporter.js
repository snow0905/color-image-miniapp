/**
 * 图片导出 — Canvas 导出 + 保存到相册
 */

function exportImage(canvas, width, height) {
  if (!canvas) return Promise.reject(new Error('Canvas node is required'));

  return new Promise((resolve, reject) => {
    canvas.toTempFilePath({
      x: 0,
      y: 0,
      width: width,
      height: height,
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
  if (!filePath) return Promise.reject(new Error('File path is required'));

  return new Promise((resolve, reject) => {
    wx.saveImageToPhotosAlbum({
      filePath: filePath,
      success: () => resolve(),
      fail: (err) => {
        const msg = (err && err.errMsg) || '';
        if (msg.includes('auth deny') || msg.includes('authorize')) {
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
