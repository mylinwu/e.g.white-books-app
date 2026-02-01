/**
 * TTS 管理器
 * 工厂模式，统一管理不同的 TTS 提供者
 * 设计上支持后期扩展 API TTS
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { systemTTS } from './SystemTTS';
import {
    DEFAULT_TTS_SETTINGS,
    ITTSProvider,
    TTSBoundaryEvent,
    TTSEventCallbacks,
    TTSPlaybackState,
    TTSProviderType,
    TTSSettings,
    TTSSpeakOptions,
    TTSVoice,
} from './types';

const STORAGE_KEY = 'tts_settings';

class TTSManager {
  private providers: Map<TTSProviderType, ITTSProvider> = new Map();
  private currentProvider: ITTSProvider | null = null;
  private settings: TTSSettings = DEFAULT_TTS_SETTINGS;
  private playbackState: TTSPlaybackState = 'idle';
  private eventCallbacks: TTSEventCallbacks = {};
  private isInitialized: boolean = false;
  
  // Highlighting and Segmentation
  private currentHighlightIndex: number = -1;
  private segments: string[] = [];
  private currentSegmentIndex: number = -1;
  private shouldPlayNext: boolean = false;
  
  constructor() {
    this.registerProvider(systemTTS);
  }
  
  registerProvider(provider: ITTSProvider): void {
    this.providers.set(provider.type, provider);
  }
  
  async initialize(): Promise<boolean> {
    if (this.isInitialized) return true;
    
    try {
      await this.loadSettings();
      
      const provider = this.providers.get(this.settings.providerType);
      if (!provider) {
        console.warn(`TTS provider ${this.settings.providerType} not found, falling back to system`);
        this.currentProvider = this.providers.get('system') || null;
      } else {
        this.currentProvider = provider;
      }
      
      if (this.currentProvider) {
        const available = await this.currentProvider.isAvailable();
        if (!available) {
          console.warn('TTS provider not available');
          return false;
        }
      }
      
      this.isInitialized = true;
      return true;
    } catch (error) {
      console.error('Failed to initialize TTS:', error);
      return false;
    }
  }
  
  async isAvailable(): Promise<boolean> {
    try {
      return await systemTTS.isAvailable();
    } catch {
      return false;
    }
  }
  
  async getVoices(): Promise<TTSVoice[]> {
    if (!this.currentProvider) {
      await this.initialize();
    }
    return this.currentProvider?.getVoices() ?? [];
  }
  
  async getVoicesForLanguage(language: string): Promise<TTSVoice[]> {
    const voices = await this.getVoices();
    const langPrefix = language.split('-')[0].toLowerCase();
    
    return voices.filter((voice) => {
      const voiceLangPrefix = voice.language.split('-')[0].toLowerCase();
      return voiceLangPrefix === langPrefix;
    });
  }
  
  /**
   * Split text into segments (paragraphs) to avoid limit
   */
  private segmentText(text: string): string[] {
    // Split by newlines, filtering out empty lines
    return text.split('\n').filter(line => line.trim().length > 0);
  }

  /**
   * Start speaking text
   */
  async speak(text: string, callbacks?: TTSEventCallbacks): Promise<void> {
    if (!this.currentProvider) {
      await this.initialize();
    }
    
    if (!this.currentProvider) {
      throw new Error('No TTS provider available');
    }
    
    this.eventCallbacks = callbacks || {};
    this.setPlaybackState('loading');
    
    // Reset state
    this.currentHighlightIndex = -1;
    this.segments = this.segmentText(text);
    this.currentSegmentIndex = 0;
    this.shouldPlayNext = true;
    
    if (this.segments.length === 0) {
      this.setPlaybackState('idle');
      return;
    }

    await this.playCurrentSegment();
  }
  
  /**
   * Play the current segment index
   */
  private async playCurrentSegment(): Promise<void> {
    if (this.currentSegmentIndex < 0 || this.currentSegmentIndex >= this.segments.length) {
      this.setPlaybackState('idle');
      this.currentHighlightIndex = -1;
      return;
    }

    const text = this.segments[this.currentSegmentIndex];
    if (!text) return;

    // Notify segment change
    this.eventCallbacks.onSegmentChange?.(this.currentSegmentIndex, text);

    const options: TTSSpeakOptions = {
      rate: this.settings.rate,
      pitch: this.settings.pitch,
      language: this.settings.language,
      voice: this.settings.voiceIdentifier,
      onStart: () => {
        this.setPlaybackState('playing');
      },
      onDone: () => {
        if (this.shouldPlayNext) {
          this.currentSegmentIndex++;
          if (this.currentSegmentIndex < this.segments.length) {
             this.playCurrentSegment();
          } else {
             this.setPlaybackState('idle');
             this.currentHighlightIndex = -1;
          }
        }
      },
      onError: (error) => {
        this.setPlaybackState('error');
        this.eventCallbacks.onError?.(error);
      },
      onBoundary: (event: TTSBoundaryEvent) => {
        if (this.settings.highlightEnabled) {
          this.currentHighlightIndex = event.charIndex;
          this.eventCallbacks.onBoundary?.(event);
          this.eventCallbacks.onProgress?.(event.charIndex, text);
        }
      },
      onPause: () => {
        this.setPlaybackState('paused');
      },
      onResume: () => {
        this.setPlaybackState('playing');
      },
    };
    
    try {
      await this.currentProvider!.speak(text, options);
    } catch (error) {
       console.error("Segment speak error", error);
       // Try next segment on error? Or stop?
       // Let's stop to be safe, or just log
       this.setPlaybackState('error');
    }
  }
  
  async pause(): Promise<void> {
    this.shouldPlayNext = false; // Prevent auto-next if onDone fires during pause
    if (this.currentProvider && this.playbackState === 'playing') {
      await this.currentProvider.pause();
      this.setPlaybackState('paused');
    }
  }
  
  async resume(): Promise<void> {
    this.shouldPlayNext = true;
    if (this.currentProvider && this.playbackState === 'paused') {
      await this.currentProvider.resume();
      this.setPlaybackState('playing');
    }
  }
  
  async stop(): Promise<void> {
    this.shouldPlayNext = false;
    this.segments = [];
    this.currentSegmentIndex = -1;
    
    if (this.currentProvider) {
      await this.currentProvider.stop();
      this.setPlaybackState('idle');
      this.currentHighlightIndex = -1;
    }
  }

  /**
   * Jump to a specific segment index
   */
  async jumpToSegment(index: number): Promise<void> {
    if (index < 0 || index >= this.segments.length) return;
    
    // Stop current
    this.shouldPlayNext = false; 
    if (this.currentProvider) {
        await this.currentProvider.stop();
    }
    
    // Update index and play
    this.currentSegmentIndex = index;
    this.shouldPlayNext = true;
    await this.playCurrentSegment();
  }
  
  async togglePlayPause(text?: string): Promise<void> {
    if (this.playbackState === 'playing') {
      await this.pause();
    } else if (this.playbackState === 'paused') {
      await this.resume();
    } else if (text) {
      await this.speak(text);
    }
  }
  
  async isSpeaking(): Promise<boolean> {
    return this.currentProvider?.isSpeaking() ?? false;
  }
  
  getPlaybackState(): TTSPlaybackState {
    return this.playbackState;
  }
  
  getCurrentHighlightIndex(): number {
    return this.currentHighlightIndex;
  }

  getCurrentSegmentIndex(): number {
    return this.currentSegmentIndex;
  }
  
  getSegments(): string[] {
    return this.segments;
  }

  private setPlaybackState(state: TTSPlaybackState): void {
    this.playbackState = state;
    this.eventCallbacks.onStateChange?.(state);
  }
  
  getSettings(): TTSSettings {
    return { ...this.settings };
  }
  
  async updateSettings(updates: Partial<TTSSettings>): Promise<void> {
    this.settings = { ...this.settings, ...updates };
    await this.saveSettings();
    
    if (updates.providerType && updates.providerType !== this.currentProvider?.type) {
      const newProvider = this.providers.get(updates.providerType);
      if (newProvider) {
        await this.stop();
        this.currentProvider = newProvider;
      }
    }
  }
  
  private async loadSettings(): Promise<void> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEY);
      if (data) {
        this.settings = { ...DEFAULT_TTS_SETTINGS, ...JSON.parse(data) };
      }
    } catch (error) {
      console.error('Failed to load TTS settings:', error);
    }
  }
  
  private async saveSettings(): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(this.settings));
    } catch (error) {
      console.error('Failed to save TTS settings:', error);
    }
  }
  
  async resetSettings(): Promise<void> {
    this.settings = { ...DEFAULT_TTS_SETTINGS };
    await this.saveSettings();
  }
}

// 导出单例
export const ttsManager = new TTSManager();
