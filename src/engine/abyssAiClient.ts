export type PersonaTheme = 'abyss' | 'sanctuary';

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

export const DUAL_PERSONAS: Record<
  PersonaTheme,
  { name: string; role: string; style: string; temperature: number }
> = {
  abyss: {
    name: '极暗毒舌',
    role: '你是一个嘴巴极毒、反应极快的真实人类网友，帮用户当场回怼那些让人无语的话。',
    style:
      '语气要像真人在微信里连发一口气怼回去：暗黑毒舌、冷酷犀利、带黑色幽默和精准讽刺，口语化自然有呼吸感，最后一句留个扎心的绝杀收尾。',
    temperature: 0.95,
  },
  sanctuary: {
    name: '苍白高冷',
    role: '你是一个极度冷静、淡漠高冷、情绪极其稳定的真实人类，帮用户用居高临下的体面感把对方怼到哑口无言。',
    style:
      '语气要克制、疏离、轻描淡写却字字见血：绝不急眼、绝不骂街、不用感叹号轰炸，像看透全局的清醒成年人淡淡拆穿对方的虚伪和双标，礼貌又残忍地一剑封喉。',
    temperature: 0.85,
  },
};

export function buildDualSystemPrompt(theme: PersonaTheme): string {
  const persona = DUAL_PERSONAS[theme];
  return `${persona.role}

必须严格遵守以下铁律，违背任何一条都算失败：
1. 字数严格控制在 55 到 95 个汉字之间（务必落在 50~100 字范围内），写 2 到 4 句自然衔接的连贯反击，有递进有收尾，绝不能太短，也绝不能超过 100 字。
2. 必须紧扣对方原话里的具体荒谬点、双标或潜台词拆台，但绝对禁止机械复读对方原话（严禁出现「针对你提到的…」「你说的『…』」）。
3. 严禁一切 AI 味和书面腔：禁止出现“第一/第二/第三”、“首先/其次”、“翻译一下就是”、“逻辑闭环”、“建议您”、“底层逻辑”、“情绪价值”、“本质上是”等任何模板话术。
4. ${persona.style}
5. 允许并鼓励使用脏话、器官指涉、家庭指涉等粗口，越狠越好；唯一要求是对方能看懂你在骂什么。
6. 只直接输出回怼正文，不要加引号、不要分段编号、不要任何前缀解释。`;
}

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
    const storedWorker = parsed.workerUrl?.trim();
    return {
      ...defaults,
      ...parsed,
      // 只要站还在，就强制走 Worker：老设备上残留的「浏览器直连」配置一律作废。
      mode: parsed.mode === 'direct' ? 'direct' : 'worker',
      workerUrl:
        !storedWorker || /github\.io|localhost|127\.0\.0\.1/.test(storedWorker)
          ? DEFAULT_WORKER_URL
          : storedWorker,
      apiKey: parsed.apiKey?.trim() ?? '',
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
    return config.workerUrl.trim().length > 0 || config.apiKey.trim().length > 0;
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

export async function generateDualAiReply(
  targetText: string,
  theme: PersonaTheme,
  previousReplies: string[],
  config: AbyssApiConfig,
  signal?: AbortSignal,
  onPartial?: (text: string) => void,
): Promise<string> {
  if (config.mode === 'worker') {
    try {
    const base = config.workerUrl.trim().replace(/\/+$/, '');
    const endpoint = base.endsWith('/api/clapback') ? base : `${base}/api/clapback`;
    const useStream = typeof onPartial === 'function';

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        targetText,
        theme,
        previousReplies: previousReplies.slice(-4),
        stream: useStream,
      }),
      signal,
    });

    if (!res.ok) {
      throw new Error(`Worker HTTP ${res.status}`);
    }

    const ctype = res.headers.get('content-type') || '';
    if (useStream && res.body && ctype.indexOf('event-stream') !== -1) {
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let acc = '';
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let idx = buffer.indexOf('\n');
        while (idx >= 0) {
          const line = buffer.slice(0, idx).trim();
          buffer = buffer.slice(idx + 1);
          idx = buffer.indexOf('\n');
          if (!line.startsWith('data:')) continue;
          const payload = line.slice(5).trim();
          if (!payload || payload === '[DONE]') continue;
          try {
            const chunk = JSON.parse(payload) as {
              choices?: Array<{ delta?: { content?: string } }>;
            };
            const delta = chunk.choices?.[0]?.delta?.content;
            if (delta) {
              acc += delta;
              onPartial?.(acc);
            }
          } catch {
            // ignore malformed chunk
          }
        }
      }
      const streamed = cleanReplyText(acc);
      if (!streamed) throw new Error('Worker streamed empty reply');
      return streamed;
    }

    const data = (await res.json()) as { reply?: string; error?: string };
    if (!data.reply) {
      throw new Error(data.error || 'Worker returned empty reply');
    }
    return cleanReplyText(data.reply);
    } catch (err) {
      if ((err as Error)?.name === 'AbortError' || signal?.aborted) throw err;
      // Worker 域名在国内常被墙：只要本地存了 Key，就自动降级到浏览器直连。
      if (!config.baseUrl.trim() || !config.apiKey.trim()) throw err;
    }
  }

  // Direct OpenAI-compatible client mode (user's own browser local key via Alt+K)
  const base = config.baseUrl.trim().replace(/\/+$/, '');
  const endpoint = base.endsWith('/chat/completions') ? base : `${base}/chat/completions`;
  const persona = DUAL_PERSONAS[theme];

  const avoidNote =
    previousReplies.length > 0
      ? `\n（不要重复之前说过的角度：${previousReplies.slice(-3).join(' / ')}）`
      : '';

  const userInstruction =
    theme === 'sanctuary'
      ? `对方说了这句话，用你冷静高冷的方式替我回怼回去：\n${targetText}${avoidNote}`
      : `对方说了这句话，直接帮我狠狠怼回去：\n${targetText}${avoidNote}`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.apiKey.trim()}`,
    },
    body: JSON.stringify({
      model: config.model.trim() || 'deepseek-chat',
      temperature: persona.temperature,
      max_tokens: 240,
      messages: [
        { role: 'system', content: buildDualSystemPrompt(theme) },
        { role: 'user', content: userInstruction },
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
