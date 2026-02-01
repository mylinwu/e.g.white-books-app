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

export interface SummaryCache {
  [chapterId: string]: {
    summary: string;
    createdAt: string;
  };
}
