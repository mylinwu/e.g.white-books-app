import { AIProvider, AISettings, ReaderSettings } from "@/types/reader";

export const AI_PROVIDER_LABELS: Record<AIProvider, string> = {
  deepseek: "DeepSeek",
  openrouter: "OpenRouter",
  compatible: "OpenAI 兼容",
};

// 默认 AI 设置
export const DEFAULT_AI_SETTINGS: AISettings = {
  provider: "deepseek",
  profiles: {
    deepseek: { apiKey: "", model: "deepseek-chat" },
    openrouter: { apiKey: "", model: "openai/gpt-4o-mini" },
    compatible: { apiKey: "", model: "gpt-4o-mini" },
  },
  compatibleBaseUrl: "https://api.openai.com/v1",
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
