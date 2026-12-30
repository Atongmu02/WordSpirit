import React from 'react';
import type { AnswerOutcome } from '../../core/types';

export type CoachMood = 'default' | 'celebrate' | 'encourage' | 'proctor';

export interface CoachExpressionMeta {
  mood: CoachMood;
  src: string;
  label: string;
  sceneHint: string;
}

export const COACH_EXPRESSIONS: Record<CoachMood, CoachExpressionMeta> = {
  default: {
    mood: 'default',
    src: '/coach/lin-default.jpg',
    label: '温和陪伴',
    sceneHint: '日常问候与平静确认',
  },
  celebrate: {
    mood: 'celebrate',
    src: '/coach/lin-celebrate.jpg',
    label: '由衷欣喜',
    sceneHint: '秒答突破、自己改对、阶段通过',
  },
  encourage: {
    mood: 'encourage',
    src: '/coach/lin-encourage.jpg',
    label: '沉稳鼓励',
    sceneHint: '差一字定位、给线索重试、错词复盘',
  },
  proctor: {
    mood: 'proctor',
    src: '/coach/lin-proctor.jpg',
    label: '友善监考',
    sceneHint: '阶段验收测试进行中',
  },
};

export function resolveSessionMood(
  tone: 'quiet' | 'warm' | 'celebrate' | 'calm',
  outcome?: AnswerOutcome
): CoachMood {
  if (tone === 'celebrate' || outcome === 'fast_correct' || outcome === 'self_corrected') {
    return 'celebrate';
  }
  if (
    tone === 'calm' ||
    outcome === 'near_miss_spelling' ||
    outcome === 'wrong_first_try' ||
    outcome === 'wrong_final' ||
    outcome === 'hesitated_correct'
  ) {
    return 'encourage';
  }
  return 'default';
}

interface CoachCompanionProps {
  coachName: string;
  mood: CoachMood;
  tone?: 'quiet' | 'warm' | 'celebrate' | 'calm';
  subtitle?: string;
  message: string;
  footnote?: string | null;
  variant?: 'hero' | 'compact';
  action?: React.ReactNode;
  hidden?: boolean;
}

export const CoachCompanion: React.FC<CoachCompanionProps> = ({
  coachName,
  mood,
  tone = 'warm',
  subtitle,
  message,
  footnote,
  variant = 'compact',
  action,
  hidden = false,
}) => {
  if (hidden) return null;

  const expr = COACH_EXPRESSIONS[mood];

  return (
    <section
      className={`coach-companion variant-${variant} tone-${tone}`}
      aria-live="polite"
    >
      <div className="coach-portrait-frame">
        <img
          key={expr.src}
          src={expr.src}
          alt={`${coachName}（${expr.label}）`}
          className="coach-portrait-img"
        />
      </div>

      <div className="coach-body">
        <div className="coach-meta-row">
          <span className="coach-name">{coachName}</span>
          <span className="coach-role-dot" aria-hidden="true">
            ·
          </span>
          <span className="coach-subtitle">{subtitle ?? expr.label}</span>
        </div>
        <p className="coach-text">{message}</p>
        {footnote && <p className="coach-footnote">{footnote}</p>}
      </div>

      {action && <div className="coach-action-slot">{action}</div>}
    </section>
  );
};

export const CoachExpressionGallery: React.FC<{ coachName: string }> = ({ coachName }) => {
  const list = Object.values(COACH_EXPRESSIONS);
  return (
    <div className="coach-gallery-grid" aria-label={`${coachName} 表情差分预览`}>
      {list.map((item) => (
        <div key={item.mood} className="coach-gallery-item">
          <div className="coach-gallery-thumb">
            <img src={item.src} alt={`${coachName} - ${item.label}`} />
          </div>
          <div className="coach-gallery-label">{item.label}</div>
          <div className="muted-sm">{item.sceneHint}</div>
        </div>
      ))}
    </div>
  );
};
