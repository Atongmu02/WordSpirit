import React, { useCallback, useEffect, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import type {
  DashboardData,
  SessionState,
  StageTestSession,
  Track,
  UserSettings,
  WordEntry,
} from '../core/types';
import { api } from './api';
import { audioPlayer } from './audioPlayer';
import { HomeView } from './views/HomeView';
import { StudySessionView } from './views/StudySessionView';
import { StageTestView } from './views/StageTestView';
import { LibraryView } from './views/LibraryView';
import { SettingsView } from './views/SettingsView';

type ActiveRoute = 'home' | 'session' | 'stage_test' | 'library' | 'settings';

export const App: React.FC = () => {
  const [route, setRoute] = useState<ActiveRoute>('home');
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [activeSession, setActiveSession] = useState<SessionState | null>(null);
  const [activeTest, setActiveTest] = useState<StageTestSession | null>(null);
  const [wordsMap, setWordsMap] = useState<Record<string, WordEntry>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    try {
      setErrorMsg(null);
      const data = await api.getDashboard();
      setDashboard(data);
      audioPlayer.setMuted(data.settings.muted);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '加载本地数据失败');
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [route]);

  const handleSelectTrack = async (track: Track) => {
    if (!dashboard) return;
    await api.saveSettings({ activeTrack: track });
    await loadDashboard();
  };

  const handleToggleMute = async () => {
    if (!dashboard) return;
    const nextMuted = !dashboard.settings.muted;
    audioPlayer.setMuted(nextMuted);
    const updated = await api.saveSettings({ muted: nextMuted });
    setDashboard({ ...dashboard, settings: updated });
  };

  const handleStartSession = async (
    track: Track,
    options?: { focusWordIds?: string[] }
  ) => {
    if (!dashboard) return;
    const scenarioId = dashboard.activeScenario.scenarioId;
    const session = await api.startSession(scenarioId, track, options);
    const ids = Array.from(new Set(session.items.map((i) => i.wordId)));
    const map = await api.getWordsByIds(ids);
    setWordsMap(map);
    setActiveSession(session);
    setRoute('session');
  };

  const handleStartStageTest = async (track: Track, stageIndex: number) => {
    if (!dashboard) return;
    try {
      setErrorMsg(null);
      const scenarioId = dashboard.activeScenario.scenarioId;
      const test = await api.startStageTest(scenarioId, track, stageIndex);
      const ids = Array.from(new Set(test.questions.map((q) => q.wordId)));
      const map = await api.getWordsByIds(ids);
      setWordsMap(map);
      setActiveTest(test);
      setRoute('stage_test');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '无法开启阶段测试');
    }
  };

  const handleExitToHome = async () => {
    audioPlayer.stopAll();
    setActiveSession(null);
    setActiveTest(null);
    await loadDashboard();
    setRoute('home');
  };

  const handleActivateScenario = async (scenarioId: string) => {
    await api.saveSettings({ activeScenarioId: scenarioId });
    await loadDashboard();
  };

  const handleSettingsSaved = async (_updated: UserSettings) => {
    await loadDashboard();
  };

  const inFocusMode = route === 'session' || route === 'stage_test';

  return (
    <div className="app-shell">
      <header className="top-header">
        <button
          type="button"
          className="brand-mark"
          onClick={() => void handleExitToHome()}
        >
          <span className="brand-wordmark">WordSpirit</span>
          <span className="brand-cn">词灵</span>
        </button>

        {!inFocusMode && (
          <nav className="top-nav" aria-label="主导航">
            <button
              type="button"
              className={`nav-link ${route === 'home' ? 'active' : ''}`}
              onClick={() => void handleExitToHome()}
            >
              学习
            </button>
            <button
              type="button"
              className={`nav-link ${route === 'library' ? 'active' : ''}`}
              onClick={() => setRoute('library')}
            >
              词库与阶段
            </button>
            <button
              type="button"
              className={`nav-link ${route === 'settings' ? 'active' : ''}`}
              onClick={() => setRoute('settings')}
            >
              设置
            </button>
          </nav>
        )}

        <div className="header-actions">
          {dashboard && (
            <button
              type="button"
              className="icon-btn"
              onClick={() => void handleToggleMute()}
              aria-label={dashboard.settings.muted ? '取消静音' : '静音'}
            >
              {dashboard.settings.muted ? (
                <>
                  <VolumeX size={15} /> 已静音
                </>
              ) : (
                <>
                  <Volume2 size={15} /> 声音开
                </>
              )}
            </button>
          )}
        </div>
      </header>

      <main className="main-content">
        {errorMsg && (
          <div
            className="coach-bar tone-calm"
            style={{ marginBottom: 20 }}
            role="alert"
          >
            <div className="coach-body">
              <p className="coach-text">{errorMsg}</p>
            </div>
          </div>
        )}

        {!dashboard ? (
          <section className="surface-card">
            <p className="body-text">正在加载 WordSpirit 本地词库与记忆数据…</p>
          </section>
        ) : route === 'home' ? (
          <HomeView
            dashboard={dashboard}
            onSelectTrack={(track) => void handleSelectTrack(track)}
            onStartSession={(track) => void handleStartSession(track)}
            onStartStageTest={(track, stageIdx) =>
              void handleStartStageTest(track, stageIdx)
            }
            onGoLibrary={() => setRoute('library')}
          />
        ) : route === 'session' && activeSession ? (
          <StudySessionView
            session={activeSession}
            wordsMap={wordsMap}
            settings={dashboard.settings}
            onExitHome={() => void handleExitToHome()}
            onGoStageTest={(stageIdx) =>
              void handleStartStageTest(activeSession.track, stageIdx)
            }
            onToggleMute={() => void handleToggleMute()}
          />
        ) : route === 'stage_test' && activeTest ? (
          <StageTestView
            testSession={activeTest}
            wordsMap={wordsMap}
            settings={dashboard.settings}
            onExitHome={() => void handleExitToHome()}
            onReviewMissedAndRetake={(missedWordIds) =>
              void handleStartSession(activeTest.track, {
                focusWordIds: missedWordIds,
              })
            }
            onRetakeImmediately={() =>
              void handleStartStageTest(activeTest.track, activeTest.stageIndex)
            }
          />
        ) : route === 'library' ? (
          <LibraryView
            scenarios={dashboard.scenarios}
            activeScenarioId={dashboard.activeScenario.scenarioId}
            onActivateScenario={handleActivateScenario}
            onPacksChanged={loadDashboard}
          />
        ) : (
          <SettingsView
            settings={dashboard.settings}
            scenarios={dashboard.scenarios}
            onSaved={(u) => void handleSettingsSaved(u)}
          />
        )}
      </main>
    </div>
  );
};
