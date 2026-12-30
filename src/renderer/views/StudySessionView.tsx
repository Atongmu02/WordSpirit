import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  Check,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Flag,
  HelpCircle,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  SessionCardItem,
  SessionState,
  SessionSummary,
  SubmitAnswerResult,
  UserSettings,
  WordEntry,
} from '../../core/types';
import { api } from '../api';
import { audioPlayer } from '../audioPlayer';
import {
  resolveSpiritAction,
  type SpiritFeedbackPayload,
} from '../components/SpiritPet';

interface StudySessionViewProps {
  session: SessionState;
  wordsMap: Record<string, WordEntry>;
  settings: UserSettings;
  onExitHome: () => void;
  onGoStageTest: (stageIndex: number) => void;
  onToggleMute: () => void;
  onSpiritUpdate: (payload: Omit<SpiritFeedbackPayload, 'pulseKey'>) => void;
  onActiveWordChange?: (word: { wordId: string; word: string } | null) => void;
}

export const StudySessionView: React.FC<StudySessionViewProps> = ({
  session,
  wordsMap,
  settings,
  onExitHome,
  onGoStageTest,
  onToggleMute: _onToggleMute,
  onSpiritUpdate,
  onActiveWordChange,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [attemptNumber, setAttemptNumber] = useState(1);
  const [hintLevel, setHintLevel] = useState(0);
  const [spellingInput, setSpellingInput] = useState('');
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<SubmitAnswerResult | null>(null);
  const [selfAssessMode, setSelfAssessMode] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [mnemonicTab, setMnemonicTab] = useState(0);
  const [flaggedExamples, setFlaggedExamples] = useState<Record<string, boolean>>({});
  const [summary, setSummary] = useState<SessionSummary | null>(null);
  const [finishing, setFinishing] = useState(false);

  const cardShownAtRef = useRef<number>(Date.now());
  const spellingRef = useRef<HTMLInputElement | null>(null);

  const currentItem: SessionCardItem | undefined = session.items[currentIndex];
  const currentWord: WordEntry | undefined = currentItem
    ? wordsMap[currentItem.wordId]
    : undefined;

  const isAudioQuestion =
    currentItem?.questionType === 'audio_to_meaning' ||
    currentItem?.questionType === 'dictation_spell';

  const getWordAudioPath = useCallback(
    (w: WordEntry) => (settings.voiceAccent === 'en-GB' ? w.audioUk || w.audioUs : w.audioUs),
    [settings.voiceAccent]
  );

  const getPhonetic = useCallback(
    (w: WordEntry) => (settings.voiceAccent === 'en-GB' ? w.phoneticUk : w.phoneticUs),
    [settings.voiceAccent]
  );

  const playWord = useCallback(
    async (w: WordEntry, slow = false) => {
      setAudioError(null);
      const res = await audioPlayer.playWordOrExample({
        scenarioId: session.scenarioId,
        relativePath: getWordAudioPath(w),
        fallbackText: w.word,
        accent: settings.voiceAccent,
        slow,
      });
      if (!res.ok && res.error) {
        setAudioError(res.error);
      }
    },
    [session.scenarioId, getWordAudioPath, settings.voiceAccent]
  );

  const playExample = useCallback(
    async (w: WordEntry, idx = 0, slow = false) => {
      const ex = w.examples[idx];
      if (!ex) return;
      setAudioError(null);
      const res = await audioPlayer.playWordOrExample({
        scenarioId: session.scenarioId,
        relativePath: ex.audioFile,
        fallbackText: ex.en,
        accent: settings.voiceAccent,
        slow,
      });
      if (!res.ok && res.error) {
        setAudioError(res.error);
      }
    },
    [session.scenarioId, settings.voiceAccent]
  );

  // On card switch: stop previous audio immediately, preload next card, reset card state
  useEffect(() => {
    audioPlayer.stopAll();
    cardShownAtRef.current = Date.now();
    setAttemptNumber(1);
    setHintLevel(0);
    setSpellingInput('');
    setSelectedChoice(null);
    setLastResult(null);
    setAudioError(null);
    setMnemonicTab(0);

    if (!currentItem || !currentWord) {
      onActiveWordChange?.(null);
      return;
    }

    onActiveWordChange?.({ wordId: currentWord.wordId, word: currentWord.word });

    // Mark new_intro word as introduced on this track
    if (currentItem.kind === 'new_intro') {
      void api.markWordIntroduced(session.sessionId, currentWord.wordId, session.track);
    }

    // Auto-play pronunciation on new_intro and audio/dictation questions
    if (
      !settings.muted &&
      (currentItem.kind === 'new_intro' ||
        currentItem.questionType === 'audio_to_meaning' ||
        currentItem.questionType === 'dictation_spell' ||
        currentItem.questionType === 'en_to_zh_choice')
    ) {
      void playWord(currentWord, false);
    }

    // Preload next card's audio (PRD 4.7)
    const nextItem = session.items[currentIndex + 1];
    if (nextItem) {
      const nextWord = wordsMap[nextItem.wordId];
      if (nextWord) {
        void audioPlayer.preload(session.scenarioId, getWordAudioPath(nextWord));
      }
    }

    if (session.track === 'spelling' && currentItem.kind !== 'new_intro' && currentItem.kind !== 'deep_dive') {
      setTimeout(() => spellingRef.current?.focus(), 40);
    }
  }, [currentIndex, currentItem, currentWord, session, wordsMap, settings.muted, playWord, getWordAudioPath]);

  const handleFinishSession = useCallback(async () => {
    audioPlayer.stopAll();
    setFinishing(true);
    try {
      const res = await api.finishSession(session.sessionId);
      setSummary(res);
      const cheerLine = res.stageTestReady
        ? '这阶段 30 个词都见面啦！喝口水，随时可以来挑战阶段验收哦～'
        : res.firstTryAccuracy >= 0.85
          ? '今天手感真稳！辛苦啦，好好休息，明天我继续陪你～'
          : '今天很扎实，漏掉的词我都帮你排好复习节奏啦，明天见！';
      onSpiritUpdate({
        action: 'happy',
        tone: 'celebrate',
        subtitle: '收工啦',
        message: cheerLine,
      });
      // Optional online Coach TTS for session summary
      if (settings.enableOnlineCoachTts && !settings.muted && res.storyText) {
        const audioData = await api.getCoachSpeechAudio(res.storyText);
        if (audioData) {
          void audioPlayer.playDataUrl(audioData);
        }
      }
    } finally {
      setFinishing(false);
    }
  }, [session.sessionId, settings.enableOnlineCoachTts, settings.muted]);

  const goNextCard = useCallback(() => {
    audioPlayer.stopAll();
    if (currentIndex + 1 >= session.items.length) {
      void handleFinishSession();
    } else {
      setCurrentIndex((i) => i + 1);
    }
  }, [currentIndex, session.items.length, handleFinishSession]);

  const handleSubmitChoice = useCallback(
    async (value: string, selfAssessed?: 'know' | 'fuzzy' | 'forgot') => {
      if (!currentItem || !currentWord) {
      onActiveWordChange?.(null);
      return;
    }

    onActiveWordChange?.({ wordId: currentWord.wordId, word: currentWord.word });
      if (lastResult && lastResult.revealAnswer) return;

      const responseMs = Math.max(250, Date.now() - cardShownAtRef.current);
      setSelectedChoice(value);

      const res = await api.submitAnswer({
        sessionId: session.sessionId,
        itemId: currentItem.itemId,
        wordId: currentWord.wordId,
        track: session.track,
        userAnswer: value,
        attemptNumber,
        usedHintLevel: hintLevel,
        responseMs,
        selfAssessed,
      });

      setLastResult(res);
      onSpiritUpdate({
        action: resolveSpiritAction(res.coachTone, res.outcome),
        tone: res.coachTone,
        subtitle: res.fsrsRatingRecorded ? `FSRS ${res.fsrsRatingRecorded}` : '陪练反馈',
        message: res.coachFeedback,
      });
      if (res.allowRetry) {
        setAttemptNumber(2);
      } else if (res.correct && !settings.muted && currentItem.questionType === 'context_cloze') {
        void playWord(currentWord, false);
      }
    },
    [currentItem, currentWord, lastResult, session, attemptNumber, hintLevel, settings.muted, playWord]
  );

  const handleSubmitSpelling = useCallback(
    async (e?: React.FormEvent) => {
      e?.preventDefault();
      if (!currentItem || !currentWord) {
      onActiveWordChange?.(null);
      return;
    }

    onActiveWordChange?.({ wordId: currentWord.wordId, word: currentWord.word });
      if (lastResult && lastResult.revealAnswer) {
        goNextCard();
        return;
      }
      if (!spellingInput.trim()) return;

      const responseMs = Math.max(300, Date.now() - cardShownAtRef.current);
      const res = await api.submitAnswer({
        sessionId: session.sessionId,
        itemId: currentItem.itemId,
        wordId: currentWord.wordId,
        track: 'spelling',
        userAnswer: spellingInput,
        attemptNumber,
        usedHintLevel: hintLevel,
        responseMs,
      });

      setLastResult(res);
      onSpiritUpdate({
        action: resolveSpiritAction(res.coachTone, res.outcome),
        tone: res.coachTone,
        subtitle: res.fsrsRatingRecorded ? `FSRS ${res.fsrsRatingRecorded}` : '拼写陪练',
        message: res.coachFeedback,
      });
      if (res.allowRetry) {
        setAttemptNumber(2);
        setTimeout(() => spellingRef.current?.focus(), 30);
      } else if (!settings.muted) {
        void playWord(currentWord, false);
      }
    },
    [currentItem, currentWord, lastResult, spellingInput, session, attemptNumber, hintLevel, goNextCard, settings.muted, playWord]
  );

  const handleMarkUnknown = useCallback(async () => {
    if (!currentItem || !currentWord) {
      onActiveWordChange?.(null);
      return;
    }

    onActiveWordChange?.({ wordId: currentWord.wordId, word: currentWord.word });
    if (lastResult && lastResult.revealAnswer) return;

    const responseMs = Math.max(250, Date.now() - cardShownAtRef.current);
    const res = await api.submitAnswer({
      sessionId: session.sessionId,
      itemId: currentItem.itemId,
      wordId: currentWord.wordId,
      track: session.track,
      userAnswer: '__unknown__',
      attemptNumber,
      usedHintLevel: hintLevel,
      responseMs,
      markUnknown: true,
    });

    setLastResult(res);
    onSpiritUpdate({
      action: 'thinking',
      tone: 'calm',
      subtitle: '已加入重点复习',
      message: res.coachFeedback,
    });
    if (!settings.muted) {
      void playWord(currentWord, true);
    }
  }, [currentItem, currentWord, lastResult, session, attemptNumber, hintLevel, onSpiritUpdate, settings.muted, playWord]);

  const handleSpellingHint = useCallback(() => {
    if (!currentWord) return;
    const nextLevel = Math.min(3, hintLevel + 1);
    setHintLevel(nextLevel);
    if (nextLevel === 1) {
      void playWord(currentWord, true);
    }
    spellingRef.current?.focus();
  }, [currentWord, hintLevel, playWord]);

  const handleFlagExample = async (wordId: string, exampleId: string) => {
    await api.flagExample(wordId, exampleId, '例句不够自然或不好记');
    setFlaggedExamples((prev) => ({ ...prev, [exampleId]: true }));
  };

  // Keyboard shortcuts (1-4 choices, Enter to continue, Space to replay audio on non-input cards)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (summary) return;
      const targetTag = (e.target as HTMLElement | null)?.tagName;
      const isTyping = targetTag === 'INPUT' || targetTag === 'TEXTAREA';

      if (currentItem?.kind === 'new_intro' || currentItem?.kind === 'deep_dive') {
        if (e.key === 'Enter') {
          e.preventDefault();
          goNextCard();
        } else if (e.key === ' ' && currentWord && !isTyping) {
          e.preventDefault();
          void playWord(currentWord, false);
        }
        return;
      }

      if (lastResult?.revealAnswer && e.key === 'Enter') {
        e.preventDefault();
        goNextCard();
        return;
      }

      if (!isTyping && currentItem?.choices && !selfAssessMode) {
        const idx = ['1', '2', '3', '4'].indexOf(e.key);
        if (idx >= 0 && currentItem.choices[idx]) {
          e.preventDefault();
          void handleSubmitChoice(currentItem.choices[idx].value);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [summary, currentItem, currentWord, lastResult, selfAssessMode, goNextCard, playWord, handleSubmitChoice]);

  const progressPct = useMemo(() => {
    if (session.items.length === 0) return 100;
    return Math.round(((currentIndex + (lastResult?.revealAnswer ? 1 : 0)) / session.items.length) * 100);
  }, [currentIndex, session.items.length, lastResult]);

  // ---- Story-Driven Session Summary Screen ----
  if (summary) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        <section className="surface-card">
          <h1 className="page-title">本次学习结算</h1>
          <p className="muted-sm" style={{ marginTop: 6 }}>
            {summary.track === 'spelling' ? '带拼写 · 产出轨道' : '不带拼写 · 认义轨道'} · 用时{' '}
            {Math.max(1, Math.round(summary.durationSec / 60))} 分钟
            {summary.generatedBy === 'llm' ? ' · 精灵深度总结' : ' · 本地精灵总结'}
          </p>

          <div className="coach-bar tone-celebrate" style={{ marginTop: 22 }}>
            <div className="coach-body">
              <div className="coach-meta">
                {settings.coachName}
                {summary.highlightWord ? ` · 今日高光词：${summary.highlightWord}` : ''}
              </div>
              <p className="coach-text">{summary.storyText}</p>
            </div>
          </div>

          <div className="stats-strip" style={{ marginTop: 24 }}>
            <div>
              <div className="stat-value tabular-nums">{summary.totalReviewed}</div>
              <div className="stat-label">主动回忆检验次数</div>
            </div>
            <div>
              <div className="stat-value tabular-nums">{summary.newWordsLearned}</div>
              <div className="stat-label">新引入词汇</div>
            </div>
            <div>
              <div className="stat-value tabular-nums">
                {Math.round(summary.firstTryAccuracy * 100)}%
              </div>
              <div className="stat-label">首次独立正确率</div>
            </div>
          </div>

          <p className="body-text" style={{ marginTop: 20 }}>
            {summary.nextReviewHint}
          </p>

          <div style={{ marginTop: 24, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            {summary.stageTestReady ? (
              <button
                type="button"
                className="btn-primary"
                onClick={() => onGoStageTest(session.stageIndex)}
              >
                <Award size={18} />
                立刻进入第 {session.stageIndex} 阶段验收测试
              </button>
            ) : null}
            <button
              type="button"
              className={summary.stageTestReady ? 'btn-secondary' : 'btn-primary'}
              onClick={onExitHome}
            >
              返回学习主页
            </button>
          </div>
        </section>
      </div>
    );
  }

  if (!currentItem || !currentWord) {
    return (
      <section className="surface-card">
        <p className="body-text">正在整理本次学习结算…</p>
      </section>
    );
  }

  const kindLabel =
    currentItem.kind === 'new_intro'
      ? '新词初见'
      : currentItem.kind === 'new_recall'
        ? '新词回忆检验'
        : currentItem.kind === 'deep_dive'
          ? '片刻深潜'
          : '到期复习';

  const coachBarText =
    lastResult?.coachFeedback ??
    (currentIndex === 0 ? session.openingMessage : null);

  const coachBarTone = lastResult?.coachTone ?? 'warm';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Session Progress Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
        }}
      >
        <div style={{ flex: 1 }}>
          <div
            className="muted-sm tabular-nums"
            style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}
          >
            <span>
              {kindLabel} · 第 {currentIndex + 1} / {session.items.length} 步
            </span>
            <span>
              {session.track === 'spelling' ? '带拼写轨道' : '不带拼写轨道'}
            </span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className="icon-btn"
            disabled={finishing}
            onClick={() => void handleFinishSession()}
          >
            结束并结算
          </button>
        </div>
      </div>

      {/* Main Card Surface */}
      <section className="surface-card">
        {/* ---- 1. DEEP DIVE CARD ---- */}
        {currentItem.kind === 'deep_dive' && currentItem.deepDive ? (
          <div>
            <h2 className="section-title">{currentItem.deepDive.title}</h2>
            {currentItem.deepDive.personalized && (
              <p className="muted-sm" style={{ marginTop: 4, color: 'var(--accent)', fontWeight: 600 }}>
                {currentItem.deepDive.generatedBy === 'llm'
                  ? '专属深潜 · 词灵结合你的错词与长期画像提前备课'
                  : '专属深潜 · 根据你近期错词提前整理'}
              </p>
            )}
            <p className="body-text" style={{ marginTop: 10 }}>
              {currentItem.deepDive.summary}
            </p>

            <div style={{ marginTop: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
              {currentItem.deepDive.items.map((item) => (
                <div
                  key={item.word}
                  style={{
                    padding: '12px 16px',
                    background: 'var(--bg-canvas)',
                    borderRadius: 'var(--radius-md)',
                    borderLeft:
                      item.word === currentItem.deepDive?.anchorWord
                        ? '3px solid var(--accent)'
                        : '3px solid var(--border-strong)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
                    <span
                      style={{
                        fontFamily: 'var(--font-serif)',
                        fontSize: '1.25rem',
                        fontWeight: 600,
                      }}
                    >
                      {item.word}
                    </span>
                    <span style={{ fontWeight: 500 }}>{item.zh}</span>
                  </div>
                  <div className="muted-sm" style={{ marginTop: 4 }}>
                    {item.note}
                  </div>
                </div>
              ))}
            </div>

            <div style={{ marginTop: 26 }}>
              <button type="button" className="btn-primary" onClick={goNextCard}>
                收进脑子里了，继续卡片流
                <ArrowRight size={17} />
              </button>
            </div>
          </div>
        ) : currentItem.kind === 'new_intro' ? (
          /* ---- 2. NEW WORD INTRO CARD ---- */
          <div>
            <h1 className="word-headword">{currentWord.word}</h1>
            <div className="word-phonetic-row">
              <span>{currentWord.pos}</span>
              <span className="tabular-nums">{getPhonetic(currentWord)}</span>
              <button
                type="button"
                className="icon-btn"
                onClick={() => void playWord(currentWord, false)}
              >
                <Volume2 size={15} />
                朗读
              </button>
              <button
                type="button"
                className="icon-btn"
                onClick={() => void playWord(currentWord, true)}
              >
                慢速 0.72×
              </button>
            </div>

            {audioError && (
              <div className="muted-sm" style={{ color: 'var(--warn)', marginTop: 8 }}>
                {audioError}{' '}
                <button
                  type="button"
                  className="btn-text"
                  onClick={() => void playWord(currentWord, false)}
                >
                  重试发音
                </button>
              </div>
            )}

            <p
              style={{
                marginTop: 18,
                fontSize: '1.125rem',
                fontWeight: 600,
                color: 'var(--ink-primary)',
              }}
            >
              {currentWord.meaningZh}
            </p>

            {/* Memorable Example Sentences */}
            {currentWord.examples.map((ex, idx) => (
              <div key={ex.id} className="example-block">
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: 12,
                  }}
                >
                  <div>
                    <p className="example-en">{ex.en}</p>
                    <p className="example-zh">{ex.zh}</p>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => void playExample(currentWord, idx, false)}
                      title="朗读例句"
                    >
                      <Volume2 size={14} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => void handleFlagExample(currentWord.wordId, ex.id)}
                      disabled={flaggedExamples[ex.id]}
                      title="反馈这条例句不好记"
                    >
                      <Flag size={13} />
                      {flaggedExamples[ex.id] ? '已标记' : '例句不好用'}
                    </button>
                  </div>
                </div>
              </div>
            ))}

            {/* Mnemonic Technique */}
            <div className="mnemonic-block">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                }}
              >
                <span style={{ fontWeight: 600, fontSize: 'var(--text-body)' }}>
                  记忆线索 · {currentWord.mnemonics[mnemonicTab]?.label}
                </span>
                {currentWord.mnemonics.length > 1 && (
                  <button
                    type="button"
                    className="btn-text"
                    onClick={() =>
                      setMnemonicTab((t) => (t + 1) % currentWord.mnemonics.length)
                    }
                  >
                    换一种记法
                  </button>
                )}
              </div>
              <p className="body-text" style={{ marginTop: 6 }}>
                {currentWord.mnemonics[mnemonicTab]?.text}
              </p>
            </div>

            {/* Collapsible Authentic Source Sentence (PRD 4.1) */}
            <details className="source-details">
              <summary>
                <ChevronRight size={15} className="source-chevron" />
                查看真实语料原句与出处（{currentWord.source.title}）
              </summary>
              <blockquote className="source-quote">
                “{currentWord.source.sentence}”
              </blockquote>
              <div className="muted-sm" style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <span>
                  {currentWord.source.author} · {currentWord.source.license}
                </span>
                <button
                  type="button"
                  className="btn-text"
                  onClick={() => void api.openExternalUrl(currentWord.source.url)}
                >
                  来源链接 <ExternalLink size={12} />
                </button>
              </div>
            </details>

            <div style={{ marginTop: 26 }}>
              <button type="button" className="btn-primary" onClick={goNextCard}>
                记住了，继续下一张
                <ArrowRight size={17} />
              </button>
            </div>
          </div>
        ) : (
          /* ---- 3. QUIZ CARD (6 QUESTION MODES ACROSS 2 TRACKS) ---- */
          <div>
            {/* Question Prompt Header */}
            {currentItem.questionType === 'en_to_zh_choice' && (
              <div>
                <h1 className="word-headword">{currentWord.word}</h1>
                <div className="word-phonetic-row">
                  <span>{currentWord.pos}</span>
                  <span>{getPhonetic(currentWord)}</span>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => void playWord(currentWord, false)}
                  >
                    <Volume2 size={15} /> 重播
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => void playWord(currentWord, true)}
                  >
                    慢速
                  </button>
                  <button
                    type="button"
                    className="btn-text"
                    style={{ marginLeft: 'auto' }}
                    onClick={() => setSelfAssessMode((m) => !m)}
                  >
                    {selfAssessMode ? '切换为四选一' : '切换为自评模式'}
                  </button>
                </div>
              </div>
            )}

            {currentItem.questionType === 'context_cloze' && (
              <div>
                <p className="muted-sm">语境选词 · 选择最贴合句意的单词</p>
                <p
                  style={{
                    fontFamily: 'var(--font-serif)',
                    fontSize: '1.45rem',
                    lineHeight: 1.5,
                    margin: '12px 0 6px',
                    color: 'var(--ink-primary)',
                  }}
                >
                  {currentItem.clozeSentence}
                </p>
                <p className="muted-sm">{currentWord.examples[0]?.zh}</p>
              </div>
            )}

            {currentItem.questionType === 'audio_to_meaning' && (
              <div>
                <p className="muted-sm">听音选义 · 仔细听发音，选出对应释义</p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 14 }}>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => void playWord(currentWord, false)}
                  >
                    <Volume2 size={18} /> 播放单词发音
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => void playWord(currentWord, true)}
                  >
                    慢速 0.72×
                  </button>
                </div>
                {lastResult?.revealAnswer && (
                  <p style={{ marginTop: 12, fontFamily: 'var(--font-serif)', fontSize: '1.5rem', fontWeight: 600 }}>
                    {currentWord.word} <span className="muted-sm">{getPhonetic(currentWord)}</span>
                  </p>
                )}
              </div>
            )}

            {(currentItem.questionType === 'zh_to_en_spell' ||
              currentItem.questionType === 'dictation_spell' ||
              currentItem.questionType === 'letter_completion') && (
              <div>
                <p className="muted-sm">
                  {currentItem.questionType === 'dictation_spell'
                    ? '听音写词 · 根据发音拼出完整单词'
                    : currentItem.questionType === 'letter_completion'
                      ? '字母补全 · 补全完整英文拼写'
                      : '中→英拼写 · 写出对应英文单词'}
                </p>

                <h2
                  style={{
                    margin: '10px 0 0',
                    fontSize: '1.5rem',
                    fontWeight: 600,
                    color: 'var(--ink-primary)',
                  }}
                >
                  {currentItem.questionType === 'dictation_spell'
                    ? lastResult?.revealAnswer
                      ? `${currentWord.pos} ${currentWord.meaningZh}`
                      : '点击播放听音并拼写'
                    : `${currentWord.pos} ${currentWord.meaningZh}`}
                </h2>

                {currentItem.questionType === 'letter_completion' && currentItem.maskedWord && (
                  <p className="masked-word">{currentItem.maskedWord}</p>
                )}

                {currentItem.clozeSentence && (
                  <p className="body-text" style={{ marginTop: 10 }}>
                    {currentItem.clozeSentence}
                  </p>
                )}

                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 14 }}>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => void playWord(currentWord, false)}
                  >
                    <Volume2 size={15} /> 听读音
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => void playWord(currentWord, true)}
                  >
                    慢速 0.72×
                  </button>
                </div>
              </div>
            )}

            {/* Answer Interaction Area */}
            {session.track === 'recognition' ? (
              selfAssessMode && currentItem.questionType === 'en_to_zh_choice' ? (
                <div style={{ marginTop: 22, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn-secondary"
                    disabled={Boolean(lastResult?.revealAnswer)}
                    onClick={() => void handleSubmitChoice(currentWord.wordId, 'know')}
                  >
                    <Check size={16} /> 认识，能说出意思
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    disabled={Boolean(lastResult?.revealAnswer)}
                    onClick={() => void handleSubmitChoice('__fuzzy__', 'fuzzy')}
                  >
                    有点模糊，给条线索
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    disabled={Boolean(lastResult?.revealAnswer)}
                    onClick={() => void handleSubmitChoice('__forgot__', 'forgot')}
                  >
                    不认识
                  </button>
                </div>
              ) : (
                <div className="choice-list">
                  {currentItem.choices?.map((ch, idx) => {
                    const isSelected = selectedChoice === ch.value;
                    const isCorrectOption = ch.value === currentWord.wordId;
                    let cls = 'choice-item';
                    if (lastResult?.revealAnswer) {
                      if (isCorrectOption) cls += ' correct';
                      else if (isSelected) cls += ' wrong';
                    } else if (lastResult?.allowRetry && isSelected) {
                      cls += ' wrong';
                    }

                    const extraText =
                      lastResult?.revealAnswer &&
                      (currentItem.questionType === 'context_cloze'
                        ? ch.revealMeaning
                        : ch.revealWord);

                    return (
                      <button
                        key={ch.value}
                        type="button"
                        className={cls}
                        disabled={Boolean(lastResult?.revealAnswer)}
                        onClick={() => void handleSubmitChoice(ch.value)}
                      >
                        <span className="choice-key">{idx + 1}</span>
                        <span className="choice-main-label">{ch.label}</span>
                        {extraText && (
                          <span className="choice-reveal-extra">{extraText}</span>
                        )}
                      </button>
                    );
                  })}

                  {/* Blind listening "不认识" button -> immediately logs FSRS Again into memory bank */}
                  {currentItem.questionType === 'audio_to_meaning' &&
                    !lastResult?.revealAnswer && (
                      <div style={{ marginTop: 6 }}>
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => void handleMarkUnknown()}
                        >
                          不认识，先看单词并加入重点复习
                        </button>
                      </div>
                    )}
                </div>
              )
            ) : (
              /* Spelling Track Input + Tiered Hint Bar */
              <form onSubmit={(e) => void handleSubmitSpelling(e)}>
                <div className="spelling-input-wrap">
                  <input
                    ref={spellingRef}
                    type="text"
                    className={`spelling-input ${
                      lastResult?.correct
                        ? 'ok'
                        : lastResult?.outcome === 'near_miss_spelling'
                          ? 'near-miss'
                          : lastResult && !lastResult.correct
                            ? 'err'
                            : ''
                    }`}
                    value={spellingInput}
                    onChange={(e) => setSpellingInput(e.target.value)}
                    disabled={Boolean(lastResult?.revealAnswer)}
                    placeholder="输入英文拼写，按 Enter 提交…"
                    autoComplete="off"
                    autoCapitalize="off"
                    spellCheck={false}
                  />
                  {!lastResult?.revealAnswer && (
                    <button type="submit" className="btn-primary">
                      {attemptNumber === 2 ? '再试一次' : '提交'}
                    </button>
                  )}
                </div>

                {/* Tiered Spelling Hints: 1. Replay Audio -> 2. First letter -> 3. Syllables */}
                {!lastResult?.revealAnswer && (
                  <div className="hint-bar">
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={handleSpellingHint}
                      disabled={hintLevel >= 3}
                    >
                      <HelpCircle size={15} />
                      {hintLevel === 0
                        ? '阶梯提示（1/3：慢速读音）'
                        : hintLevel === 1
                          ? '阶梯提示（2/3：显示首字母）'
                          : hintLevel === 2
                            ? '阶梯提示（3/3：音节拆分）'
                            : '已展示全部提示'}
                    </button>
                    {hintLevel >= 2 && (
                      <span className="muted-sm">
                        首字母：<strong>{currentWord.word[0]}</strong>（共 {currentWord.word.length} 个字母）
                      </span>
                    )}
                    {hintLevel >= 3 && (
                      <span className="muted-sm">
                        音节：<strong>{currentWord.syllables.join(' · ')}</strong>
                      </span>
                    )}
                    {currentItem.questionType === 'dictation_spell' && (
                      <button
                        type="button"
                        className="icon-btn"
                        style={{ marginLeft: 'auto' }}
                        onClick={() => void handleMarkUnknown()}
                      >
                        听不出来 / 不认识
                      </button>
                    )}
                  </div>
                )}
              </form>
            )}

            {/* Clue Box on First Wrong Attempt (Before Revealing Full Answer) */}
            {lastResult?.allowRetry && lastResult.clueText && (
              <div className="clue-box">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    marginBottom: 4,
                  }}
                >
                  <span style={{ fontWeight: 600 }}>
                    先不直接看答案，借助线索再试一次：
                  </span>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => void playWord(currentWord, true)}
                  >
                    <RotateCcw size={14} /> 慢速听音
                  </button>
                </div>
                <div>{lastResult.clueText}</div>
              </div>
            )}

            {/* Revealed Answer Details After Correct or Final Wrong Attempt */}
            {lastResult?.revealAnswer && (
              <div className="mnemonic-block">
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
                  <span style={{ fontFamily: 'var(--font-serif)', fontSize: '1.5rem', fontWeight: 600 }}>
                    {currentWord.word}
                  </span>
                  <span className="muted-sm">{getPhonetic(currentWord)}</span>
                  <span style={{ fontWeight: 600 }}>{currentWord.meaningZh}</span>
                </div>
                <p className="body-text" style={{ marginTop: 8 }}>
                  {currentWord.examples[0]?.en}（{currentWord.examples[0]?.zh}）
                </p>
                <p className="muted-sm" style={{ marginTop: 6 }}>
                  {currentWord.mnemonics[0]?.label}：{currentWord.mnemonics[0]?.text}
                </p>

                <details className="source-details" style={{ marginTop: 12, paddingTop: 10 }}>
                  <summary>
                    <ChevronRight size={14} className="source-chevron" /> 真实出处：{currentWord.source.title}
                  </summary>
                  <blockquote className="source-quote">“{currentWord.source.sentence}”</blockquote>
                </details>

                <div style={{ marginTop: 20 }}>
                  <button type="button" className="btn-primary" onClick={goNextCard}>
                    {currentIndex + 1 >= session.items.length ? '查看本次故事化结算' : '下一张'}
                    <ArrowRight size={17} />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Show bottom text fallback ONLY when Spirit Pet is turned off */}
      {lastResult && settings.coachIntensity === 'off' && (
        <section
          className={`coach-bar tone-${coachBarTone}`}
          aria-live="polite"
        >
          <div className="coach-body">
            <div className="coach-meta">
              {settings.coachName}
              {lastResult.fsrsRatingRecorded ? ` · FSRS ${lastResult.fsrsRatingRecorded}` : ''}
            </div>
            <p className="coach-text">{lastResult.coachFeedback}</p>
          </div>
        </section>
      )}
    </div>
  );
};
