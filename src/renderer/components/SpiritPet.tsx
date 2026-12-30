import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Hand, MessageCircle, Minimize2, RotateCcw, Sparkles, X } from 'lucide-react';
import type { AnswerOutcome } from '../../core/types';

export type SpiritAction = 'idle' | 'happy' | 'pat' | 'thinking' | 'sleepy';

export interface SpiritSpriteMeta {
  action: SpiritAction;
  src: string;
  label: string;
  sceneHint: string;
}

export const SPIRIT_SPRITES: Record<SpiritAction, SpiritSpriteMeta> = {
  idle: {
    action: 'idle',
    src: '/spirit/idle.png',
    label: '待机陪伴',
    sceneHint: '日常问候与安静陪练',
  },
  happy: {
    action: 'happy',
    src: '/spirit/happy.png',
    label: '欢呼雀跃',
    sceneHint: '秒答突破、自己改对、阶段通过',
  },
  pat: {
    action: 'pat',
    src: '/spirit/pat.png',
    label: '摸头害羞',
    sceneHint: '轻拍头顶触发摸头互动',
  },
  thinking: {
    action: 'thinking',
    src: '/spirit/thinking.png',
    label: '思考提示',
    sceneHint: '差一字定位、给线索重试、监考',
  },
  sleepy: {
    action: 'sleepy',
    src: '/spirit/sleepy.png',
    label: '发呆打盹',
    sceneHint: '闲置片刻自动蜷坐小憩',
  },
};

export interface SpiritFeedbackPayload {
  action: SpiritAction;
  tone: 'quiet' | 'warm' | 'celebrate' | 'calm';
  subtitle?: string;
  message: string;
  pulseKey?: number;
}

export function resolveSpiritAction(
  tone: 'quiet' | 'warm' | 'celebrate' | 'calm',
  outcome?: AnswerOutcome
): SpiritAction {
  if (tone === 'celebrate' || outcome === 'fast_correct' || outcome === 'self_corrected') {
    return 'happy';
  }
  if (
    tone === 'calm' ||
    outcome === 'near_miss_spelling' ||
    outcome === 'wrong_first_try' ||
    outcome === 'wrong_final' ||
    outcome === 'hesitated_correct'
  ) {
    return 'thinking';
  }
  return 'idle';
}

const HEADPAT_LINES = [
  '摸头充电完毕～下一个词我们一起拿下！',
  '嗯嗯…手感还不错吧？别忘了顺便看看今天的复习词哦。',
  '被摸头啦，词灵能量满格！随时可以开始下一张卡。',
  '嘿嘿，我会一直帮你记着那些难啃的词，慢慢来就好。',
];

const POKE_LINES = [
  '我在呢！要不现在翻一张词卡热热身？',
  '别戳我手里的词典啦，刚记下来的音标差点抖掉了～',
  '你可以直接拖着我放到屏幕任何角落哦。',
  '答错了也没关系，我会先悄悄给你留一条线索。',
];

const LIFT_LINES = [
  '呀，要把我挪到这边陪你看单词吗？',
  '轻点拎呀～我的小词典快抱稳不住啦！',
  '好嘞，挑个你觉得最顺眼的位置放下我吧。',
];

const STORAGE_POS_KEY = 'wordspirit:spirit-pos';
const PET_SIZE = 180;
const IDLE_SLEEP_MS = 75_000;

interface SpiritPetProps {
  spiritName: string;
  feedback: SpiritFeedbackPayload;
  hidden?: boolean;
  isTesting?: boolean;
  onOpenChat?: () => void;
}

interface FloatingParticle {
  id: number;
  symbol: string;
  offsetX: number;
}

function getDefaultPos(): { x: number; y: number } {
  if (typeof window === 'undefined') return { x: 24, y: 24 };
  return {
    x: Math.max(16, window.innerWidth - PET_SIZE - 28),
    y: Math.max(80, window.innerHeight - PET_SIZE - 24),
  };
}

function clampPos(x: number, y: number): { x: number; y: number } {
  if (typeof window === 'undefined') return { x: Math.round(x), y: Math.round(y) };
  return {
    x: Math.round(Math.min(Math.max(12, x), Math.max(12, window.innerWidth - PET_SIZE - 12))),
    y: Math.round(Math.min(Math.max(68, y), Math.max(68, window.innerHeight - PET_SIZE - 12))),
  };
}

export const SpiritPet: React.FC<SpiritPetProps> = ({
  spiritName,
  feedback,
  hidden = false,
  isTesting = false,
  onOpenChat,
}) => {
  const [pos, setPos] = useState<{ x: number; y: number }>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_POS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as { x: number; y: number };
        if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
          return clampPos(parsed.x, parsed.y);
        }
      }
    } catch {
      // ignore storage errors
    }
    return getDefaultPos();
  });

  const [minimized, setMinimized] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [overrideAction, setOverrideAction] = useState<SpiritAction | null>(null);
  const [overrideMessage, setOverrideMessage] = useState<string | null>(null);
  const [overrideSubtitle, setOverrideSubtitle] = useState<string | null>(null);
  const [bubbleOpen, setBubbleOpen] = useState(true);
  const [isSleepy, setIsSleepy] = useState(false);
  const [particles, setParticles] = useState<FloatingParticle[]>([]);
  const [patCount, setPatCount] = useState(0);

  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);
  const overrideTimerRef = useRef<number | null>(null);
  const sleepTimerRef = useRef<number | null>(null);
  const particleIdRef = useRef(0);
  const lineCursorRef = useRef(0);

  const resetSleepTimer = useCallback(() => {
    setIsSleepy(false);
    if (sleepTimerRef.current) window.clearTimeout(sleepTimerRef.current);
    if (isTesting) return;
    sleepTimerRef.current = window.setTimeout(() => {
      setIsSleepy(true);
      setBubbleOpen(true);
    }, IDLE_SLEEP_MS);
  }, [isTesting]);

  // Wake up on user activity & keep pet inside viewport on window resize
  useEffect(() => {
    resetSleepTimer();
    const onActivity = () => resetSleepTimer();
    const onResize = () => setPos((p) => clampPos(p.x, p.y));

    window.addEventListener('pointerdown', onActivity, { passive: true });
    window.addEventListener('keydown', onActivity, { passive: true });
    window.addEventListener('resize', onResize);
    return () => {
      if (sleepTimerRef.current) window.clearTimeout(sleepTimerRef.current);
      window.removeEventListener('pointerdown', onActivity);
      window.removeEventListener('keydown', onActivity);
      window.removeEventListener('resize', onResize);
    };
  }, [resetSleepTimer]);

  // Whenever new coaching feedback arrives from the app, clear manual override & show bubble
  useEffect(() => {
    if (overrideTimerRef.current) {
      window.clearTimeout(overrideTimerRef.current);
      overrideTimerRef.current = null;
    }
    setOverrideAction(null);
    setOverrideMessage(null);
    setOverrideSubtitle(null);
    setIsSleepy(false);
    if (feedback.message) {
      setBubbleOpen(true);
    }
    if (feedback.action === 'happy') {
      spawnParticles(['✦', '✧', '♪']);
    }
  }, [feedback.message, feedback.action, feedback.pulseKey]);

  const spawnParticles = (symbols: string[]) => {
    const created: FloatingParticle[] = symbols.map((sym, i) => ({
      id: ++particleIdRef.current,
      symbol: sym,
      offsetX: (i - 1) * 28 + (Math.random() * 14 - 7),
    }));
    setParticles((prev) => [...prev.slice(-6), ...created]);
    window.setTimeout(() => {
      const ids = new Set(created.map((c) => c.id));
      setParticles((prev) => prev.filter((p) => !ids.has(p.id)));
    }, 1150);
  };

  const triggerTemporaryReaction = (
    action: SpiritAction,
    message: string,
    subtitle: string,
    durationMs = 3200
  ) => {
    if (overrideTimerRef.current) window.clearTimeout(overrideTimerRef.current);
    setIsSleepy(false);
    setOverrideAction(action);
    setOverrideMessage(message);
    setOverrideSubtitle(subtitle);
    setBubbleOpen(true);
    overrideTimerRef.current = window.setTimeout(() => {
      setOverrideAction(null);
      setOverrideMessage(null);
      setOverrideSubtitle(null);
    }, durationMs);
  };

  const handleHeadpat = () => {
    const nextIdx = lineCursorRef.current++ % HEADPAT_LINES.length;
    setPatCount((c) => c + 1);
    spawnParticles(['♥', '✦', '♡']);
    triggerTemporaryReaction('pat', HEADPAT_LINES[nextIdx], '摸头充电中', 3200);
  };

  const handlePoke = () => {
    if (isTesting) {
      triggerTemporaryReaction('thinking', '现在是验收测试时间，先稳稳答完这题哦。', '友善监考中', 2400);
      return;
    }
    const nextIdx = lineCursorRef.current++ % POKE_LINES.length;
    spawnParticles(['✧', '·']);
    triggerTemporaryReaction('thinking', POKE_LINES[nextIdx], '词灵互动', 3000);
  };

  const handleResetPosition = () => {
    const def = getDefaultPos();
    setPos(def);
    try {
      localStorage.setItem(STORAGE_POS_KEY, JSON.stringify(def));
    } catch {
      // ignore
    }
    triggerTemporaryReaction('happy', '咻——回到右下角老位置啦！', '已归位', 2000);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origX: pos.x,
      origY: pos.y,
      moved: false,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) > 6) {
      drag.moved = true;
      setIsDragging(true);
      setIsSleepy(false);
      const liftLine = LIFT_LINES[lineCursorRef.current++ % LIFT_LINES.length];
      setOverrideMessage(liftLine);
      setOverrideSubtitle('拎起来啦');
      setBubbleOpen(true);
    }
    if (drag.moved) {
      setPos(clampPos(drag.origX + dx, drag.origY + dy));
    }
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    dragRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (drag.moved) {
      setIsDragging(false);
      setPos((latest) => {
        try {
          localStorage.setItem(STORAGE_POS_KEY, JSON.stringify(latest));
        } catch {
          // ignore
        }
        return latest;
      });
      if (overrideTimerRef.current) window.clearTimeout(overrideTimerRef.current);
      overrideTimerRef.current = window.setTimeout(() => {
        setOverrideMessage(null);
        setOverrideSubtitle(null);
      }, 1800);
      return;
    }

    // Click without dragging: Top 46% = headpat (摸头), Bottom 54% = poke (戳一戳)
    const rect = e.currentTarget.getBoundingClientRect();
    const relY = (e.clientY - rect.top) / rect.height;
    if (relY <= 0.46) {
      handleHeadpat();
    } else {
      handlePoke();
    }
  };

  if (hidden) return null;

  if (minimized) {
    return (
      <button
        type="button"
        className="spirit-minimized-pill"
        onClick={() => {
          setMinimized(false);
          setBubbleOpen(true);
          triggerTemporaryReaction('happy', '我回来陪你啦！', '词灵展开', 2200);
        }}
        title={`呼出 ${spiritName}`}
      >
        <img src="/spirit/idle.png" alt={spiritName} className="spirit-mini-icon" />
        <span>呼出 {spiritName}</span>
      </button>
    );
  }

  const activeAction: SpiritAction = isDragging
    ? 'pat'
    : overrideAction ?? (isSleepy ? 'sleepy' : feedback.action);

  const activeSprite = SPIRIT_SPRITES[activeAction];
  const displayMessage =
    overrideMessage ??
    (isSleepy ? '呼…等你回来一起翻下一张词卡…（点我就醒）' : feedback.message);
  const displaySubtitle =
    overrideSubtitle ??
    (isSleepy ? '小憩中' : feedback.subtitle ?? activeSprite.label);

  // Align speech bubble dynamically so it stays comfortably inside viewport
  const bubbleAlignRight =
    typeof window !== 'undefined' ? pos.x > window.innerWidth * 0.42 : true;
  const bubbleBelow = pos.y < 190;

  return (
    <div
      className="spirit-stage"
      style={{
        left: `${Math.round(pos.x)}px`,
        top: `${Math.round(pos.y)}px`,
      }}
      aria-label={`${spiritName} 陪伴精灵`}
    >
      {/* Floating Speech Bubble */}
      {bubbleOpen && displayMessage && (
        <div
          className={`spirit-bubble tone-${overrideAction === 'pat' ? 'celebrate' : feedback.tone} ${
            bubbleAlignRight ? 'align-right' : 'align-left'
          } ${bubbleBelow ? 'place-below' : 'place-above'}`}
          role="status"
          aria-live="polite"
        >
          <div className="spirit-bubble-header">
            <span className="spirit-bubble-name">
              {spiritName} · {displaySubtitle}
            </span>
            <button
              type="button"
              className="spirit-bubble-close"
              onClick={() => setBubbleOpen(false)}
              aria-label="收起对话气泡"
            >
              <X size={13} />
            </button>
          </div>
          <p className="spirit-bubble-text">{displayMessage}</p>
        </div>
      )}

      {/* Floating Heart / Sparkle / Zzz Particles */}
      <div className="spirit-particles" aria-hidden="true">
        {particles.map((p) => (
          <span
            key={p.id}
            className="spirit-particle"
            style={{ left: `calc(50% + ${p.offsetX}px)` }}
          >
            {p.symbol}
          </span>
        ))}
        {activeAction === 'sleepy' && (
          <span className="spirit-zzz">z Z</span>
        )}
      </div>

      {/* Draggable & Pettable Transparent Chibi Sprite */}
      <div
        className={`spirit-body action-${activeAction} ${isDragging ? 'dragging' : ''}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        title="拍拍头可摸头互动，按住可拖动位置"
      >
        <img
          src={activeSprite.src}
          alt={`${spiritName}（${activeSprite.label}）`}
          className="spirit-sprite-img"
          draggable={false}
        />
        <div className="spirit-ground-shadow" aria-hidden="true" />
      </div>

      {/* VPet Hover Mini Action Dock */}
      <div className="spirit-dock" role="toolbar" aria-label="词灵互动菜单">
        <button
          type="button"
          className="spirit-dock-btn"
          onClick={handleHeadpat}
          title={patCount > 0 ? `摸头（已摸 ${patCount} 次）` : '摸头'}
        >
          <Hand size={13} /> 摸头
        </button>
        {!isTesting && onOpenChat && (
          <button
            type="button"
            className="spirit-dock-btn"
            onClick={onOpenChat}
            title={`打开与 ${spiritName} 的多轮对话`}
          >
            <MessageCircle size={13} /> 对话
          </button>
        )}
        <button
          type="button"
          className="spirit-dock-btn"
          onClick={handleResetPosition}
          title="回到右下角"
        >
          <RotateCcw size={13} />
        </button>
        <button
          type="button"
          className="spirit-dock-btn"
          onClick={() => setMinimized(true)}
          title="暂时收起词灵"
        >
          <Minimize2 size={13} />
        </button>
      </div>
    </div>
  );
};

export const SpiritSpriteGallery: React.FC<{
  spiritName: string;
  onPreviewAction?: (action: SpiritAction, line: string) => void;
}> = ({ spiritName, onPreviewAction }) => {
  const sprites = Object.values(SPIRIT_SPRITES);
  return (
    <div className="spirit-gallery-grid" aria-label={`${spiritName} 动作差分预览`}>
      {sprites.map((sp) => (
        <button
          key={sp.action}
          type="button"
          className="spirit-gallery-card"
          onClick={() =>
            onPreviewAction?.(
              sp.action,
              `这是我的「${sp.label}」状态：${sp.sceneHint}。`
            )
          }
        >
          <div className="spirit-gallery-thumb">
            <img src={sp.src} alt={`${spiritName} - ${sp.label}`} />
          </div>
          <div className="coach-gallery-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
            <Sparkles size={12} color="var(--accent)" />
            {sp.label}
          </div>
          <div className="muted-sm">{sp.sceneHint}</div>
        </button>
      ))}
    </div>
  );
};
