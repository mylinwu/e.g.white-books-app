/**
 * 支持 TTS 高亮的文本组件
 * 根据当前朗读位置高亮显示文字
 */

import React, { useMemo } from 'react';
import { StyleProp, Text, TextStyle } from 'react-native';

interface TTSHighlightTextProps {
  /** 要显示的文本 */
  text: string;
  /** 当前高亮的字符索引 */
  highlightIndex: number;
  /** 高亮的字符长度（可选，默认高亮到句末） */
  highlightLength?: number;
  /** 基础文本样式 */
  style?: StyleProp<TextStyle>;
  /** 高亮文本样式 */
  highlightStyle?: TextStyle;
  /** 是否启用高亮 */
  enabled?: boolean;
  /** 是否可选择文本 */
  selectable?: boolean;
}

// 查找句子边界
function findSentenceBoundary(text: string, startIndex: number): { start: number; end: number } {
  // 句子分隔符
  const sentenceEnders = ['。', '！', '？', '；', '\n', '.', '!', '?', ';'];
  
  // 向前查找句子开始
  let start = startIndex;
  while (start > 0) {
    if (sentenceEnders.includes(text[start - 1])) {
      break;
    }
    start--;
  }
  
  // 向后查找句子结束
  let end = startIndex;
  while (end < text.length) {
    if (sentenceEnders.includes(text[end])) {
      end++; // 包含句号
      break;
    }
    end++;
  }
  
  return { start, end };
}

export function TTSHighlightText({
  text,
  highlightIndex,
  highlightLength,
  style,
  highlightStyle,
  enabled = true,
  selectable = true,
}: TTSHighlightTextProps) {
  // 计算分段
  const segments = useMemo(() => {
    if (!enabled || highlightIndex < 0 || highlightIndex >= text.length) {
      return [{ text, highlighted: false }];
    }
    
    // 使用句子边界或指定长度
    let start: number;
    let end: number;
    
    if (highlightLength && highlightLength > 0) {
      start = highlightIndex;
      end = Math.min(highlightIndex + highlightLength, text.length);
    } else {
      const boundary = findSentenceBoundary(text, highlightIndex);
      start = boundary.start;
      end = boundary.end;
    }
    
    const result: { text: string; highlighted: boolean }[] = [];
    
    // 前面部分
    if (start > 0) {
      result.push({ text: text.slice(0, start), highlighted: false });
    }
    
    // 高亮部分
    if (end > start) {
      result.push({ text: text.slice(start, end), highlighted: true });
    }
    
    // 后面部分
    if (end < text.length) {
      result.push({ text: text.slice(end), highlighted: false });
    }
    
    return result;
  }, [text, highlightIndex, highlightLength, enabled]);
  
  // 默认高亮样式
  const defaultHighlightStyle: TextStyle = {
    backgroundColor: 'rgba(0, 122, 255, 0.2)',
    borderRadius: 2,
  };
  
  return (
    <Text style={style} selectable={selectable}>
      {segments.map((segment, index) => (
        <Text
          key={index}
          style={segment.highlighted ? [defaultHighlightStyle, highlightStyle] : undefined}
        >
          {segment.text}
        </Text>
      ))}
    </Text>
  );
}
