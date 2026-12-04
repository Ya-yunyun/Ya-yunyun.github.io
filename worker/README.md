# Ya_yunyun Clapback Cloudflare Worker

专为「反怼一切 · 极暗深渊（黑红 UI）」设计的安全后端中转，API Key 只存在 Cloudflare Secrets 里，绝不暴露在 GitHub Pages 前端源码中。

## 3 步部署上线（每天免费 10 万次请求）

```powershell
cd C:\Users\Administrator\.gemini\antigravity\scratch\clapback-lab\worker

# 1. 登录你的 Cloudflare 账号（会弹出浏览器授权）
npx.cmd wrangler login

# 2. 安全写入你的 DeepSeek / OpenAI API Key（不会写入代码）
npx.cmd wrangler secret put AI_API_KEY

# 3. 一键部署 Worker
npx.cmd wrangler deploy
```

部署完成后会得到类似地址：
`https://ya-yunyun-clapback-api.<你的子域>.workers.dev`

### 接入网页的两种方式
1. **公网所有人共享（推荐）**：把上面 Worker 地址告诉我，我帮你写进前端环境变量并推送，之后全世界任何人打开 `https://ya-yunyun.github.io/` 切到黑屏都能免填 Key 直接调用你的 AI！
2. **立即在页面上体验**：在网页里按 **`Alt + K`**（或双击 `byYA_YUNYUN`），粘贴 Worker 地址点保存即可。

> 如改用其他 OpenAI 兼容模型（如 OpenAI、硅基流动、Kimi、Gemini 兼容网关），直接修改 `wrangler.jsonc` 里的 `AI_BASE_URL` 和 `AI_MODEL` 后重新运行 `npx.cmd wrangler deploy` 即可。
