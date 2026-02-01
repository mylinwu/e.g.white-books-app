import { Book } from '@/libs/content';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
    Animated,
    Dimensions,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface ChapterDrawerProps {
  visible: boolean;
  book: Book;
  currentChapterIndex: number;
  drawerAnim: Animated.Value;
  onClose: () => void;
  onSelectChapter: (index: number) => void;
  textColor: string;
  isDark: boolean;
}

export function ChapterDrawer({
  visible,
  book,
  currentChapterIndex,
  drawerAnim,
  onClose,
  onSelectChapter,
  textColor,
  isDark,
}: ChapterDrawerProps) {
  if (!visible && (drawerAnim as any)._value <= -SCREEN_WIDTH * 0.8) return null;

  return (
    <>
      {visible && (
        <TouchableOpacity
          style={styles.overlay}
          activeOpacity={1}
          onPress={onClose}
        />
      )}
      <Animated.View
        style={[
          styles.drawer,
          {
            transform: [{ translateX: drawerAnim }],
            backgroundColor: isDark ? "#1a1a1a" : "#ffffff",
          },
        ]}
      >
        <SafeAreaView style={styles.drawerContent} edges={['top', 'bottom']}>
          <View style={styles.drawerHeader}>
            <Text style={[styles.drawerTitle, { color: textColor }]}>
              目录
            </Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={textColor} />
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
                onPress={() => onSelectChapter(index)}
              >
                <Text
                  style={[
                    styles.chapterItemText,
                    { color: textColor },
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
    </>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.2)",
    zIndex: 20,
  },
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
});
