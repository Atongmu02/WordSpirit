import React, { useEffect, useRef, useState } from 'react';
import { Check, FolderInput, Trash2 } from 'lucide-react';
import type { ContentPackManifest } from '../../core/types';
import { api, type ScenarioStagesOverview } from '../api';

interface LibraryViewProps {
  scenarios: ContentPackManifest[];
  activeScenarioId: string;
  onActivateScenario: (scenarioId: string) => Promise<void>;
  onPacksChanged: () => Promise<void>;
}

const STATE_LABEL: Record<'new' | 'learning' | 'mastered', string> = {
  new: '未学',
  learning: '学习中',
  mastered: '已稳固',
};

export const LibraryView: React.FC<LibraryViewProps> = ({
  scenarios,
  activeScenarioId,
  onActivateScenario,
  onPacksChanged,
}) => {
  const [selectedId, setSelectedId] = useState(activeScenarioId);
  const [overview, setOverview] = useState<ScenarioStagesOverview | null>(null);
  const [openStage, setOpenStage] = useState<number>(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;
    setOpenStage(1);
    setSearchQuery('');
    void api.getScenarioStages(selectedId).then((res) => {
      if (active) setOverview(res);
    });
    return () => {
      active = false;
    };
  }, [selectedId, scenarios]);

  const handleImportPackFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setNotice(null);
    try {
      const rawText = await file.text();
      const manifest = await api.importPackJson(rawText);
      setNotice(
        `已导入内容包「${manifest.scenarioName}」v${manifest.version}，既有学习进度已完整保留。`
      );
      await onPacksChanged();
      setSelectedId(manifest.scenarioId);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : '导入内容包失败');
    }
  };

  const handleClearAudio = async (scenarioId: string) => {
    const res = await api.clearAudioCache(scenarioId);
    const mb = (res.freedBytes / 1024 / 1024).toFixed(2);
    setNotice(`已清理离线音频缓存（释放 ${mb} MB），学习时将自动切换为系统语音朗读。`);
    await onPacksChanged();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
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
          <h1 className="page-title">场景词库与内容包</h1>
          <p className="body-text" style={{ marginTop: 6 }}>
            每个场景对应独立内容包，词条 ID 跨版本稳定，升级内容包不会丢失任何学习记录。
          </p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          style={{ display: 'none' }}
          onChange={(e) => void handleImportPackFile(e)}
        />
        <button
          type="button"
          className="btn-secondary"
          onClick={() => fileInputRef.current?.click()}
        >
          <FolderInput size={16} />
          导入本地内容包（pack.json）
        </button>
      </div>

      {notice && (
        <div className="coach-bar tone-warm">
          <div className="coach-body">
            <p className="coach-text">{notice}</p>
          </div>
        </div>
      )}

      {/* Scenario Selector Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: 18,
        }}
      >
        {scenarios.map((pack) => {
          const isActive = pack.scenarioId === activeScenarioId;
          const isSelected = pack.scenarioId === selectedId;
          return (
            <div
              key={pack.scenarioId}
              className="surface-card"
              style={{
                padding: 22,
                cursor: 'pointer',
                borderColor: isSelected ? 'var(--accent)' : 'var(--border-subtle)',
              }}
              onClick={() => setSelectedId(pack.scenarioId)}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  gap: 8,
                }}
              >
                <h2 className="section-title">{pack.scenarioName}</h2>
                <span className="muted-sm tabular-nums">v{pack.version}</span>
              </div>
              <p className="body-text" style={{ marginTop: 8 }}>
                {pack.description}
              </p>
              <div className="muted-sm tabular-nums" style={{ marginTop: 12 }}>
                {pack.stageCount} 个阶段 · {pack.wordCount} 词 · 校验和{' '}
                {pack.checksum.slice(0, 10)}
              </div>
              <div className="muted-sm tabular-nums" style={{ marginTop: 4 }}>
                离线发音：
                {pack.audioAvailable
                  ? `已就绪（${(pack.audioSizeBytes / 1024 / 1024).toFixed(1)} MB）`
                  : '未缓存（使用系统语音回退）'}
              </div>

              <div
                style={{
                  marginTop: 16,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  flexWrap: 'wrap',
                }}
                onClick={(e) => e.stopPropagation()}
              >
                {isActive ? (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      fontWeight: 600,
                      color: 'var(--accent)',
                      fontSize: 'var(--text-sm)',
                    }}
                  >
                    <Check size={15} /> 当前学习场景
                  </span>
                ) : (
                  <button
                    type="button"
                    className="btn-primary"
                    style={{ padding: '8px 16px' }}
                    onClick={() => void onActivateScenario(pack.scenarioId)}
                  >
                    设为当前场景
                  </button>
                )}

                {pack.audioAvailable && (
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => void handleClearAudio(pack.scenarioId)}
                  >
                    <Trash2 size={14} /> 清理音频缓存
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Stage Details & Dual-Track Word Mastery Matrix */}
      {overview && (
        <section className="surface-card">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'baseline',
              flexWrap: 'wrap',
              gap: 12,
            }}
          >
            <h2 className="section-title">
              {overview.manifest.scenarioName} · 阶段与双轨词表
            </h2>
            <span className="muted-sm tabular-nums">
              认义已解锁第 {overview.recognitionUnlockedStage} 阶段 · 拼写已解锁第{' '}
              {overview.spellingUnlockedStage} 阶段
            </span>
          </div>

          <div
            style={{
              marginTop: 16,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            {overview.stages.length <= 6 ? (
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                {overview.stages.map((st) => (
                  <button
                    key={st.stageId}
                    type="button"
                    className={`icon-btn ${openStage === st.stageIndex ? 'active' : ''}`}
                    onClick={() => setOpenStage(st.stageIndex)}
                  >
                    第 {st.stageIndex} 阶段（{st.words.length} 词）
                  </button>
                ))}
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="icon-btn"
                  disabled={openStage <= 1}
                  onClick={() => setOpenStage((s) => Math.max(1, s - 1))}
                >
                  上一阶段
                </button>
                <select
                  className="select-input tabular-nums"
                  style={{ width: 'auto', minWidth: 220, padding: '7px 12px' }}
                  value={openStage}
                  onChange={(e) => setOpenStage(Number(e.target.value))}
                >
                  {overview.stages.map((st) => (
                    <option key={st.stageId} value={st.stageIndex}>
                      第 {st.stageIndex} 阶段（{st.words[0]?.word} ～ {st.words[st.words.length - 1]?.word}）
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="icon-btn"
                  disabled={openStage >= overview.stages.length}
                  onClick={() =>
                    setOpenStage((s) => Math.min(overview.stages.length, s + 1))
                  }
                >
                  下一阶段
                </button>
              </div>
            )}

            <input
              type="search"
              className="text-input"
              style={{ maxWidth: 220, padding: '7px 12px' }}
              placeholder="搜本词库单词或释义…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {searchQuery.trim() ? (
            <div style={{ marginTop: 18 }}>
              {(() => {
                const q = searchQuery.trim().toLowerCase();
                const matches = overview.stages.flatMap((st) =>
                  st.words
                    .filter(
                      (w) =>
                        w.word.toLowerCase().includes(q) ||
                        w.meaningShort.toLowerCase().includes(q)
                    )
                    .map((w) => ({ ...w, stageIndex: st.stageIndex }))
                );
                return (
                  <>
                    <div className="muted-sm" style={{ marginBottom: 12 }}>
                      共找到 {matches.length} 个匹配词条（最多展示前 60 条）
                    </div>
                    <div style={{ overflowX: 'auto' }}>
                      <table className="word-table">
                        <thead>
                          <tr>
                            <th>阶段</th>
                            <th>单词</th>
                            <th>音标</th>
                            <th>释义</th>
                            <th>认义轨道</th>
                            <th>拼写轨道</th>
                          </tr>
                        </thead>
                        <tbody>
                          {matches.slice(0, 60).map((w) => (
                            <tr key={`${w.stageIndex}-${w.wordId}`}>
                              <td className="muted-sm tabular-nums">第 {w.stageIndex} 阶段</td>
                              <td
                                style={{
                                  fontFamily: 'var(--font-serif)',
                                  fontSize: '1.05rem',
                                  fontWeight: 600,
                                }}
                              >
                                {w.word}
                              </td>
                              <td className="muted-sm">{w.phoneticUs}</td>
                              <td>
                                {w.pos} {w.meaningShort}
                              </td>
                              <td className={`status-cell ${w.recognitionState}`}>
                                {STATE_LABEL[w.recognitionState]}
                              </td>
                              <td className={`status-cell ${w.spellingState}`}>
                                {STATE_LABEL[w.spellingState]}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                );
              })()}
            </div>
          ) : (
            overview.stages
              .filter((s) => s.stageIndex === openStage)
              .map((stage) => (
                <div key={stage.stageId} style={{ marginTop: 18 }}>
                  <div style={{ fontWeight: 600 }}>
                    {stage.title} · {stage.difficultyBand}
                  </div>
                  <p className="muted-sm" style={{ margin: '4px 0 14px' }}>
                    {stage.readingMaterialNote}
                  </p>

                  <div style={{ overflowX: 'auto' }}>
                    <table className="word-table">
                      <thead>
                        <tr>
                          <th>单词</th>
                          <th>音标</th>
                          <th>释义</th>
                          <th>认义轨道</th>
                          <th>拼写轨道</th>
                        </tr>
                      </thead>
                      <tbody>
                        {stage.words.map((w) => (
                          <tr key={w.wordId}>
                            <td
                              style={{
                                fontFamily: 'var(--font-serif)',
                                fontSize: '1.05rem',
                                fontWeight: 600,
                              }}
                            >
                              {w.word}
                            </td>
                            <td className="muted-sm">{w.phoneticUs}</td>
                            <td>
                              {w.pos} {w.meaningShort}
                            </td>
                            <td className={`status-cell ${w.recognitionState}`}>
                              {STATE_LABEL[w.recognitionState]}
                            </td>
                            <td className={`status-cell ${w.spellingState}`}>
                              {STATE_LABEL[w.spellingState]}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))
          )}
        </section>
      )}
    </div>
  );
};
