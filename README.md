# EGWhite Books App - 电子书阅读器

一个基于 Expo 的极简电子书阅读应用。

## 项目结构

```
EGWhiteBooksApp/
├── app/                    # 页面路由
│   ├── (tabs)/            # 底部标签页
│   │   ├── _layout.tsx    # 标签布局
│   │   ├── index.tsx      # 书架首页
│   │   └── explore.tsx    # 发现页
│   ├── reader/
│   │   └── [bookId].tsx   # 阅读器页面
│   └── _layout.tsx        # 根布局
├── assets/
│   └── content/           # 电子书内容
│       ├── books/         # 按书籍分组的章节文件
│       └── index.json     # 书籍索引
├── components/
│   ├── AISummary.tsx      # AI 智能摘要组件
│   ├── TTSButton.tsx      # TTS 控制按钮
│   ├── TTSSettingsPanel.tsx # TTS 设置面板
│   └── TTSHighlightText.tsx # TTS 高亮文本组件
├── hooks/
│   ├── use-tts.ts         # TTS React Hook
│   └── useReaderLogic.ts  # 阅读器核心业务逻辑
├── libs/
│   ├── ai.ts              # AI 服务接口
│   ├── content.ts         # 内容加载库
│   ├── storage.ts         # 本地存储工具 (含 AI 缓存)
│   └── tts/               # TTS 模块
│       ├── index.ts       # 统一导出
│       ├── types.ts       # 类型定义
│       ├── SystemTTS.ts   # 系统 TTS 实现
│       └── TTSManager.ts  # TTS 管理器
└── constants/
    └── theme.ts           # 主题配置
```

## 功能特性

### 书架页面
- 网格/列表视图切换
- 显示所有书籍
- 阅读进度跟踪
- 最后阅读时间显示

### 阅读器页面
- 左侧抽屉目录导航
- 排版设置弹框
  - 字体选择（宋体、黑体、楷体）
  - 字号调节
  - 配色主题（5种预设）
  - 行高调节
- 夜间模式切换
- 章节上下翻页
- 阅读进度自动保存

### AI 智能摘要 (新功能)
- 在阅读器的「AI 设置」中选择服务商，分别保存 API Key 和模型 ID。
  - **DeepSeek** 默认使用 `deepseek-chat`，沿用旧版密钥。已配置的 `EXPO_PUBLIC_DEEPSEEK_API_KEY` 仅在此模式下优先使用。
  - **OpenRouter** 使用 `https://openrouter.ai/api/v1`，模型 ID 包含厂商前缀，例如 `openai/gpt-4o-mini`。
  - **OpenAI 兼容** 支持 Chat Completions。填写服务商的 Base URL（默认 `https://api.openai.com/v1`），应用会补全 `/chat/completions`。 支持带版本查询参数的 HTTPS 地址。修改地址会清空兼容服务密钥。免认证服务可留空密钥，Android 正式版请使用 HTTPS。其他允许 HTTP 的环境仅可使用无密钥且无查询参数的 HTTP 地址。
- **智能缓存机制**：
  - 切换服务或模型后，点击「重新生成」即可更新已有摘要。
  - 每个章节的摘要都会被缓存，避免重复请求，节省流量/Token。
  - 切换章节时自动检查缓存，仅在必要时请求 AI。
- **流式输出**：支持模拟打字机效果的流式显示，交互体验更自然。
- **Markdown 渲染**：利用 `react-native-markdown-display` 提供结构化的摘要展示。
- **可配置化**：可在设置面板自定义 API Key 和 Prompt。

### TTS 语音朗读
- **系统 TTS 支持**：使用设备系统自带的语音合成功能。
- **智能入口隐藏**：设备不支持 TTS 时自动隐藏入口。
- **可配置设置**：
  - 语速调节 (0.5x - 2x)
  - 音调调节
  - 语言选择 (中文/英文)
  - 语音选择
  - 文字高亮开关
- **文字高亮**：朗读时高亮显示当前阅读的句子。
- **播放控制**：支持播放、暂停、停止操作。
- **可扩展设计**：模块化架构，便于后期接入第三方 TTS API。

## 运行项目

```bash
# 安装依赖
pnpm install

# 启动开发服务器
pnpm expo start

# 在 iOS 模拟器运行
pnpm ios

# 在 Android 模拟器运行
pnpm android
```

## 权限问题解决

如果遇到 `EPERM: operation not permitted` 错误，可能需要：

1. 检查 macOS 的 "系统偏好设置" > "隐私与安全" > "完全磁盘访问权限"，确保终端应用有权限
2. 或者在 Finder 中右键点击项目文件夹，选择 "显示简介"，确保当前用户有读写权限
3. 尝试运行：
   ```bash
   sudo chown -R $(whoami) .
   ```

## 技术栈

- **框架**: Expo + React Native
- **路由**: Expo Router
- **状态**: React Hooks
- **存储**: AsyncStorage
- **图标**: @expo/vector-icons (Ionicons)
