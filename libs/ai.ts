/**
 * AI 服务层
 * - 使用 @ai-sdk/deepseek 和 AI SDK 处理 AI 请求
 * - 支持流式输出（通过打字机效果模拟）
 */

import { DEFAULT_AI_SETTINGS } from "@/constants/settings";
import { AISettings } from "@/types/reader";
import { createDeepSeek } from "@ai-sdk/deepseek";
import { generateText, type LanguageModel } from "ai";

// ============================================
// 常量定义
// ============================================

/** 默认模型 */
const DEFAULT_MODEL = "deepseek-chat";

/** 获取 API Key：优先使用环境变量，其次使用用户设置 */
function getApiKey(userApiKey?: string): string {
  // 优先使用环境变量中的内置 API Key
  const builtInKey = process.env.EXPO_PUBLIC_DEEPSEEK_API_KEY;
  if (builtInKey) {
    return builtInKey;
  }
  // 其次使用用户设置的 API Key
  if (userApiKey) {
    return userApiKey;
  }
  throw new Error("未配置 API Key，请在设置中输入 DeepSeek API Key");
}

/** 创建 DeepSeek 模型实例 */
function createModel(apiKey: string): LanguageModel {
  const deepseek = createDeepSeek({
    apiKey,
  });
  return deepseek(DEFAULT_MODEL);
}

// ============================================
// 流式回调接口
// ============================================

export interface StreamCallbacks {
  onText: (text: string) => void;
  onError?: (error: string) => void;
  onComplete?: () => void;
}

// ============================================
// 摘要生成
// ============================================

/**
 * 生成内容摘要
 * @param content - 要生成摘要的内容
 * @param aiSettings - AI 设置（包含 apiKey, prompt, streaming）
 * @param callbacks - 流式输出回调（仅在 streaming=true 时使用）
 */
export async function generateSummary(
  content: string,
  aiSettings: AISettings = DEFAULT_AI_SETTINGS,
  callbacks?: StreamCallbacks
): Promise<string> {
  try {
    const apiKey = getApiKey(aiSettings.apiKey);
    const model = createModel(apiKey);

    const prompt = `${aiSettings.prompt}\n\n${content}`;

    console.log("[generateSummary] 发送请求:", {
      model: DEFAULT_MODEL,
      streaming: aiSettings.streaming,
      contentLength: content.length,
    });

    // 使用 generateText 获取全量文本
    const result = await generateText({
      model,
      prompt,
      temperature: 0.7,
    });

    const fullText = result.text;

    // 如果启用流式输出，模拟打字机效果
    if (aiSettings.streaming && callbacks) {
      const chars = fullText.split("");

      for (let i = 0; i < chars.length; i++) {
        callbacks.onText(chars[i]);

        // 控制输出速度，每 3 个字符微小停顿
        if (i % 3 === 0) {
          await new Promise((resolve) => setTimeout(resolve, 15));
        }
      }

      callbacks.onComplete?.();
    } else if (callbacks) {
      // 非流式模式，直接输出全部内容
      callbacks.onText(fullText);
      callbacks.onComplete?.();
    }

    return fullText;
  } catch (error) {
    const message = error instanceof Error ? error.message : "生成摘要失败";
    console.error("[generateSummary] Error:", message);

    if (callbacks?.onError) {
      callbacks.onError(message);
    }

    throw new Error(`生成摘要失败: ${message}`);
  }
}

/**
 * 检查 API Key 是否可用
 */
export function isApiKeyAvailable(userApiKey?: string): boolean {
  const builtInKey = process.env.EXPO_PUBLIC_DEEPSEEK_API_KEY;
  return !!(builtInKey || userApiKey);
}
