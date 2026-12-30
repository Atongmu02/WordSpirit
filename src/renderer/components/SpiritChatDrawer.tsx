import React, { useEffect, useRef, useState } from 'react';
import { BookMarked, Send, Sparkles, Trash2, X } from 'lucide-react';
import type { SpiritChatMessage, Track } from '../../core/types';
import { api } from '../api';
import type { SpiritAction, SpiritFeedbackPayload } from './SpiritPet';

interface SpiritChatDrawerProps {
  open: boolean;
  spiritName: string;
  scenarioId: string;
  scenarioName: string;
  track: Track;
  currentWord?: { wordId: string; word: string } | null;
  hasApiKey: boolean;
  onClose: () => void;
  onSpiritReact: (payload: Omit<SpiritFeedbackPayload, 'pulseKey'>) => void;
}

export const SpiritChatDrawer: React.FC<SpiritChatDrawerProps> = ({
  open,
  spiritName,
  scenarioId,
  scenarioName,
  track,
  currentWord,
  hasApiKey,
  onClose,
  onSpiritReact,
}) => {
  const [messages, setMessages] = useState<SpiritChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [memoryToast, setMemoryToast] = useState<string | null>(null);
  const [deepDiveStatus, setDeepDiveStatus] = useState<{
    ready: boolean;
    title?: string;
    generatedBy?: 'llm' | 'local';
  }>({ ready: false });
  const [prepping, setPrepping] = useState(false);
  const [prepNotice, setPrepNotice] = useState<string | null>(null);

  const listEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    void api.getSpiritChatHistory().then((hist) => {
      if (active) setMessages(hist);
    });
    void api.getPreparedDeepDiveStatus(scenarioId, track).then((st) => {
      if (active) setDeepDiveStatus(st);
    });
    setTimeout(() => inputRef.current?.focus(), 60);
    return () => {
      active = false;
    };
  }, [open, scenarioId, track]);

  useEffect(() => {
    if (open) {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, sending, open]);

  if (!open) return null;

  const quickPrompts = currentWord
    ? [
        `帮我给 ${currentWord.word} 编个好记的联想`,
        `对比一下 ${currentWord.word} 的易混词`,
        `再造一个地道例句`,
      ]
    : [
        '复盘一下我最近常错的词',
        '把我最近的薄弱词串成一段微故事',
        '记住：我更喜欢词根拆解，不要谐音梗',
      ];

  const handleSend = async (textOverride?: string) => {
    const content = (textOverride ?? input).trim();
    if (!content || sending) return;
    setInput('');
    setMemoryToast(null);
    setSending(true);

    const optimisticUser: SpiritChatMessage = {
      id: `tmp_${Date.now()}`,
      role: 'user',
      content,
      wordContext: currentWord?.word ?? null,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUser]);

    onSpiritReact({
      action: 'thinking',
      tone: 'warm',
      subtitle: '思考中…',
      message: '让我想想怎么讲最容易记住～',
    });

    try {
      const res = await api.sendSpiritChat({
        message: content,
        scenarioId,
        track,
        currentWordId: currentWord?.wordId ?? null,
      });
      setMessages(res.history);
      if (res.newTraitSaved) {
        setMemoryToast(`已记入长期画像：${res.newTraitSaved}`);
      }
      const nextAction: SpiritAction =
        res.mood === 'happy' ? 'happy' : res.mood === 'thinking' ? 'thinking' : 'idle';
      onSpiritReact({
        action: nextAction,
        tone: res.mood === 'happy' ? 'celebrate' : 'warm',
        subtitle: res.generatedBy === 'llm' ? '对话中' : '离线陪聊',
        message: res.reply.length > 48 ? `${res.reply.slice(0, 48)}…` : res.reply,
      });
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'assistant',
          content: err instanceof Error ? err.message : '刚才走神了，再发一次试试吧。',
          createdAt: new Date().toISOString(),
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleClear = async () => {
    await api.clearSpiritChat();
    setMessages([]);
    setMemoryToast(null);
  };

  const handlePrepDeepDive = async () => {
    setPrepping(true);
    setPrepNotice(null);
    try {
      const res = await api.prepareDeepDiveNow(scenarioId, track);
      setPrepNotice(res.message);
      if (res.prepared && res.content) {
        setDeepDiveStatus({
          ready: true,
          title: res.content.title,
          generatedBy: res.content.generatedBy,
        });
        onSpiritReact({
          action: 'happy',
          tone: 'celebrate',
          subtitle: '备课完成',
          message: `专属深潜卡已备好，下次刷词中段就会亮出来！`,
        });
      }
    } finally {
      setPrepping(false);
    }
  };

  return (
    <aside className="spirit-chat-drawer" aria-label={`与 ${spiritName} 对话`}>
      <div className="spirit-chat-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <img
            src={sending ? '/spirit/thinking.png' : '/spirit/idle.png'}
            alt={spiritName}
            className="spirit-chat-avatar"
          />
          <div>
            <div style={{ fontWeight: 700, fontSize: 'var(--text-body)' }}>
              和 {spiritName} 聊聊
            </div>
            <div className="muted-sm">
              {currentWord
                ? `当前词卡：${currentWord.word}`
                : `${scenarioName} · ${hasApiKey ? '模型对话已就绪' : '离线模式'}`}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 4 }}>
          {messages.length > 0 && (
            <button
              type="button"
              className="spirit-bubble-close"
              onClick={() => void handleClear()}
              title="清空对话记录"
            >
              <Trash2 size={15} />
            </button>
          )}
          <button
            type="button"
            className="spirit-bubble-close"
            onClick={onClose}
            aria-label="关闭对话抽屉"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Personalized Deep-Dive Pre-Generation Status Strip */}
      <div className="spirit-chat-prepbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
          <BookMarked size={14} color="var(--accent)" style={{ flexShrink: 0 }} />
          <span className="muted-sm" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {deepDiveStatus.ready
              ? `下次专属深潜已备好：${deepDiveStatus.title}`
              : '每次学习后会自动为你备好下次错词深潜卡'}
          </span>
        </div>
        <button
          type="button"
          className="btn-text"
          style={{ flexShrink: 0 }}
          disabled={prepping}
          onClick={() => void handlePrepDeepDive()}
        >
          {prepping ? '备课中…' : deepDiveStatus.ready ? '重新备课' : '立即备课'}
        </button>
      </div>

      {prepNotice && (
        <div className="spirit-chat-notice">{prepNotice}</div>
      )}

      {/* Messages */}
      <div className="spirit-chat-messages">
        {messages.length === 0 ? (
          <div className="spirit-chat-empty">
            <p className="body-text" style={{ fontSize: 'var(--text-sm)' }}>
              随时可以问我当前单词的记忆法、易混词对比，或者直接告诉我你的学习偏好（我会写进长期记忆里）。
            </p>
          </div>
        ) : (
          messages.map((m) => (
            <div key={m.id} className={`chat-msg role-${m.role}`}>
              {m.wordContext && m.role === 'user' && (
                <div className="chat-msg-ctx">关于 {m.wordContext}</div>
              )}
              <div className="chat-msg-bubble">{m.content}</div>
            </div>
          ))
        )}
        {sending && (
          <div className="chat-msg role-assistant">
            <div className="chat-msg-bubble muted-sm">{spiritName} 正在组织思路…</div>
          </div>
        )}
        <div ref={listEndRef} />
      </div>

      {memoryToast && (
        <div className="spirit-chat-memory-toast">
          <Sparkles size={13} /> {memoryToast}
        </div>
      )}

      {/* Quick Prompts */}
      <div className="spirit-chat-quickbar">
        {quickPrompts.map((q) => (
          <button
            key={q}
            type="button"
            className="spirit-quick-chip"
            disabled={sending}
            onClick={() => void handleSend(q)}
          >
            {q}
          </button>
        ))}
      </div>

      {/* Input Form */}
      <form
        className="spirit-chat-inputbar"
        onSubmit={(e) => {
          e.preventDefault();
          void handleSend();
        }}
      >
        <input
          ref={inputRef}
          type="text"
          className="spirit-chat-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            currentWord
              ? `问问关于 ${currentWord.word} 的记法或区别…`
              : `和 ${spiritName} 聊聊词根、薄弱词或记忆偏好…`
          }
          disabled={sending}
        />
        <button
          type="submit"
          className="btn-primary"
          style={{ padding: '8px 14px' }}
          disabled={sending || !input.trim()}
          aria-label="发送消息"
        >
          <Send size={15} />
        </button>
      </form>
    </aside>
  );
};
