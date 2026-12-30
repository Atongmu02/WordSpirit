import React, { useEffect, useState } from 'react';
import { Check, KeyRound, PlugZap, Plus, Shield, Trash2 } from 'lucide-react';
import type { ContentPackManifest, SpiritProfileTrait, UserSettings } from '../../core/types';
import { api } from '../api';
import { SpiritSpriteGallery, type SpiritAction } from '../components/SpiritPet';

interface SettingsViewProps {
  settings: UserSettings;
  scenarios: ContentPackManifest[];
  onSaved: (updated: UserSettings) => void;
  onSpiritPreview?: (action: SpiritAction, line: string) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  scenarios,
  onSaved,
  onSpiritPreview,
}) => {
  const [form, setForm] = useState<UserSettings>({ ...settings });
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [testing, setTesting] = useState(false);
  const [traits, setTraits] = useState<SpiritProfileTrait[]>([]);
  const [newTraitText, setNewTraitText] = useState('');

  useEffect(() => {
    void api.getProfileTraits().then(setTraits);
  }, []);

  const handleAddTrait = async () => {
    const text = newTraitText.trim();
    if (!text) return;
    await api.addProfileTrait(text);
    setNewTraitText('');
    setTraits(await api.getProfileTraits());
  };

  const handleDeleteTrait = async (id: number) => {
    await api.deleteProfileTrait(id);
    setTraits((prev) => prev.filter((t) => t.id !== id));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(null);
    try {
      const payload: Partial<UserSettings> & { apiKey?: string | null } = {
        ...form,
      };
      if (apiKeyInput.trim()) {
        payload.apiKey = apiKeyInput.trim();
      }
      const updated = await api.saveSettings(payload);
      setForm(updated);
      setApiKeyInput('');
      onSaved(updated);
      setSavedNotice('设置已保存到本地。');
    } finally {
      setSaving(false);
    }
  };

  const handleClearKey = async () => {
    const updated = await api.saveSettings({ apiKey: null });
    setForm(updated);
    onSaved(updated);
    setSavedNotice('已从系统凭据存储中移除 API Key（离线学习功能不受影响）。');
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await api.testModelConnection({
        llmBaseUrl: form.llmBaseUrl,
        llmModel: form.llmModel,
        apiKey: apiKeyInput.trim() || undefined,
      });
      setTestResult(res);
    } finally {
      setTesting(false);
    }
  };

  return (
    <form onSubmit={(e) => void handleSave(e)} style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div>
        <h1 className="page-title">偏好与本地模型设置</h1>
        <p className="body-text" style={{ marginTop: 6 }}>
          所有学习记录与内容包均保存在你的本机 SQLite 数据库中。不填写 API Key 也能完整离线学习、复习与参加阶段测试。
        </p>
      </div>

      <section className="surface-card">
        <h2 className="section-title">学习与发音</h2>

        <div className="form-row">
          <div>
            <div className="form-label">当前学习场景</div>
            <div className="form-help">决定首页默认进入的词库内容包</div>
          </div>
          <select
            className="select-input"
            value={form.activeScenarioId}
            onChange={(e) => setForm({ ...form, activeScenarioId: e.target.value })}
          >
            {scenarios.map((s) => (
              <option key={s.scenarioId} value={s.scenarioId}>
                {s.scenarioName}
              </option>
            ))}
          </select>
        </div>

        <div className="form-row">
          <div>
            <div className="form-label">发音口音</div>
            <div className="form-help">音标与语音保持一致，避免英音美音混用</div>
          </div>
          <select
            className="select-input"
            value={form.voiceAccent}
            onChange={(e) =>
              setForm({ ...form, voiceAccent: e.target.value as UserSettings['voiceAccent'] })
            }
          >
            <option value="en-US">美式英语（en-US）</option>
            <option value="en-GB">英式英语（en-GB）</option>
          </select>
        </div>

        <div className="form-row">
          <div>
            <div className="form-label">每次会话新词数</div>
            <div className="form-help">默认 20 词，约两次会话即可完成一个 30 词阶段</div>
          </div>
          <input
            type="number"
            min={5}
            max={30}
            className="text-input tabular-nums"
            style={{ maxWidth: 140 }}
            value={form.newWordsPerSession}
            onChange={(e) =>
              setForm({
                ...form,
                newWordsPerSession: Math.min(30, Math.max(5, Number(e.target.value) || 20)),
              })
            }
          />
        </div>

        <div className="form-row">
          <div>
            <div className="form-label">每日学习目标（检验次数）</div>
            <div className="form-help">仅作参考节奏，不做断签惩罚</div>
          </div>
          <input
            type="number"
            min={10}
            max={150}
            className="text-input tabular-nums"
            style={{ maxWidth: 140 }}
            value={form.dailyGoalWords}
            onChange={(e) =>
              setForm({
                ...form,
                dailyGoalWords: Math.min(150, Math.max(10, Number(e.target.value) || 30)),
              })
            }
          />
        </div>

        <div className="form-row">
          <div>
            <div className="form-label">拼写提示强度</div>
            <div className="form-help">控制拼写轨道阶梯提示的细腻程度</div>
          </div>
          <select
            className="select-input"
            value={form.spellingHintIntensity}
            onChange={(e) =>
              setForm({
                ...form,
                spellingHintIntensity: e.target.value as UserSettings['spellingHintIntensity'],
              })
            }
          >
            <option value="gentle">温和（读音 → 首字母 → 音节）</option>
            <option value="standard">标准（按需阶梯展开）</option>
            <option value="minimal">克制（仅出错后提供线索）</option>
          </select>
        </div>

        <div className="form-row" style={{ borderBottom: 'none' }}>
          <div>
            <div className="form-label">全局静音</div>
            <div className="form-help">静音时自动显示音标，不播放单词与精灵语音</div>
          </div>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={form.muted}
              onChange={(e) => setForm({ ...form, muted: e.target.checked })}
            />
            <span>静音所有朗读</span>
          </label>
        </div>
      </section>

      <section className="surface-card">
        <h2 className="section-title">词灵精灵形象与陪伴风格</h2>
        <p className="muted-sm" style={{ marginTop: 4 }}>
          {form.coachName}会以 VPet 浮动桌宠形式陪伴在页面角落：支持拖拽位置、拍头摸头杀与实时气泡反馈。点击下方任意状态即可让右下角词灵现场演示动作。
        </p>
        <SpiritSpriteGallery
          spiritName={form.coachName || '林屿'}
          onPreviewAction={onSpiritPreview}
        />

        <div className="form-row">
          <div>
            <div className="form-label">精灵称呼</div>
            <div className="form-help">陪伴式固定人设，默认「林屿」</div>
          </div>
          <input
            type="text"
            className="text-input"
            style={{ maxWidth: 220 }}
            value={form.coachName}
            onChange={(e) => setForm({ ...form, coachName: e.target.value })}
          />
        </div>

        <div className="form-row" style={{ borderBottom: 'none' }}>
          <div>
            <div className="form-label">反馈节奏强度</div>
            <div className="form-help">可随时调安静或关闭精灵，绝不干扰卡片节奏</div>
          </div>
          <select
            className="select-input"
            value={form.coachIntensity}
            onChange={(e) =>
              setForm({
                ...form,
                coachIntensity: e.target.value as UserSettings['coachIntensity'],
              })
            }
          >
            <option value="warm">温暖陪伴（重点时刻给予具体鼓励）</option>
            <option value="balanced">平衡克制（推荐：平时安静，突破时热烈）</option>
            <option value="quiet">极简确认（仅展示关键间隔收益）</option>
            <option value="off">关闭精灵话术（纯卡片与 FSRS 模式）</option>
          </select>
        </div>

        {/* Consolidated Long-Term Learner Profile Memory */}
        <div className="form-row" style={{ borderBottom: 'none', borderTop: '1px solid var(--border-subtle)', paddingTop: 18 }}>
          <div>
            <div className="form-label">精灵记住的长期画像</div>
            <div className="form-help">
              每次学习结算与对话后自动反思提炼，也可手动补充或删除；会用于定制深潜卡与对话风格。
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {traits.length === 0 ? (
              <div className="muted-sm">
                暂未记录长期偏好。完成一次学习结算，或在对话中告诉{form.coachName}你的偏好即可自动生成。
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {traits.map((tr) => (
                  <div key={tr.id} className="memory-trait-row">
                    <div>
                      <div style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-primary)' }}>
                        {tr.content}
                      </div>
                      <div className="muted-sm" style={{ fontSize: '0.75rem' }}>
                        来源：
                        {tr.source === 'auto_reflection'
                          ? '会话反思提炼'
                          : tr.source === 'chat'
                            ? '对话记住'
                            : '手动添加'}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="spirit-bubble-close"
                      onClick={() => void handleDeleteTrait(tr.id)}
                      title="遗忘这条记忆"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div style={{ display: 'flex', gap: 8, maxWidth: 420 }}>
              <input
                type="text"
                className="text-input"
                placeholder="手动补充偏好，如：喜欢用科幻电影场景造例句…"
                value={newTraitText}
                onChange={(e) => setNewTraitText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void handleAddTrait();
                  }
                }}
              />
              <button
                type="button"
                className="btn-secondary"
                style={{ padding: '8px 14px', flexShrink: 0 }}
                onClick={() => void handleAddTrait()}
              >
                <Plus size={15} /> 添加
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="surface-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Shield size={18} color="var(--accent)" />
          <h2 className="section-title">模型接口与本地凭据（OpenAI 兼容）</h2>
        </div>
        <p className="muted-sm" style={{ marginTop: 6 }}>
          用于生成故事化会话结算与深度精灵回应；支持 OpenAI、DeepSeek、Moonshot、Gemini 兼容接口或本地 Ollama。API Key 使用本地 AES-256-GCM 加密保存在 <code>data/</code> 目录（也支持环境变量 <code>OPENAI_API_KEY</code>），调用模型时仅发送精简状态快照。
        </p>

        <div className="form-row">
          <div>
            <div className="form-label">API Base URL</div>
            <div className="form-help">例如 https://api.openai.com/v1 或 https://api.deepseek.com/v1</div>
          </div>
          <input
            type="url"
            className="text-input"
            value={form.llmBaseUrl}
            onChange={(e) => setForm({ ...form, llmBaseUrl: e.target.value })}
          />
        </div>

        <div className="form-row">
          <div>
            <div className="form-label">模型名称</div>
            <div className="form-help">例如 gpt-4o-mini、deepseek-chat、gemini-2.5-flash</div>
          </div>
          <input
            type="text"
            className="text-input"
            value={form.llmModel}
            onChange={(e) => setForm({ ...form, llmModel: e.target.value })}
          />
        </div>

        <div className="form-row">
          <div>
            <div className="form-label">API Key</div>
            <div className="form-help">
              {form.hasApiKey
                ? '已加密保存在本地凭据文件中（留空则保持不变）'
                : '尚未配置（离线模板模式已启用）'}
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <input
              type="password"
              className="text-input"
              placeholder={form.hasApiKey ? '••••••••••••••••（输入新 Key 覆盖）' : 'sk-...'}
              value={apiKeyInput}
              onChange={(e) => setApiKeyInput(e.target.value)}
            />
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn-secondary"
                style={{ padding: '7px 14px' }}
                disabled={testing}
                onClick={() => void handleTestConnection()}
              >
                <PlugZap size={15} />
                {testing ? '测试中…' : '测试连接'}
              </button>
              {form.hasApiKey && (
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => void handleClearKey()}
                >
                  <KeyRound size={14} /> 清除已存 Key
                </button>
              )}
            </div>
            {testResult && (
              <div
                className="muted-sm"
                style={{ color: testResult.ok ? 'var(--ok)' : 'var(--err)' }}
              >
                {testResult.message}
              </div>
            )}
          </div>
        </div>

        <div className="form-row" style={{ borderBottom: 'none' }}>
          <div>
            <div className="form-label">精灵结算在线朗读（可选）</div>
            <div className="form-help">失败自动降级为纯文字显示，不影响卡片本地发音</div>
          </div>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={form.enableOnlineCoachTts}
              onChange={(e) =>
                setForm({ ...form, enableOnlineCoachTts: e.target.checked })
              }
            />
            <span>启用在线精灵总结 TTS</span>
          </label>
        </div>
      </section>

      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <button type="submit" className="btn-primary" disabled={saving}>
          <Check size={17} />
          {saving ? '保存中…' : '保存全部设置'}
        </button>
        {savedNotice && (
          <span className="muted-sm" style={{ color: 'var(--ok)', fontWeight: 500 }}>
            {savedNotice}
          </span>
        )}
      </div>
    </form>
  );
};
