import { AI_PROVIDER_LABELS, DEFAULT_AI_SETTINGS } from "@/constants/settings";
import { TTSSettings } from "@/libs/tts";
import { AIProfile, AIProvider, AISettings, ReaderSettings } from "@/types/reader";
import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
    Animated,
    Modal,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from "react-native";



// 主题预设
const THEME_PRESETS = [
  { bg: "#ffffff", text: "#1a1a1a", name: "纯白" },
  { bg: "#f4f1ea", text: "#3c3c3c", name: "羊皮纸" },
  { bg: "#e8f3e8", text: "#2c3e2c", name: "护眼绿" },
  { bg: "#2a2a2a", text: "#d1d1d1", name: "深灰" },
  { bg: "#0f1115", text: "#8e95a0", name: "极夜" },
];

interface ReaderSettingsPanelProps {
  visible: boolean;
  onClose: () => void;
  settings: ReaderSettings;
  onUpdateSettings: (updates: Partial<ReaderSettings>) => void;
  aiSettings: AISettings;
  onUpdateAISettings: (updates: Partial<AISettings>) => void;
  ttsAvailable: boolean;
  ttsSettings: TTSSettings;
  onUpdateTTSSettings: (updates: Partial<TTSSettings>) => void;
  isDark: boolean;
  settingsAnim: Animated.Value;
}

export function ReaderSettingsPanel({
  visible,
  onClose,
  settings,
  onUpdateSettings,
  aiSettings,
  onUpdateAISettings,
  ttsAvailable,
  ttsSettings,
  onUpdateTTSSettings,
  isDark,
  settingsAnim,
}: ReaderSettingsPanelProps) {
  const [showApiKey, setShowApiKey] = useState(false);

  const { provider, profiles } = aiSettings;
  const profile = profiles[provider];
  const updateProfile = (changes: Partial<AIProfile>) => {
    onUpdateAISettings({
      profiles: { ...profiles, [provider]: { ...profile, ...changes } },
    });
  };
  const inputStyle = {
    color: settings.textColor,
    borderColor: isDark ? "rgba(255,255,255,0.2)" : "#e5e7eb",
  };

  // 切换夜间模式
  const toggleNightMode = () => {
    const newSettings: Partial<ReaderSettings> = {
      isNightMode: !settings.isNightMode,
      backgroundColor: !settings.isNightMode ? "#0f1115" : "#ffffff",
      textColor: !settings.isNightMode ? "#8e95a0" : "#1a1a1a",
    };
    onUpdateSettings(newSettings);
  };

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <TouchableOpacity
        style={styles.modalOverlay}
        activeOpacity={1}
        onPress={onClose}
      />
      <Animated.View
        style={[
          styles.settingsPanel,
          {
            transform: [{ translateY: settingsAnim }],
            backgroundColor: isDark
              ? "rgba(30,30,30,0.95)"
              : "rgba(255,255,255,0.95)",
          },
        ]}
      >
        <View style={styles.settingsHandle} />

        <ScrollView showsVerticalScrollIndicator={false} style={{ marginBottom: 16 }}>
          {/* 排版设置 */}
          <Text style={[styles.settingsTitle, { color: settings.textColor }]}>
            排版设置
          </Text>

          {/* Font Size */}
          <View style={styles.settingSection}>
            <View style={styles.settingHeader}>
              <Text style={styles.settingLabel}>字号</Text>
              <Text style={styles.settingValue}>{settings.fontSize}px</Text>
            </View>
            <View style={styles.sliderRow}>
              <TouchableOpacity
                style={styles.sliderBtn}
                onPress={() =>
                  onUpdateSettings({
                    fontSize: Math.max(12, settings.fontSize - 2),
                  })
                }
              >
                <Ionicons name="remove" size={20} color="#6b7280" />
              </TouchableOpacity>
              <View style={styles.sliderTrack}>
                <View
                  style={[
                    styles.sliderFill,
                    { width: `${((settings.fontSize - 12) / 20) * 100}%` },
                  ]}
                />
              </View>
              <TouchableOpacity
                style={styles.sliderBtn}
                onPress={() =>
                  onUpdateSettings({
                    fontSize: Math.min(32, settings.fontSize + 2),
                  })
                }
              >
                <Ionicons name="add" size={20} color="#6b7280" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Theme Colors */}
          <View style={styles.settingSection}>
            <Text style={styles.settingLabel}>配色主题</Text>
            <View style={styles.themeRow}>
              {THEME_PRESETS.map((theme) => (
                <TouchableOpacity
                  key={theme.bg}
                  style={[
                    styles.themeBtn,
                    { backgroundColor: theme.bg },
                    settings.backgroundColor === theme.bg && styles.themeBtnActive,
                  ]}
                  onPress={() =>
                    onUpdateSettings({
                      backgroundColor: theme.bg,
                      textColor: theme.text,
                      isNightMode: theme.bg === "#0f1115" || theme.bg === "#2a2a2a",
                    })
                  }
                />
              ))}
            </View>
          </View>

          {/* Line Height */}
          <View style={styles.settingSection}>
            <Text style={styles.settingLabel}>行高</Text>
            <View style={styles.optionRow}>
              {[
                { value: 1.4, label: "紧凑" },
                { value: 1.8, label: "标准" },
                { value: 2.2, label: "宽松" },
              ].map((lh) => (
                <TouchableOpacity
                  key={lh.value}
                  style={[
                    styles.optionBtn,
                    settings.lineHeight === lh.value && styles.optionBtnActive,
                  ]}
                  onPress={() => onUpdateSettings({ lineHeight: lh.value })}
                >
                  <Text
                    style={[
                      styles.optionBtnText,
                      settings.lineHeight === lh.value && styles.optionBtnTextActive,
                    ]}
                  >
                    {lh.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Night Mode Toggle */}
          <View style={styles.settingSection}>
            <View style={styles.switchRow}>
              <View style={styles.switchLabel}>
                <Ionicons
                  name={settings.isNightMode ? "moon" : "sunny"}
                  size={18}
                  color={settings.textColor}
                />
                <Text style={[styles.switchLabelText, { color: settings.textColor }]}>
                  夜间模式
                </Text>
              </View>
              <Switch
                value={settings.isNightMode}
                onValueChange={toggleNightMode}
                trackColor={{ false: "#e5e7eb", true: "#4f46e5" }}
                thumbColor="#ffffff"
              />
            </View>
          </View>

          {/* TTS Settings */}
          {ttsAvailable && (
            <View style={[styles.settingSection, { marginTop: 32 }]}>
              <Text style={[styles.settingsTitle, { color: settings.textColor }]}>
                语音朗读
              </Text>

              <Text
                style={[styles.settingLabel, { fontSize: 12, marginTop: 4, color: "#888" }]}
              >
                语速
              </Text>
              <View style={styles.optionRow}>
                {[0.75, 1.0, 1.25, 1.5, 2.0].map((rate) => (
                  <TouchableOpacity
                    key={rate}
                    style={[
                      styles.optionBtn,
                      ttsSettings.rate === rate && styles.optionBtnActive,
                    ]}
                    onPress={() => onUpdateTTSSettings({ rate })}
                  >
                    <Text
                      style={[
                        styles.optionBtnText,
                        ttsSettings.rate === rate && styles.optionBtnTextActive,
                      ]}
                    >
                      {rate}x
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {/* AI Settings */}
          <View style={[styles.settingSection, { marginTop: 32 }]}>
            <Text style={[styles.settingsTitle, { color: settings.textColor }]}>
              AI 设置
            </Text>

            <View style={styles.inputSection}>
              <Text style={styles.settingLabel}>服务商</Text>
              <View style={styles.optionRow}>
                {(Object.keys(AI_PROVIDER_LABELS) as AIProvider[]).map((id) => (
                  <TouchableOpacity
                    key={id}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: provider === id }}
                    style={[styles.optionBtn, styles.providerBtn, provider === id && styles.optionBtnActive]}
                    onPress={() => {
                      setShowApiKey(false);
                      onUpdateAISettings({ provider: id });
                    }}
                  >
                    <Text style={[styles.optionBtnText, provider === id && styles.optionBtnTextActive]}>
                      {AI_PROVIDER_LABELS[id]}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {provider === "compatible" && (
              <View style={styles.inputSection}>
                <Text style={styles.settingLabel}>API 地址 (Base URL)</Text>
                <TextInput
                  style={[styles.textInput, inputStyle]}
                  value={aiSettings.compatibleBaseUrl}
                  onChangeText={(compatibleBaseUrl) => onUpdateAISettings({
                    compatibleBaseUrl,
                    profiles: {
                      ...profiles,
                      compatible: { ...profiles.compatible, apiKey: "" },
                    },
                  })}
                  placeholder={DEFAULT_AI_SETTINGS.compatibleBaseUrl}
                  placeholderTextColor="#9ca3af"
                  keyboardType="url"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <Text style={styles.inputHint}>填写至版本路径（如 /v1）。修改地址会清空此服务的密钥。</Text>
              </View>
            )}

            <View style={styles.inputSection}>
              <Text style={styles.settingLabel}>模型 ID</Text>
              <TextInput
                style={[styles.textInput, inputStyle]}
                value={profile.model}
                onChangeText={(model) => updateProfile({ model })}
                placeholder={DEFAULT_AI_SETTINGS.profiles[provider].model}
                placeholderTextColor="#9ca3af"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            {/* API Key */}
            <View style={styles.inputSection}>
              <Text style={styles.settingLabel}>{AI_PROVIDER_LABELS[provider]} API Key</Text>
              <View style={styles.apiKeyRow}>
                <TextInput
                  key={provider}
                  style={[styles.textInput, styles.apiKeyInput, inputStyle]}
                  value={profile.apiKey}
                  onChangeText={(apiKey) => updateProfile({ apiKey })}
                  placeholder={provider === "compatible" ? "免认证服务可留空" : "输入 API Key"}
                  placeholderTextColor="#9ca3af"
                  secureTextEntry={!showApiKey}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <TouchableOpacity
                  style={styles.eyeButton}
                  onPress={() => setShowApiKey(!showApiKey)}
                >
                  <Ionicons
                    name={showApiKey ? "eye-off" : "eye"}
                    size={20}
                    color="#9ca3af"
                  />
                </TouchableOpacity>
              </View>
              {provider === "deepseek" && (
                <Text style={styles.inputHint}>如已配置内置 DeepSeek Key，将优先使用。</Text>
              )}
            </View>

            {/* Prompt */}
            <View style={styles.inputSection}>
              <Text style={styles.settingLabel}>摘要提示词</Text>
              <TextInput
                style={[
                  styles.textInput,
                  styles.multilineInput,
                  {
                    color: settings.textColor,
                    borderColor: isDark ? "rgba(255,255,255,0.2)" : "#e5e7eb",
                  },
                ]}
                value={aiSettings.prompt}
                onChangeText={(text) => onUpdateAISettings({ prompt: text })}
                placeholder="输入摘要生成提示词"
                placeholderTextColor="#9ca3af"
                multiline
                numberOfLines={3}
              />
            </View>

            {/* Streaming Toggle */}
            <View style={styles.switchRow}>
              <View style={styles.switchLabel}>
                <Ionicons name="flash" size={18} color={settings.textColor} />
                <Text style={[styles.switchLabelText, { color: settings.textColor }]}>
                  流式输出
                </Text>
              </View>
              <Switch
                value={aiSettings.streaming}
                onValueChange={(value) => onUpdateAISettings({ streaming: value })}
                trackColor={{ false: "#e5e7eb", true: "#4f46e5" }}
                thumbColor="#ffffff"
              />
            </View>
            <Text style={styles.inputHint}>
              开启后摘要将逐字显示，体验更流畅
            </Text>
          </View>
        </ScrollView>

        {/* Close Button */}
        <TouchableOpacity style={styles.closeSettingsBtn} onPress={onClose}>
          <Text style={styles.closeSettingsBtnText}>完成</Text>
        </TouchableOpacity>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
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
    maxHeight: "85%",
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
  providerBtn: {
    paddingHorizontal: 2,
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
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
  },
  switchLabel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  switchLabelText: {
    fontSize: 15,
    fontWeight: "500",
  },
  inputSection: {
    marginBottom: 16,
  },
  textInput: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    fontFamily: "monospace",
  },
  apiKeyInput: {
    flex: 1,
    paddingRight: 44,
  },
  multilineInput: {
    minHeight: 80,
    textAlignVertical: "top",
  },
  apiKeyRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  eyeButton: {
    position: "absolute",
    right: 12,
    padding: 4,
  },
  inputHint: {
    fontSize: 11,
    color: "#9ca3af",
    marginTop: 6,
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
