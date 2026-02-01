import { AISummary } from "@/components/AISummary";
import { ReaderSettingsPanel } from "@/components/ReaderSettingsPanel";
import { TTSButton } from "@/components/TTSButton";
import { TTSHighlightText } from "@/components/TTSHighlightText";
import { useTTS } from "@/hooks/use-tts";
import { Book, getBookById, getChapterContentByIndex } from "@/libs/content";
import {
    AISettings,
    DEFAULT_AI_SETTINGS,
    DEFAULT_READER_SETTINGS,
    getAISettings,
    getReaderSettings,
    getReadingProgress,
    getSummaryCache,
    ReaderSettings,
    saveAISettings,
    saveReaderSettings,
    saveReadingProgress,
} from "@/libs/storage";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import {
    ActivityIndicator,
    Animated,
    Dimensions,
    Platform,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from "react-native";
import {
    SafeAreaView,
    useSafeAreaInsets,
} from "react-native-safe-area-context";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

export default function ReaderScreen() {
  const { bookId } = useLocalSearchParams<{ bookId: string }>();
  const insets = useSafeAreaInsets();
  const [book, setBook] = useState<Book | null>(null);
  const [currentChapterIndex, setCurrentChapterIndex] = useState(0);
  const [chapterContent, setChapterContent] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const [settings, setSettings] = useState<ReaderSettings>(
    DEFAULT_READER_SETTINGS,
  );
  const [showDrawer, setShowDrawer] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showAISummary, setShowAISummary] = useState(false);
  const [aiSettings, setAISettings] = useState<AISettings>(DEFAULT_AI_SETTINGS);

  const scrollViewRef = useRef<ScrollView>(null);
  const drawerAnim = useRef(new Animated.Value(-SCREEN_WIDTH * 0.8)).current;
  const settingsAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;

  // TTS Hook
  const {
    isAvailable: ttsAvailable,
    isCheckingAvailability: ttsChecking,
    playbackState: ttsPlaybackState,
    settings: ttsSettings,
    highlightIndex: ttsHighlightIndex,
    currentSegmentIndex: ttsCurrentSegmentIndex,
    speak: ttsSpeak,
    stop: ttsStop,
    jumpToSegment: ttsJumpToSegment,
    togglePlayPause: ttsTogglePlayPause,
    updateSettings: ttsUpdateSettings,
  } = useTTS();

  const paragraphs = useMemo(() => {
    if (!chapterContent) return [];
    return chapterContent.split("\n").filter((p) => p.trim().length > 0);
  }, [chapterContent]);

  // TTS 播放/暂停处理
  const handleTTSPress = useCallback(async () => {
    if (ttsPlaybackState === "playing" || ttsPlaybackState === "paused") {
      await ttsTogglePlayPause();
    } else {
      // 开始朗读当前章节内容
      await ttsSpeak(chapterContent);
    }
  }, [ttsPlaybackState, ttsTogglePlayPause, ttsSpeak, chapterContent]);

  // 切换章节时停止 TTS
  const stopTTSIfPlaying = useCallback(async () => {
    if (ttsPlaybackState === "playing" || ttsPlaybackState === "paused") {
      await ttsStop();
    }
  }, [ttsPlaybackState, ttsStop]);

  // 加载书籍和设置
  useEffect(() => {
    const loadBook = async () => {
      if (!bookId) return;

      setIsLoading(true);
      try {
        const bookData = getBookById(bookId);
        if (!bookData) {
          router.back();
          return;
        }
        setBook(bookData);

        // 加载阅读设置
        const savedSettings = await getReaderSettings();
        setSettings(savedSettings);

        // 加载 AI 设置
        const savedAISettings = await getAISettings();
        setAISettings(savedAISettings);

        // 加载阅读进度
        const progress = await getReadingProgress(bookId);
        if (progress) {
          setCurrentChapterIndex(progress.chapterIndex);
        }

        // 加载第一章内容
        await loadChapterContent(bookData, progress?.chapterIndex || 0);
      } catch (error) {
        console.error("Error loading book:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadBook();
  }, [bookId]);

  // 加载章节内容
  const loadChapterContent = async (bookData: Book, chapterIndex: number) => {
    try {
      const chapter = bookData.chapters[chapterIndex];
      if (!chapter) return;

      // 使用 getChapterContentByIndex 加载真实内容
      const content = await getChapterContentByIndex(bookData.id, chapterIndex);

      if (content) {
        setChapterContent(content);
      } else {
        // 如果加载失败，显示占位符内容
        setChapterContent(
          `加载章节失败，请确保 metro.config.js 已正确配置\n\n书籍：${bookData.title}\n章节：${chapter.title}`,
        );
      }

      setCurrentChapterIndex(chapterIndex);

      // 保存阅读进度
      await saveReadingProgress({
        bookId: bookData.id,
        chapterId: chapter.id,
        chapterIndex,
        scrollPosition: 0,
        lastReadAt: new Date().toISOString(),
        progress: Math.round(
          ((chapterIndex + 1) / bookData.chapters.length) * 100,
        ),
      });
    } catch (error) {
      console.error("Error loading chapter:", error);
      setChapterContent("加载章节内容失败");
    }
  };

  // 切换章节时滚动到顶部
  useEffect(() => {
    if (scrollViewRef.current) {
      scrollViewRef.current.scrollTo({ y: 0, animated: false });
    }
  }, [currentChapterIndex]);

  // 开启 AI 摘要时滚动到顶部
  useEffect(() => {
    if (showAISummary && scrollViewRef.current) {
      scrollViewRef.current.scrollTo({ y: 0, animated: true });
    }
  }, [showAISummary]);

  // 切换章节时根据缓存自动显示摘要模块
  useEffect(() => {
    if (book) {
      const chapter = book.chapters[currentChapterIndex];
      if (chapter) {
        getSummaryCache(chapter.id).then((cache) => {
          if (cache) {
            setShowAISummary(true);
          } else {
            setShowAISummary(false);
          }
        });
      }
    }
  }, [currentChapterIndex, book]);

  // 切换章节
  const goToChapter = async (index: number) => {
    if (!book || index < 0 || index >= book.chapters.length) return;

    // 1. 立即关闭抽屉，让反馈更即时
    toggleDrawer(false);

    // 2. 停止当前播放的 TTS
    await stopTTSIfPlaying();

    // 3. 加载新章节内容（不设置全局 isLoading 避免全屏闪烁）
    await loadChapterContent(book, index);

    // 4. 内容加载后回到顶部
    scrollViewRef.current?.scrollTo({ y: 0, animated: false });
  };

  // 上一章
  const prevChapter = () => {
    if (currentChapterIndex > 0) {
      goToChapter(currentChapterIndex - 1);
    }
  };

  // 下一章
  const nextChapter = () => {
    if (book && currentChapterIndex < book.chapters.length - 1) {
      goToChapter(currentChapterIndex + 1);
    }
  };

  // 更新设置
  const updateSettings = async (updates: Partial<ReaderSettings>) => {
    const newSettings = { ...settings, ...updates };
    setSettings(newSettings);
    await saveReaderSettings(newSettings);
  };

  // 更新 AI 设置
  const updateAISettings = async (updates: Partial<AISettings>) => {
    const newAISettings = { ...aiSettings, ...updates };
    setAISettings(newAISettings);
    await saveAISettings(newAISettings);
  };

  // 打开/关闭抽屉
  const toggleDrawer = (show: boolean) => {
    setShowDrawer(show);
    Animated.spring(drawerAnim, {
      toValue: show ? 0 : -SCREEN_WIDTH * 0.8,
      useNativeDriver: true,
      friction: 8,
    }).start();
  };

  // 打开/关闭设置
  const toggleSettings = (show: boolean) => {
    setShowSettings(show);
    Animated.spring(settingsAnim, {
      toValue: show ? 0 : SCREEN_HEIGHT,
      useNativeDriver: true,
      friction: 8,
    }).start();
  };

  // 根据设置获取字体样式
  const getFontFamily = () => {
    switch (settings.fontFamily) {
      case "kaiti":
        return { fontFamily: "System" }; // 需要加载自定义字体
      case "sans":
        return { fontFamily: "System" };
      default:
        return { fontFamily: "System" };
    }
  };

  if (isLoading || !book) {
    return (
      <SafeAreaView
        style={[
          styles.loadingContainer,
          { backgroundColor: settings.backgroundColor },
        ]}
      >
        <ActivityIndicator size="large" color={settings.textColor} />
      </SafeAreaView>
    );
  }

  const currentChapter = book.chapters[currentChapterIndex];
  const isDark =
    settings.isNightMode ||
    settings.backgroundColor === "#0f1115" ||
    settings.backgroundColor === "#2a2a2a";

  return (
    <View
      style={[styles.container, { backgroundColor: settings.backgroundColor }]}
    >
      <StatusBar
        barStyle={isDark ? "light-content" : "dark-content"}
        translucent={Platform.OS === "android"}
        backgroundColor="transparent"
      />

      {/* Header - 使用 insets 确保状态栏适配 */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: settings.backgroundColor,
            paddingTop: insets.top,
          },
        ]}
      >
        <View style={styles.headerContent}>
          <View style={styles.headerLeft}>
            <TouchableOpacity
              style={styles.headerBtn}
              onPress={() => router.back()}
            >
              <Ionicons
                name="arrow-back"
                size={24}
                color={settings.textColor}
              />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.headerBtn}
              onPress={() => toggleDrawer(true)}
            >
              <Ionicons name="menu" size={24} color={settings.textColor} />
            </TouchableOpacity>
          </View>

          <View style={styles.headerRight}>
            {!ttsChecking && ttsAvailable && (
              <TTSButton
                playbackState={ttsPlaybackState}
                isAvailable={ttsAvailable}
                color={settings.textColor}
                onPress={handleTTSPress}
                onLongPress={() => toggleSettings(true)}
              />
            )}
            <TouchableOpacity
              style={styles.headerBtn}
              onPress={() => setShowAISummary(!showAISummary)}
            >
              <Ionicons
                name="sparkles"
                size={24}
                color={showAISummary ? (isDark ? "#a78bfa" : "#7c3aed") : settings.textColor}
              />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.headerBtn}
              onPress={() => toggleSettings(true)}
            >
              <Ionicons
                name="settings-outline"
                size={24}
                color={settings.textColor}
              />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Content */}
      <ScrollView
        ref={scrollViewRef}
        style={styles.content}
        contentContainerStyle={[
          styles.contentContainer,
          {
            paddingHorizontal:
              settings.margin === "4rem"
                ? 48
                : settings.margin === "1rem"
                  ? 16
                  : 24,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.chapterTitle, { color: settings.textColor }]}>
          {currentChapter.title}
        </Text>

        {/* AI 摘要模块 */}
        <AISummary
          visible={showAISummary}
          content={chapterContent}
          chapterId={currentChapter.id}
          aiSettings={aiSettings}
          isDark={isDark}
          textColor={settings.textColor}
          onClose={() => setShowAISummary(false)}
        />

        {/* 使用 TTS 高亮文本组件 */}
        {/* Content Paragraphs */}
        {paragraphs.map((paragraph, index) => (
          <TouchableOpacity
            key={index}
            activeOpacity={0.7}
            disabled={
              !(
                ttsPlaybackState === "playing" ||
                ttsPlaybackState === "paused" ||
                ttsPlaybackState === "loading"
              )
            }
            onPress={() => ttsJumpToSegment(index)}
            style={{
              marginBottom: 16,
              backgroundColor:
                ttsCurrentSegmentIndex === index
                  ? isDark
                    ? "rgba(255,255,255,0.05)"
                    : "rgba(0,0,0,0.03)"
                  : "transparent",
              borderRadius: 8,
              padding: 4,
            }}
          >
            <TTSHighlightText
              text={paragraph}
              highlightIndex={
                ttsCurrentSegmentIndex === index ? ttsHighlightIndex : -1
              }
              enabled={
                ttsSettings.highlightEnabled &&
                (ttsPlaybackState === "playing" ||
                  ttsPlaybackState === "paused" ||
                  ttsPlaybackState === "loading")
              }
              style={[
                styles.chapterContent,
                {
                  color: settings.textColor,
                  fontSize: settings.fontSize,
                  lineHeight: settings.fontSize * settings.lineHeight,
                },
                getFontFamily(),
              ]}
              highlightStyle={{
                backgroundColor: isDark
                  ? "rgba(0, 122, 255, 0.3)"
                  : "rgba(0, 122, 255, 0.2)",
              }}
            />
          </TouchableOpacity>
        ))}

        {/* Navigation Footer */}
        <View
          style={[
            styles.navFooter,
            { borderTopColor: isDark ? "rgba(255,255,255,0.1)" : "#f3f4f6" },
          ]}
        >
          <TouchableOpacity
            style={styles.navBtn}
            onPress={prevChapter}
            disabled={currentChapterIndex === 0}
          >
            <Ionicons
              name="chevron-back"
              size={16}
              color={currentChapterIndex === 0 ? "#9ca3af" : settings.textColor}
            />
            <Text
              style={[
                styles.navBtnText,
                {
                  color:
                    currentChapterIndex === 0 ? "#9ca3af" : settings.textColor,
                },
              ]}
            >
              上一章
            </Text>
          </TouchableOpacity>

          <Text style={[styles.progressText, { color: "#9ca3af" }]}>
            {currentChapterIndex + 1} / {book.chapters.length}
          </Text>

          <TouchableOpacity
            style={styles.navBtn}
            onPress={nextChapter}
            disabled={currentChapterIndex === book.chapters.length - 1}
          >
            <Text
              style={[
                styles.navBtnText,
                {
                  color:
                    currentChapterIndex === book.chapters.length - 1
                      ? "#9ca3af"
                      : settings.textColor,
                },
              ]}
            >
              下一章
            </Text>
            <Ionicons
              name="chevron-forward"
              size={16}
              color={
                currentChapterIndex === book.chapters.length - 1
                  ? "#9ca3af"
                  : settings.textColor
              }
            />
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Drawer Overlay */}
      {showDrawer && (
        <TouchableOpacity
          style={styles.overlay}
          activeOpacity={1}
          onPress={() => toggleDrawer(false)}
        />
      )}

      {/* Directory Drawer */}
      <Animated.View
        style={[
          styles.drawer,
          {
            transform: [{ translateX: drawerAnim }],
            backgroundColor: isDark ? "#1a1a1a" : "#ffffff",
          },
        ]}
      >
        <SafeAreaView style={styles.drawerContent}>
          <View style={styles.drawerHeader}>
            <Text style={[styles.drawerTitle, { color: settings.textColor }]}>
              目录
            </Text>
            <TouchableOpacity onPress={() => toggleDrawer(false)}>
              <Ionicons name="close" size={24} color={settings.textColor} />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.chapterList}
            showsVerticalScrollIndicator={false}
          >
            {book.chapters.map((chapter, index) => (
              <TouchableOpacity
                key={chapter.id}
                style={[
                  styles.chapterItem,
                  index === currentChapterIndex && {
                    backgroundColor: isDark
                      ? "rgba(255,255,255,0.1)"
                      : "#f3f4f6",
                  },
                ]}
                onPress={() => goToChapter(index)}
              >
                <Text
                  style={[
                    styles.chapterItemText,
                    { color: settings.textColor },
                    index === currentChapterIndex && styles.chapterItemActive,
                  ]}
                  numberOfLines={1}
                >
                  {chapter.title}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </SafeAreaView>
      </Animated.View>

      {/* Settings Panel */}
      <ReaderSettingsPanel
        visible={showSettings}
        onClose={() => toggleSettings(false)}
        settings={settings}
        onUpdateSettings={updateSettings}
        aiSettings={aiSettings}
        onUpdateAISettings={updateAISettings}
        ttsAvailable={ttsAvailable}
        ttsSettings={ttsSettings}
        onUpdateTTSSettings={ttsUpdateSettings}
        isDark={isDark}
        settingsAnim={settingsAnim}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  // Header
  header: {
    zIndex: 10,
  },
  headerContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.05)",
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
  },
  headerBtn: {
    padding: 12,
  },

  // Content
  content: {
    flex: 1,
  },
  contentContainer: {
    paddingTop: 32,
    paddingBottom: 100,
  },
  chapterTitle: {
    fontSize: 28,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 32,
    lineHeight: 36,
  },
  chapterContent: {
    textAlign: "justify",
  },

  // Navigation Footer
  navFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 48,
    paddingTop: 24,
    borderTopWidth: 1,
  },
  navBtn: {
    flexDirection: "row",
    alignItems: "center",
  },
  navBtnText: {
    fontSize: 14,
  },
  progressText: {
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: 1,
  },

  // Overlay
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.2)",
    zIndex: 20,
  },

  // Drawer
  drawer: {
    position: "absolute",
    top: 0,
    left: 0,
    bottom: 0,
    width: SCREEN_WIDTH * 0.8,
    zIndex: 30,
    shadowColor: "#000",
    shadowOffset: { width: 2, height: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
  },
  drawerContent: {
    flex: 1,
    padding: 20,
  },
  drawerHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  drawerTitle: {
    fontSize: 20,
    fontWeight: "700",
  },
  chapterList: {
    flex: 1,
  },
  chapterItem: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginBottom: 4,
  },
  chapterItemText: {
    fontSize: 14,
  },
  chapterItemActive: {
    fontWeight: "700",
  },

  // Settings Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.1)",
  },
  settingsPanel: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 24,
    maxHeight: "80%",
  },
  settingsHandle: {
    width: 48,
    height: 6,
    backgroundColor: "#e5e7eb",
    borderRadius: 3,
    alignSelf: "center",
    marginBottom: 20,
  },
  settingsTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 24,
  },
  settingSection: {
    marginBottom: 24,
  },
  settingHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  settingLabel: {
    fontSize: 12,
    color: "#9ca3af",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 12,
  },
  settingValue: {
    fontSize: 12,
    fontWeight: "700",
    color: "#6b7280",
  },
  optionRow: {
    flexDirection: "row",
  },
  optionBtn: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    alignItems: "center",
  },
  optionBtnActive: {
    backgroundColor: "#111827",
    borderColor: "#111827",
  },
  optionBtnText: {
    fontSize: 14,
    color: "#6b7280",
  },
  optionBtnTextActive: {
    color: "#ffffff",
  },
  sliderRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  sliderBtn: {
    padding: 8,
  },
  sliderTrack: {
    flex: 1,
    height: 6,
    backgroundColor: "#e5e7eb",
    borderRadius: 3,
    marginHorizontal: 12,
    overflow: "hidden",
  },
  sliderFill: {
    height: "100%",
    backgroundColor: "#111827",
    borderRadius: 3,
  },
  themeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  themeBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: "transparent",
  },
  themeBtnActive: {
    borderColor: "#111827",
  },
  closeSettingsBtn: {
    backgroundColor: "#111827",
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 8,
  },
  closeSettingsBtnText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "700",
  },
});
