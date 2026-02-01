import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEYS = {
  READING_PROGRESS: 'reading_progress',
  READER_SETTINGS: 'reader_settings',
  VIEW_MODE: 'view_mode',
  AI_SETTINGS: 'ai_settings',
  AI_SUMMARY_CACHE: 'ai_summary_cache',
};

export interface ReadingProgress {
  bookId: string;
  chapterId: string;
  chapterIndex: number;
  scrollPosition: number;
  lastReadAt: string;
  progress: number; // 0-100
}

export interface AISettings {
  apiKey: string;
  prompt: string;
  streaming: boolean;
}

export interface ReaderSettings {
  fontFamily: 'serif' | 'sans' | 'kaiti';
  fontSize: number;
  backgroundColor: string;
  textColor: string;
  lineHeight: number;
  margin: string;
  isNightMode: boolean;
}

export type ViewMode = 'grid' | 'list';

// 默认 AI 设置
export const DEFAULT_AI_SETTINGS: AISettings = {
  apiKey: "sk-b6416b3feb30463890bd9c1b2a979d9f",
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

/**
 * 保存阅读进度
 */
export async function saveReadingProgress(progress: ReadingProgress): Promise<void> {
  try {
    const existing = await getAllReadingProgress();
    existing[progress.bookId] = progress;
    await AsyncStorage.setItem(STORAGE_KEYS.READING_PROGRESS, JSON.stringify(existing));
  } catch (error) {
    console.error('Error saving reading progress:', error);
  }
}

/**
 * 获取特定书籍的阅读进度
 */
export async function getReadingProgress(bookId: string): Promise<ReadingProgress | null> {
  try {
    const all = await getAllReadingProgress();
    return all[bookId] || null;
  } catch (error) {
    console.error('Error getting reading progress:', error);
    return null;
  }
}

/**
 * 获取所有阅读进度
 */
export async function getAllReadingProgress(): Promise<Record<string, ReadingProgress>> {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.READING_PROGRESS);
    return data ? JSON.parse(data) : {};
  } catch (error) {
    console.error('Error getting all reading progress:', error);
    return {};
  }
}

/**
 * 保存阅读器设置
 */
export async function saveReaderSettings(settings: ReaderSettings): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.READER_SETTINGS, JSON.stringify(settings));
  } catch (error) {
    console.error('Error saving reader settings:', error);
  }
}

/**
 * 获取阅读器设置
 */
export async function getReaderSettings(): Promise<ReaderSettings> {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.READER_SETTINGS);
    return data ? { ...DEFAULT_READER_SETTINGS, ...JSON.parse(data) } : DEFAULT_READER_SETTINGS;
  } catch (error) {
    console.error('Error getting reader settings:', error);
    return DEFAULT_READER_SETTINGS;
  }
}

/**
 * 保存视图模式
 */
export async function saveViewMode(mode: ViewMode): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.VIEW_MODE, mode);
  } catch (error) {
    console.error('Error saving view mode:', error);
  }
}

/**
 * 获取视图模式
 */
export async function getViewMode(): Promise<ViewMode> {
  try {
    const mode = await AsyncStorage.getItem(STORAGE_KEYS.VIEW_MODE);
    return (mode as ViewMode) || 'grid';
  } catch (error) {
    console.error('Error getting view mode:', error);
    return 'grid';
  }
}

/**
 * 格式化最后阅读时间
 */
export function formatLastRead(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return '刚刚';
  if (diffMins < 60) return `${diffMins}分钟前`;
  if (diffHours < 24) return `${diffHours}小时前`;
  if (diffDays < 7) return `${diffDays}天前`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)}周前`;
  return `${Math.floor(diffDays / 30)}个月前`;
}

/**
 * 保存 AI 设置
 */
export async function saveAISettings(settings: AISettings): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.AI_SETTINGS, JSON.stringify(settings));
  } catch (error) {
    console.error('Error saving AI settings:', error);
  }
}

/**
 * 获取 AI 设置
 */
export async function getAISettings(): Promise<AISettings> {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.AI_SETTINGS);
    return data ? { ...DEFAULT_AI_SETTINGS, ...JSON.parse(data) } : DEFAULT_AI_SETTINGS;
  } catch (error) {
    console.error('Error getting AI settings:', error);
    return DEFAULT_AI_SETTINGS;
  }
}

/**
 * AI 摘要缓存接口
 */
export interface SummaryCache {
  [chapterId: string]: {
    summary: string;
    createdAt: string;
  };
}

/**
 * 保存章节摘要到缓存
 */
export async function saveSummaryCache(chapterId: string, summary: string): Promise<void> {
  try {
    const existingData = await AsyncStorage.getItem(STORAGE_KEYS.AI_SUMMARY_CACHE);
    const cache: SummaryCache = existingData ? JSON.parse(existingData) : {};
    
    cache[chapterId] = {
      summary,
      createdAt: new Date().toISOString(),
    };
    
    await AsyncStorage.setItem(STORAGE_KEYS.AI_SUMMARY_CACHE, JSON.stringify(cache));
  } catch (error) {
    console.error('Error saving summary cache:', error);
  }
}

/**
 * 获取章节摘要缓存
 */
export async function getSummaryCache(chapterId: string): Promise<string | null> {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.AI_SUMMARY_CACHE);
    if (!data) return null;
    
    const cache: SummaryCache = JSON.parse(data);
    return cache[chapterId]?.summary || null;
  } catch (error) {
    console.error('Error getting summary cache:', error);
    return null;
  }
}

/**
 * 清除指定章节的摘要缓存
 */
export async function clearSummaryCache(chapterId: string): Promise<void> {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.AI_SUMMARY_CACHE);
    if (!data) return;
    
    const cache: SummaryCache = JSON.parse(data);
    delete cache[chapterId];
    
    await AsyncStorage.setItem(STORAGE_KEYS.AI_SUMMARY_CACHE, JSON.stringify(cache));
  } catch (error) {
    console.error('Error clearing summary cache:', error);
  }
}

/**
 * 清除所有摘要缓存
 */
export async function clearAllSummaryCache(): Promise<void> {
  try {
    await AsyncStorage.removeItem(STORAGE_KEYS.AI_SUMMARY_CACHE);
  } catch (error) {
    console.error('Error clearing all summary cache:', error);
  }
}
