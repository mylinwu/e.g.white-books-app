/**
 * TTS 设置面板组件
 * 允许用户配置 TTS 相关设置
 */

import { TTSSettings, TTSVoice } from '@/libs/tts';
import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
    Modal,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

interface TTSSettingsPanelProps {
  /** 是否显示 */
  visible: boolean;
  /** 当前设置 */
  settings: TTSSettings;
  /** 可用语音列表 */
  voices: TTSVoice[];
  /** 是否深色模式 */
  isDark: boolean;
  /** 文字颜色 */
  textColor: string;
  /** 背景颜色 */
  backgroundColor: string;
  /** 关闭回调 */
  onClose: () => void;
  /** 设置变更回调 */
  onSettingsChange: (updates: Partial<TTSSettings>) => void;
}

// 预设语速选项
const RATE_OPTIONS = [
  { value: 0.5, label: '0.5x' },
  { value: 0.75, label: '0.75x' },
  { value: 1.0, label: '1x' },
  { value: 1.25, label: '1.25x' },
  { value: 1.5, label: '1.5x' },
  { value: 2.0, label: '2x' },
];

// 语言选项
const LANGUAGE_OPTIONS = [
  { value: 'zh-CN', label: '中文（简体）' },
  { value: 'zh-TW', label: '中文（繁体）' },
  { value: 'en-US', label: 'English (US)' },
  { value: 'en-GB', label: 'English (UK)' },
];

export function TTSSettingsPanel({
  visible,
  settings,
  voices,
  isDark,
  textColor,
  backgroundColor,
  onClose,
  onSettingsChange,
}: TTSSettingsPanelProps) {
  // 筛选当前语言的语音
  const [filteredVoices, setFilteredVoices] = useState<TTSVoice[]>([]);
  
  useEffect(() => {
    const langPrefix = settings.language.split('-')[0].toLowerCase();
    const filtered = voices.filter((voice) => {
      const voiceLangPrefix = voice.language.split('-')[0].toLowerCase();
      return voiceLangPrefix === langPrefix;
    });
    setFilteredVoices(filtered);
  }, [voices, settings.language]);
  
  const panelBgColor = isDark ? 'rgba(30,30,30,0.98)' : 'rgba(255,255,255,0.98)';
  const borderColor = isDark ? 'rgba(255,255,255,0.1)' : '#e5e7eb';
  const secondaryTextColor = isDark ? '#9ca3af' : '#6b7280';
  
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <TouchableOpacity style={styles.overlayTouch} onPress={onClose} />
        
        <View style={[styles.panel, { backgroundColor: panelBgColor }]}>
          <View style={styles.handle} />
          
          {/* Header */}
          <View style={styles.header}>
            <Text style={[styles.title, { color: textColor }]}>语音朗读设置</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={textColor} />
            </TouchableOpacity>
          </View>
          
          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* 启用开关 */}
            <View style={[styles.settingRow, { borderBottomColor: borderColor }]}>
              <View style={styles.settingInfo}>
                <Text style={[styles.settingLabel, { color: textColor }]}>启用语音朗读</Text>
                <Text style={[styles.settingDesc, { color: secondaryTextColor }]}>
                  开启后可在阅读时使用语音朗读功能
                </Text>
              </View>
              <Switch
                value={settings.enabled}
                onValueChange={(value) => onSettingsChange({ enabled: value })}
                trackColor={{ false: '#767577', true: '#81b0ff' }}
                thumbColor={settings.enabled ? '#007AFF' : '#f4f3f4'}
              />
            </View>
            
            {/* 文字高亮开关 */}
            <View style={[styles.settingRow, { borderBottomColor: borderColor }]}>
              <View style={styles.settingInfo}>
                <Text style={[styles.settingLabel, { color: textColor }]}>文字高亮</Text>
                <Text style={[styles.settingDesc, { color: secondaryTextColor }]}>
                  朗读时高亮显示当前阅读位置
                </Text>
              </View>
              <Switch
                value={settings.highlightEnabled}
                onValueChange={(value) => onSettingsChange({ highlightEnabled: value })}
                trackColor={{ false: '#767577', true: '#81b0ff' }}
                thumbColor={settings.highlightEnabled ? '#007AFF' : '#f4f3f4'}
              />
            </View>
            
            {/* 语速 */}
            <View style={styles.settingSection}>
              <Text style={[styles.sectionTitle, { color: secondaryTextColor }]}>语速</Text>
              <View style={styles.optionsRow}>
                {RATE_OPTIONS.map((option) => (
                  <TouchableOpacity
                    key={option.value}
                    style={[
                      styles.optionBtn,
                      { borderColor },
                      settings.rate === option.value && styles.optionBtnActive,
                    ]}
                    onPress={() => onSettingsChange({ rate: option.value })}
                  >
                    <Text
                      style={[
                        styles.optionBtnText,
                        { color: secondaryTextColor },
                        settings.rate === option.value && styles.optionBtnTextActive,
                      ]}
                    >
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
            
            {/* 音调 */}
            <View style={styles.settingSection}>
              <Text style={[styles.sectionTitle, { color: secondaryTextColor }]}>音调</Text>
              <View style={styles.sliderContainer}>
                <TouchableOpacity
                  style={styles.sliderBtn}
                  onPress={() => onSettingsChange({ pitch: Math.max(0.5, settings.pitch - 0.1) })}
                >
                  <Ionicons name="remove" size={20} color={secondaryTextColor} />
                </TouchableOpacity>
                <View style={[styles.sliderTrack, { backgroundColor: borderColor }]}>
                  <View
                    style={[
                      styles.sliderFill,
                      { width: `${((settings.pitch - 0.5) / 1.5) * 100}%` },
                    ]}
                  />
                </View>
                <TouchableOpacity
                  style={styles.sliderBtn}
                  onPress={() => onSettingsChange({ pitch: Math.min(2.0, settings.pitch + 0.1) })}
                >
                  <Ionicons name="add" size={20} color={secondaryTextColor} />
                </TouchableOpacity>
                <Text style={[styles.sliderValue, { color: textColor }]}>
                  {settings.pitch.toFixed(1)}
                </Text>
              </View>
            </View>
            
            {/* 语言 */}
            <View style={styles.settingSection}>
              <Text style={[styles.sectionTitle, { color: secondaryTextColor }]}>语言</Text>
              <View style={styles.languageOptions}>
                {LANGUAGE_OPTIONS.map((option) => (
                  <TouchableOpacity
                    key={option.value}
                    style={[
                      styles.languageBtn,
                      { borderColor },
                      settings.language === option.value && styles.languageBtnActive,
                    ]}
                    onPress={() => onSettingsChange({ language: option.value, voiceIdentifier: undefined })}
                  >
                    <Text
                      style={[
                        styles.languageBtnText,
                        { color: secondaryTextColor },
                        settings.language === option.value && styles.languageBtnTextActive,
                      ]}
                    >
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
            
            {/* 语音选择 */}
            {filteredVoices.length > 0 && (
              <View style={styles.settingSection}>
                <Text style={[styles.sectionTitle, { color: secondaryTextColor }]}>
                  语音 ({filteredVoices.length} 可用)
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.voicesScroll}
                >
                  <TouchableOpacity
                    style={[
                      styles.voiceBtn,
                      { borderColor },
                      !settings.voiceIdentifier && styles.voiceBtnActive,
                    ]}
                    onPress={() => onSettingsChange({ voiceIdentifier: undefined })}
                  >
                    <Text
                      style={[
                        styles.voiceBtnText,
                        { color: secondaryTextColor },
                        !settings.voiceIdentifier && styles.voiceBtnTextActive,
                      ]}
                    >
                      系统默认
                    </Text>
                  </TouchableOpacity>
                  {filteredVoices.map((voice) => (
                    <TouchableOpacity
                      key={voice.identifier}
                      style={[
                        styles.voiceBtn,
                        { borderColor },
                        settings.voiceIdentifier === voice.identifier && styles.voiceBtnActive,
                      ]}
                      onPress={() => onSettingsChange({ voiceIdentifier: voice.identifier })}
                    >
                      <Text
                        style={[
                          styles.voiceBtnText,
                          { color: secondaryTextColor },
                          settings.voiceIdentifier === voice.identifier && styles.voiceBtnTextActive,
                        ]}
                        numberOfLines={1}
                      >
                        {voice.name}
                      </Text>
                      {voice.quality === 'enhanced' && (
                        <View style={styles.enhancedBadge}>
                          <Text style={styles.enhancedBadgeText}>HD</Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}
            
            {/* 底部留白 */}
            <View style={{ height: 40 }} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  overlayTouch: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  panel: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '80%',
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: '#d1d5db',
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
  },
  content: {
    paddingHorizontal: 20,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  settingInfo: {
    flex: 1,
    marginRight: 16,
  },
  settingLabel: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 4,
  },
  settingDesc: {
    fontSize: 13,
  },
  settingSection: {
    paddingVertical: 16,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 12,
  },
  optionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  optionBtn: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
  },
  optionBtnActive: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  optionBtnText: {
    fontSize: 14,
  },
  optionBtnTextActive: {
    color: '#ffffff',
  },
  sliderContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sliderBtn: {
    padding: 8,
  },
  sliderTrack: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    marginHorizontal: 8,
    overflow: 'hidden',
  },
  sliderFill: {
    height: '100%',
    backgroundColor: '#007AFF',
    borderRadius: 2,
  },
  sliderValue: {
    fontSize: 14,
    fontWeight: '600',
    width: 40,
    textAlign: 'right',
  },
  languageOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  languageBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
  },
  languageBtnActive: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  languageBtnText: {
    fontSize: 14,
  },
  languageBtnTextActive: {
    color: '#ffffff',
  },
  voicesScroll: {
    marginTop: 4,
  },
  voiceBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    marginRight: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  voiceBtnActive: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  voiceBtnText: {
    fontSize: 14,
    maxWidth: 120,
  },
  voiceBtnTextActive: {
    color: '#ffffff',
  },
  enhancedBadge: {
    backgroundColor: '#10b981',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginLeft: 6,
  },
  enhancedBadgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '700',
  },
});
