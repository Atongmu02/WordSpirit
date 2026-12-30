import type {
  AnswerOutcome,
  CoachStateSnapshot,
  SpellingDiffInfo,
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
 * Deep Path: Async OpenAI-compatible Chat Completions call with safe timeout & local fallback.
 */
export async function callOpenAiChat(
  settings: UserSettings,
  apiKey: string | null,
  systemPrompt: string,
  userPrompt: string,
  timeoutMs = 12000
): Promise<string | null> {
  if (!apiKey || !settings.llmBaseUrl || settings.coachIntensity === 'off') {
    return null;
  }

  const base = settings.llmBaseUrl.replace(/\/+$/, '');
  const url = `${base}/chat/completions`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: settings.llmModel || 'gpt-4o-mini',
        temperature: 0.65,
        max_tokens: 220,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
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
