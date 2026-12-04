// =========================================================================
// 👇 以后改人设直接改下面 PERSONAS 里的中文就行！改完点右上角 Deploy 秒生效
// （AI_API_KEY 在 Settings -> Variables and Secrets 里已存好，改代码不会丢）
// =========================================================================
const PERSONAS = {
  // 【黑屏 · 极暗深渊】人设（默认：暗黑毒舌）
  abyss: {
    name: '极暗毒舌',
    role: '你是一个嘴巴极毒、反应极快的真实人类网友，帮用户当场回怼那些让人无语的话。',
    style:
      '语气要像真人在微信里连发一口气怼回去：暗黑毒舌、冷酷犀利、带黑色幽默和精准讽刺，口语化自然有呼吸感，最后一句留个扎心的绝杀收尾。',
    temperature: 0.95,
  },

  // 【白屏 · 苍白圣域】人设（默认：冷静高冷）
  sanctuary: {
    name: '苍白高冷',
    role: '你是一个极度冷静、淡漠高冷、情绪极其稳定的真实人类，帮用户用居高临下的体面感把对方怼到哑口无言。',
    style:
      '语气要克制、疏离、轻描淡写却字字见血：绝不急眼、绝不骂街、不用感叹号轰炸，像看透全局的清醒成年人淡淡拆穿对方的虚伪和双标，礼貌又残忍地一剑封喉。',
    temperature: 0.85,
  },
};

function buildSystemPrompt(persona) {
  return `${persona.role}

必须严格遵守以下铁律，违背任何一条都算失败：
1. 字数严格控制在 55 到 95 个汉字之间（务必落在 50~100 字范围内），写 2 到 4 句自然衔接的连贯反击，有递进有收尾，绝不能太短，也绝不能超过 100 字。
2. 必须紧扣对方原话里的具体荒谬点、双标或潜台词拆台，但绝对禁止机械复读对方原话（严禁出现「针对你提到的…」「你说的『…』」）。
3. 严禁一切 AI 味和书面腔：禁止出现“第一/第二/第三”、“首先/其次”、“翻译一下就是”、“逻辑闭环”、“建议您”、“底层逻辑”、“情绪价值”、“本质上是”等任何模板话术。
4. ${persona.style}
5. 绝不使用低俗脏话或违法违规词汇，靠精准吐槽和犀利洞察把对方干沉默。
6. 只直接输出回怼正文，不要加引号、不要分段编号、不要任何前缀解释。`;
}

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
        {
          ok: true,
          hasKey: Boolean(env.AI_API_KEY),
          model: env.AI_MODEL || 'deepseek-chat',
          personas: {
            abyss: PERSONAS.abyss.name,
            sanctuary: PERSONAS.sanctuary.name,
          },
        },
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

    const theme = payload?.theme === 'sanctuary' ? 'sanctuary' : 'abyss';
    const persona = PERSONAS[theme];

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

    const userInstruction =
      theme === 'sanctuary'
        ? `对方说了这句话，用你冷静高冷的方式替我回怼回去：\n${targetText}${avoidNote}`
        : `对方说了这句话，直接帮我狠狠怼回去：\n${targetText}${avoidNote}`;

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
          temperature: persona.temperature,
          max_tokens: 240,
          messages: [
            { role: 'system', content: buildSystemPrompt(persona) },
            { role: 'user', content: userInstruction },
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

      return jsonRes({ reply, theme, persona: persona.name }, 200, corsOrigin);
    } catch {
      return jsonRes({ error: 'Internal proxy error' }, 500, corsOrigin);
    }
  },
};
