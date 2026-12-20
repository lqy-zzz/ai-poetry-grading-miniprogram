// cloudfunctions/ocr/index.js
// 豆包火山方舟手写文字提取云函数（密钥通过微信云开发环境变量注入）

const https = require('https');

const ARK_API_URL = 'https://ark.cn-beijing.volces.com/api/v3/chat/completions';

function httpsPost(url, data, apiKey) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const body = JSON.stringify(data);

    const options = {
      hostname: urlObj.hostname,
      path: urlObj.pathname,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + apiKey,
        'Content-Length': Buffer.byteLength(body)
      },
      timeout: 120000
    };

    const req = https.request(options, (res) => {
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => {
        const raw = Buffer.concat(chunks).toString('utf8');
        let parsed = null;
        try {
          parsed = JSON.parse(raw);
        } catch (e) {
          if (res.statusCode >= 200 && res.statusCode < 300) {
            return reject(new Error('响应 JSON 解析失败: ' + e.message));
          }
        }
        if (res.statusCode < 200 || res.statusCode >= 300) {
          const upstream = (parsed && parsed.error && (parsed.error.message || parsed.error.code)) || raw.slice(0, 200);
          return reject(new Error(`上游接口错误 (HTTP ${res.statusCode}): ${upstream}`));
        }
        resolve(parsed);
      });
    });

    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy();
      reject(new Error('OCR 请求超时'));
    });

    req.write(body);
    req.end();
  });
}

exports.main = async (event) => {
  const apiKey = process.env.VOLC_ARK_API_KEY;
  const endpointId = process.env.VOLC_ARK_ENDPOINT_ID;
  if (!apiKey || !endpointId) {
    return { success: false, error: '未配置环境变量 VOLC_ARK_API_KEY / VOLC_ARK_ENDPOINT_ID' };
  }

  const { base64 } = event || {};
  if (!base64 || typeof base64 !== 'string') {
    return { success: false, error: '缺少图片数据(base64)' };
  }

  try {
    const response = await httpsPost(
      ARK_API_URL,
      {
        model: endpointId,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'image_url',
                image_url: { url: 'data:image/jpeg;base64,' + base64 }
              },
              {
                type: 'text',
                text: '你是一个专业的高精度手写文字识别专家，专门识别中国初中语文试卷上的手写内容。请严格按照以下要求提取图片中的所有文字：1.逐字逐句精准提取，包括题号、题干、分值标注、学生手写作答等所有文字内容；2.对潦草连笔字、草书、行书手写体要仔细辨识，尽量还原原始文字；3.无法辨认的字用□标记；4.严格按试卷原始排版分行输出，保留题目层级和段落结构；5.只输出提取的纯文字内容，不要添加任何解释、点评或批改意见；6.确保题号与对应题目内容、学生答案完整对应不遗漏。'
              }
            ]
          }
        ],
        temperature: 0.1
      },
      apiKey
    );

    const content = response && response.choices && response.choices[0] && response.choices[0].message && response.choices[0].message.content;
    if (content) {
      return { success: true, text: content };
    }
    return { success: false, error: '图片文字提取无结果' };
  } catch (err) {
    console.error('OCR云函数错误:', err);
    return { success: false, error: err.message || '图片文字提取失败' };
  }
};