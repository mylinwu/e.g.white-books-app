/**
 * TTS 控制按钮组件
 * 显示在阅读器设置按钮旁边
 */

import { TTSPlaybackState } from '@/libs/tts';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
    ActivityIndicator,
    StyleSheet,
    TouchableOpacity,
    View,
} from 'react-native';

interface TTSButtonProps {
  /** 播放状态 */
  playbackState: TTSPlaybackState;
  /** 是否可用 */
  isAvailable: boolean;
  /** 图标颜色 */
  color: string;
  /** 按钮大小 */
  size?: number;
  /** 点击回调 */
  onPress: () => void;
  /** 长按回调（打开设置） */
  onLongPress?: () => void;
}

export function TTSButton({
  playbackState,
  isAvailable,
  color,
  size = 24,
  onPress,
  onLongPress,
}: TTSButtonProps) {
  // 如果不可用，不渲染
  if (!isAvailable) {
    return null;
  }
  
  const getIcon = (): keyof typeof Ionicons.glyphMap => {
    switch (playbackState) {
      case 'playing':
        return 'pause-circle';
      case 'paused':
        return 'play-circle';
      case 'loading':
        return 'ellipsis-horizontal-circle';
      default:
        return 'volume-high';
    }
  };
  
  return (
    <TouchableOpacity
      style={styles.button}
      onPress={onPress}
      onLongPress={onLongPress}
      activeOpacity={0.7}
    >
      {playbackState === 'loading' ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color={color} />
        </View>
      ) : (
        <Ionicons name={getIcon()} size={size} color={color} />
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    padding: 12,
  },
  loadingContainer: {
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
