// pages/index/index.js
const { compressImageToBase64 } = require('../../utils/image.js');
const { extractHandwritingText, gradePoetryExam } = require('../../utils/gradingService.js');

Page({
  data: {
    imageUrl: '',
    ocrText: '',
    result: '',
    loading: false,
    loadingText: '',
    step: 0 // 0: 未开始 1: 正在提取文字 2: 正在AI批改
  },

  chooseImage() {
    if (this.data.loading) return;

    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      sizeType: ['compressed'],
      success: (res) => {
        const tempFilePath = res.tempFiles[0].tempFilePath;
        this.setData({
          imageUrl: tempFilePath,
          ocrText: '',
          result: '',
          step: 0
        });
      },
      fail: (err) => {
        console.error('选择图片失败', err);
        if (err.errMsg && err.errMsg.indexOf('cancel') === -1) {
          wx.showToast({ title: '选择图片失败', icon: 'none' });
        }
      }
    });
  },

  async startCorrect() {
    if (this.data.loading) return;

    if (!this.data.imageUrl) {
      wx.showToast({ title: '请先上传试卷图片', icon: 'none' });
      return;
    }

    this.setData({
      loading: true,
      loadingText: '正在提取手写文字...',
      step: 1,
      ocrText: '',
      result: ''
    });

    try {
      const base64 = await compressImageToBase64(this.data.imageUrl);
      const text = await extractHandwritingText(base64);

      this.setData({
        ocrText: text,
        loadingText: '正在AI批改解析...',
        step: 2
      });

      const gradingResult = await gradePoetryExam(text, { maxRetries: 1 });
      this.setData({ result: gradingResult });
    } catch (err) {
      console.error('批改流程失败:', err);
      wx.showToast({
        title: (err && err.message) || '处理失败，请重试',
        icon: 'none',
        duration: 2800
      });
    } finally {
      this.setData({ loading: false, step: 0, loadingText: '' });
    }
  },

  resetAll() {
    if (this.data.loading) return;
    this.setData({
      imageUrl: '',
      ocrText: '',
      result: '',
      loading: false,
      loadingText: '',
      step: 0
    });
  }
});