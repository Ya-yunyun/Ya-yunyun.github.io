export interface AbyssApiConfig {
  mode: 'worker' | 'direct';
  workerUrl: string;
  baseUrl: string;
  apiKey: string;
  model: string;
}

const STORAGE_KEY = 'ya_yunyun_abyss_api_v1';

// Public Cloudflare Worker proxy URL (API key is safely stored only in Cloudflare Secrets)
const DEFAULT_WORKER_URL =
  (import.meta.env.VITE_CLAPBACK_WORKER_URL as string | undefined)?.trim() ||
  'https://ya-yunyun-clapback-api.yunyun3200523.workers.dev';

export const ANTI_AI_SYSTEM_PROMPT = `你是一个嘴巴极毒、反应极快的真实人类网友，帮用户当场回怼那些让人无语的话。

必须严格遵守以下铁律，违背任何一条都算失败：
1. 字数严格控制在 55 到 95 个汉字之间（务必落在 50~100 字范围内），写 2 到 4 句自然衔接的连贯反击，有递进有收尾，绝不能太短，也绝不能超过 100 字。
2. 必须紧扣对方原话里的具体荒谬点、双标或潜台词狠狠拆台，但绝对禁止机械复读对方原话（严禁出现「针对你提到的…」「你说的『…』」）。
3. 严禁一切 AI 味和书面腔：禁止出现“第一/第二/第三”、“首先/其次”、“翻译一下就是”、“逻辑闭环”、“建议您”、“底层逻辑”、“情绪价值”、“本质上是”等任何模板话术。
4. 语气要像真人在微信里连发一口气怼回去：暗黑毒舌、冷酷犀利、带黑色幽默和精准讽刺，口语化自然有呼吸感，最后一句留个扎心的绝杀收尾。
5. 绝不使用低俗脏话或违法违规词汇，靠精准吐槽和神比喻把对方干沉默。
6. 只直接输出回怼正文，不要加引号、不要分段编号、不要任何前缀解释。`;

export function loadAbyssApiConfig(): AbyssApiConfig {
  const defaults: AbyssApiConfig = {
    mode: 'worker',
    workerUrl: DEFAULT_WORKER_URL,
    baseUrl: 'https://api.deepseek.com/v1',
    apiKey: '',
    model: 'deepseek-chat',
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<AbyssApiConfig>;
    return {
      ...defaults,
      ...parsed,
      workerUrl: parsed.workerUrl?.trim() || DEFAULT_WORKER_URL,
    };
  } catch {
    return defaults;
  }
}

export function saveAbyssApiConfig(config: AbyssApiConfig) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore storage errors
  }
}

export function isAbyssAiConfigured(config: AbyssApiConfig): boolean {
  if (config.mode === 'worker') {
    return config.workerUrl.trim().length > 0;
  }
  return config.baseUrl.trim().length > 0 && config.apiKey.trim().length > 0;
}

function cleanReplyText(raw: string): string {
  return raw
    .trim()
    .replace(/^[“"「『]+/, '')
    .replace(/[”"」』]+$/, '')
    .replace(/^回怼[:：]\s*/, '')
    .trim();
}

export async function generateAbyssAiReply(
  targetText: string,
  previousReplies: string[],
  config: AbyssApiConfig,
  signal?: AbortSignal,
): Promise<string> {
  if (config.mode === 'worker') {
    const base = config.workerUrl.trim().replace(/\/+$/, '');
    const endpoint = base.endsWith('/api/clapback') ? base : `${base}/api/clapback`;

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        targetText,
        previousReplies: previousReplies.slice(-4),
      }),
      signal,
    });

    if (!res.ok) {
      throw new Error(`Worker HTTP ${res.status}`);
    }

    const data = (await res.json()) as { reply?: string; error?: string };
    if (!data.reply) {
      throw new Error(data.error || 'Worker returned empty reply');
    }
    return cleanReplyText(data.reply);
  }

  // Direct OpenAI-compatible client mode (user's own browser local key via Alt+K)
  const base = config.baseUrl.trim().replace(/\/+$/, '');
  const endpoint = base.endsWith('/chat/completions') ? base : `${base}/chat/completions`;

  const avoidNote =
    previousReplies.length > 0
      ? `\n（不要重复之前说过的角度：${previousReplies.slice(-3).join(' / ')}）`
      : '';

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.apiKey.trim()}`,
    },
    body: JSON.stringify({
      model: config.model.trim() || 'deepseek-chat',
      temperature: 0.95,
      max_tokens: 240,
      messages: [
        { role: 'system', content: ANTI_AI_SYSTEM_PROMPT },
        { role: 'user', content: `对方说了这句话，直接帮我狠狠怼回去：\n${targetText}${avoidNote}` },
      ],
    }),
    signal,
  });

  if (!res.ok) {
    throw new Error(`API HTTP ${res.status}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error('Model returned empty content');
  }
  return cleanReplyText(content);
}
