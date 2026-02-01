import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { TTSButton } from './TTSButton';

interface ReaderHeaderProps {
  settings: any;
  insets: any;
  tts: any;
  showAISummary: boolean;
  setShowAISummary: (show: boolean) => void;
  toggleDrawer: (show: boolean) => void;
  toggleSettings: (show: boolean) => void;
  isDark: boolean;
}

export function ReaderHeader({
  settings,
  insets,
  tts,
  showAISummary,
  setShowAISummary,
  toggleDrawer,
  toggleSettings,
  isDark,
}: ReaderHeaderProps) {
  const handleTTSPress = async () => {
    if (tts.playbackState === "playing" || tts.playbackState === "paused") {
      await tts.togglePlayPause();
    } else {
      // Logic for speaking content would be here or passed in
      // For now, assume tts.speak is handled in the parent or hook
    }
  };

  return (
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
          {!tts.isCheckingAvailability && tts.isAvailable && (
            <TTSButton
              playbackState={tts.playbackState}
              isAvailable={tts.isAvailable}
              color={settings.textColor}
              onPress={tts.onSpeakChapter} // We'll need to pass this handler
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
  );
}

const styles = StyleSheet.create({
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
});
