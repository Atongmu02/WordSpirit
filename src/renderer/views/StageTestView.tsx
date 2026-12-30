import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Award, CheckCircle2, RefreshCw, ShieldCheck, Volume2 } from 'lucide-react';
import type {
  StageTestAnswerRecord,
  StageTestResult,
  StageTestSession,
  UserSettings,
  WordEntry,
} from '../../core/types';
import { api } from '../api';
import { audioPlayer } from '../audioPlayer';
import { CoachCompanion } from '../components/CoachCompanion';

interface StageTestViewProps {
  testSession: StageTestSession;
  wordsMap: Record<string, WordEntry>;
  settings: UserSettings;
  onExitHome: () => void;
  onReviewMissedAndRetake: (missedWordIds: string[]) => void;
  onRetakeImmediately: () => void;
}

export const StageTestView: React.FC<StageTestViewProps> = ({
  testSession,
  wordsMap,
  settings,
  onExitHome,
  onReviewMissedAndRetake,
  onRetakeImmediately,
}) => {
  const [phase, setPhase] = useState<'briefing' | 'testing' | 'result'>('briefing');
  const [qIndex, setQIndex] = useState(0);
  const [records, setRecords] = useState<StageTestAnswerRecord[]>([]);
  const [spellingInput, setSpellingInput] = useState('');
  const [briefAck, setBriefAck] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<StageTestResult | null>(null);

  const shownAtRef = useRef<number>(Date.now());
  const inputRef = useRef<HTMLInputElement | null>(null);

  const currentQ = testSession.questions[qIndex];
  const currentWord = currentQ ? wordsMap[currentQ.wordId] : undefined;

  const playWord = useCallback(
    async (w: WordEntry, slow = false) => {
      const audioPath =
        settings.voiceAccent === 'en-GB' ? w.audioUk || w.audioUs : w.audioUs;
      await audioPlayer.playWordOrExample({
        scenarioId: testSession.scenarioId,
        relativePath: audioPath,
        fallbackText: w.word,
        accent: settings.voiceAccent,
        slow,
      });
    },
    [settings.voiceAccent, testSession.scenarioId]
  );

  useEffect(() => {
    if (phase !== 'testing' || !currentQ || !currentWord) return;
    audioPlayer.stopAll();
    shownAtRef.current = Date.now();
    setSpellingInput('');
    setBriefAck(null);

    if (
      !settings.muted &&
      (currentQ.questionType === 'audio_to_meaning' ||
        currentQ.questionType === 'dictation_spell')
    ) {
      void playWord(currentWord, false);
    }

    if (testSession.track === 'spelling') {
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [phase, qIndex, currentQ, currentWord, settings.muted, testSession.track, playWord]);

  const submitAnswer = async (answerValue: string) => {
    if (!currentQ || submitting) return;
    setSubmitting(true);
    try {
      const responseMs = Math.max(250, Date.now() - shownAtRef.current);
      const rec = await api.evaluateStageTestAnswer(
        testSession.testId,
        currentQ.questionIndex,
        answerValue,
        responseMs
      );
      const updatedRecords = [...records, rec];
      setRecords(updatedRecords);
      setBriefAck(rec.correct ? '已记录。' : '已记录，继续下一题。');

      if (qIndex + 1 >= testSession.questions.length) {
        const finalResult = await api.completeStageTest(
          testSession.testId,
          updatedRecords
        );
        setResult(finalResult);
        setPhase('result');
      } else {
        setTimeout(() => {
          setQIndex((i) => i + 1);
          setSubmitting(false);
        }, 260);
        return;
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (phase === 'briefing') {
    return (
      <section className="surface-card">
        <h1 className="page-title">
          第 {testSession.stageIndex} 阶段验收测试（
          {testSession.track === 'spelling' ? '带拼写轨道' : '不带拼写轨道'}）
        </h1>

        <div style={{ marginTop: 20 }}>
          <CoachCompanion
            coachName={settings.coachName}
            mood="proctor"
            tone="warm"
            variant="hero"
            subtitle="友善监考模式"
            message={testSession.proctorOpening}
            hidden={settings.coachIntensity === 'off'}
          />
        </div>

        <div className="stats-strip" style={{ marginTop: 24 }}>
          <div>
            <div className="stat-value tabular-nums">
              {testSession.questions.length} 题
            </div>
            <div className="stat-label">
              本阶段 {testSession.currentStageTotal} 题（70%）+ 复习{' '}
              {testSession.priorStageTotal} 题（30%）
            </div>
          </div>
          <div>
            <div className="stat-value tabular-nums">
              ≥{testSession.currentStageRequired}/{testSession.currentStageTotal} 且 ≥
              {testSession.priorStageRequired}/{testSession.priorStageTotal}
            </div>
            <div className="stat-label">通过标准（本阶段 ≥80%，复习 ≥60%）</div>
          </div>
          <div>
            <div className="stat-value">不限时</div>
            <div className="stat-label">无提示、不放水，未通过可随时重考</div>
          </div>
        </div>

        <p className="body-text" style={{ marginTop: 18 }}>
          所有测试作答都会写回 FSRS 记忆曲线。往期复习里若有个别回生词，答错会放回复习队列并单独标出，不会白费你的努力。
        </p>

        <div style={{ marginTop: 24, display: 'flex', gap: 12 }}>
          <button
            type="button"
            className="btn-primary"
            onClick={() => setPhase('testing')}
          >
            <ShieldCheck size={18} />
            准备好了，开始测试
          </button>
          <button type="button" className="btn-secondary" onClick={onExitHome}>
            暂缓测试
          </button>
        </div>
      </section>
    );
  }

  if (phase === 'result' && result) {
    const missedIds = result.missedCurrentWords.map((w) => w.wordId);
    return (
      <section className="surface-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {result.passed ? (
            <Award size={28} color="var(--ok)" />
          ) : (
            <RefreshCw size={24} color="var(--warn)" />
          )}
          <h1 className="page-title">
            {result.passed
              ? `第 ${result.stageIndex} 阶段验收通过`
              : `第 ${result.stageIndex} 阶段还差一步`}
          </h1>
        </div>

        <div style={{ marginTop: 20 }}>
          <CoachCompanion
            coachName={settings.coachName}
            mood={result.passed ? 'celebrate' : 'encourage'}
            tone={result.passed ? 'celebrate' : 'calm'}
            variant="hero"
            subtitle={result.passed ? '验收通过' : '错词复盘'}
            message={result.coachVerdict}
            hidden={settings.coachIntensity === 'off'}
          />
        </div>

        <div className="stats-strip" style={{ marginTop: 22 }}>
          <div>
            <div className="stat-value tabular-nums">
              {result.currentStageCorrect} / {result.currentStageTotal}
            </div>
            <div className="stat-label">
              本阶段得分（需 ≥{result.currentStageRequired}）
            </div>
          </div>
          <div>
            <div className="stat-value tabular-nums">
              {result.priorStageCorrect} / {result.priorStageTotal}
            </div>
            <div className="stat-label">
              往期/巩固复习（需 ≥{result.priorStageRequired}）
            </div>
          </div>
          <div>
            <div className="stat-value">
              {result.passed ? '已解锁' : '待重考'}
            </div>
            <div className="stat-label">
              {result.unlockedNextStage
                ? `解锁第 ${result.unlockedNextStage} 阶段`
                : result.passed
                  ? '本包阶段已全部通过'
                  : '复习错词即可立即重考'}
            </div>
          </div>
        </div>

        {result.nextStagePreview && (
          <div
            style={{
              marginTop: 22,
              padding: '16px 20px',
              background: 'var(--ok-soft)',
              border: '1px solid var(--ok-border)',
              borderRadius: 'var(--radius-md)',
            }}
          >
            <div style={{ fontWeight: 600, color: 'var(--ok)', display: 'flex', alignItems: 'center', gap: 6 }}>
              <CheckCircle2 size={17} /> 下一阶段预告：{result.nextStagePreview.title}
            </div>
            <p className="body-text" style={{ marginTop: 6 }}>
              难度带：{result.nextStagePreview.difficultyBand} ·{' '}
              {result.nextStagePreview.readingMaterialNote}
            </p>
          </div>
        )}

        {result.missedCurrentWords.length > 0 && (
          <div style={{ marginTop: 24 }}>
            <h2 className="section-title">
              本阶段需要再磨一下的词（{result.missedCurrentWords.length} 个）
            </h2>
            <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
              {result.missedCurrentWords.map((mw) => (
                <div
                  key={mw.wordId}
                  style={{
                    padding: '12px 16px',
                    background: 'var(--bg-canvas)',
                    borderRadius: 'var(--radius-md)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
                    <span style={{ fontFamily: 'var(--font-serif)', fontSize: '1.2rem', fontWeight: 600 }}>
                      {mw.word}
                    </span>
                    <span style={{ fontWeight: 600 }}>{mw.meaningShort}</span>
                  </div>
                  <div className="muted-sm" style={{ marginTop: 4 }}>
                    {mw.tip}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {result.missedPriorWords.length > 0 && (
          <div style={{ marginTop: 20 }}>
            <h2 className="section-title">已放回复习队列的往期回生词</h2>
            <p className="muted-sm" style={{ marginTop: 6 }}>
              {result.missedPriorWords
                .map((w) => `${w.word}（${w.meaningShort}）`)
                .join('、')}
            </p>
          </div>
        )}

        <div style={{ marginTop: 28, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          {!result.passed && missedIds.length > 0 && (
            <button
              type="button"
              className="btn-primary"
              onClick={() => onReviewMissedAndRetake(missedIds)}
            >
              先复习这 {missedIds.length} 个错词
              <ArrowRight size={17} />
            </button>
          )}
          {!result.passed && (
            <button
              type="button"
              className="btn-secondary"
              onClick={onRetakeImmediately}
            >
              直接重考
            </button>
          )}
          <button
            type="button"
            className={result.passed ? 'btn-primary' : 'btn-secondary'}
            onClick={onExitHome}
          >
            返回学习主页
          </button>
        </div>
      </section>
    );
  }

  // ---- Active Testing Question ----
  if (!currentQ || !currentWord) return null;

  const pct = Math.round(((qIndex + 1) / testSession.questions.length) * 100);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        {settings.coachIntensity !== 'off' && (
          <div
            className="coach-portrait-frame"
            style={{ width: 48, height: 48, borderRadius: 10 }}
          >
            <img
              src="/coach/lin-proctor.jpg"
              alt={`${settings.coachName}（友善监考）`}
              className="coach-portrait-img"
            />
          </div>
        )}
        <div style={{ flex: 1 }}>
          <div
            className="muted-sm tabular-nums"
            style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}
          >
            <span>
              阶段验收测试 · 第 {qIndex + 1} / {testSession.questions.length} 题（不限时，无提示）
            </span>
            <span>{briefAck ?? `${settings.coachName} · 友善监考中`}</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </div>

      <section className="surface-card">
        {currentQ.questionType === 'en_to_zh_choice' && (
          <div>
            <h1 className="word-headword">{currentWord.word}</h1>
            <div className="word-phonetic-row">
              <span>{currentWord.pos}</span>
              <span>
                {settings.voiceAccent === 'en-GB'
                  ? currentWord.phoneticUk
                  : currentWord.phoneticUs}
              </span>
              <button
                type="button"
                className="icon-btn"
                onClick={() => void playWord(currentWord, false)}
              >
                <Volume2 size={15} /> 发音
              </button>
            </div>
          </div>
        )}

        {currentQ.questionType === 'context_cloze' && (
          <div>
            <p className="muted-sm">语境选词</p>
            <p
              style={{
                fontFamily: 'var(--font-serif)',
                fontSize: '1.4rem',
                margin: '12px 0 6px',
              }}
            >
              {currentQ.clozeSentence}
            </p>
            <p className="muted-sm">{currentWord.examples[0]?.zh}</p>
          </div>
        )}

        {currentQ.questionType === 'audio_to_meaning' && (
          <div>
            <p className="muted-sm">听音选义</p>
            <button
              type="button"
              className="btn-secondary"
              style={{ marginTop: 12 }}
              onClick={() => void playWord(currentWord, false)}
            >
              <Volume2 size={17} /> 播放读音
            </button>
          </div>
        )}

        {(currentQ.questionType === 'zh_to_en_spell' ||
          currentQ.questionType === 'dictation_spell' ||
          currentQ.questionType === 'letter_completion') && (
          <div>
            <p className="muted-sm">
              {currentQ.questionType === 'dictation_spell'
                ? '听音写词'
                : currentQ.questionType === 'letter_completion'
                  ? '字母补全'
                  : '中→英拼写'}
            </p>
            <h2 style={{ margin: '10px 0 0', fontSize: '1.45rem' }}>
              {currentQ.questionType === 'dictation_spell'
                ? '听发音写出完整单词'
                : `${currentWord.pos} ${currentWord.meaningZh}`}
            </h2>
            {currentQ.maskedWord && <p className="masked-word">{currentQ.maskedWord}</p>}
            <button
              type="button"
              className="icon-btn"
              style={{ marginTop: 12 }}
              onClick={() => void playWord(currentWord, false)}
            >
              <Volume2 size={15} /> 听读音
            </button>
          </div>
        )}

        {testSession.track === 'recognition' ? (
          <div className="choice-list">
            {currentQ.choices?.map((ch, idx) => (
              <button
                key={ch.value}
                type="button"
                className="choice-item"
                disabled={submitting}
                onClick={() => void submitAnswer(ch.value)}
              >
                <span className="choice-key">{idx + 1}</span>
                <span>{ch.label}</span>
              </button>
            ))}
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (spellingInput.trim()) void submitAnswer(spellingInput);
            }}
          >
            <div className="spelling-input-wrap">
              <input
                ref={inputRef}
                type="text"
                className="spelling-input"
                value={spellingInput}
                onChange={(e) => setSpellingInput(e.target.value)}
                disabled={submitting}
                placeholder="输入拼写后按 Enter 下一题…"
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
              />
              <button type="submit" className="btn-primary" disabled={submitting || !spellingInput.trim()}>
                提交
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
};
