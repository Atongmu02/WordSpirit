import type { VoiceAccent } from '../core/types';
import { api } from './api';

/**
 * Single-channel audio player implementing PRD 4.7:
 * - Preloads next card audio in memory
 * - Only one audio plays at a time
 * - Stops immediately on card switch
 * - Supports normal & slow playback (0.72x)
 * - Respects mute toggle
 * - Falls back to browser Web Speech if offline audio was cleared
 */
class WordAudioPlayer {
  private currentAudio: HTMLAudioElement | null = null;
  private cache = new Map<string, string>();
  private muted = false;

  setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopAll();
    }
  }

  stopAll() {
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio.currentTime = 0;
      this.currentAudio = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  private cacheKey(scenarioId: string, relativePath: string): string {
    return `${scenarioId}::${relativePath}`;
  }

  async preload(scenarioId: string, relativePath?: string): Promise<void> {
    if (!relativePath) return;
    const key = this.cacheKey(scenarioId, relativePath);
    if (this.cache.has(key)) return;
    try {
      const dataUrl = await api.getAudioDataUrl(scenarioId, relativePath);
      if (dataUrl) {
        // Keep cache bounded to recent 12 items so memory stays light
        if (this.cache.size >= 12) {
          const oldestKey = this.cache.keys().next().value;
          if (oldestKey) this.cache.delete(oldestKey);
        }
        this.cache.set(key, dataUrl);
      }
    } catch {
      // Preload failure is silent
    }
  }

  async playWordOrExample(options: {
    scenarioId: string;
    relativePath?: string;
    fallbackText: string;
    accent: VoiceAccent;
    slow?: boolean;
  }): Promise<{ ok: boolean; error?: string }> {
    if (this.muted) {
      return { ok: true };
    }
    this.stopAll();

    const rate = options.slow ? 0.72 : 1.0;

    if (options.relativePath) {
      const key = this.cacheKey(options.scenarioId, options.relativePath);
      let dataUrl = this.cache.get(key) ?? null;
      if (!dataUrl) {
        try {
          dataUrl = await api.getAudioDataUrl(options.scenarioId, options.relativePath);
          if (dataUrl) {
            this.cache.set(key, dataUrl);
          }
        } catch {
          dataUrl = null;
        }
      }

      if (dataUrl) {
        return this.playDataUrl(dataUrl, rate);
      }
    }

    // Fallback: Web Speech API consistent with user accent setting
    return this.playWebSpeech(options.fallbackText, options.accent, rate);
  }

  async playDataUrl(dataUrl: string, playbackRate = 1.0): Promise<{ ok: boolean; error?: string }> {
    if (this.muted) return { ok: true };
    this.stopAll();
    return new Promise((resolve) => {
      try {
        const audio = new Audio(dataUrl);
        audio.playbackRate = playbackRate;
        this.currentAudio = audio;
        audio.onended = () => {
          if (this.currentAudio === audio) this.currentAudio = null;
          resolve({ ok: true });
        };
        audio.onerror = () => {
          if (this.currentAudio === audio) this.currentAudio = null;
          resolve({ ok: false, error: '音频播放失败，可查看音标或点击重试。' });
        };
        audio.play().catch(() => {
          resolve({ ok: false, error: '音频未能自动播放，请点击重播。' });
        });
      } catch {
        resolve({ ok: false, error: '无法初始化音频播放器。' });
      }
    });
  }

  private playWebSpeech(
    text: string,
    accent: VoiceAccent,
    rate: number
  ): Promise<{ ok: boolean; error?: string }> {
    return new Promise((resolve) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        resolve({ ok: false, error: '当前环境不支持发音，请查看音标。' });
        return;
      }
      try {
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = accent;
        utter.rate = rate;
        const voices = window.speechSynthesis.getVoices();
        const preferred = voices.find((v) => v.lang.toLowerCase().startsWith(accent.toLowerCase()));
        if (preferred) utter.voice = preferred;
        utter.onend = () => resolve({ ok: true });
        utter.onerror = () => resolve({ ok: false, error: '发音暂不可用，可点击重试。' });
        window.speechSynthesis.speak(utter);
      } catch {
        resolve({ ok: false, error: '发音暂不可用，请查看音标。' });
      }
    });
  }
}

export const audioPlayer = new WordAudioPlayer();
