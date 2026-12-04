import type {
  ClapbackResult,
  ClapbackVariant,
  FirepowerLevel,
  PersonaId,
  SceneType,
} from '../types';
import { SCENE_LABELS } from './personas';

interface AnalyzedInput {
  raw: string;
  cleaned: string;
  clauses: string[];
  coreQuote: string;
  claimFragment: string;
  scene: SceneType;
  isQuestion: boolean;
  isCommand: boolean;
  isOpinion: boolean;
  isShort: boolean;
  isLong: boolean;
  mentionsYou: boolean;
  matchedKeywords: string[];
}

interface SceneRule {
  scene: SceneType;
  keywords: string[];
  weight?: number;
}

const SCENE_RULES: SceneRule[] = [
  {
    scene: 'workplace_pie',
    keywords: [
      '加班',
      '画饼',
      '年轻人',
      '不要太看重钱',
      '看重钱',
      '谈钱',
      '平台',
      '成长',
      '福报',
      '老板',
      '领导',
      '公司',
      '团队',
      '狼性',
      '格局',
      '投资自己',
      '奉献',
      '绩效',
      '弹性工作',
      '吃苦',
      '熬夜干',
      '无偿',
    ],
  },
  {
    scene: 'family_nag',
    keywords: [
      '催婚',
      '结婚',
      '找对象',
      '对象',
      '男朋友',
      '女朋友',
      '二胎',
      '生孩子',
      '买房',
      '工资多少',
      '考公',
      '编制',
      '表姐',
      '表哥',
      '隔壁',
      '年纪不小',
      '年纪大',
      '挑什么',
      '安定',
      '相亲',
      '亲戚',
    ],
  },
  {
    scene: 'moral_kidnap',
    keywords: [
      '都是朋友',
      '一家人',
      '帮个小忙',
      '帮个忙',
      '小气',
      '计较',
      '大度',
      '让着',
      '礼让',
      '顺手',
      '白嫖',
      '免费',
      '不就是',
      '至于吗',
      '开个玩笑',
      '玩笑都开不起',
      '忍忍',
      '懂事',
      '吃亏是福',
      '能者多劳',
      '帮一下',
    ],
  },
  {
    scene: 'nitpick_troll',
    keywords: [
      '就这',
      '一般般',
      '也就那样',
      '换我上',
      '我也能行',
      '我也能做',
      '没啥技术含量',
      '差远了',
      '不过如此',
      '看不上',
      '垃圾',
      '无聊',
      '也就这样',
      '吹过头',
      '过誉',
      '配吗',
      '啥也不是',
    ],
  },
  {
    scene: 'client_absurd',
    keywords: [
      '甲方',
      '五彩斑斓',
      '大气',
      '高端',
      '上档次',
      'logo',
      'LOGO',
      'Logo',
      '改一版',
      '改十版',
      '第一版',
      '初版',
      '感觉不对',
      '说不上来',
      '再调调',
      '预算有限',
      '顺手改',
      '今天下班前',
      '明天要',
      '极简又',
    ],
  },
  {
    scene: 'excuse_ghosting',
    keywords: [
      '太忙',
      '没看见',
      '不是故意',
      '别多想',
      '胡思乱想',
      '下次一定',
      '改天',
      '忘了回',
      '没看手机',
      '你能不能成熟',
      '别闹',
      '你想太多',
      '有空再说',
      '最近好累',
    ],
  },
  {
    scene: 'mansplain_preach',
    keywords: [
      '为你好',
      '为了你好',
      '听我的',
      '吃过的盐',
      '过来人',
      '你不懂',
      '教你',
      '太年轻',
      '太天真',
      '不成熟',
      '情商低',
      '社会教你',
      '以后你就懂',
      '听劝',
      '格局小',
    ],
  },
  {
    scene: 'humblebrag',
    keywords: [
      '随便考考',
      '也没多少',
      '才赚',
      '好烦啊',
      '居然第一',
      '都胖了',
      '吃不胖',
      '没怎么努力',
      '不小心就',
      '才几万',
      '也就买了',
    ],
  },
  {
    scene: 'body_shame',
    keywords: [
      '胖了',
      '减肥',
      '太瘦',
      '黑了',
      '显老',
      '不好看',
      '丑',
      '穿得',
      '打扮',
      '长痘',
      '身高',
      '矮',
      '颜值',
      '素颜',
      '身材',
    ],
  },
  {
    scene: 'lazy_pass',
    keywords: [
      '怎么能怪我',
      '不怪我',
      '我以为',
      '没提醒我',
      '你没说',
      '不关我事',
      '不是我',
      '没办法',
      '忘了',
      '本来就是你',
      '凭什么我',
    ],
  },
];

// Keep a rolling window of recently used generator IDs to avoid repeats on reroll
const recentTemplateHistory: string[] = [];
const MAX_HISTORY = 18;

function markTemplateUsed(id: string) {
  recentTemplateHistory.push(id);
  if (recentTemplateHistory.length > MAX_HISTORY) {
    recentTemplateHistory.shift();
  }
}

function cleanText(text: string): string {
  return text.trim().replace(/\s+/g, ' ');
}

function trimQuotesAndPunct(text: string): string {
  return text
    .trim()
    .replace(/^[“"「『（(【\[]+/, '')
    .replace(/[”"」』）)】\]，。！？、；：,.!?;:~～]+$/, '')
    .trim();
}

function extractCoreQuote(raw: string, clauses: string[]): string {
  const cleaned = trimQuotesAndPunct(raw);
  if (cleaned.length <= 24) return cleaned;

  // Prefer a punchy mid-length clause that carries strong attitude or trigger words
  const attitudeWords = [
    '应该',
    '就该',
    '不要',
    '别',
    '觉得',
    '以为',
    '就是',
    '居然',
    '必须',
    '怎么',
    '凭什么',
    '太',
    '一般',
    '小气',
    '为你好',
    '大气',
    '太忙',
    '加班',
    '钱',
  ];

  const scored = clauses
    .map((c) => trimQuotesAndPunct(c))
    .filter((c) => c.length >= 4)
    .map((c) => {
      let score = 0;
      for (const w of attitudeWords) {
        if (c.includes(w)) score += 3;
      }
      if (c.length >= 7 && c.length <= 22) score += 2;
      return { c, score };
    })
    .sort((a, b) => b.score - a.score);

  if (scored.length > 0) {
    const best = scored[0].c;
    return best.length > 26 ? `${best.slice(0, 24)}…` : best;
  }

  return `${cleaned.slice(0, 22)}…`;
}

function extractClaimFragment(cleaned: string, coreQuote: string): string {
  const opinionMatch = cleaned.match(
    /(?:我觉得|我认为|我感觉|其实|说白了|我看)([^，。！？；,.!?;]{3,24})/,
  );
  if (opinionMatch?.[1]) {
    return trimQuotesAndPunct(opinionMatch[1]);
  }
  const shouldMatch = cleaned.match(
    /(?:应该|就该|必须|一定要|能不能)([^，。！？；,.!?;]{3,22})/,
  );
  if (shouldMatch?.[1]) {
    return trimQuotesAndPunct(shouldMatch[0]);
  }
  return coreQuote;
}

export function analyzeTargetText(input: string): AnalyzedInput {
  const cleaned = cleanText(input);
  const clauses = cleaned
    .split(/[，。！？；\n,.!?;]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  let bestScene: SceneType = 'general';
  let bestScore = 0;
  let bestKeywords: string[] = [];

  for (const rule of SCENE_RULES) {
    const hits: string[] = [];
    for (const kw of rule.keywords) {
      if (cleaned.toLowerCase().includes(kw.toLowerCase())) {
        hits.push(kw);
      }
    }
    const score = hits.length * (rule.weight ?? 1);
    if (score > bestScore) {
      bestScore = score;
      bestScene = rule.scene;
      bestKeywords = hits;
    }
  }

  const coreQuote = extractCoreQuote(cleaned, clauses);
  const claimFragment = extractClaimFragment(cleaned, coreQuote);

  return {
    raw: input,
    cleaned,
    clauses,
    coreQuote,
    claimFragment,
    scene: bestScene,
    isQuestion: /[？?]|(为什么|凭什么|怎么能|难道|是不是|吗$)/.test(cleaned),
    isCommand: /(应该|就该|必须|一定要|赶紧|别太|别老|能不能|听我的|给我)/.test(cleaned),
    isOpinion: /(觉得|认为|感觉|我看|一般|不过如此|不好|太差|其实)/.test(cleaned),
    isShort: cleaned.length <= 12,
    isLong: cleaned.length >= 42,
    mentionsYou: cleaned.includes('你'),
    matchedKeywords: bestKeywords,
  };
}

interface TemplateEntry {
  id: string;
  tacticLabel: string;
  tacticEmoji: string;
  deliveryTip: string;
  render: (a: AnalyzedInput, fp: FirepowerLevel) => { text: string; punchline: string };
}

function spiceTail(
  fp: FirepowerLevel,
  tails: [string, string, string, string],
): string {
  return tails[fp - 1];
}

// Scene-specific sharp commentary snippets that seamlessly weave into any persona!
const SCENE_HOOKS: Record<
  SceneType,
  {
    diagnosis: string;
    translation: string;
    counterImage: string;
    reframe: string;
  }
> = {
  workplace_pie: {
    diagnosis: '把白嫖包装成福报，把画饼吹成米其林三星',
    translation: '钱我不想多给，命你得多往里搭',
    counterImage: '你画的这张饼又大又圆，可惜银行还房贷不收精神食粮',
    reframe: '既然这么看重成长和机会，要不您先把年终奖让出来，换我给您提供一次深刻的人生历练',
  },
  family_nag: {
    diagnosis: '借着关心的壳子，行精准踩边界之实',
    translation: '我手头闲着没事，急需拿你的人生指标来找点存在感',
    counterImage: '您对我人生进度的关心程度，比我亲妈查我高考分数还紧迫',
    reframe: '要不这样，您要是能把彩礼嫁妆或者首付赞助到位，我立刻把人生进度条拉到您满意',
  },
  moral_kidnap: {
    diagnosis: '站着说话不腰疼，精准实现“慷他人之慨”',
    translation: '占便宜的时候我们是一家人，算账的时候就怪你太小气',
    counterImage: '你这算盘珠子打得啪啪响，隔着三条街都快崩我脸上了',
    reframe: '既然感情这么深、格局这么大，那这次换你吃亏成全我呗，反正你肯定不计较对吧',
  },
  nitpick_troll: {
    diagnosis: '零成本当裁判，全自动开启键盘评审模式',
    translation: '我虽然啥也没干出来，但并不妨碍我指点江山',
    counterImage: '你嘴上开挂的样子特别像世界冠军，唯一缺点就是从来不上场',
    reframe: '行啊，舞台和话筒都腾给你，等你把神作端上来，我第一个给你鼓掌磕头',
  },
  client_absurd: {
    diagnosis: '用互相矛盾的形容词，挑战人类物理法则',
    translation: '我也不知道我要啥，但我要你在零预算里变出奇迹',
    counterImage: '你这需求写得像玄学咒语，牛顿看了都要掀棺材板给你点个赞',
    reframe: '需求可以无限发散，但预算和工期得跟着一起发散，咱们先谈加钱再谈灵感行不行',
  },
  excuse_ghosting: {
    diagnosis: '把敷衍说得像日理万机，顺手还倒打一耙',
    translation: '我只是懒得搭理你，顺便希望你别拆穿我还得夸我体面',
    counterImage: '你忙得连回三个字的时间都没有，却总能精准挤出时间刷朋友圈和教育我成熟',
    reframe: '既然你忙到连回个消息都要透支生命，那咱们是不是直接单方面散会更省你时间',
  },
  mansplain_preach: {
    diagnosis: '免费开设人生大讲堂，主打一个没人报名也硬讲',
    translation: '我不管你需不需要，反正今天你必须听我过一把导师瘾',
    counterImage: '您吃过的盐确实多，怪不得一开口咸得人直想喝水',
    reframe: '既然这么热爱当人生导师，要不您先开个付费专栏，看看除了您自己还有谁肯交学费',
  },
  humblebrag: {
    diagnosis: '表面云淡风轻诉苦，实则精准投放炫耀信号弹',
    translation: '快夸我快羡慕我，我铺垫了三百字可不是为了听你安慰我',
    counterImage: '你这凡尔赛起手式太丝滑了，差点把我眼睛闪出重影',
    reframe: '这么沉重又优秀的烦恼，要不我给你鼓三分钟掌，帮您把这份骄傲彻底释放出来',
  },
  body_shame: {
    diagnosis: '拿着放大镜审视别人，却把礼貌忘在了家里',
    translation: '我嘴闲着没事干，顺手拿你的外表穿搭练练评价手感',
    counterImage: '我怎么穿、长什么样都是我自己的事，倒是这份毫无边界感的点评，挺影响市容的',
    reframe: '我家镜子好端端地挂着，哪敢劳烦您自费担任野生审美巡查员呢',
  },
  lazy_pass: {
    diagnosis: '出事秒变甩锅侠，失忆速度堪称医学奇迹',
    translation: '功劳我能想起来领，责任我一律“我以为”',
    counterImage: '你这口锅甩得又快又稳，国足前锋传球都没你这么果断',
    reframe: '咱们成年人做事看聊天记录不看“我以为”，要不我现在把截图甩出来帮你恢复一下记忆',
  },
  general: {
    diagnosis: '语气挺足、结论挺满，唯独逻辑还留在原地热身',
    translation: '我先抢占话语权，至于合不合理你先别管',
    counterImage: '你这话听着掷地有声，细品一下含金量全在标点符号里',
    reframe: '按你这套标准反推到你自己头上，你先试试看能不能笑着接住',
  },
};

function buildStructureObservation(a: AnalyzedInput): string {
  if (a.isShort) {
    return `一共才 ${a.cleaned.length} 个字，信息量约等于零，气人效率倒是拉满了`;
  }
  if (a.isLong) {
    return `好家伙洋洋洒洒写了一大段，我拿放大镜找了半天，愣是没找出一句站得住脚的`;
  }
  if (a.isQuestion) {
    return `自己不先反思，倒学会拿反问句来审讯别人了`;
  }
  if (a.isCommand) {
    return `好大的口气，不知道的还以为你手握我的人生遥控器呢`;
  }
  if (a.isOpinion) {
    return `把个人偏见当成宇宙真理来宣布，这份自信确实罕见`;
  }
  return `张口就来得这么顺溜，平时肯定没少在脑子里演练`;
}

const PERSONA_TEMPLATES: Record<PersonaId, TemplateEntry[]> = {
  daiyu: [
    {
      id: 'daiyu-1',
      tacticLabel: '温柔插刀',
      tacticEmoji: '🍵',
      deliveryTip: '发送后附带一个「😌」或「🍵」，茶香四溢，伤害翻倍。',
      render: (a, fp) => {
        const hook = SCENE_HOOKS[a.scene];
        const tail = spiceTail(fp, [
          '罢了，许是我愚钝，担不起您这份高见。',
          '早知您这么会替别人打算，我就不该长这两只耳朵了。',
          '您这嘴要是实在闲得慌，不如去村口替大鹅主持公道，何必专程来膈应我呢？',
          '我原以为只有戏台上的角儿才这么会颠倒黑白，今日见了您，才知戏文还是写保守了。',
        ]);
        const punchline = `早知您这么擅长「${a.coreQuote}」，我就不该多嘴问这一句了。`;
        return {
          text: `哎哟，听您说出「${a.coreQuote}」这话，倒是我不懂事了。细品下来，您这是${hook.diagnosis}呢——翻成大白话，可不就是「${hook.translation}」？${tail}`,
          punchline,
        };
      },
    },
    {
      id: 'daiyu-2',
      tacticLabel: '以退为进',
      tacticEmoji: '🌸',
      deliveryTip: '语气越轻柔，杀伤力越延迟，对方越想越气。',
      render: (a, fp) => {
        const hook = SCENE_HOOKS[a.scene];
        const tail = spiceTail(fp, [
          '也罢，我就权当听了段评书，笑一笑便过去了。',
          '难为您费这么多唇舌，只是这话留着说给自己听，岂不更合身？',
          '您要是真这么大度通透，${hook.reframe}，看您还笑不笑得出来？'.replace(
            '${hook.reframe}',
            hook.reframe,
          ),
          '可别再费心替我操心了，您自己那点分寸感还没找齐呢，倒先来给别人开方子，真让人替您脸红。',
        ]);
        const punchline = '这话留着说给自己听，岂不更合身？';
        return {
          text: `我就知道，别人说不出「${a.coreQuote}」这么体贴入微的话，偏生您一张口就让人大开眼界。${hook.counterImage}。${tail}`,
          punchline,
        };
      },
    },
    {
      id: 'daiyu-3',
      tacticLabel: '阴阳捧杀',
      tacticEmoji: '🪭',
      deliveryTip: '适合群聊，明着夸对方，暗着让全群人看懂笑点。',
      render: (a, fp) => {
        const obs = buildStructureObservation(a);
        const tail = spiceTail(fp, [
          '真是委屈您屈尊降贵来指点我了。',
          '像您这样严于律人、宽以待己的奇才，如今可不多见了。',
          '这么好的口才不去写春晚小品，偏要在我这儿演苦情戏，真是埋没了您。',
          '您要是哪天不小心把自己说感动了，记得多喝两杯热水，别呛着那颗高贵的心。',
        ]);
        const punchline = '像您这样严于律人、宽以待己的奇才，如今可不多见了。';
        return {
          text: `瞧瞧您这话说的——「${a.claimFragment}」，${obs}。我是断然说不出这样清奇的道理的，毕竟我脸皮薄，学不来这般收放自如。${tail}`,
          punchline,
        };
      },
    },
    {
      id: 'daiyu-4',
      tacticLabel: '反客为主',
      tacticEmoji: '🫖',
      deliveryTip: '温柔把球踢回去，让对方自己解释自己的双标。',
      render: (a, fp) => {
        const hook = SCENE_HOOKS[a.scene];
        const tail = spiceTail(fp, [
          '您要不先示范一下，我也好跟着学学？',
          '这话您自己信吗？反正我听完只觉得茶凉得挺快。',
          '真不是我不识抬举，实在是你这张大饼我胃小咽不下，您还是自己留着细品吧。',
          '往后这种高论，您还是写进日记里独自欣赏吧，拿出来见光怪让人替您尴尬的。',
        ]);
        const punchline = `${hook.reframe}？`;
        return {
          text: `原来在您眼里，「${a.coreQuote}」竟是天经地义的事呀。那我也跟着学一句：${hook.reframe}？${tail}`,
          punchline,
        };
      },
    },
  ],

  corporate: [
    {
      id: 'corp-1',
      tacticLabel: '颗粒度对齐',
      tacticEmoji: '💼',
      deliveryTip: '适合工作群/钉钉/飞书，礼貌到领导都挑不出刺，却稳稳立住边界。',
      render: (a, fp) => {
        const hook = SCENE_HOOKS[a.scene];
        const tail = spiceTail(fp, [
          '建议咱们先拉齐权责边界，再推进下一步动作，感谢配合。',
          '如果没有配套资源和明确回报，这类单向情绪输出我这边暂时无法承接，辛苦理解。',
          '咱们职场讲的是等价交换不是慈善赋能，您这边如果只输出观点不输出资源，那这轮沟通我先做降级处理了。',
          '复盘一下：您的需求颗粒度极粗、可行性为零、情绪价值为负，建议您先内部闭环消化，别再跨部门污染带宽。',
        ]);
        const punchline = '只输出观点不输出资源，这轮沟通我先做降级处理。';
        return {
          text: `收到你关于「${a.coreQuote}」的同步。不过从底层逻辑拆解，你这段表述本质上是在${hook.diagnosis}，翻译成业务语言就是「${hook.translation}」。${tail}`,
          punchline,
        };
      },
    },
    {
      id: 'corp-2',
      tacticLabel: '流程挡箭牌',
      tacticEmoji: '📊',
      deliveryTip: '用“排期、ROI、闭环”降维沟通，专治无理要求和甩锅。',
      render: (a, fp) => {
        const hook = SCENE_HOOKS[a.scene];
        const tail = spiceTail(fp, [
          '方便的话把可行性方案和资源清单发我邮箱，我再评估排期。',
          '目前来看该提议 ROI 严重倒挂，建议你先跑通自己的逻辑闭环再来找我对齐。',
          `这边建议你把「${a.coreQuote}」写成书面提案并签字兜底，否则我一律按无效噪音归档。`,
          '非常抱歉，我的工作流不支持为毫无依据的拍脑袋发言买单，建议您直接向许愿池提工单。',
        ]);
        const punchline = '建议您先内部闭环，或者直接向许愿池提工单。';
        return {
          text: `感谢反馈！针对你提到的「${a.claimFragment}」，我刚做了一轮快速评估：${hook.counterImage}。${tail}`,
          punchline,
        };
      },
    },
    {
      id: 'corp-3',
      tacticLabel: '礼貌掀桌',
      tacticEmoji: '🗂️',
      deliveryTip: '表面“收到辛苦”，实则把锅和压力全数退回。',
      render: (a, fp) => {
        const hook = SCENE_HOOKS[a.scene];
        const tail = spiceTail(fp, [
          '期待你的实质性支持，而不是停留在口头赋能层面。',
          '为了避免双方预期错位，后续还是以事实和白纸黑字为准，就不靠情怀发电了。',
          '说句直白的：${hook.reframe}？咱们双向奔赴才叫共赢，单方面画饼叫白嫖。'.replace(
            '${hook.reframe}',
            hook.reframe,
          ),
          '一句话总结：您的建议非常有创意，但我选择当场驳回。如果还有异议，欢迎带着预算和证据再来复议。',
        ]);
        const punchline = '双向奔赴才叫共赢，单方面画饼叫白嫖。';
        return {
          text: `你说的「${a.coreQuote}」我听懂了，但听懂不代表认同，更不代表我要照单全收。${buildStructureObservation(a)}。${tail}`,
          punchline,
        };
      },
    },
    {
      id: 'corp-4',
      tacticLabel: 'KPI 反杀',
      tacticEmoji: '📈',
      deliveryTip: '把对方的话变成绩效考核项，一招反将一军。',
      render: (a, fp) => {
        const hook = SCENE_HOOKS[a.scene];
        const tail = spiceTail(fp, [
          '咱们就事论事，先看客观标准，情绪化结论就不纳入讨论了。',
          '如果按你这个标准执行，麻烦你先做个试点 Demo，跑出正收益我立刻跟进。',
          '你负责张嘴提愿景，我负责拼命兜底，这分工表写得太不合理，麻烦重排一下。',
          '您这份指导意见含水量高达 99%，建议先脱水提纯，不然发出来纯属拉低双方沟通 KPI。',
        ]);
        const punchline = '您这份指导意见含水量 99%，建议先脱水提纯。';
        return {
          text: `关于「${a.coreQuote}」，我帮你做个核心提炼——其实就是想用一句轻飘飘的话实现「${hook.translation}」。${tail}`,
          punchline,
        };
      },
    },
  ],

  unhinged: [
    {
      id: 'mad-1',
      tacticLabel: '打断施法',
      tacticEmoji: '🌪️',
      deliveryTip: '适合发疯拒绝内耗！让对方彻底接不住你的脑回路。',
      render: (a, fp) => {
        const hook = SCENE_HOOKS[a.scene];
        const tail = spiceTail(fp, [
          '不行了我听完CPU都烧干了，让我先原地躺平三分钟缓一缓。',
          '我听完直接一个鲤鱼打挺从工位弹射起飞，顺便把你的逻辑打包寄去火星做科研！',
          '怎么会有人面不改色说出这种话啊？！我现在立刻开始阴暗爬行、扭曲嘶吼，把方圆五百米的wifi信号全震断！',
          '好好好你这么说是吧！我现在就穿着拖鞋冲上天台迎风大喊三百遍你的名言，让全城流浪猫都知道你今天有多离谱！',
        ]);
        const punchline = '直接一个后空翻打断施法，把你这段逻辑寄去火星做科研！';
        return {
          text: `哇塞！！「${a.coreQuote}」？！我天哪你是怎么把这么震撼人类文明的话说得这么理直气壮的！${hook.counterImage}！${tail}`,
          punchline,
        };
      },
    },
    {
      id: 'mad-2',
      tacticLabel: '魔法对轰',
      tacticEmoji: '⚡',
      deliveryTip: '既然对方不讲道理，那咱就比对方更荒诞！',
      render: (a, fp) => {
        const hook = SCENE_HOOKS[a.scene];
        const tail = spiceTail(fp, [
          '行吧，你赢了，我现在宣布退出地球表面五分钟。',
          '再听下去我怕我连呼吸都要向你交税了，告辞，我去跟路边电线杆聊天，至少它不会给我画大饼！',
          '别说了别说了再说我就要进化成尖叫鸡了！！嘎——！嘎——！听懂了吗，这是我最后的耐心在报警！',
          '既然大家都不要逻辑了，那我宣布从今天起我是秦始皇转世，现在立刻命令你撤回刚才那句话并向我的乳腺磕三个响头！',
        ]);
        const punchline = '再听下去我就要进化成尖叫鸡了，这是我最后的耐心在报警！';
        return {
          text: `哈哈哈哈哈哈我笑了，我真的笑出声了！「${a.claimFragment}」——好一个${hook.diagnosis}！翻译一下就是「${hook.translation}」对不对？！${tail}`,
          punchline,
        };
      },
    },
    {
      id: 'mad-3',
      tacticLabel: '乳腺保卫战',
      tacticEmoji: '🧨',
      deliveryTip: '情绪宣泄拉满，谁也别想让你憋出内伤。',
      render: (a, fp) => {
        const obs = buildStructureObservation(a);
        const tail = spiceTail(fp, [
          '为了保住我仅存的理智，这句话我就当没听见哈。',
          '我每天喝八杯水都压不住听完这句话飙升的血压，建议你立刻把嘴闭上做个环保贡献！',
          '忍一时乳腺增生，退一步原地升天！我今天偏不忍了，你爱咋咋地，这破道理谁爱听谁听，我先掀桌为敬！',
          '老天爷啊你快开开眼看看他说的是人话吗！我一秒钟都不想内耗了，我现在精神状态领先世界五百年，直接创飞一切离谱发言！',
        ]);
        const punchline = '忍一时乳腺增生，我今天精神状态超前，直接创飞一切离谱发言！';
        return {
          text: `不是，凭什么啊？！你一句「${a.coreQuote}」，${obs}！我听完脑袋嗡嗡的像有八百只蜜蜂在开电音节！${tail}`,
          punchline,
        };
      },
    },
    {
      id: 'mad-4',
      tacticLabel: '发疯反问',
      tacticEmoji: '🎪',
      deliveryTip: '配合感叹号连发，瞬间抢回全场主导权。',
      render: (a, fp) => {
        const hook = SCENE_HOOKS[a.scene];
        const tail = spiceTail(fp, [
          '你先自己品三遍，要是你自己都不笑算我输！',
          '算了算了，跟你讲道理还不如给仙人掌梳头，至少仙人掌不会跟我装无辜！',
          '要不咱俩互换一下位置，${hook.reframe}？我看你三秒钟内就能比我发更大的疯！'.replace(
            '${hook.reframe}',
            hook.reframe,
          ),
          '救命啊快把这家伙的发言刻进人类迷惑行为博物馆！门票收五十我第一个去买票围观！',
        ]);
        const punchline = '快把这段发言刻进人类迷惑行为博物馆！';
        return {
          text: `救命！！听到「${a.coreQuote}」那一瞬间，我的灵魂已经自动离体去夏威夷度假了！你平时是怎么靠这套逻辑在地球上丝滑生存下来的啊？！${tail}`,
          punchline,
        };
      },
    },
  ],

  debater: [
    {
      id: 'deb-1',
      tacticLabel: '逻辑狙击',
      tacticEmoji: '🧠',
      deliveryTip: '拆穿前提漏洞 + 反向举证，辩论场级降维压制。',
      render: (a, fp) => {
        const hook = SCENE_HOOKS[a.scene];
        const tail = spiceTail(fp, [
          '如果这个前提本身就不成立，后面的结论自然也就站不住脚。',
          '把你的标准调个方向用在你自己身上，你会发现双标两个字几乎是亮着灯牌写出来的。',
          '既然你这么笃定，那我反问一句：${hook.reframe}？答不上来就说明你只是想占便宜，并不是在讲道理。'.replace(
            '${hook.reframe}',
            hook.reframe,
          ),
          '别拿情绪当论据，也别拿嘴硬当底气。一个经不起反推的观点，说得再大声也只是噪音，建议先补补基础逻辑课。',
        ]);
        const punchline = '经不起反推的观点，说得再大声也只是双标。';
        return {
          text: `你这句话「${a.coreQuote}」里藏着一个很明显的偷换概念：你在${hook.diagnosis}，却刻意隐去了真正的核心——「${hook.translation}」。${tail}`,
          punchline,
        };
      },
    },
    {
      id: 'deb-2',
      tacticLabel: '三连反问',
      tacticEmoji: '⚖️',
      deliveryTip: '用提问拿回控制权，让对方陷入自证陷阱。',
      render: (a, fp) => {
        const hook = SCENE_HOOKS[a.scene];
        const tail = spiceTail(fp, [
          '这三个问题想清楚了，我们再继续讨论也不迟。',
          '如果你自己一条都做不到，那你凭什么用这套高标准来要求别人？',
          '说白了，所有的道理一旦只要求别人付出、自己坐享其成，本质上就是赤裸裸的算计。',
          '逻辑闭环不了的时候别急着扣帽子，把以上三个问题正面答完，咱们再看谁才是真没理。',
        ]);
        const punchline = '只要求别人付出、自己坐享其成的“道理”，本质都是算计。';
        return {
          text: `在反驳「${a.coreQuote}」之前，我先问你三个问题：第一，你说这话的事实依据在哪？第二，${hook.reframe}？第三，既然你觉得这么合理，你为什么不第一个以身作则？${tail}`,
          punchline,
        };
      },
    },
    {
      id: 'deb-3',
      tacticLabel: '归谬反杀',
      tacticEmoji: '🎯',
      deliveryTip: '顺着对方的荒谬逻辑推到极端，对方自己就哑口无言。',
      render: (a, fp) => {
        const obs = buildStructureObservation(a);
        const hook = SCENE_HOOKS[a.scene];
        const tail = spiceTail(fp, [
          '你看，只要顺着你的逻辑多走一步，荒谬感就藏不住了。',
          '任何经不起对称检验的规则，都只是披着道理外衣的偏心。',
          `所以别再把「${a.claimFragment}」包装成金科玉律了，你既没资格下定义，也没本事替我承担后果。`,
          '论点苍白、论据为零、全靠嗓门支撑——你这不是在交流，你是在公开演示什么叫“毫无自知之明的自信”。',
        ]);
        const punchline = '顺着你的逻辑多走一步，荒谬感就藏不住了。';
        return {
          text: `按你「${a.coreQuote}」这套逻辑往下推——${obs}，简直就像${hook.counterImage}。${tail}`,
          punchline,
        };
      },
    },
    {
      id: 'deb-4',
      tacticLabel: '直戳双标',
      tacticEmoji: '🔍',
      deliveryTip: '撕掉包装纸，把潜台词直接摊在桌面上。',
      render: (a, fp) => {
        const hook = SCENE_HOOKS[a.scene];
        const tail = spiceTail(fp, [
          '坦诚一点说诉求，比绕弯子包装更容易得到尊重。',
          '大家都是成年人，你心里打的什么算盘，没必要以为别人看不穿。',
          '与其费劲巴拉替自己找补，不如痛快承认你就是想空手套白狼，至少听着还算坦荡。',
          '以后想占便宜或者找茬麻烦直接直说，别披着冠冕堂皇的皮讲歪理，既侮辱我的智商，也拉低你的人品。',
        ]);
        const punchline = '大家都是成年人，你打的算盘没必要以为别人看不穿。';
        return {
          text: `我帮你把「${a.coreQuote}」里的修饰词全删掉，剩下的核心其实就一句：「${hook.translation}」。${tail}`,
          punchline,
        };
      },
    },
  ],

  standup: [
    {
      id: 'comic-1',
      tacticLabel: '神比喻吐槽',
      tacticEmoji: '🎤',
      deliveryTip: '用幽默化解尴尬，把对方直接变成全场笑料。',
      render: (a, fp) => {
        const hook = SCENE_HOOKS[a.scene];
        const tail = spiceTail(fp, [
          '真的，下次讲脱口秀没段子了我第一个找你采风。',
          '听完你这话，我手机电量都气得连掉了两格，算不算新型无线耗电？',
          '但凡你的执行力有你这张嘴的一半强，诺贝尔奖都得连夜给你增设一个“空口白话奖”。',
          '你这发言水平简直是语言界的预制菜——听着热气腾腾，咬开全是科技与狠活，一点营养没有还噎人！',
        ]);
        const punchline = '但凡你的本事有你这张嘴一半强，诺贝尔都得给你单开一个奖。';
        return {
          text: `笑死，听见「${a.coreQuote}」这句我差点没忍住鼓掌——${hook.counterImage}！说白了不就是${hook.diagnosis}嘛。${tail}`,
          punchline,
        };
      },
    },
    {
      id: 'comic-2',
      tacticLabel: '段子回调',
      tacticEmoji: '🎭',
      deliveryTip: '笑嘻嘻地把刀递出去，对方生起气来显得自己开不起玩笑。',
      render: (a, fp) => {
        const obs = buildStructureObservation(a);
        const tail = spiceTail(fp, [
          '别说，你这幽默感还挺小众的，一般人真get不到。',
          '我本来今天有点困，听完你这句瞬间清醒了，咖啡钱都省了，谢谢你啊！',
          '你知道吗，刚才那句话离谱到连我家路由器听完都想主动断网冷静一下。',
          '给你提个真诚建议：这么顶级的胡说八道能力别浪费在私聊里，开个直播间卖门票，光靠大家去吐槽你都能实现财富自由！',
        ]);
        const punchline = '你这句话离谱到连我家路由器听完都想主动断网。';
        return {
          text: `等会儿，你刚说「${a.coreQuote}」的时候，你自己真没笑场吗？${obs}，我是真佩服你的表情管理能力！${tail}`,
          punchline,
        };
      },
    },
    {
      id: 'comic-3',
      tacticLabel: '翻译大师',
      tacticEmoji: '📻',
      deliveryTip: '把对方的虚伪话术当场拆成“人话翻译版”，爆笑直球。',
      render: (a, fp) => {
        const hook = SCENE_HOOKS[a.scene];
        const tail = spiceTail(fp, [
          '你看，一翻译成大白话，是不是瞬间接地气多了？',
          '不得不说，你给普通算计加滤镜的技术，美图秀秀看了都要喊一声前辈。',
          '所以别装深沉了，${hook.reframe}？你要是答应，我立刻给你颁个年度喜剧之王。'.replace(
            '${hook.reframe}',
            hook.reframe,
          ),
          '太绝了，同样一张嘴，别人用来吃饭聊天，你用来当全自动废话发射器，环保部门真该给你装个静音阀！',
        ]);
        const punchline = '你给小算计加滤镜的技术，美图秀秀看了都得喊前辈。';
        return {
          text: `来，我给大家做个同声传译啊——他说的是「${a.claimFragment}」，但潜台词其实是：「${hook.translation}」。${tail}`,
          punchline,
        };
      },
    },
    {
      id: 'comic-4',
      tacticLabel: '爆灯反杀',
      tacticEmoji: '🪩',
      deliveryTip: '轻松戏谑，气场完全碾压，不给对方任何上价值的空间。',
      render: (a, fp) => {
        const hook = SCENE_HOOKS[a.scene];
        const tail = spiceTail(fp, [
          '行，你开心就好，今天最佳脑洞奖颁给你。',
          '听君一席话，如听一席话，顺便还消耗了我宝贵的三十秒生命。',
          '你要是平时思考问题也能像张嘴挑刺这么勤快，咱俩今天也不至于在这儿演相声。',
          '真的求你了，说话之前先让大脑联网同步一下好不好？你这脱机发言的风格，AI看了都以为系统出Bug了！',
        ]);
        const punchline = '说话前先让大脑联网同步一下，AI看了都以为出Bug了。';
        return {
          text: `哎哟喂，「${a.coreQuote}」——这句话要是有背景音乐，那必须是唢呐配锣鼓！${hook.counterImage}。${tail}`,
          punchline,
        };
      },
    },
  ],

  cold: [
    {
      id: 'cold-1',
      tacticLabel: '一剑封喉',
      tacticEmoji: '👑',
      deliveryTip: '字越少，气场越冷，发完直接别再多解释一句。',
      render: (a, fp) => {
        const tail = spiceTail(fp, [
          '你的看法我收到了，但不在我的参考范围内。',
          '说完了吗？说完了就别替我做决定了，你没这个权限。',
          '「${a.coreQuote}」——这种低质量观点，建议你留着自我消化，别往我这儿倒。',
          '别拿你的认知上限来框我的人生。听完这句话，我对你的滤镜彻底清零了，好走不送。',
        ]);
        const punchline = '你的看法我收到了，但不在我的参考范围内。';
        return {
          text:
            fp <= 2
              ? `关于「${a.coreQuote}」，${tail}`
              : `${tail.replace('${a.coreQuote}', a.coreQuote)}`,
          punchline,
        };
      },
    },
    {
      id: 'cold-2',
      tacticLabel: '已读降维',
      tacticEmoji: '🧊',
      deliveryTip: '零情绪波动，专治爱刷存在感、想惹你生气的人。',
      render: (a, fp) => {
        const hook = SCENE_HOOKS[a.scene];
        const tail = spiceTail(fp, [
          '哦，那祝你坚持己见，就不必拉我一起了。',
          '你开心就好，只是别把「${hook.translation}」包装成替我着想。'.replace(
            '${hook.translation}',
            hook.translation,
          ),
          '你连自己的边界都没搞明白，倒挺热衷于对别人指手画脚。省省力气吧，我没空配合你演出。',
          '连反驳都嫌浪费我打字的电量。你这套逻辑只适合在你的小圈子里自嗨，拿出来只会暴露格局。',
        ]);
        const punchline = '连反驳都嫌浪费我打字的电量。';
        return {
          text: `听见你讲「${a.coreQuote}」，我只觉得挺没意思的。${tail}`,
          punchline,
        };
      },
    },
    {
      id: 'cold-3',
      tacticLabel: '边界立威',
      tacticEmoji: '🗡️',
      deliveryTip: '冷静清晰立规矩，让对方意识到你绝不好惹。',
      render: (a, fp) => {
        const hook = SCENE_HOOKS[a.scene];
        const tail = spiceTail(fp, [
          '下次开口前，建议先确认一下对方需不需要你的建议。',
          '我不惯着任何人的越界，尤其是这种看似轻描淡写的试探。',
          '${hook.reframe}？做不到就闭嘴，少在这里慷他人之慨。'.replace(
            '${hook.reframe}',
            hook.reframe,
          ),
          '说难听点，你没资格评价我，更没资格消耗我。以后少拿「${a.claimFragment}」这种话来试探我的底线。',
        ]);
        const punchline = '做不到就闭嘴，少在这里慷他人之慨。';
        return {
          text:
            fp === 1
              ? `「${a.coreQuote}」这话越界了。${tail}`
              : `别拿「${a.coreQuote}」来道德施压。${tail.replace('${a.claimFragment}', a.claimFragment)}`,
          punchline,
        };
      },
    },
    {
      id: 'cold-4',
      tacticLabel: '云淡风轻',
      tacticEmoji: '🕶️',
      deliveryTip: '发完立刻关掉聊天框，留对方在风中凌乱。',
      render: (a, fp) => {
        const obs = buildStructureObservation(a);
        const tail = spiceTail(fp, [
          '嗯，你说得都对，但我不按你说的办。',
          '行，算你嘴快。不过对我来说，这句话的参考价值等于零。',
          '不争了，跟不在一个频道的人解释纯属向下兼容，我今天没这个耐心。',
          '话放这儿了：你爱怎么说怎么说，反正改变不了任何事实，只是顺便让我彻底看清了你的段位。',
        ]);
        const punchline = '跟不在一个频道的人解释纯属向下兼容，今天没这个耐心。';
        return {
          text:
            fp <= 2
              ? `听完「${a.coreQuote}」，${tail}`
              : `${obs}。${tail}`,
          punchline,
        };
      },
    },
  ],
};

function computeMetrics(
  personaId: PersonaId,
  firepower: FirepowerLevel,
  variantIndex: number,
) {
  const base: Record<PersonaId, { d: number; s: number; e: number }> = {
    daiyu: { d: 68, s: 92, e: 88 },
    corporate: { d: 65, s: 78, e: 95 },
    unhinged: { d: 88, s: 70, e: 36 },
    debater: { d: 86, s: 72, e: 84 },
    standup: { d: 78, s: 82, e: 76 },
    cold: { d: 84, s: 66, e: 90 },
  };
  const b = base[personaId];
  const fpBoost = (firepower - 1) * 6;
  const jitter = (variantIndex * 5 + 3) % 9 - 4;
  const clamp = (n: number) => Math.max(18, Math.min(99, Math.round(n)));

  return {
    damage: clamp(b.d + fpBoost + jitter),
    sarcasm: clamp(b.s + (firepower >= 2 ? 4 : -4) - jitter),
    elegance: clamp(b.e - (firepower === 4 ? 10 : 0) + jitter),
  };
}

export function generateLocalClapback(
  targetText: string,
  personaId: PersonaId,
  firepower: FirepowerLevel,
): ClapbackResult {
  const analyzed = analyzeTargetText(targetText);
  const pool = [...PERSONA_TEMPLATES[personaId]];

  // Prioritize templates not recently used
  pool.sort((a, b) => {
    const aRecent = recentTemplateHistory.includes(`${personaId}:${a.id}`) ? 1 : 0;
    const bRecent = recentTemplateHistory.includes(`${personaId}:${b.id}`) ? 1 : 0;
    if (aRecent !== bRecent) return aRecent - bRecent;
    return Math.random() - 0.5;
  });

  const chosen = pool.slice(0, 3);
  chosen.forEach((tpl) => markTemplateUsed(`${personaId}:${tpl.id}`));

  const variants: ClapbackVariant[] = chosen.map((tpl, idx) => {
    const { text, punchline } = tpl.render(analyzed, firepower);
    return {
      id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
      tacticLabel: tpl.tacticLabel,
      tacticEmoji: tpl.tacticEmoji,
      content: text,
      punchline,
      metrics: computeMetrics(personaId, firepower, idx),
      deliveryTip: tpl.deliveryTip,
    };
  });

  return {
    id: `res-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: Date.now(),
    targetText: analyzed.cleaned,
    personaId,
    firepower,
    scene: analyzed.scene,
    sceneLabel: SCENE_LABELS[analyzed.scene],
    extractedQuote: analyzed.coreQuote,
    source: 'local',
    variants,
  };
}
