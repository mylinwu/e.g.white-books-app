import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface ReaderFooterProps {
  currentChapterIndex: number;
  totalChapters: number;
  textColor: string;
  isDark: boolean;
  onPrev: () => void;
  onNext: () => void;
}

export function ReaderFooter({
  currentChapterIndex,
  totalChapters,
  textColor,
  isDark,
  onPrev,
  onNext,
}: ReaderFooterProps) {
  return (
    <View
      style={[
        styles.navFooter,
        { borderTopColor: isDark ? "rgba(255,255,255,0.1)" : "#f3f4f6" },
      ]}
    >
      <TouchableOpacity
        style={styles.navBtn}
        onPress={onPrev}
        disabled={currentChapterIndex === 0}
      >
        <Ionicons
          name="chevron-back"
          size={16}
          color={currentChapterIndex === 0 ? "#9ca3af" : textColor}
        />
        <Text
          style={[
            styles.navBtnText,
            {
              color:
                currentChapterIndex === 0 ? "#9ca3af" : textColor,
            },
          ]}
        >
          上一章
        </Text>
      </TouchableOpacity>

      <Text style={[styles.progressText, { color: "#9ca3af" }]}>
        {currentChapterIndex + 1} / {totalChapters}
      </Text>

      <TouchableOpacity
        style={styles.navBtn}
        onPress={onNext}
        disabled={currentChapterIndex === totalChapters - 1}
      >
        <Text
          style={[
            styles.navBtnText,
            {
              color:
                currentChapterIndex === totalChapters - 1
                  ? "#9ca3af"
                  : textColor,
            },
          ]}
        >
          下一章
        </Text>
        <Ionicons
          name="chevron-forward"
          size={16}
          color={
            currentChapterIndex === totalChapters - 1
              ? "#9ca3af"
              : textColor
          }
        />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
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
});
