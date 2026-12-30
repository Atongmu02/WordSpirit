import React from 'react';
import { ArrowRight, Award, BookOpen, PenTool, Sparkles } from 'lucide-react';
import type { DashboardData, Track } from '../../core/types';

interface HomeViewProps {
  dashboard: DashboardData;
  onSelectTrack: (track: Track) => void;
  onStartSession: (track: Track) => void;
  onStartStageTest: (track: Track, stageIndex: number) => void;
  onGoLibrary: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  dashboard,
  onSelectTrack,
  onStartSession,
  onStartStageTest,
  onGoLibrary,
}) => {
  const activeTrack = dashboard.settings.activeTrack;
  const activeStats =
    activeTrack === 'spelling' ? dashboard.spelling : dashboard.recognition;
  const stagePct =
    activeStats.currentStageTotal > 0
      ? Math.round((activeStats.currentStageIntroduced / activeStats.currentStageTotal) * 100)
      : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Coach Lin Opening Bar */}
      <section className="coach-bar tone-warm" aria-label="教练问候">
        <div className="coach-avatar" aria-hidden="true">
          {dashboard.settings.coachName.slice(0, 1)}
        </div>
        <div className="coach-body">
          <div className="coach-meta">
            {dashboard.settings.coachName} · 词汇教练
          </div>
          <p className="coach-text">{dashboard.coachGreeting}</p>
          {dashboard.recentDailyNote && (
            <p className="muted-sm" style={{ margin: '6px 0 0' }}>
              近期记录：{dashboard.recentDailyNote}
            </p>
          )}
        </div>
      </section>

      {/* Main Study Workspace */}
      <section className="surface-card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div>
            <h1 className="page-title">{dashboard.activeScenario.scenarioName}</h1>
            <p className="body-text" style={{ marginTop: 6 }}>
              {dashboard.activeScenario.scenarioTagline}
            </p>
          </div>
          <button type="button" className="btn-text" onClick={onGoLibrary}>
            切换场景与词库
          </button>
        </div>

        {/* Dual-Track Segmented Switcher */}
        <div style={{ marginTop: 22 }}>
          <div
            className="segmented-control"
            role="tablist"
            aria-label="选择学习轨道"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTrack === 'recognition'}
              className={`segmented-option ${
                activeTrack === 'recognition' ? 'active' : ''
              }`}
              onClick={() => onSelectTrack('recognition')}
            >
              <span
                className="segmented-title"
                style={{ display: 'flex', alignItems: 'center', gap: 6 }}
              >
                <BookOpen size={16} />
                不带拼写 · 认义轨道
              </span>
              <span className="segmented-sub tabular-nums">
                第 {dashboard.recognition.unlockedStage} 阶段 · 已学{' '}
                {dashboard.recognition.currentStageIntroduced}/
                {dashboard.recognition.currentStageTotal} · 到期{' '}
                {dashboard.recognition.dueReviewCount}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTrack === 'spelling'}
              className={`segmented-option ${
                activeTrack === 'spelling' ? 'active' : ''
              }`}
              onClick={() => onSelectTrack('spelling')}
            >
              <span
                className="segmented-title"
                style={{ display: 'flex', alignItems: 'center', gap: 6 }}
              >
                <PenTool size={16} />
                带拼写 · 产出轨道
              </span>
              <span className="segmented-sub tabular-nums">
                第 {dashboard.spelling.unlockedStage} 阶段 · 已学{' '}
                {dashboard.spelling.currentStageIntroduced}/
                {dashboard.spelling.currentStageTotal} · 到期{' '}
                {dashboard.spelling.dueReviewCount}
              </span>
            </button>
          </div>
        </div>

        {/* Current Stage Status */}
        <div style={{ marginTop: 24 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'baseline',
              flexWrap: 'wrap',
              gap: 8,
            }}
          >
            <h2 className="section-title">{activeStats.currentStageTitle}</h2>
            <span className="muted-sm">{activeStats.currentStageBand}</span>
          </div>

          <div style={{ marginTop: 12 }}>
            <div className="progress-track" aria-label="阶段进度">
              <div
                className={`progress-fill ${activeStats.stageTestUnlocked ? 'ok' : ''}`}
                style={{ width: `${stagePct}%` }}
              />
            </div>
            <div
              className="muted-sm tabular-nums"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginTop: 6,
              }}
            >
              <span>
                本阶段已引入 {activeStats.currentStageIntroduced} /{' '}
                {activeStats.currentStageTotal} 词
              </span>
              <span>
                {activeStats.stageTestUnlocked
                  ? '30 词已全部学完，阶段验收测试已开放'
                  : `再引入 ${
                      activeStats.currentStageTotal - activeStats.currentStageIntroduced
                    } 词解锁阶段测试`}
              </span>
            </div>
          </div>

          <div className="stats-strip" style={{ marginTop: 20 }}>
            <div>
              <div className="stat-value tabular-nums">
                {activeStats.dueReviewCount}
              </div>
              <div className="stat-label">FSRS 到期待复习</div>
            </div>
            <div>
              <div className="stat-value tabular-nums">
                {activeStats.currentStageMastered} / {activeStats.currentStageTotal}
              </div>
              <div className="stat-label">本阶段已稳固掌握</div>
            </div>
            <div>
              <div className="stat-value tabular-nums">
                {dashboard.todayCompletedCount}
              </div>
              <div className="stat-label">
                今日完成记忆检验（目标 {dashboard.settings.dailyGoalWords}）
              </div>
            </div>
          </div>

          {/* Primary Action */}
          <div
            style={{
              marginTop: 24,
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 14,
            }}
          >
            {activeStats.stageTestUnlocked ? (
              <>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() =>
                    onStartStageTest(activeTrack, activeStats.unlockedStage)
                  }
                >
                  <Award size={18} />
                  进入第 {activeStats.unlockedStage} 阶段验收测试
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => onStartSession(activeTrack)}
                >
                  先继续日常复习与巩固
                </button>
              </>
            ) : (
              <button
                type="button"
                className="btn-primary"
                onClick={() => onStartSession(activeTrack)}
              >
                <Sparkles size={17} />
                开始本次学习（
                {activeTrack === 'spelling' ? '带拼写轨道' : '认义轨道'}）
                <ArrowRight size={17} />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Dual-Track Independent Progress Comparison */}
      <section style={{ paddingTop: 4 }}>
        <h2 className="section-title">双轨独立进度</h2>
        <p className="body-text" style={{ marginTop: 4 }}>
          认义与拼写共享词条池，但复习队列、记忆状态和阶段解锁完全独立。能写出来才算彻底掌握。
        </p>

        <div className="two-col-grid" style={{ marginTop: 16 }}>
          <div
            style={{
              padding: '16px 0',
              borderTop: '1px solid var(--border-subtle)',
            }}
          >
            <div style={{ fontWeight: 600 }}>不带拼写 · 识别与理解</div>
            <div className="muted-sm tabular-nums" style={{ marginTop: 6 }}>
              当前解锁：第 {dashboard.recognition.unlockedStage} /{' '}
              {dashboard.recognition.totalStages} 阶段 · 累计学过{' '}
              {dashboard.recognition.totalIntroducedAllStages} 词 · 已稳固{' '}
              {dashboard.recognition.totalMasteredAllStages} 词
            </div>
            <div className="muted-sm" style={{ marginTop: 4 }}>
              题型：英→中认义、语境选词、听音选义
            </div>
          </div>

          <div
            style={{
              padding: '16px 0',
              borderTop: '1px solid var(--border-subtle)',
            }}
          >
            <div style={{ fontWeight: 600 }}>带拼写 · 主动产出</div>
            <div className="muted-sm tabular-nums" style={{ marginTop: 6 }}>
              当前解锁：第 {dashboard.spelling.unlockedStage} /{' '}
              {dashboard.spelling.totalStages} 阶段 · 累计学过{' '}
              {dashboard.spelling.totalIntroducedAllStages} 词 · 已稳固{' '}
              {dashboard.spelling.totalMasteredAllStages} 词
            </div>
            <div className="muted-sm" style={{ marginTop: 4 }}>
              题型：中→英拼写、听音写词、字母补全
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
