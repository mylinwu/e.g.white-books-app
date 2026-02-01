import booksIndex from '@/assets/content/index.json';
import { Asset } from 'expo-asset';

export interface Chapter {
  id: string;
  title: string;
  fileName: string;
}

export interface Book {
  id: string;
  title: string;
  chapters: Chapter[];
}

/**
 * 获取所有书籍列表
 */
export function getBooks(): Book[] {
  return booksIndex as Book[];
}

/**
 * 根据 ID 获取书籍
 */
export function getBookById(id: string): Book | undefined {
  const books = getBooks();
  return books.find(b => b.id === id);
}

/**
 * 获取书籍的章节列表
 */
export function getChaptersByBookId(bookId: string): Chapter[] {
  const book = getBookById(bookId);
  return book ? book.chapters : [];
}

/**
 * 创建 require.context 来动态引用所有 txt 文件
 * Metro 会将这些文件作为资源打包
 */
const requireContext = require.context(
  '../assets/content/books',
  true,
  /\.txt$/
);

/**
 * 获取章节内容
 */
export async function getChapterContent(bookId: string, chapterId: string): Promise<string | null> {
  const book = getBookById(bookId);
  if (!book) return null;

  const chapter = book.chapters.find(c => c.id === chapterId);
  if (!chapter) return null;

  try {
    // 构建书籍文件夹名称（格式：id + title，如 "01先祖与先知"）
    const bookFolder = `${bookId}${book.title}`;
    
    // 获取所有文件的 key
    const keys = requireContext.keys();
    // 匹配对应的文件
    const matchingKey = keys.find((key: string) => 
      key.includes(bookFolder) && key.endsWith(chapter.fileName)
    );
    
    if (matchingKey) {
      const module = requireContext(matchingKey);
      
      // 如果返回的是字符串（某些构建配置下），直接返回
      if (typeof module === 'string') return module;
      
      // 如果返回的是数字（Asset ID），则通过 expo-asset 加载内容
      if (typeof module === 'number') {
        const asset = Asset.fromModule(module);
        if (!asset.localUri) {
          await asset.downloadAsync();
        }
        
        const uri = asset.localUri || asset.uri;
        const response = await fetch(uri);
        return await response.text();
      }
    }
    
    return null;
  } catch (error) {
    console.error('Error loading chapter content:', error);
    return null;
  }
}

/**
 * 根据书籍 ID 和章节索引获取章节内容
 */
export async function getChapterContentByIndex(bookId: string, chapterIndex: number): Promise<string | null> {
  const book = getBookById(bookId);
  if (!book || chapterIndex < 0 || chapterIndex >= book.chapters.length) {
    return null;
  }
  
  const chapter = book.chapters[chapterIndex];
  return getChapterContent(bookId, chapter.id);
}

/**
 * 获取书籍封面颜色
 */
export function getBookCoverColor(bookId: string): string {
  const colors = [
    '#8B5CF6', '#3B82F6', '#10B981', '#F59E0B',
    '#EF4444', '#EC4899', '#6366F1', '#14B8A6',
  ];
  const index = parseInt(bookId, 10) % colors.length;
  return colors[index];
}
