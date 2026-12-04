import type { FirepowerLevel, PersonaConfig, PresetPrompt, SceneType } from '../types';

export const PERSONAS: PersonaConfig[] = [
  {
    id: 'daiyu',
    name: '林黛玉阴阳',
    englishTag: 'TEACUP SAVAGE',
    emoji: '🍵',
    shortDesc: '笑里藏针 · 柔中带刀',
    stampText: '潇湘馆特供',
    accentColor: '#00C896',
    accentBg: '#D6FFF2',
    accentText: '#064E3B',
    shadowColor: '#059669',
    sampleTone: '委婉茶艺、以退为进、句句带刺却挑不出毛病',
  },
  {
    id: 'corporate',
    name: '职场太极王',
    englishTag: 'OFFICE ZEN',
    emoji: '💼',
    shortDesc: '黑话护体 · 礼貌掀桌',
    stampText: '已对齐颗粒度',
    accentColor: '#2563EB',
    accentBg: '#DBEAFE',
    accentText: '#1E3A8A',
    shadowColor: '#1D4ED8',
    sampleTone: '用专业黑话和流程规范反杀，让对方有火发不出',
  },
  {
    id: 'unhinged',
    name: '发疯创飞派',
    englishTag: 'CHAOS MODE',
    emoji: '🌪️',
    shortDesc: '拒绝内耗 · 精神超前',
    stampText: '精神状态极佳',
    accentColor: '#FF3B6B',
    accentBg: '#FFE0E9',
    accentText: '#881337',
    shadowColor: '#E11D48',
    sampleTone: '放弃正常人设，用离谱荒诞的发疯文学直接打断施法',
  },
  {
    id: 'debater',
    name: '逻辑拆台手',
    englishTag: 'LOGIC SNIPER',
    emoji: '🧠',
    shortDesc: '精准反问 · 拆穿双标',
    stampText: '逻辑已击穿',
    accentColor: '#7C3AED',
    accentBg: '#EDE9FE',
    accentText: '#4C1D95',
    shadowColor: '#6D28D9',
    sampleTone: '抓住对方话里的前提漏洞和双重标准，三连反问将军',
  },
  {
    id: 'standup',
    name: '脱口秀暴击',
    englishTag: 'ROAST COMIC',
    emoji: '🎤',
    shortDesc: '幽默吐槽 · 笑死当场',
    stampText: '全场爆灯',
    accentColor: '#FF8A00',
    accentBg: '#FFEDD5',
    accentText: '#7C2D12',
    shadowColor: '#EA580C',
    sampleTone: '像段子手一样用夸张比喻和回调梗，把对方吐槽成笑话',
  },
  {
    id: 'cold',
    name: '高冷降维击',
    englishTag: 'ZERO CHILL',
    emoji: '👑',
    shortDesc: '云淡风轻 · 一剑封喉',
    stampText: '已读乱杀',
    accentColor: '#18181B',
    accentBg: '#FFE135',
    accentText: '#18181B',
    shadowColor: '#18181B',
    sampleTone: '字少事大、情绪零波动，瞬间把对方拉低到不值得回应的维度',
  },
];

export const PERSONA_MAP: Record<PersonaConfig['id'], PersonaConfig> = PERSONAS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<PersonaConfig['id'], PersonaConfig>,
);

export const FIREPOWER_META: Record<
  FirepowerLevel,
  {
    label: string;
    shortLabel: string;
    emoji: string;
    desc: string;
    color: string;
    barPct: number;
  }
> = {
  1: {
    label: 'Lv.1 礼貌点拨',
    shortLabel: '微辣',
    emoji: '🫧',
    desc: '留足体面，点到为止，适合微信群和半熟人',
    color: '#00C896',
    barPct: 28,
  },
  2: {
    label: 'Lv.2 阴阳怪气',
    shortLabel: '中辣',
    emoji: '🌶️',
    desc: '似夸实贬，绵里藏针，对方琢磨三分钟才破防',
    color: '#FFB800',
    barPct: 55,
  },
  3: {
    label: 'Lv.3 精准破防',
    shortLabel: '特辣',
    emoji: '🔥',
    desc: '直戳软肋，反客为主，当场让对话戛然而止',
    color: '#FF5C00',
    barPct: 80,
  },
  4: {
    label: 'Lv.4 核能反杀',
    shortLabel: '爆辣',
    emoji: '💥',
    desc: '火力全开，拒绝内耗，主打一个谁也别想好过',
    color: '#FF2E63',
    barPct: 100,
  },
};

export const SCENE_LABELS: Record<SceneType, string> = {
  workplace_pie: '职场画饼 · 压榨警告',
  family_nag: '亲戚盘问 · 越界催促',
  moral_kidnap: '道德绑架 · 慷他人之慨',
  nitpick_troll: '杠精挑刺 · 键盘侠出没',
  client_absurd: '甲方离谱 · 需求失控',
  excuse_ghosting: '敷衍画饼 · 经典借口',
  mansplain_preach: '爹味说教 · 好为人师',
  humblebrag: '凡尔赛文学 · 暗戳戳炫耀',
  body_shame: '外貌点评 · 边界感缺失',
  lazy_pass: '甩锅推责 · 睁眼说瞎话',
  general: '万能拆台 · 精准狙击',
};

export const PRESET_PROMPTS: PresetPrompt[] = [
  {
    id: 'work-pie',
    label: '职场画饼',
    emoji: '💼',
    scene: 'workplace_pie',
    recommendedPersona: 'corporate',
    text: '年轻人不要太看重钱，要多看重成长和平台给你的机会，加班也是在投资自己。',
  },
  {
    id: 'family-nag',
    label: '亲戚催婚',
    emoji: '🧨',
    scene: 'family_nag',
    recommendedPersona: 'daiyu',
    text: '你看隔壁表姐都二胎了，你一个月工资多少啊？年纪不小了别太挑，差不多就赶紧结了吧。',
  },
  {
    id: 'moral-kidnap',
    label: '道德绑架',
    emoji: '🎭',
    scene: 'moral_kidnap',
    recommendedPersona: 'debater',
    text: '大家都是这么多年朋友了，帮个小忙还要谈钱，计较这么多干嘛，做人别太小气。',
  },
  {
    id: 'troll-nitpick',
    label: '杠精挑刺',
    emoji: '🙄',
    scene: 'nitpick_troll',
    recommendedPersona: 'standup',
    text: '就这？我看也就一般般吧，没啥技术含量，换我上我也能做出来。',
  },
  {
    id: 'client-absurd',
    label: '甲方离谱',
    emoji: '🎨',
    scene: 'client_absurd',
    recommendedPersona: 'unhinged',
    text: '这版感觉还是不够大气，我要那种五彩斑斓的黑，既要极简又要热闹，今天下班前顺手改十版给我看看吧。',
  },
  {
    id: 'ghost-excuse',
    label: '敷衍借口',
    emoji: '💔',
    scene: 'excuse_ghosting',
    recommendedPersona: 'cold',
    text: '我最近真的太忙了，不是故意不回你消息的，你能不能成熟一点别老胡思乱想？',
  },
  {
    id: 'preach-teach',
    label: '爹味说教',
    emoji: '📢',
    scene: 'mansplain_preach',
    recommendedPersona: 'debater',
    text: '我吃过的盐比你吃过的米还多，我这都是为了你好，你现在太年轻，以后就知道听我的没错。',
  },
  {
    id: 'lazy-blame',
    label: '甩锅推责',
    emoji: '🍳',
    scene: 'lazy_pass',
    recommendedPersona: 'corporate',
    text: '这事儿怎么能怪我呢，我以为你已经处理好了，你之前也没专门提醒我啊。',
  },
];

export const IDLE_STICKER_QUOTES = [
  '“忍一时乳腺增生，退一步卵巢囊肿，不如当场嘴替出击。”',
  '“别在洗澡时才想起怎么吵赢，现在就把原话粘贴进来。”',
  '“只要我没有素质，就没有人能用道德绑架我。”',
  '“礼貌是互相的，对方先撤回情商，那我也只好掏出嘴替了。”',
];
