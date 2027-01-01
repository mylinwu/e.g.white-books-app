import { AI_PROVIDER_LABELS, DEFAULT_AI_SETTINGS } from "@/constants/settings";
import { AISettings } from "@/types/reader";
import { createDeepSeek } from "@ai-sdk/deepseek";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { generateText, type LanguageModel } from "ai";

function compatibleEndpoint(input: string, apiKey: string) {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    throw new Error("请在 AI 设置中填写有效的 API 地址，例如 https://api.openai.com/v1");
  }
  if (url.username || url.password || url.hash || !url.hostname) {
    throw new Error("请检查 API 地址，移除用户名、密码和片段标识");
  }
  if (url.protocol === "http:" && process.env.EXPO_OS === "android" && !__DEV__) {
    throw new Error("Android 正式版仅支持 HTTPS，请在 AI 设置中修改 API 地址");
  }
  if (url.protocol !== "https:" && !(url.protocol === "http:" && !apiKey && !url.search)) {
    throw new Error("请使用 HTTPS 地址，带密钥或查询参数的请求需要加密传输");
  }
  const path = url.pathname.replace(/\/+$/, "").replace(/\/chat\/completions$/, "");
  return {
    baseURL: url.origin + path,
    queryParams: Object.fromEntries(url.searchParams),
  };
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

  const endpoint = provider === "openrouter"
    ? { baseURL: "https://openrouter.ai/api/v1" }
    : compatibleEndpoint(settings.compatibleBaseUrl, apiKey);
  return createOpenAICompatible({ name: provider, ...endpoint, apiKey }).chatModel(model);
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
