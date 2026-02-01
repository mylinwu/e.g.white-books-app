import { useLocalSearchParams } from "expo-router";
import React from "react";
import {
    ActivityIndicator,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from "react-native";
import {
    SafeAreaView,
    useSafeAreaInsets,
} from "react-native-safe-area-context";

import { AISummary } from "@/components/AISummary";
import { ChapterDrawer } from "@/components/ChapterDrawer";
import { ReaderFooter } from "@/components/ReaderFooter";
import { ReaderHeader } from "@/components/ReaderHeader";
import { ReaderSettingsPanel } from "@/components/ReaderSettingsPanel";
import { TTSHighlightText } from "@/components/TTSHighlightText";
import { useReaderLogic } from "@/hooks/useReaderLogic";

export default function ReaderScreen() {
  const { bookId } = useLocalSearchParams<{ bookId: string }>();
  const insets = useSafeAreaInsets();
  
  const {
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
    setShowAISummary,
    goToChapter,
    prevChapter,
    nextChapter,
    updateSettings,
    updateAISettings,
    toggleDrawer,
    toggleSettings,
    onSpeakChapter,
  } = useReaderLogic(bookId);

  const getFontFamily = () => {
    switch (settings.fontFamily) {
      case "kaiti":
        return { fontFamily: "System" }; 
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
    <View style={[styles.container, { backgroundColor: settings.backgroundColor }]}>
      <ReaderHeader
        settings={settings}
        insets={insets}
        tts={{ ...tts, onSpeakChapter }}
        showAISummary={showAISummary}
        setShowAISummary={setShowAISummary}
        toggleDrawer={toggleDrawer}
        toggleSettings={toggleSettings}
        isDark={isDark}
      />

      <ScrollView
        ref={scrollViewRef}
        style={styles.content}
        contentContainerStyle={[
          styles.contentContainer,
          {
            paddingHorizontal:
              settings.margin === "4rem" ? 48 : settings.margin === "1rem" ? 16 : 24,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.chapterTitle, { color: settings.textColor }]}>
          {currentChapter.title}
        </Text>

        <AISummary
          visible={showAISummary}
          content={chapterContent}
          chapterId={currentChapter.id}
          aiSettings={aiSettings}
          isDark={isDark}
          textColor={settings.textColor}
          onClose={() => setShowAISummary(false)}
        />

        {paragraphs.map((paragraph, index) => (
          <TouchableOpacity
            key={index}
            activeOpacity={0.7}
            disabled={
              !(
                tts.playbackState === "playing" ||
                tts.playbackState === "paused" ||
                tts.playbackState === "loading"
              )
            }
            onPress={() => tts.jumpToSegment(index)}
            style={{
              marginBottom: 16,
              backgroundColor:
                tts.currentSegmentIndex === index
                  ? isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.03)"
                  : "transparent",
              borderRadius: 8,
              padding: 4,
            }}
          >
            <TTSHighlightText
              text={paragraph}
              highlightIndex={
                tts.currentSegmentIndex === index ? tts.highlightIndex : -1
              }
              enabled={
                tts.settings.highlightEnabled &&
                (tts.playbackState === "playing" ||
                  tts.playbackState === "paused" ||
                  tts.playbackState === "loading")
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

        <ReaderFooter
          currentChapterIndex={currentChapterIndex}
          totalChapters={book.chapters.length}
          textColor={settings.textColor}
          isDark={isDark}
          onPrev={prevChapter}
          onNext={nextChapter}
        />
      </ScrollView>

      <ChapterDrawer
        visible={showDrawer}
        book={book}
        currentChapterIndex={currentChapterIndex}
        drawerAnim={drawerAnim}
        onClose={() => toggleDrawer(false)}
        onSelectChapter={goToChapter}
        textColor={settings.textColor}
        isDark={isDark}
      />

      <ReaderSettingsPanel
        visible={showSettings}
        onClose={() => toggleSettings(false)}
        settings={settings}
        onUpdateSettings={updateSettings}
        aiSettings={aiSettings}
        onUpdateAISettings={updateAISettings}
        ttsAvailable={tts.isAvailable}
        ttsSettings={tts.settings}
        onUpdateTTSSettings={tts.updateSettings}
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
});
