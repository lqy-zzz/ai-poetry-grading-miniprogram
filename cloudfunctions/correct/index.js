// cloudfunctions/correct/index.js
// 豆包火山方舟 AI 古诗批改云函数（密钥通过微信云开发环境变量注入）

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
      timeout: 180000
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
      reject(new Error('批改请求超时'));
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

  const { text } = event || {};
  if (!text || typeof text !== 'string') {
    return { success: false, error: '缺少试卷文字数据' };
  }

  const prompt = `你是古诗阅卷助手。按以下规则批改苏轼三首词（江城子、卜算子、定风波）试卷：
1. 逐题给出题号、满分、学生得分及简短点评；
2. 选择题答对满分，答错0分；主观题按答案完整度和知识点阶梯给分；
3. 最后统计总分；
4. 如果手写文字提取中包含"微课后测"或"微课后侧"，在批改结果末尾用"***【学习建议】"标注，若有错误给出35字的针对性学习建议；若全对则输出加油,同学继续保持。
输出格式：【题号】满分/得分 点评
试卷内容：${text}`;

  try {
    const response = await httpsPost(
      ARK_API_URL,
      {
        model: endpointId,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.7
      },
      apiKey
    );

    const content = response && response.choices && response.choices[0] && response.choices[0].message && response.choices[0].message.content;
    if (content) {
      return { success: true, result: content };
    }
    return { success: false, error: 'AI批改无结果' };
  } catch (err) {
    console.error('批改云函数错误:', err);
    return { success: false, error: err.message || 'AI批改失败' };
  }
};