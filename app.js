// app.js
const CLOUD_ENV_ID = 'YOUR_CLOUDBASE_ENV_ID';

App({
  onLaunch() {
    if (!wx.cloud) {
      console.warn('当前微信基础库版本过低，不支持云开发，请升级客户端');
      return;
    }

    if (CLOUD_ENV_ID === 'YOUR_CLOUDBASE_ENV_ID') {
      console.warn('请先在 app.js 中将 CLOUD_ENV_ID 替换为你的微信云开发环境 ID');
    }

    wx.cloud.init({
      env: CLOUD_ENV_ID,
      traceUser: true
    });
  },
  globalData: {
    userInfo: null
  }
});