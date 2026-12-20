// utils/image.js - 图片压缩与 Base64 编码工具

function readFileAsBase64(filePath) {
  return new Promise((resolve, reject) => {
    wx.getFileSystemManager().readFile({
      filePath,
      encoding: 'base64',
      success: (res) => resolve(res.data),
      fail: reject
    });
  });
}

function compressImageToBase64(filePath, quality = 60) {
  return new Promise((resolve, reject) => {
    wx.compressImage({
      src: filePath,
      quality,
      success: (compressRes) => {
        readFileAsBase64(compressRes.tempFilePath)
          .then(resolve)
          .catch(() => readFileAsBase64(filePath).then(resolve).catch(reject));
      },
      fail: () => {
        readFileAsBase64(filePath).then(resolve).catch(reject);
      }
    });
  });
}

module.exports = {
  compressImageToBase64
};