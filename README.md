# AI Poetry Exam Grading Mini Program (`AI古诗批改助手`)

[![Platform](https://img.shields.io/badge/Platform-WeChat%20Mini%20Program-07C160?style=flat-square&logo=wechat&logoColor=white)](https://developers.weixin.qq.com/miniprogram/dev/framework/)
[![Backend](https://img.shields.io/badge/Backend-WeChat%20CloudBase-0EA5E9?style=flat-square)](https://cloud.tencent.com/product/tcb)
[![LLM](https://img.shields.io/badge/Model-Volcengine%20Ark%20Multimodal-6366F1?style=flat-square)](https://www.volcengine.com/product/ark)
[![License: MIT](https://img.shields.io/badge/License-MIT-green?style=flat-square)](./LICENSE)

A **WeChat Mini Program** powered by **WeChat CloudBase** and **Volcengine Ark multimodal LLMs** for recognizing handwritten ancient-poetry exam papers (featuring Su Shi's *Jiangchengzi*, *Busuanzi*, and *Dingfengbo*) and generating structured question-by-question grading with targeted study advice.  
*基于**微信小程序 + 微信云开发（CloudBase）+ 火山方舟多模态大模型**的手写古诗试卷智能批改助手：拍照上传 → 云端手写 OCR 识别 → 规则化 Prompt 阅卷与学习建议。*

---

## Architecture / 两阶段处理架构

```mermaid
flowchart LR
  A["WeChat Mini Program<br/>pages/index"] -->|wx.compressImage + Base64| B["Service Layer<br/>utils/gradingService.js<br/>(Re-entry guard + Bounded retry)"]
  B -->|wx.cloud.callFunction| C["Cloud Function: ocr<br/>(Node.js HTTPS)"]
  C -->|VOLC_ARK_API_KEY via Env| D["Volcengine Ark<br/>Vision LLM (OCR)"]
  D -->|Extracted Exam Text| B
  B -->|wx.cloud.callFunction| E["Cloud Function: correct<br/>(Node.js HTTPS)"]
  E -->|Rule-Based Prompt| F["Volcengine Ark<br/>Grading LLM"]
  F -->|Scores + Feedback + Advice| A
```

---

## Key Engineering Highlights / 工程优化亮点

- **Server-Side Secret Isolation**：All API keys and endpoint IDs are strictly read from CloudBase environment variables (`VOLC_ARK_API_KEY` / `VOLC_ARK_ENDPOINT_ID`); zero secrets exist in client-side code.
- **Clean Layer Decoupling**：Separated image compression/Base64 (`utils/image.js`), cloud call & retry service (`utils/gradingService.js`), and page state machine (`pages/index/index.js` using `async/await` + `try/catch/finally`).
- **Reliability & Billing Guards**：
  - Added re-entry guard (`if (this.data.loading) return;`) to prevent duplicate taps from firing double LLM requests.
  - Replaced unbounded recursive retries with bounded timeout retry (`maxRetries: 1`).
  - Added strict HTTP `2xx` status validation inside both cloud functions to surface real upstream errors (`401 / 429 / 5xx`).
- **OCR Typo Tolerance**：Rule #4 triggers targeted study advice on both `"微课后测"` and `"微课后侧"` handwritten variations.

---

## Deployment Guide / 快速部署

1. Open this folder in **WeChat DevTools** (`微信开发者工具`).
2. Replace `"YOUR_WECHAT_APPID"` in `project.config.json` with your own Mini Program AppID.
3. Replace `'YOUR_CLOUDBASE_ENV_ID'` in `app.js` with your CloudBase environment ID.
4. Deploy both cloud functions (`cloudfunctions/ocr` and `cloudfunctions/correct`), and configure their environment variables in the CloudBase console (see `.env.example`):
   - `VOLC_ARK_API_KEY`
   - `VOLC_ARK_ENDPOINT_ID`

---

## License

Released under the [MIT License](./LICENSE).