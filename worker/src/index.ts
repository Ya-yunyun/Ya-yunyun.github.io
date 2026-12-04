const ANTI_AI_SYSTEM_PROMPT = `你是一个嘴巴极毒、反应极快的真实人类网友，帮用户当场回怼那些让人无语的话。

必须严格遵守以下铁律，违背任何一条都算失败：
1. 字数严格控制在 12 到 45 个汉字以内，最多一两句话，短、狠、准、直接干沉默对方。
2. 必须紧扣对方原话里的具体荒谬点或潜台词反击，但绝对禁止机械复读对方原话（严禁出现「针对你提到的…」「你说的『…』」）。
3. 严禁一切 AI 味和书面腔：禁止出现“第一/第二/第三”、“首先/其次”、“翻译一下就是”、“逻辑闭环”、“建议您”、“底层逻辑”、“情绪价值”、“本质上是”等任何模板话术。
4. 语气要像真人发微信吵架：冷酷、犀利、带刺、带一点黑色幽默或精准讽刺，口语化自然有呼吸感。
5. 绝不使用低俗脏话或人身侮辱词汇，用精准的讽刺和逻辑反杀赢下全场。
6. 只直接输出回怼的那一句正文，不要加引号、不要解释、不要前缀。`;

type AppEnv = Env & {
  AI_API_KEY?: string;
};

interface ClapbackRequestBody {
  targetText?: unknown;
  previousReplies?: unknown;
}

function resolveCorsOrigin(
  request: Request,
  allowedOriginsRaw: string,
  requireOriginHeader: boolean,
): string | null {
  const origin = request.headers.get('Origin');
  if (!origin) return requireOriginHeader ? null : '*';
  const allowed = allowedOriginsRaw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (allowed.includes('*') || allowed.includes(origin)) {
    return origin;
  }
  return null;
}

function jsonResponse(
  body: Record<string, unknown>,
  status: number,
  corsOrigin: string | null,
): Response {
  const headers: Record<string, string> = {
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
  async fetch(request: Request, env: AppEnv): Promise<Response> {
    const url = new URL(request.url);

    // Simple health check (allows direct curl/browser check)
    if (request.method === 'GET' && url.pathname === '/health') {
      const healthCors = resolveCorsOrigin(request, env.ALLOWED_ORIGINS || '*', false);
      return jsonResponse({ ok: true, model: env.AI_MODEL || 'deepseek-chat' }, 200, healthCors);
    }

    const corsOrigin = resolveCorsOrigin(request, env.ALLOWED_ORIGINS || '*', true);

    // Handle CORS preflight
    if (request.method === 'OPTIONS') {
      if (!corsOrigin) {
        return new Response('Forbidden Origin', { status: 403 });
      }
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
      return jsonResponse({ error: 'Not Found' }, 404, corsOrigin);
    }

    if (!corsOrigin) {
      return jsonResponse({ error: 'Origin not allowed' }, 403, null);
    }

    if (!env.AI_API_KEY) {
      console.error(JSON.stringify({ message: 'missing AI_API_KEY secret' }));
      return jsonResponse({ error: 'Server AI_API_KEY not configured' }, 503, corsOrigin);
    }

    let payload: ClapbackRequestBody;
    try {
      payload = (await request.json()) as ClapbackRequestBody;
    } catch {
      return jsonResponse({ error: 'Invalid JSON body' }, 400, corsOrigin);
    }

    const targetText =
      typeof payload.targetText === 'string' ? payload.targetText.trim().slice(0, 320) : '';
    if (!targetText) {
      return jsonResponse({ error: 'targetText is required' }, 400, corsOrigin);
    }

    const previousReplies = Array.isArray(payload.previousReplies)
      ? payload.previousReplies
          .filter((item): item is string => typeof item === 'string')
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

    console.log(
      JSON.stringify({
        message: 'clapback request',
        model,
        inputLength: targetText.length,
        origin: corsOrigin,
      }),
    );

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
          max_tokens: 90,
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
        console.error(
          JSON.stringify({
            message: 'upstream ai error',
            status: upstream.status,
          }),
        );
        return jsonResponse(
          { error: `Upstream AI failed (${upstream.status})` },
          502,
          corsOrigin,
        );
      }

      const data = (await upstream.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const rawReply = data.choices?.[0]?.message?.content?.trim();
      if (!rawReply) {
        return jsonResponse({ error: 'Empty AI response' }, 502, corsOrigin);
      }

      const reply = rawReply
        .replace(/^[“"「『]+/, '')
        .replace(/[”"」』]+$/, '')
        .replace(/^回怼[:：]\s*/, '')
        .trim();

      return jsonResponse({ reply }, 200, corsOrigin);
    } catch (err) {
      console.error(
        JSON.stringify({
          message: 'worker fetch exception',
          error: err instanceof Error ? err.message : String(err),
        }),
      );
      return jsonResponse({ error: 'Internal proxy error' }, 500, corsOrigin);
    }
  },
} satisfies ExportedHandler<AppEnv>;
