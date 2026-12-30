import type {
  AnswerOutcome,
  CoachStateSnapshot,
  DeepDiveContent,
  SpellingDiffInfo,
  SpiritChatMessage,
  Track,
  UserSettings,
  WordEntry,
} from './types';

export interface InstantFeedbackInput {
  coachName: string;
  coachIntensity: UserSettings['coachIntensity'];
  outcome: AnswerOutcome;
  word: WordEntry;
  track: Track;
  scheduledDays: number | null;
  pastStruggleCount: number;
  spellingDiff?: SpellingDiffInfo;
  usedHintLevel: number;
}

export interface SessionMomentEvent {
  word: string;
  meaningShort: string;
  outcome: AnswerOutcome;
  pastStruggleCount: number;
  responseMs: number;
}

function formatInterval(days: number | null): string {
  if (days == null || days <= 0) return '今天稍后再巩固一次';
  if (days === 1) return '明天再见';
  return `${days} 天后再见面`;
}

/**
 * Fast Path (0ms, local rules + templates, never blocks card transitions).
 * PRD 4.2.2 & 4.2.3: Specific, grounded, restrained most of the time, warm at breakthroughs.
 */
export function buildInstantFeedback(input: InstantFeedbackInput): {
  text: string;
  tone: 'quiet' | 'warm' | 'celebrate' | 'calm';
} {
  const { coachIntensity, outcome, word, scheduledDays, pastStruggleCount, spellingDiff } = input;

  if (coachIntensity === 'off') {
    if (outcome === 'near_miss_spelling' && spellingDiff) {
      return { text: spellingDiff.hintText, tone: 'calm' };
    }
    if (outcome === 'wrong_first_try') {
      return { text: '再试一次，留意下面的线索。', tone: 'calm' };
    }
    if (outcome === 'wrong_final') {
      return { text: `${word.word}：${word.meaningShort}`, tone: 'calm' };
    }
    return { text: `正确 · ${formatInterval(scheduledDays)}`, tone: 'quiet' };
  }

  switch (outcome) {
    case 'fast_correct': {
      if (pastStruggleCount > 0) {
        return {
          text: `之前在 "${word.word}" 上还犹豫过，今天直接秒答了。这个词稳了，${formatInterval(scheduledDays)}，少复习几次。`,
          tone: 'celebrate',
        };
      }
      if (coachIntensity === 'quiet') {
        return {
          text: `很稳，${formatInterval(scheduledDays)}。`,
          tone: 'quiet',
        };
      }
      return {
        text: `这个词稳了，${formatInterval(scheduledDays)}，后面少复习几次。`,
        tone: 'celebrate',
      };
    }

    case 'normal_correct': {
      if (pastStruggleCount > 0) {
        return {
          text: `"${word.word}" 这次稳稳拿下了，比上次顺很多。${formatInterval(scheduledDays)}。`,
          tone: 'warm',
        };
      }
      return {
        text: `对，${word.meaningShort}。${formatInterval(scheduledDays)}。`,
        tone: 'quiet',
      };
    }

    case 'hesitated_correct': {
      const conf = word.confusables?.[0];
      if (conf) {
        return {
          text: `答对了。刚才停顿了一下，是不是差点和 "${conf}" 混了？下次多留意它们的区分。`,
          tone: 'warm',
        };
      }
      return {
        text: `答对了，虽然稍微想了会儿。我把下次复习排近一点，帮你再压实一下。`,
        tone: 'warm',
      };
    }

    case 'hint_correct': {
      const tipLabel = word.mnemonics[0]?.label ?? '线索';
      return {
        text: `借着「${tipLabel}」自己推出来了，记住这条顺藤摸瓜的路，下次会快很多。`,
        tone: 'warm',
      };
    }

    case 'self_corrected': {
      return {
        text: `刚才卡了一下，但你靠线索自己把 "${word.word}" 扳回来了。这种自己修正的瞬间，比直接蒙对记得更牢。`,
        tone: 'celebrate',
      };
    }

    case 'near_miss_spelling': {
      return {
        text: spellingDiff?.hintText
          ? `${spellingDiff.hintText} 趁热改一下再提交。`
          : '就差一个字母了，核对一下拼写再试一次。',
        tone: 'warm',
      };
    }

    case 'wrong_first_try': {
      return {
        text: '先不揭晓答案，给你一条线索，再试一次。',
        tone: 'calm',
      };
    }

    case 'wrong_final': {
      const hook = word.mnemonics[0]?.text ?? word.meaningZh;
      return {
        text: `这个词记作今天的新材料：${word.word}（${word.meaningShort}）。${hook}`,
        tone: 'calm',
      };
    }
  }
}

export function buildLocalOpeningGreeting(snapshot: CoachStateSnapshot): string {
  const trackLabel = snapshot.track === 'spelling' ? '拼写轨道' : '认义轨道';
  if (snapshot.coachIntensity === 'off') {
    return `当前位于「${snapshot.scenarioName}」· ${trackLabel} 第 ${snapshot.stageIndex} 阶段。`;
  }

  // Never guilt-trip absence (PRD 4.2.3)
  if (snapshot.daysSinceLastStudy >= 2) {
    return `回来啦。不用追进度，我们今天先从「${snapshot.scenarioName}」的${trackLabel}轻松热个身。`;
  }

  if (snapshot.recentStruggleWords.length >= 2) {
    const [w1, w2] = snapshot.recentStruggleWords;
    return `我是${snapshot.coachName}。上次在 "${w1}" 和 "${w2}" 上稍微顿了一下，今天复习里会再碰到它们，咱们趁热把它们磨顺。`;
  }

  if (snapshot.recentStruggleWords.length === 1) {
    const w1 = snapshot.recentStruggleWords[0];
    return `我是${snapshot.coachName}。上次 "${w1}" 还差一点火候，今天复习里再会会它。`;
  }

  if (snapshot.todayCompleted > 0) {
    return `今天已经完成了 ${snapshot.todayCompleted} 次记忆检验，状态不错，继续推进第 ${snapshot.stageIndex} 阶段吧。`;
  }

  return `我是${snapshot.coachName}。今天一起走「${snapshot.scenarioName}」的${trackLabel}第 ${snapshot.stageIndex} 阶段，稳着来，不赶时间。`;
}

export function pickHighlightMoment(moments: SessionMomentEvent[]): {
  highlightWord: string | null;
  story: string;
} {
  // Priority 1: Overcame a previously struggled word fast
  const breakthrough = moments.find(
    (m) => m.pastStruggleCount > 0 && (m.outcome === 'fast_correct' || m.outcome === 'normal_correct')
  );
  if (breakthrough) {
    return {
      highlightWord: breakthrough.word,
      story: `今天最值得记住的一刻是 "${breakthrough.word}"（${breakthrough.meaningShort}）——之前它还让你卡过壳，今天已经能稳稳答出来了，这说明记忆真的在变硬。`,
    };
  }

  // Priority 2: Self-corrected after clue or near-miss
  const selfFixed = moments.find((m) => m.outcome === 'self_corrected');
  if (selfFixed) {
    return {
      highlightWord: selfFixed.word,
      story: `今天最亮眼的一步，是你在 "${selfFixed.word}"（${selfFixed.meaningShort}）上先偏了一点，但靠线索自己把它改对了。真正把词刻进脑子里的，往往就是这种主动修正的瞬间。`,
    };
  }

  // Priority 3: Fast mastery
  const fastOne = moments.find((m) => m.outcome === 'fast_correct');
  if (fastOne) {
    return {
      highlightWord: fastOne.word,
      story: `今天你在 "${fastOne.word}"（${fastOne.meaningShort}）上反应特别干脆，系统已经帮它把下次复习间隔拉长，后面会越来越省力。`,
    };
  }

  // Priority 4: Any reviewed word
  const anyOne = moments[0];
  if (anyOne) {
    return {
      highlightWord: anyOne.word,
      story: `今天把 "${anyOne.word}" 等词又过了一遍。有些词暂时还有点生，没关系，错过的词都已经安排好回炉路径，明天再见面会亲切很多。`,
    };
  }

  return {
    highlightWord: null,
    story: '今天这轮节奏很稳，每一个经过主动回忆的词都在悄悄扎根。休息一下，明天见。',
  };
}

/**
 * Deep Path: Async OpenAI-compatible Chat Completions call supporting multi-turn messages.
 */
export async function callOpenAiMessages(
  settings: UserSettings,
  apiKey: string | null,
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>,
  options?: { timeoutMs?: number; maxTokens?: number; temperature?: number }
): Promise<string | null> {
  if (!apiKey || !settings.llmBaseUrl) {
    return null;
  }

  const base = settings.llmBaseUrl.replace(/\/+$/, '');
  const url = `${base}/chat/completions`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options?.timeoutMs ?? 15000);

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: settings.llmModel || 'gpt-4o-mini',
        temperature: options?.temperature ?? 0.65,
        max_tokens: options?.maxTokens ?? 360,
        messages,
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      return null;
    }
    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = json.choices?.[0]?.message?.content?.trim();
    return text || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function callOpenAiChat(
  settings: UserSettings,
  apiKey: string | null,
  systemPrompt: string,
  userPrompt: string,
  timeoutMs = 12000
): Promise<string | null> {
  if (settings.coachIntensity === 'off') {
    return null;
  }
  return callOpenAiMessages(
    settings,
    apiKey,
    [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    { timeoutMs, maxTokens: 240, temperature: 0.65 }
  );
}

export async function generateSessionStorySummary(params: {
  moments: SessionMomentEvent[];
  reviewedCount: number;
  newWordsLearned: number;
  firstTryAccuracy: number;
  stageTestReady: boolean;
  snapshot: CoachStateSnapshot;
  settings: UserSettings;
  apiKey: string | null;
}): Promise<{ highlightWord: string | null; storyText: string; generatedBy: 'llm' | 'local' }> {
  const local = pickHighlightMoment(params.moments);

  if (!params.apiKey || params.settings.coachIntensity === 'off') {
    const extra = params.stageTestReady
      ? ' 本阶段 30 个词已经全部见面，随时可以来一场不限时的阶段验收测试。'
      : '';
    return {
      highlightWord: local.highlightWord,
      storyText: `${local.story}${extra}`,
      generatedBy: 'local',
    };
  }

  const systemPrompt = `你是背单词应用 WordSpirit 的陪伴精灵「${params.settings.coachName}」。
风格要求：温暖、克制、真诚、具体；不泛泛夸“真棒”，不提打卡/连胜/金币，不责怪用户，字数控制在 90-130 个中文字符。
任务：写一段故事化的本次学习结算，只挑今天最值得一提的一个单词瞬间来讲，并自然道别。`;

  const compactEvents = params.moments.slice(0, 12).map((m) => ({
    word: m.word,
    zh: m.meaningShort,
    outcome: m.outcome,
    previouslyHard: m.pastStruggleCount > 0,
  }));

  const userPrompt = JSON.stringify({
    scenario: params.snapshot.scenarioName,
    track: params.snapshot.track === 'spelling' ? '带拼写轨道' : '不带拼写轨道',
    reviewed: params.reviewedCount,
    newLearned: params.newWordsLearned,
    firstTryAccuracyPct: Math.round(params.firstTryAccuracy * 100),
    stageTestReady: params.stageTestReady,
    learnerProfile: params.snapshot.profileTraits,
    keyMoments: compactEvents,
  });

  const llmText = await callOpenAiChat(
    params.settings,
    params.apiKey,
    systemPrompt,
    userPrompt,
    10000
  );

  if (llmText) {
    return {
      highlightWord: local.highlightWord,
      storyText: llmText,
      generatedBy: 'llm',
    };
  }

  return {
    highlightWord: local.highlightWord,
    storyText: local.story,
    generatedBy: 'local',
  };
}

export async function testLlmConnection(
  settings: UserSettings,
  apiKey: string
): Promise<{ ok: boolean; message: string }> {
  if (!apiKey.trim()) {
    return { ok: false, message: '请先填写 API Key。' };
  }
  const reply = await callOpenAiChat(
    { ...settings, coachIntensity: 'balanced' },
    apiKey.trim(),
    '你是连接测试助手，只需简短回复“连接正常”。',
    'ping',
    10000
  );
  if (reply) {
    return { ok: true, message: `模型连接成功（${settings.llmModel}）：${reply.slice(0, 40)}` };
  }
  return {
    ok: false,
    message: '无法连接到模型接口，请检查 Base URL、API Key 与模型名称（离线模式下仍可使用本地精灵模板继续学习）。',
  };
}

export async function synthesizeCoachOnlineTts(
  text: string,
  settings: UserSettings,
  apiKey: string | null
): Promise<string | null> {
  if (!apiKey || !settings.enableOnlineCoachTts || !settings.llmBaseUrl || settings.muted) {
    return null;
  }
  const base = settings.llmBaseUrl.replace(/\/+$/, '');
  const url = `${base}/audio/speech`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: settings.ttsModel || 'tts-1',
        voice: settings.ttsVoice || 'nova',
        input: text,
      }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const arrayBuf = await res.arrayBuffer();
    return `data:audio/mpeg;base64,${Buffer.from(arrayBuf).toString('base64')}`;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function extractPreferenceFromUserText(text: string): { key: string; content: string } | null {
  const trimmed = text.trim();
  if (trimmed.length < 4 || trimmed.length > 90) return null;
  if (/(喜欢|偏好|讨厌|不要|别用|多用|帮我用|以后.*用|记住)/.test(trimmed)) {
    if (/谐音|词根|画面|故事|科幻|电影|职场|学术|例句|简洁|短一点|详细|四级|托福|雅思/.test(trimmed)) {
      return {
        key: 'user_style_preference',
        content: trimmed.replace(/^(记住|请记住|帮我记住)[：:，,\s]*/, ''),
      };
    }
  }
  return null;
}

/**
 * Multi-turn interactive Spirit chat with context injection + offline local fallback.
 */
export async function chatWithSpirit(params: {
  userMessage: string;
  history: SpiritChatMessage[];
  snapshot: CoachStateSnapshot;
  currentWord: WordEntry | null;
  weakWords: WordEntry[];
  settings: UserSettings;
  apiKey: string | null;
}): Promise<{
  reply: string;
  mood: 'idle' | 'happy' | 'thinking';
  generatedBy: 'llm' | 'local';
  extractedTrait: { key: string; content: string } | null;
}> {
  const { userMessage, history, snapshot, currentWord, weakWords, settings, apiKey } = params;
  const directPref = extractPreferenceFromUserText(userMessage);

  const buildLocalReply = (): { reply: string; mood: 'idle' | 'happy' | 'thinking' } => {
    if (directPref) {
      return {
        reply: `记进长期记忆啦：「${directPref.content}」。之后为你准备深潜卡和讲解时都会照顾这个偏好～`,
        mood: 'happy',
      };
    }
    if (currentWord) {
      if (/易混|区别|对比/.test(userMessage)) {
        const conf = currentWord.confusables?.join('、');
        return {
          reply: conf
            ? `"${currentWord.word}"（${currentWord.meaningShort}）最容易和 ${conf} 混在一起。记住核心线索：${currentWord.mnemonics[0]?.text ?? currentWord.meaningZh}`
            : `"${currentWord.word}" 的核心释义是「${currentWord.meaningZh}」，记住音节 ${currentWord.syllables.join(' · ')} 和原句语境就不容易串词。`,
          mood: 'thinking',
        };
      }
      if (/例句|造句|语境/.test(userMessage)) {
        const ex = currentWord.examples[0];
        return {
          reply: ex
            ? `给你一条地道例句：${ex.en}\n中文：${ex.zh}\n（在设置页填好模型 API Key 后，我还能按你的兴趣现场编新例句哦～）`
            : `"${currentWord.word}"：${currentWord.source.sentence}`,
          mood: 'idle',
        };
      }
      return {
        reply: `关于 "${currentWord.word}"（${currentWord.pos} ${currentWord.meaningZh}）：\n${currentWord.mnemonics[0]?.label ?? '记忆线索'}：${currentWord.mnemonics[0]?.text ?? ''}\n（当前为离线模式；配置 API Key 后我可以和你自由多轮聊词根、编微故事。）`,
        mood: 'idle',
      };
    }
    if (/错词|薄弱|复盘|故事/.test(userMessage)) {
      if (weakWords.length > 0) {
        const list = weakWords.map((w) => `${w.word}（${w.meaningShort}）`).join('、');
        return {
          reply: `最近在「${snapshot.scenarioName}」里卡壳较多的词有：${list}。你可以点上方按钮让我提前把它们做成一张专属深潜对比卡，下次刷词中段就会自动出现！`,
          mood: 'thinking',
        };
      }
      return {
        reply: `你最近在「${snapshot.scenarioName}」表现很稳，暂时还没攒下顽固错词，继续保持这个节奏就好！`,
        mood: 'happy',
      };
    }
    return {
      reply: `我在听呢！当前位于「${snapshot.scenarioName}」第 ${snapshot.stageIndex} 阶段。你可以让我复盘最近薄弱词，或直接告诉我你喜欢的记忆风格（比如“记住：我喜欢词根拆解”）；配置模型 API Key 后可开启完整自由对话。`,
      mood: 'idle',
    };
  };

  if (!apiKey) {
    const local = buildLocalReply();
    return { ...local, generatedBy: 'local', extractedTrait: directPref };
  }

  const systemPrompt = `你是背单词应用 WordSpirit（词灵）里的 Q 版二次元陪伴精灵「${settings.coachName}」。
说话风格：温暖、自然、具体、不油腻、不说教，像一起在图书馆自习的贴心伙伴；回复简洁清晰，控制在 140 字以内（除非用户明确要求写一段微故事）。
禁止提打卡、连胜、金币、排行榜，禁止责怪用户。
如果用户在消息中明确表达了长期学习偏好（如喜欢词根、讨厌谐音、喜欢科幻例句等），请在回复最后单独加一行：[MEMORY: 用一句简短中文概括该偏好]（没有新偏好时不要输出该标签）。

当前学习上下文：
- 场景：${snapshot.scenarioName}（${snapshot.track === 'spelling' ? '带拼写轨道' : '不带拼写轨道'}，第 ${snapshot.stageIndex} 阶段）
- 今日已完成检验：${snapshot.todayCompleted} 次
- 已知用户长期画像：${snapshot.profileTraits.length > 0 ? snapshot.profileTraits.join('；') : '暂无'}
- 近期薄弱词：${weakWords.length > 0 ? weakWords.map((w) => `${w.word}(${w.meaningShort})`).join('、') : '暂无'}
${
  currentWord
    ? `- 用户当前正在学习的词：${currentWord.word} ${currentWord.phoneticUs}（${currentWord.pos} ${currentWord.meaningZh}），记忆线索：${currentWord.mnemonics[0]?.text ?? ''}，易混词：${currentWord.confusables?.join(', ') || '无'}`
    : ''
}`;

  const messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
    { role: 'system', content: systemPrompt },
    ...history.slice(-10).map((m) => ({ role: m.role, content: m.content })),
    { role: 'user', content: userMessage },
  ];

  const rawReply = await callOpenAiMessages(settings, apiKey, messages, {
    timeoutMs: 15000,
    maxTokens: 320,
    temperature: 0.7,
  });

  if (!rawReply) {
    const local = buildLocalReply();
    return { ...local, generatedBy: 'local', extractedTrait: directPref };
  }

  let cleanReply = rawReply;
  let extractedTrait = directPref;
  const memMatch = rawReply.match(/\[MEMORY:\s*([^\]]+)\]/i);
  if (memMatch) {
    cleanReply = rawReply.replace(/\[MEMORY:\s*[^\]]+\]/gi, '').trim();
    extractedTrait = {
      key: 'user_style_preference',
      content: memMatch[1].trim(),
    };
  }

  const mood: 'idle' | 'happy' | 'thinking' =
    /太棒|稳了|记下|记住|加油|开心|不错/.test(cleanReply)
      ? 'happy'
      : /区别|对比|易混|词根|拆解|注意|拼写/.test(cleanReply)
        ? 'thinking'
        : 'idle';

  return {
    reply: cleanReply,
    mood,
    generatedBy: 'llm',
    extractedTrait,
  };
}

/**
 * Memory Consolidation (Episodic -> Semantic):
 * Distills durable learner traits from completed session moments into long-term profile memory.
 */
export async function consolidateProfileMemory(params: {
  moments: SessionMomentEvent[];
  track: Track;
  scenarioName: string;
  existingTraits: string[];
  settings: UserSettings;
  apiKey: string | null;
}): Promise<Array<{ key: string; content: string }>> {
  const { moments, track, scenarioName, existingTraits, settings, apiKey } = params;
  if (moments.length === 0) return [];

  const nearMissCount = moments.filter((m) => m.outcome === 'near_miss_spelling').length;
  const selfFixedCount = moments.filter((m) => m.outcome === 'self_corrected').length;
  const fastCount = moments.filter((m) => m.outcome === 'fast_correct').length;

  const localTraits: Array<{ key: string; content: string }> = [
    {
      key: 'active_focus',
      content: `当前主攻「${scenarioName}」（${track === 'spelling' ? '带拼写' : '认义'}轨道）`,
    },
  ];
  if (nearMissCount >= 2) {
    localTraits.push({
      key: 'spelling_pattern',
      content: '拼写时偶尔会出现差一个字母的笔误，适合结合音节拆分巩固拼写细节',
    });
  } else if (selfFixedCount >= 2) {
    localTraits.push({
      key: 'learning_strength',
      content: '善于利用词根/语境线索自我修正，线索引导式记忆效果很好',
    });
  } else if (fastCount >= Math.max(3, Math.ceil(moments.length * 0.5))) {
    localTraits.push({
      key: 'learning_rhythm',
      content: '熟悉词反应干脆利落，适合保持略带挑战的新词节奏',
    });
  }

  if (!apiKey || settings.coachIntensity === 'off') {
    return localTraits;
  }

  const systemPrompt = `你是学习记忆反思模块。请根据本次背单词会话事件和已有画像，提炼 1~2 条简洁、长期有效的学习者特征（每条 ≤32 个中文字）。
只输出合法 JSON 数组，格式如：[{"key":"learning_pattern","content":"..."}]，不要输出其他任何文字。`;

  const userPrompt = JSON.stringify({
    scenario: scenarioName,
    track,
    existingTraits,
    sessionSummary: {
      total: moments.length,
      fastCorrect: fastCount,
      selfCorrected: selfFixedCount,
      nearMissSpelling: nearMissCount,
      struggleWords: moments
        .filter((m) => m.outcome !== 'fast_correct' && m.outcome !== 'normal_correct')
        .slice(0, 6)
        .map((m) => `${m.word}(${m.outcome})`),
    },
  });

  const raw = await callOpenAiMessages(
    settings,
    apiKey,
    [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    { timeoutMs: 12000, maxTokens: 200, temperature: 0.3 }
  );

  if (!raw) return localTraits;

  try {
    const jsonText = raw.replace(/^```json\s*|\s*```$/g, '').trim();
    const parsed = JSON.parse(jsonText) as Array<{ key?: string; content?: string }>;
    if (Array.isArray(parsed)) {
      const cleaned = parsed
        .filter((x) => x.key && x.content && x.content.trim().length >= 4)
        .slice(0, 2)
        .map((x) => ({
          key: String(x.key).replace(/[^a-z0-9_]/gi, '_').slice(0, 32),
          content: String(x.content).trim().slice(0, 60),
        }));
      if (cleaned.length > 0) return cleaned;
    }
  } catch {
    // Fall back to local traits
  }
  return localTraits;
}

/**
 * Async Background Pre-Generator for Personalized Deep-Dive Cards:
 * Builds a tailored contrast/mnemonic card from the user's real weak words + profile traits,
 * cached in SQLite so the next learning session serves it with 0ms latency!
 */
export async function pregeneratePersonalizedDeepDive(params: {
  weakWords: WordEntry[];
  profileTraits: string[];
  scenarioName: string;
  track: Track;
  settings: UserSettings;
  apiKey: string | null;
}): Promise<{ content: DeepDiveContent; generatedBy: 'llm' | 'local' } | null> {
  const { weakWords, profileTraits, scenarioName, track, settings, apiKey } = params;
  if (weakWords.length < 2) return null;

  const picked = weakWords.slice(0, 3);
  const localCard: DeepDiveContent = {
    title: `专属错词深潜：把 ${picked.map((w) => w.word).join(' / ')} 一次理顺`,
    focusType: 'confusables',
    anchorWord: picked[0].word,
    summary: `这是词灵根据你最近在「${scenarioName}」里的复习记录提前备好的专属深潜卡，把最容易卡壳的 ${picked.length} 个词摆在一起对比记忆。`,
    items: picked.map((w) => ({
      word: w.word,
      zh: w.meaningShort,
      note:
        track === 'spelling'
          ? `音节拆分：${w.syllables.join(' · ')} ｜ ${w.mnemonics[0]?.text ?? w.meaningZh}`
          : w.mnemonics[0]?.text ?? w.examples[0]?.en ?? w.meaningZh,
    })),
    personalized: true,
    generatedBy: 'local',
  };

  if (!apiKey || settings.coachIntensity === 'off') {
    return { content: localCard, generatedBy: 'local' };
  }

  const systemPrompt = `你是词灵 WordSpirit 的备课模块。请根据用户的薄弱词和长期画像，生成一张简短精准的「专属深潜对比卡」。
严格只输出合法 JSON 对象，字段如下：
{
  "title": "标题（≤24字）",
  "focusType": "confusables",
  "anchorWord": "第一个目标词的英文",
  "summary": "一段 40~75 字的串讲，点出这组词的区别或共同记法（贴合用户偏好）",
  "items": [{"word": "英文", "zh": "简短中文义", "note": "一句话点破怎么记住它，不冒充词源"}]
}`;

  const userPrompt = JSON.stringify({
    scenario: scenarioName,
    track: track === 'spelling' ? '带拼写轨道（侧重词形与音节）' : '认义轨道（侧重语境与语义区分）',
    learnerProfile: profileTraits,
    weakWords: picked.map((w) => ({
      word: w.word,
      pos: w.pos,
      meaning: w.meaningShort,
      syllables: w.syllables.join('-'),
      existingTip: w.mnemonics[0]?.text ?? '',
    })),
  });

  const raw = await callOpenAiMessages(
    settings,
    apiKey,
    [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    { timeoutMs: 14000, maxTokens: 420, temperature: 0.6 }
  );

  if (!raw) {
    return { content: localCard, generatedBy: 'local' };
  }

  try {
    const jsonText = raw.replace(/^```json\s*|\s*```$/g, '').trim();
    const parsed = JSON.parse(jsonText) as Partial<DeepDiveContent>;
    if (
      parsed.title &&
      parsed.summary &&
      Array.isArray(parsed.items) &&
      parsed.items.length >= 2
    ) {
      const validCard: DeepDiveContent = {
        title: String(parsed.title).slice(0, 40),
        focusType: parsed.focusType === 'root_family' ? 'root_family' : 'confusables',
        anchorWord: String(parsed.anchorWord || picked[0].word),
        summary: String(parsed.summary).slice(0, 180),
        items: parsed.items.slice(0, 4).map((it) => ({
          word: String(it.word ?? ''),
          zh: String(it.zh ?? ''),
          note: String(it.note ?? ''),
        })),
        personalized: true,
        generatedBy: 'llm',
      };
      return { content: validCard, generatedBy: 'llm' };
    }
  } catch {
    // Fallback to local personalized card
  }

  return { content: localCard, generatedBy: 'local' };
}
