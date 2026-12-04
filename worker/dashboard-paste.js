// 直接全选粘贴到 Cloudflare Dashboard -> Workers & Pages -> Create Worker -> Edit code
// 然后在 Worker 的 Settings -> Variables and Secrets 里添加：
//   1. Type 选 Secret，Name 填 AI_API_KEY，Value 填你的 DeepSeek API Key (sk-...)
//   (可选) 想换模型或地址可再加 Text 变量 AI_BASE_URL / AI_MODEL

const ANTI_AI_SYSTEM_PROMPT = `你是一个嘴巴极毒、反应极快的真实人类网友，帮用户当场回怼那些让人无语的话。

必须严格遵守以下铁律，违背任何一条都算失败：
1. 字数严格控制在 55 到 95 个汉字之间（务必落在 50~100 字范围内），写 2 到 4 句自然衔接的连贯反击，有递进有收尾，绝不能太短，也绝不能超过 100 字。
2. 必须紧扣对方原话里的具体荒谬点、双标或潜台词狠狠拆台，但绝对禁止机械复读对方原话（严禁出现「针对你提到的…」「你说的『…』」）。
3. 严禁一切 AI 味和书面腔：禁止出现“第一/第二/第三”、“首先/其次”、“翻译一下就是”、“逻辑闭环”、“建议您”、“底层逻辑”、“情绪价值”、“本质上是”等任何模板话术。
4. 语气要像真人在微信里连发一口气怼回去：暗黑毒舌、冷酷犀利、带黑色幽默和精准讽刺，口语化自然有呼吸感，最后一句留个扎心的绝杀收尾。
5. 绝不使用低俗脏话或违法违规词汇，靠精准吐槽和神比喻把对方干沉默。
6. 只直接输出回怼正文，不要加引号、不要分段编号、不要任何前缀解释。`;

const DEFAULT_ALLOWED_ORIGINS =
  'https://ya-yunyun.github.io,http://127.0.0.1:5173,http://localhost:5173';

function resolveCorsOrigin(request, allowedRaw, requireOrigin) {
  const origin = request.headers.get('Origin');
  if (!origin) return requireOrigin ? null : '*';
  const allowed = (allowedRaw || DEFAULT_ALLOWED_ORIGINS)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return allowed.includes('*') || allowed.includes(origin) ? origin : null;
}

function jsonRes(body, status, corsOrigin) {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  };
  if (corsOrigin) {
    headers['Access-Control-Allow-Origin'] = corsOrigin;
    headers['Vary'] = 'Origin';
  }
  return new Response(JSON.stringify(body), { status, headers });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === 'GET' && url.pathname === '/health') {
      const healthCors = resolveCorsOrigin(request, env.ALLOWED_ORIGINS, false);
      return jsonRes(
        { ok: true, hasKey: Boolean(env.AI_API_KEY), model: env.AI_MODEL || 'deepseek-chat' },
        200,
        healthCors,
      );
    }

    const corsOrigin = resolveCorsOrigin(request, env.ALLOWED_ORIGINS, true);

    if (request.method === 'OPTIONS') {
      if (!corsOrigin) return new Response('Forbidden Origin', { status: 403 });
      return new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': corsOrigin,
          'Access-Control-Allow-Methods': 'POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
          'Access-Control-Max-Age': '86400',
          Vary: 'Origin',
        },
      });
    }

    if (request.method !== 'POST' || url.pathname !== '/api/clapback') {
      return jsonRes({ error: 'Not Found' }, 404, corsOrigin);
    }

    if (!corsOrigin) {
      return jsonRes({ error: 'Origin not allowed' }, 403, null);
    }

    if (!env.AI_API_KEY) {
      return jsonRes({ error: 'Missing AI_API_KEY secret' }, 503, corsOrigin);
    }

    let payload;
    try {
      payload = await request.json();
    } catch {
      return jsonRes({ error: 'Invalid JSON body' }, 400, corsOrigin);
    }

    const targetText =
      typeof payload?.targetText === 'string' ? payload.targetText.trim().slice(0, 320) : '';
    if (!targetText) {
      return jsonRes({ error: 'targetText is required' }, 400, corsOrigin);
    }

    const previousReplies = Array.isArray(payload?.previousReplies)
      ? payload.previousReplies
          .filter((item) => typeof item === 'string')
          .slice(-4)
          .map((s) => s.slice(0, 80))
      : [];

    const avoidNote =
      previousReplies.length > 0
        ? `\n（换个全新角度，不要重复：${previousReplies.join(' / ')}）`
        : '';

    const baseUrl = (env.AI_BASE_URL || 'https://api.deepseek.com/v1').replace(/\/+$/, '');
    const endpoint = baseUrl.endsWith('/chat/completions')
      ? baseUrl
      : `${baseUrl}/chat/completions`;
    const model = env.AI_MODEL || 'deepseek-chat';

    try {
      const upstream = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${env.AI_API_KEY}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.95,
          max_tokens: 240,
          messages: [
            { role: 'system', content: ANTI_AI_SYSTEM_PROMPT },
            {
              role: 'user',
              content: `对方说了这句话，直接帮我狠狠怼回去：\n${targetText}${avoidNote}`,
            },
          ],
        }),
      });

      if (!upstream.ok) {
        return jsonRes({ error: `Upstream AI failed (${upstream.status})` }, 502, corsOrigin);
      }

      const data = await upstream.json();
      const rawReply = data?.choices?.[0]?.message?.content?.trim();
      if (!rawReply) {
        return jsonRes({ error: 'Empty AI response' }, 502, corsOrigin);
      }

      const reply = rawReply
        .replace(/^[“"「『]+/, '')
        .replace(/[”"」』]+$/, '')
        .replace(/^回怼[:：]\s*/, '')
        .trim();

      return jsonRes({ reply }, 200, corsOrigin);
    } catch {
      return jsonRes({ error: 'Internal proxy error' }, 500, corsOrigin);
    }
  },
};
