/**
 * 系统 TTS 实现
 * 使用 expo-speech 库，支持 iOS、Android、Web
 */

import * as Speech from 'expo-speech';
import {
    ITTSProvider,
    TTSBoundaryEvent,
    TTSSpeakOptions,
    TTSVoice,
} from './types';

export class SystemTTSProvider implements ITTSProvider {
  readonly type = 'system' as const;
  
  private currentText: string = '';
  private isPaused: boolean = false;
  private currentCallbacks: TTSSpeakOptions | null = null;
  
  /**
   * 检查系统 TTS 是否可用
   */
  async isAvailable(): Promise<boolean> {
    try {
      // expo-speech 在所有支持的平台上都可用
      // 但我们通过尝试获取语音列表来验证
      const voices = await Speech.getAvailableVoicesAsync();
      return voices.length > 0;
    } catch {
      return false;
    }
  }
  
  /**
   * 获取可用语音列表
   */
  async getVoices(): Promise<TTSVoice[]> {
    try {
      const voices = await Speech.getAvailableVoicesAsync();
      return voices.map((voice) => ({
        identifier: voice.identifier,
        name: voice.name,
        language: voice.language,
        quality: voice.quality === Speech.VoiceQuality.Enhanced ? 'enhanced' : 'default',
      }));
    } catch {
      return [];
    }
  }
  
  /**
   * 获取指定语言的可用语音
   */
  async getVoicesForLanguage(language: string): Promise<TTSVoice[]> {
    const voices = await this.getVoices();
    const langPrefix = language.split('-')[0].toLowerCase();
    
    return voices.filter((voice) => {
      const voiceLangPrefix = voice.language.split('-')[0].toLowerCase();
      return voiceLangPrefix === langPrefix;
    });
  }
  
  /**
   * 开始朗读
   */
  async speak(text: string, options: TTSSpeakOptions): Promise<void> {
    // 先停止之前的朗读
    await this.stop();
    
    this.currentText = text;
    this.isPaused = false;
    this.currentCallbacks = options;
    
    return new Promise((resolve, reject) => {
      Speech.speak(text, {
        rate: options.rate ?? 1.0,
        pitch: options.pitch ?? 1.0,
        language: options.language ?? 'zh-CN',
        voice: options.voice,
        onStart: () => {
          options.onStart?.();
        },
        onDone: () => {
          this.currentText = '';
          this.currentCallbacks = null;
          options.onDone?.();
          resolve();
        },
        onError: (error) => {
          this.currentText = '';
          this.currentCallbacks = null;
          const err = new Error(error.message || 'TTS Error');
          options.onError?.(err);
          reject(err);
        },
        onBoundary: (event: { charIndex: number; charLength?: number }) => {
          // expo-speech 的 onBoundary 事件包含 charIndex 和 charLength
          if (options.onBoundary) {
            const boundaryEvent: TTSBoundaryEvent = {
              charIndex: event.charIndex,
              charLength: event.charLength ?? 0,
            };
            options.onBoundary(boundaryEvent);
          }
        },
      });
    });
  }
  
  /**
   * 暂停朗读
   * 注意：expo-speech 的 pause 在某些平台可能不完全支持
   */
  async pause(): Promise<void> {
    try {
      await Speech.pause();
      this.isPaused = true;
      this.currentCallbacks?.onPause?.();
    } catch {
      // 某些平台可能不支持 pause，回退到 stop
      await this.stop();
    }
  }
  
  /**
   * 恢复朗读
   */
  async resume(): Promise<void> {
    try {
      await Speech.resume();
      this.isPaused = false;
      this.currentCallbacks?.onResume?.();
    } catch {
      // 某些平台可能不支持 resume，回退到 stop
      await this.stop();
    }
  }
  
  /**
   * 停止朗读
   */
  async stop(): Promise<void> {
    try {
      await Speech.stop();
      this.currentText = '';
      this.isPaused = false;
      this.currentCallbacks = null;
    } catch {
      // 忽略错误
    }
  }
  
  /**
   * 检查是否正在播放
   */
  async isSpeaking(): Promise<boolean> {
    try {
      return await Speech.isSpeakingAsync();
    } catch {
      return false;
    }
  }
  
  /**
   * 获取当前是否暂停
   */
  getIsPaused(): boolean {
    return this.isPaused;
  }
  
  /**
   * 获取当前朗读的文本
   */
  getCurrentText(): string {
    return this.currentText;
  }
}

// 导出单例
export const systemTTS = new SystemTTSProvider();
