import type {
  AiApiSettings,
  ClapbackResult,
  ClapbackVariant,
  FirepowerLevel,
  PersonaId,
} from '../types';
import { FIREPOWER_META, PERSONA_MAP, SCENE_LABELS } from './personas';
import { analyzeTargetText } from './localClapback';

export async function generateAiClapback(
  targetText: string,
  personaId: PersonaId,
  firepower: FirepowerLevel,
  settings: AiApiSettings,
): Promise<ClapbackResult> {
  const analyzed = analyzeTargetText(targetText);
  const persona = PERSONA_MAP[personaId];
  const fpMeta = FIREPOWER_META[firepower];

  const baseUrl = settings.baseUrl.replace(/\/+$/, '');
  const endpoint = baseUrl.endsWith('/chat/completions')
    ? baseUrl
    : `${baseUrl}/chat/completions`;

  const systemPrompt = `你是「嘴替反击实验室」的首席文案写手，擅长针对别人让人血压飙升的话，生成幽默、犀利、机智、直击痛点的中文回怼。
要求：
1. 必须严格紧扣用户给出的原话内容进行拆解和反击，不能泛泛而谈。
2. 保持风趣机智、讽刺有梗、痛快解气，绝不使用低俗脏话或违法违规内容。
3. 风格流派：${persona.name}（${persona.sampleTone}）。
4. 火力等级：${fpMeta.label}（${fpMeta.desc}）。
5. 严格只返回 JSON，格式如下：
{
  "sceneLabel": "4-8字槽点定性标签",
  "variants": [
    {
      "tacticLabel": "4字战术名",
      "tacticEmoji": "1个emoji",
      "content": "60-130字的一段完整回怼正文，自然流畅、读起来带感",
      "punchline": "一句最出彩的金句摘录（25字内）",
      "damage": 85,
      "sarcasm": 90,
      "elegance": 80,
      "deliveryTip": "一句轻松有趣的发送小建议"
    }
  ]
}
请返回恰好 3 条切入角度各不相同的 variants。`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${settings.apiKey.trim()}`,
    },
    body: JSON.stringify({
      model: settings.model.trim() || 'gpt-4o-mini',
      temperature: 0.9,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `对方说了这句话，请狠狠帮我怼回去：\n「${analyzed.cleaned}」` },
      ],
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`API 请求失败 (${response.status}): ${errText.slice(0, 120)}`);
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const rawContent = data.choices?.[0]?.message?.content?.trim();
  if (!rawContent) {
    throw new Error('模型返回内容为空');
  }

  // Strip optional markdown code fences
  const jsonStr = rawContent
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();

  const parsed = JSON.parse(jsonStr) as {
    sceneLabel?: string;
    variants?: Array<{
      tacticLabel?: string;
      tacticEmoji?: string;
      content?: string;
      punchline?: string;
      damage?: number;
      sarcasm?: number;
      elegance?: number;
      deliveryTip?: string;
    }>;
  };

  if (!Array.isArray(parsed.variants) || parsed.variants.length === 0) {
    throw new Error('模型返回的 JSON 缺少 variants 字段');
  }

  const clamp = (n: number | undefined, fallback: number) =>
    Math.max(15, Math.min(99, Math.round(typeof n === 'number' ? n : fallback)));

  const variants: ClapbackVariant[] = parsed.variants.slice(0, 3).map((v, idx) => ({
    id: `ai-${Date.now()}-${idx}`,
    tacticLabel: v.tacticLabel || `AI 方案 ${idx + 1}`,
    tacticEmoji: v.tacticEmoji || '⚡',
    content: v.content || 'AI 正在组织语言，请再试一次。',
    punchline: v.punchline || (v.content ? v.content.slice(0, 26) : '精准反杀！'),
    metrics: {
      damage: clamp(v.damage, 85),
      sarcasm: clamp(v.sarcasm, 80),
      elegance: clamp(v.elegance, 75),
    },
    deliveryTip: v.deliveryTip || '配上一个礼貌的微笑表情，气场拉满。',
  }));

  return {
    id: `ai-res-${Date.now()}`,
    createdAt: Date.now(),
    targetText: analyzed.cleaned,
    personaId,
    firepower,
    scene: analyzed.scene,
    sceneLabel: parsed.sceneLabel || SCENE_LABELS[analyzed.scene],
    extractedQuote: analyzed.coreQuote,
    source: 'ai',
    variants,
  };
}
