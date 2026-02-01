import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEYS = {
  READING_PROGRESS: 'reading_progress',
  READER_SETTINGS: 'reader_settings',
  VIEW_MODE: 'view_mode',
};

export interface ReadingProgress {
  bookId: string;
  chapterId: string;
  chapterIndex: number;
  scrollPosition: number;
  lastReadAt: string;
  progress: number; // 0-100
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
