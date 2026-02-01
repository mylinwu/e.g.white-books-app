import { AISettings, ReaderSettings } from "@/types/reader";

// 默认 AI 设置
export const DEFAULT_AI_SETTINGS: AISettings = {
  apiKey: "sk-b6416b3feb30463890bd9c1b2a979d9f", // 建议：后续应通过环境变量或用户手动输入
  prompt: '请使用通俗且简洁的方式总结内容',
  streaming: true,
};

// 默认阅读设置
export const DEFAULT_READER_SETTINGS: ReaderSettings = {
  fontFamily: 'serif',
  fontSize: 18,
  backgroundColor: '#ffffff',
  textColor: '#1a1a1a',
  lineHeight: 1.8,
  margin: '16px',
  isNightMode: false,
};

export const STORAGE_KEYS = {
  READING_PROGRESS: 'reading_progress',
  READER_SETTINGS: 'reader_settings',
  VIEW_MODE: 'view_mode',
  AI_SETTINGS: 'ai_settings',
  AI_SUMMARY_CACHE: 'ai_summary_cache',
};
