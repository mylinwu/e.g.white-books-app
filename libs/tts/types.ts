/**
 * TTS 模块类型定义
 * 设计上保留可扩展性，支持系统 TTS 和后续的 API TTS
 */

/** TTS 提供者类型 */
export type TTSProviderType = 'system' | 'api';

/** TTS 播放状态 */
export type TTSPlaybackState = 'idle' | 'playing' | 'paused' | 'loading' | 'error';

/** TTS 语言配置 */
export interface TTSVoice {
  identifier: string;
  name: string;
  language: string;
  quality?: 'default' | 'enhanced';
}

/** TTS 边界事件（用于文字高亮） */
export interface TTSBoundaryEvent {
  charIndex: number;
  charLength: number;
}

/** TTS 设置 */
export interface TTSSettings {
  /** 是否启用 TTS */
  enabled: boolean;
  /** 当前使用的提供者类型 */
  providerType: TTSProviderType;
  /** 语速 (0.1 - 2.0) */
  rate: number;
  /** 音调 (0.5 - 2.0) */
  pitch: number;
  /** 语音标识符 */
  voiceIdentifier?: string;
  /** 语言代码 */
  language: string;
  /** 是否启用文字高亮 */
  highlightEnabled: boolean;
}

/** 默认 TTS 设置 */
export const DEFAULT_TTS_SETTINGS: TTSSettings = {
  enabled: true,
  providerType: 'system',
  rate: 1.0,
  pitch: 1.0,
  language: 'zh-CN',
  highlightEnabled: true,
};

/** TTS 提供者接口（抽象，便于扩展） */
export interface ITTSProvider {
  /** 提供者类型 */
  readonly type: TTSProviderType;
  
  /** 检查是否可用 */
  isAvailable(): Promise<boolean>;
  
  /** 获取可用语音列表 */
  getVoices(): Promise<TTSVoice[]>;
  
  /** 开始朗读 */
  speak(
    text: string,
    options: TTSSpeakOptions
  ): Promise<void>;
  
  /** 暂停 */
  pause(): Promise<void>;
  
  /** 恢复 */
  resume(): Promise<void>;
  
  /** 停止 */
  stop(): Promise<void>;
  
  /** 是否正在播放 */
  isSpeaking(): Promise<boolean>;
}

/** 朗读选项 */
export interface TTSSpeakOptions {
  rate?: number;
  pitch?: number;
  language?: string;
  voice?: string;
  onStart?: () => void;
  onDone?: () => void;
  onError?: (error: Error) => void;
  onBoundary?: (event: TTSBoundaryEvent) => void;
  onPause?: () => void;
  onResume?: () => void;
}

/** TTS 回调事件 */
export interface TTSEventCallbacks {
  onStateChange?: (state: TTSPlaybackState) => void;
  onBoundary?: (event: TTSBoundaryEvent) => void;
  onError?: (error: Error) => void;
  onProgress?: (charIndex: number, text: string) => void;
  onSegmentChange?: (segmentIndex: number, text: string) => void;
}
