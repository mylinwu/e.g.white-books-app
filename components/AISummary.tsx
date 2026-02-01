import { generateSummary, isApiKeyAvailable } from "@/libs/ai";
import { getSummaryCache, saveSummaryCache } from "@/libs/storage";
import { AISettings } from "@/types/reader";
import { Ionicons } from "@expo/vector-icons";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
    ActivityIndicator,
    Animated,
    LayoutAnimation,
    Platform,
    StyleSheet,
    Text,
    TouchableOpacity,
    UIManager,
    View,
} from "react-native";
import Markdown from "react-native-markdown-display";

// 启用 LayoutAnimation on Android
if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export type SummaryStatus = "idle" | "loading" | "streaming" | "done" | "error" | "cached";

interface AISummaryProps {
  visible: boolean;
  content: string;
  chapterId: string; // 新增：章节 ID，用于缓存
  aiSettings: AISettings;
  isDark: boolean;
  textColor: string;
  onClose: () => void;
}

export function AISummary({
  visible,
  content,
  chapterId,
  aiSettings,
  isDark,
  textColor,
  onClose,
}: AISummaryProps) {
  const [status, setStatus] = useState<SummaryStatus>("idle");
  const [summaryText, setSummaryText] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isFromCache, setIsFromCache] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const previousChapterIdRef = useRef<string | null>(null);

  // 动画效果
  useEffect(() => {
    if (visible) {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, fadeAnim]);

  // 章节切换时检查缓存
  useEffect(() => {
    const checkCacheOnChapterChange = async () => {
      if (previousChapterIdRef.current && previousChapterIdRef.current !== chapterId) {
        // 章节切换了，检查新章节是否有缓存
        const cachedSummary = await getSummaryCache(chapterId);
        if (cachedSummary) {
          // 有缓存，加载并显示
          setSummaryText(cachedSummary);
          setStatus("cached");
          setIsFromCache(true);
          setIsCollapsed(true);
        } else {
          // 没有缓存，隐藏模块
          setStatus("idle");
          setSummaryText("");
          setErrorMessage("");
          setIsFromCache(false);
          setIsCollapsed(false);
          onClose(); // 关闭模块
        }
      }
      previousChapterIdRef.current = chapterId;
    };
    
    if (visible) {
      checkCacheOnChapterChange();
    }
  }, [chapterId, visible, onClose]);

  // 加载缓存的摘要
  const loadCachedSummary = useCallback(async () => {
    const cachedSummary = await getSummaryCache(chapterId);
    if (cachedSummary) {
      setSummaryText(cachedSummary);
      setStatus("cached");
      setIsFromCache(true);
      setIsCollapsed(true); // 从缓存加载时默认折叠
      return true;
    }
    return false;
  }, [chapterId]);

  // 生成摘要（用户手动触发）
  const generateSummaryContent = useCallback(async (forceRegenerate = false) => {
    if (!content || content.trim().length === 0) {
      setErrorMessage("没有可用的内容进行摘要");
      setStatus("error");
      return;
    }

    // 检查 API Key
    if (!isApiKeyAvailable(aiSettings.apiKey)) {
      setErrorMessage("请先在设置中配置 DeepSeek API Key");
      setStatus("error");
      return;
    }

    // 如果不是强制重新生成，检查缓存
    if (!forceRegenerate) {
      const hasCached = await loadCachedSummary();
      if (hasCached) return;
    }

    setStatus("loading");
    setSummaryText("");
    setErrorMessage("");
    setIsFromCache(false);
    setIsCollapsed(false);

    try {
      let fullText = "";
      await generateSummary(content, aiSettings, {
        onText: (text) => {
          setStatus("streaming");
          fullText += text;
          setSummaryText((prev) => prev + text);
        },
        onError: (error) => {
          setErrorMessage(error);
          setStatus("error");
        },
        onComplete: async () => {
          setStatus("done");
          // 保存到缓存
          if (fullText) {
            await saveSummaryCache(chapterId, fullText);
          }
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "生成失败";
      setErrorMessage(message);
      setStatus("error");
    }
  }, [content, aiSettings, chapterId, loadCachedSummary]);

  // 组件可见时检查缓存或生成摘要
  useEffect(() => {
    if (visible && status === "idle") {
      // 先检查缓存，如果没有缓存才生成
      loadCachedSummary().then((hasCached) => {
        if (!hasCached) {
          // 没有缓存，生成新摘要
          generateSummaryContent();
        }
      });
    }
  }, [visible, status, loadCachedSummary, generateSummaryContent]);

  // 关闭时不重置状态（保持缓存状态）
  useEffect(() => {
    if (!visible && !isFromCache) {
      // 只有非缓存状态才在关闭时重置
      const timer = setTimeout(() => {
        if (status !== "done" && status !== "cached") {
          setStatus("idle");
          setSummaryText("");
          setErrorMessage("");
        }
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [visible, isFromCache, status]);

  // 切换折叠状态
  const toggleCollapse = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setIsCollapsed(!isCollapsed);
  };

  if (!visible) return null;

  const backgroundColor = isDark
    ? "rgba(40, 40, 45, 0.95)"
    : "rgba(245, 247, 250, 0.98)";
  const borderColor = isDark
    ? "rgba(255, 255, 255, 0.1)"
    : "rgba(0, 0, 0, 0.08)";

  // Markdown 样式
  const markdownStyles = {
    body: {
      color: textColor,
      fontSize: 15,
      lineHeight: 24,
    },
    heading1: {
      color: textColor,
      fontSize: 18,
      fontWeight: "700" as const,
      marginBottom: 8,
      marginTop: 12,
    },
    heading2: {
      color: textColor,
      fontSize: 16,
      fontWeight: "600" as const,
      marginBottom: 6,
      marginTop: 10,
    },
    heading3: {
      color: textColor,
      fontSize: 15,
      fontWeight: "600" as const,
      marginBottom: 4,
      marginTop: 8,
    },
    paragraph: {
      color: textColor,
      fontSize: 15,
      lineHeight: 24,
      marginBottom: 8,
    },
    strong: {
      fontWeight: "700" as const,
    },
    em: {
      fontStyle: "italic" as const,
    },
    bullet_list: {
      marginVertical: 4,
    },
    ordered_list: {
      marginVertical: 4,
    },
    list_item: {
      flexDirection: "row" as const,
      marginVertical: 2,
    },
    bullet_list_icon: {
      color: isDark ? "#a78bfa" : "#7c3aed",
      marginRight: 8,
      fontSize: 14,
    },
    ordered_list_icon: {
      color: isDark ? "#a78bfa" : "#7c3aed",
      marginRight: 8,
      fontSize: 14,
    },
    code_inline: {
      backgroundColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.05)",
      color: isDark ? "#e879f9" : "#9333ea",
      paddingHorizontal: 4,
      paddingVertical: 2,
      borderRadius: 4,
      fontFamily: "monospace",
      fontSize: 13,
    },
    code_block: {
      backgroundColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.04)",
      padding: 12,
      borderRadius: 8,
      marginVertical: 8,
    },
    fence: {
      backgroundColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.04)",
      padding: 12,
      borderRadius: 8,
      marginVertical: 8,
    },
    blockquote: {
      backgroundColor: isDark ? "rgba(167, 139, 250, 0.1)" : "rgba(124, 58, 237, 0.08)",
      borderLeftColor: isDark ? "#a78bfa" : "#7c3aed",
      borderLeftWidth: 3,
      paddingLeft: 12,
      paddingVertical: 8,
      marginVertical: 8,
    },
    link: {
      color: isDark ? "#a78bfa" : "#7c3aed",
      textDecorationLine: "underline" as const,
    },
  };

  return (
    <Animated.View
      style={[
        styles.container,
        {
          opacity: fadeAnim,
          backgroundColor,
          borderColor,
        },
      ]}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Ionicons
            name="sparkles"
            size={16}
            color={isDark ? "#a78bfa" : "#7c3aed"}
          />
          <Text style={[styles.title, { color: textColor }]}>AI 摘要</Text>
          {status === "loading" && (
            <ActivityIndicator
              size="small"
              color={isDark ? "#a78bfa" : "#7c3aed"}
              style={{ marginLeft: 8 }}
            />
          )}
          {status === "streaming" && (
            <View style={styles.streamingIndicator}>
              <Text style={styles.streamingDot}>●</Text>
            </View>
          )}
        </View>
        <View style={styles.headerRight}>
          {(status === "done" || status === "streaming" || status === "cached") && (
            <TouchableOpacity
              onPress={toggleCollapse}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              style={styles.collapseButton}
            >
              <Ionicons
                name={isCollapsed ? "chevron-down" : "chevron-up"}
                size={18}
                color={textColor}
              />
            </TouchableOpacity>
          )}
          {!(status === "done" || status === "streaming" || status === "cached") && (
            <TouchableOpacity
              onPress={onClose}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="close" size={20} color={textColor} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Content */}
      {!isCollapsed && (
        <View style={styles.content}>
          {status === "loading" && (
            <Text style={[styles.loadingText, { color: isDark ? "#9ca3af" : "#6b7280" }]}>
              正在生成摘要...
            </Text>
          )}

          {status === "error" && (
            <View style={styles.errorContainer}>
              <Ionicons name="alert-circle" size={20} color="#ef4444" />
              <Text style={styles.errorText}>{errorMessage}</Text>
              <TouchableOpacity
                style={styles.retryButton}
                onPress={() => {
                  setStatus("idle");
                  generateSummaryContent(true);
                }}
              >
                <Text style={styles.retryButtonText}>重试</Text>
              </TouchableOpacity>
            </View>
          )}

          {(status === "streaming" || status === "done" || status === "cached") && (
            <View>
              <Markdown style={markdownStyles}>
                {summaryText}
              </Markdown>
              {status === "streaming" && (
                <Text style={styles.cursor}>|</Text>
              )}
            </View>
          )}
        </View>
      )}

      {/* Collapsed hint */}
      {isCollapsed && (
        <TouchableOpacity style={styles.collapsedHint} onPress={toggleCollapse}>
          <Text style={[styles.collapsedHintText, { color: isDark ? "#9ca3af" : "#6b7280" }]}>
            点击展开查看摘要内容{isFromCache ? " (缓存)" : ""}
          </Text>
        </TouchableOpacity>
      )}

      {/* Footer */}
      {(status === "done" || status === "cached") && !isCollapsed && (
        <View style={styles.footer}>
          {isFromCache && (
            <Text style={[styles.cacheHint, { color: isDark ? "#9ca3af" : "#6b7280" }]}>
              已从缓存加载
            </Text>
          )}
          <TouchableOpacity
            style={styles.regenerateButton}
            onPress={() => {
              generateSummaryContent(true);
            }}
          >
            <Ionicons
              name="refresh"
              size={14}
              color={isDark ? "#a78bfa" : "#7c3aed"}
            />
            <Text
              style={[
                styles.regenerateText,
                { color: isDark ? "#a78bfa" : "#7c3aed" },
              ]}
            >
              重新生成
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 0,
    marginBottom: 16,
    borderRadius: 12,
    borderWidth: 1,
    overflow: "hidden",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(128, 128, 128, 0.2)",
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  title: {
    fontSize: 14,
    fontWeight: "600",
    marginLeft: 6,
  },
  streamingIndicator: {
    marginLeft: 8,
  },
  streamingDot: {
    color: "#22c55e",
    fontSize: 10,
  },
  collapseButton: {
    padding: 2,
  },
  content: {
    padding: 14,
    minHeight: 60,
  },
  loadingText: {
    fontSize: 14,
    fontStyle: "italic",
  },
  errorContainer: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
  },
  errorText: {
    color: "#ef4444",
    fontSize: 14,
    flex: 1,
  },
  retryButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: "rgba(239, 68, 68, 0.1)",
    borderRadius: 6,
  },
  retryButtonText: {
    color: "#ef4444",
    fontSize: 13,
    fontWeight: "500",
  },
  cursor: {
    color: "#7c3aed",
    fontWeight: "bold",
    fontSize: 15,
  },
  collapsedHint: {
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  collapsedHintText: {
    fontSize: 13,
    fontStyle: "italic",
  },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingBottom: 10,
  },
  cacheHint: {
    fontSize: 12,
    fontStyle: "italic",
  },
  regenerateButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: "rgba(124, 58, 237, 0.1)",
  },
  regenerateText: {
    fontSize: 13,
    fontWeight: "500",
  },
});
