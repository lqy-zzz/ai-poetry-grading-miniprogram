// utils/gradingService.js - 云函数调用与有限重试服务层

function isTransientTimeout(err) {
  const msg = String((err && (err.message || err.errMsg)) || '').toLowerCase();
  return msg.includes('timeout') || msg.includes('超时');
}

async function callCloudWithRetry(name, data, { maxRetries = 1, retryDelayMs = 1200 } = {}) {
  let lastError;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const res = await wx.cloud.callFunction({ name, data });
      const payload = res && res.result;
      if (!payload || !payload.success) {
        const msg = (payload && payload.error) || `云函数 ${name} 返回异常`;
        throw new Error(msg);
      }
      return payload;
    } catch (err) {
      lastError = err;
      const canRetry = attempt < maxRetries && isTransientTimeout(err);
      if (!canRetry) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
    }
  }
  throw lastError;
}

async function extractHandwritingText(base64) {
  const payload = await callCloudWithRetry('ocr', { base64 }, { maxRetries: 1 });
  return payload.text;
}

async function gradePoetryExam(text, options = { maxRetries: 1 }) {
  const payload = await callCloudWithRetry('correct', { text }, options);
  return payload.result;
}

module.exports = {
  extractHandwritingText,
  gradePoetryExam
};