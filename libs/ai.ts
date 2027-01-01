import { AI_PROVIDER_LABELS, DEFAULT_AI_SETTINGS } from "@/constants/settings";
import { AISettings } from "@/types/reader";
import { createDeepSeek } from "@ai-sdk/deepseek";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { generateText, type LanguageModel } from "ai";

function compatibleBaseUrl(input: string, apiKey: string): string {
  const base = input.trim().replace(/\/+$/, "").replace(/\/chat\/completions$/, "");
  try {
    const url = new URL(base);
    if ((url.protocol === "https:" || (!apiKey && url.protocol === "http:")) && url.hostname &&
        !url.username && !url.password && !/[?#]/.test(base)) {
      return base;
    }
  } catch {
    // 统一显示配置提示。
  }
  throw new Error("请在 AI 设置中填写有效的 HTTPS API 地址，例如 https://api.openai.com/v1");
}

function createModel(settings: AISettings): LanguageModel {
  const { provider, profiles } = settings;
  const profile = profiles[provider];
  const model = profile.model.trim();
  const label = AI_PROVIDER_LABELS[provider];
  if (!model) throw new Error(`请在 AI 设置中填写 ${label} 模型 ID`);

  const builtInKey = provider === "deepseek" && process.env.EXPO_PUBLIC_DEEPSEEK_API_KEY?.trim();
  const apiKey = builtInKey || profile.apiKey.trim();
  if (!apiKey && provider !== "compatible") throw new Error(`请在 AI 设置中填写 ${label} API Key`);

  if (provider === "deepseek") {
    return createDeepSeek({ apiKey })(model);
  }

  const baseURL = provider === "openrouter"
    ? "https://openrouter.ai/api/v1"
    : compatibleBaseUrl(settings.compatibleBaseUrl, apiKey);
  return createOpenAICompatible({ name: provider, baseURL, apiKey }).chatModel(model);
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
 * @param aiSettings - AI 设置
 * @param callbacks - 流式输出回调（仅在 streaming=true 时使用）
 */
export async function generateSummary(
  content: string,
  aiSettings: AISettings = DEFAULT_AI_SETTINGS,
  callbacks?: StreamCallbacks
): Promise<string> {
  try {
    const model = createModel(aiSettings);

    const prompt = `${aiSettings.prompt}\n\n${content}`;

    // 使用 generateText 获取全量文本
    const result = await generateText({
      model,
      prompt,
      ...(aiSettings.provider === "deepseek" && { temperature: 0.7 }),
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

    if (callbacks?.onError) {
      callbacks.onError(message);
    }

    throw new Error(`生成摘要失败: ${message}`);
  }
}
