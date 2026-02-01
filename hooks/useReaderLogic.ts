import { DEFAULT_AI_SETTINGS, DEFAULT_READER_SETTINGS } from '@/constants/settings';
import { useTTS } from '@/hooks/use-tts';
import { Book, getBookById, getChapterContentByIndex } from '@/libs/content';
import {
    getAISettings,
    getReaderSettings,
    getReadingProgress,
    getSummaryCache,
    saveAISettings,
    saveReaderSettings,
    saveReadingProgress
} from '@/libs/storage';
import { AISettings, ReaderSettings } from '@/types/reader';
import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Dimensions, ScrollView } from 'react-native';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export function useReaderLogic(bookId: string | undefined) {
  const [book, setBook] = useState<Book | null>(null);
  const [currentChapterIndex, setCurrentChapterIndex] = useState(0);
  const [chapterContent, setChapterContent] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const [settings, setSettings] = useState<ReaderSettings>(DEFAULT_READER_SETTINGS);
  const [showDrawer, setShowDrawer] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showAISummary, setShowAISummary] = useState(false);
  const [aiSettings, setAISettingsState] = useState<AISettings>(DEFAULT_AI_SETTINGS);

  const scrollViewRef = useRef<ScrollView>(null);
  const drawerAnim = useRef(new Animated.Value(-SCREEN_WIDTH * 0.8)).current;
  const settingsAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;

  const tts = useTTS();

  const paragraphs = useMemo(() => {
    if (!chapterContent) return [];
    return chapterContent.split("\n").filter((p) => p.trim().length > 0);
  }, [chapterContent]);

  const loadChapterContent = useCallback(async (bookData: Book, chapterIndex: number) => {
    try {
      const chapter = bookData.chapters[chapterIndex];
      if (!chapter) return;

      const content = await getChapterContentByIndex(bookData.id, chapterIndex);

      if (content) {
        setChapterContent(content);
      } else {
        setChapterContent(
          `加载章节失败，请确保 metro.config.js 已正确配置\n\n书籍：${bookData.title}\n章节：${chapter.title}`,
        );
      }

      setCurrentChapterIndex(chapterIndex);

      await saveReadingProgress({
        bookId: bookData.id,
        chapterId: chapter.id,
        chapterIndex,
        scrollPosition: 0,
        lastReadAt: new Date().toISOString(),
        progress: Math.round(((chapterIndex + 1) / bookData.chapters.length) * 100),
      });
    } catch (error) {
      console.error("Error loading chapter:", error);
      setChapterContent("加载章节内容失败");
    }
  }, []);

  const toggleDrawer = useCallback((show: boolean) => {
    setShowDrawer(show);
    Animated.spring(drawerAnim, {
      toValue: show ? 0 : -SCREEN_WIDTH * 0.8,
      useNativeDriver: true,
      friction: 8,
    }).start();
  }, [drawerAnim]);

  const stopTTSIfPlaying = useCallback(async () => {
    if (tts.playbackState === "playing" || tts.playbackState === "paused") {
      await tts.stop();
    }
  }, [tts]);

  const goToChapter = useCallback(async (index: number) => {
    if (!book || index < 0 || index >= book.chapters.length) return;

    toggleDrawer(false);
    await stopTTSIfPlaying();
    await loadChapterContent(book, index);
    scrollViewRef.current?.scrollTo({ y: 0, animated: false });
  }, [book, toggleDrawer, stopTTSIfPlaying, loadChapterContent]);

  useEffect(() => {
    const init = async () => {
      if (!bookId) return;

      setIsLoading(true);
      try {
        const bookData = getBookById(bookId);
        if (!bookData) {
          router.back();
          return;
        }
        setBook(bookData);

        const savedSettings = await getReaderSettings();
        setSettings(savedSettings);

        const savedAISettings = await getAISettings();
        setAISettingsState(savedAISettings);

        const progress = await getReadingProgress(bookId);
        const index = progress ? progress.chapterIndex : 0;
        setCurrentChapterIndex(index);

        await loadChapterContent(bookData, index);
      } catch (error) {
        console.error("Error loading book:", error);
      } finally {
        setIsLoading(false);
      }
    };

    init();
  }, [bookId, loadChapterContent]);

  useEffect(() => {
    if (book) {
      const chapter = book.chapters[currentChapterIndex];
      if (chapter) {
        getSummaryCache(chapter.id).then((cache) => {
          setShowAISummary(!!cache);
        });
      }
    }
  }, [currentChapterIndex, book]);

  const updateSettings = async (updates: Partial<ReaderSettings>) => {
    const newSettings = { ...settings, ...updates };
    setSettings(newSettings);
    await saveReaderSettings(newSettings);
  };

  const updateAISettings = async (updates: Partial<AISettings>) => {
    const newAISettings = { ...aiSettings, ...updates };
    setAISettingsState(newAISettings);
    await saveAISettings(newAISettings);
  };

  const toggleSettings = (show: boolean) => {
    setShowSettings(show);
    Animated.spring(settingsAnim, {
      toValue: show ? 0 : SCREEN_HEIGHT,
      useNativeDriver: true,
      friction: 8,
    }).start();
  };

  const onSpeakChapter = useCallback(async () => {
    if (tts.playbackState === "playing" || tts.playbackState === "paused") {
      await tts.togglePlayPause();
    } else {
      await tts.speak(chapterContent);
    }
  }, [tts, chapterContent]);

  return {
    book,
    currentChapterIndex,
    chapterContent,
    isLoading,
    settings,
    showDrawer,
    showSettings,
    showAISummary,
    aiSettings,
    scrollViewRef,
    drawerAnim,
    settingsAnim,
    paragraphs,
    tts,
    setCurrentChapterIndex,
    setShowAISummary,
    goToChapter,
    prevChapter: () => goToChapter(currentChapterIndex - 1),
    nextChapter: () => goToChapter(currentChapterIndex + 1),
    updateSettings,
    updateAISettings,
    toggleDrawer,
    toggleSettings,
    onSpeakChapter,
  };
}
