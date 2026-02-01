/**
 * TTS React Hook
 * 提供 TTS 功能的 React Hook 接口
 */

import {
  DEFAULT_TTS_SETTINGS,
  TTSBoundaryEvent,
  ttsManager,
  TTSPlaybackState,
  TTSSettings,
  TTSVoice,
} from '@/libs/tts';
import { useCallback, useEffect, useRef, useState } from 'react';

export interface UseTTSOptions {
  /** 当文字高亮位置变化时的回调 */
  onHighlight?: (charIndex: number, charLength: number) => void;
  /** 当播放状态变化时的回调 */
  onStateChange?: (state: TTSPlaybackState) => void;
  /** 当发生错误时的回调 */
  onError?: (error: Error) => void;
  /** 当播放段落变化时的回调 */
  onSegmentChange?: (index: number, text: string) => void;
}

export interface UseTTSResult {
  /** TTS 是否可用 */
  isAvailable: boolean;
  /** 是否正在加载可用性检测 */
  isCheckingAvailability: boolean;
  /** 当前播放状态 */
  playbackState: TTSPlaybackState;
  /** 当前设置 */
  settings: TTSSettings;
  /** 当前高亮的字符索引 */
  highlightIndex: number;
  /** 当前播放的段落索引 */
  currentSegmentIndex: number;
  /** 可用的语音列表 */
  voices: TTSVoice[];
  /** 开始朗读 */
  speak: (text: string) => Promise<void>;
  /** 暂停 */
  pause: () => Promise<void>;
  /** 恢复 */
  resume: () => Promise<void>;
  /** 停止 */
  stop: () => Promise<void>;
  /** 跳转到指定段落 */
  jumpToSegment: (index: number) => Promise<void>;
  /** 切换播放/暂停 */
  togglePlayPause: (text?: string) => Promise<void>;
  /** 更新设置 */
  updateSettings: (updates: Partial<TTSSettings>) => Promise<void>;
  /** 刷新语音列表 */
  refreshVoices: () => Promise<void>;
}

export function useTTS(options: UseTTSOptions = {}): UseTTSResult {
  const [isAvailable, setIsAvailable] = useState(false);
  const [isCheckingAvailability, setIsCheckingAvailability] = useState(true);
  const [playbackState, setPlaybackState] = useState<TTSPlaybackState>('idle');
  const [settings, setSettings] = useState<TTSSettings>(DEFAULT_TTS_SETTINGS);
  const [highlightIndex, setHighlightIndex] = useState(-1);
  const [currentSegmentIndex, setCurrentSegmentIndex] = useState(-1);
  const [voices, setVoices] = useState<TTSVoice[]>([]);
  
  const optionsRef = useRef(options);
  optionsRef.current = options;
  
  // 初始化
  useEffect(() => {
    let mounted = true;
    
    const init = async () => {
      try {
        setIsCheckingAvailability(true);
        const available = await ttsManager.isAvailable();
        
        if (!mounted) return;
        
        setIsAvailable(available);
        
        if (available) {
          await ttsManager.initialize();
          setSettings(ttsManager.getSettings());
          
          // 加载语音列表
          const voiceList = await ttsManager.getVoices();
          if (mounted) {
            setVoices(voiceList);
          }
        }
      } catch (error) {
        console.error('Failed to initialize TTS:', error);
        if (mounted) {
          setIsAvailable(false);
        }
      } finally {
        if (mounted) {
          setIsCheckingAvailability(false);
        }
      }
    };
    
    init();
    
    return () => {
      mounted = false;
    };
  }, []);
  
  // 组件卸载时停止播放
  useEffect(() => {
    return () => {
      ttsManager.stop();
    };
  }, []);
  
  const speak = useCallback(async (text: string) => {
    if (!isAvailable) return;
    
    try {
      await ttsManager.speak(text, {
        onStateChange: (state) => {
          setPlaybackState(state);
          optionsRef.current.onStateChange?.(state);
        },
        onBoundary: (event: TTSBoundaryEvent) => {
          setHighlightIndex(event.charIndex);
          optionsRef.current.onHighlight?.(event.charIndex, event.charLength);
        },
        onError: (error) => {
          optionsRef.current.onError?.(error);
        },
        onSegmentChange: (index, text) => {
          setCurrentSegmentIndex(index);
          optionsRef.current.onSegmentChange?.(index, text);
        }
      });
    } catch (error) {
      console.error('TTS speak error:', error);
    }
  }, [isAvailable]);
  
  const pause = useCallback(async () => {
    await ttsManager.pause();
    setPlaybackState('paused');
  }, []);
  
  const resume = useCallback(async () => {
    await ttsManager.resume();
    setPlaybackState('playing');
  }, []);
  
  const stop = useCallback(async () => {
    await ttsManager.stop();
    setPlaybackState('idle');
    setHighlightIndex(-1);
    setCurrentSegmentIndex(-1);
  }, []);

  const jumpToSegment = useCallback(async (index: number) => {
    await ttsManager.jumpToSegment(index);
  }, []);
  
  const togglePlayPause = useCallback(async (text?: string) => {
    if (playbackState === 'playing') {
      await pause();
    } else if (playbackState === 'paused') {
      await resume();
    } else if (text) {
      await speak(text);
    }
  }, [playbackState, pause, resume, speak]);
  
  const updateSettings = useCallback(async (updates: Partial<TTSSettings>) => {
    await ttsManager.updateSettings(updates);
    setSettings(ttsManager.getSettings());
  }, []);
  
  const refreshVoices = useCallback(async () => {
    const voiceList = await ttsManager.getVoices();
    setVoices(voiceList);
  }, []);
  
  return {
    isAvailable,
    isCheckingAvailability,
    playbackState,
    settings,
    highlightIndex,
    currentSegmentIndex,
    voices,
    speak,
    pause,
    resume,
    stop,
    jumpToSegment,
    togglePlayPause,
    updateSettings,
    refreshVoices,
  };
}
