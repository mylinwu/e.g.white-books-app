import { Book, getBookCoverColor, getBooks } from '@/libs/content';
import {
  formatLastRead,
  getAllReadingProgress,
  getViewMode,
  saveViewMode,
} from '@/libs/storage';
import { ReadingProgress, ViewMode } from '@/types/reader';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { width } = Dimensions.get('window');
const GRID_COLUMNS = 2;
const CARD_GAP = 16;
const CARD_WIDTH = (width - CARD_GAP * 3) / GRID_COLUMNS;
export default function BookshelfScreen() {
  const [books, setBooks] = useState<Book[]>([]);
  const [progressMap, setProgressMap] = useState<Record<string, ReadingProgress>>({});
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [isLoading, setIsLoading] = useState(true);
  const insets = useSafeAreaInsets();

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const allBooks = getBooks();
      const progress = await getAllReadingProgress();
      const savedViewMode = await getViewMode();
      setBooks(allBooks);
      setProgressMap(progress);
      setViewMode(savedViewMode);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // 使用 useFocusEffect 在页面获得焦点时刷新数据
  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const handleViewModeChange = async (mode: ViewMode) => {
    setViewMode(mode);
    await saveViewMode(mode);
  };

  const handleBookPress = (book: Book) => {
    router.push({
      pathname: '/reader/[bookId]',
      params: { bookId: book.id },
    });
  };

  const renderGridItem = ({ item }: { item: Book }) => {
    const progress = progressMap[item.id];
    const progressPercent = progress?.progress || 0;
    const lastRead = progress?.lastReadAt ? formatLastRead(progress.lastReadAt) : null;
    const coverColor = getBookCoverColor(item.id);

    return (
      <TouchableOpacity
        style={styles.gridCard}
        onPress={() => handleBookPress(item)}
        activeOpacity={0.7}
      >
        {/* Book Cover */}
        <View style={[styles.gridCover, { backgroundColor: coverColor }]}>
          <Ionicons name="book" size={32} color="rgba(255,255,255,0.3)" />
          <Text style={styles.coverTitle} numberOfLines={2}>
            {item.title}
          </Text>
        </View>
        
        {/* Book Info */}
        <View style={styles.gridInfo}>
          <Text style={styles.bookTitle} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={styles.chapterCount}>
            {item.chapters.length} 章
          </Text>
          
          {/* Progress */}
          <View style={styles.progressContainer}>
            <View style={styles.progressMeta}>
              <Text style={styles.progressText}>进度 {progressPercent}%</Text>
              {lastRead && <Text style={styles.lastReadText}>{lastRead}</Text>}
            </View>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${progressPercent}%` }]} />
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderListItem = ({ item }: { item: Book }) => {
    const progress = progressMap[item.id];
    const progressPercent = progress?.progress || 0;
    const lastRead = progress?.lastReadAt ? formatLastRead(progress.lastReadAt) : null;
    const coverColor = getBookCoverColor(item.id);

    return (
      <TouchableOpacity
        style={styles.listCard}
        onPress={() => handleBookPress(item)}
        activeOpacity={0.7}
      >
        {/* Book Cover */}
        <View style={[styles.listCover, { backgroundColor: coverColor }]}>
          <Ionicons name="book" size={20} color="rgba(255,255,255,0.5)" />
        </View>
        
        {/* Book Info */}
        <View style={styles.listInfo}>
          <View style={styles.listMeta}>
            <Text style={styles.listTitle} numberOfLines={1}>
              {item.title}
            </Text>
            <Text style={styles.listChapterCount}>
              {item.chapters.length} 章
            </Text>
          </View>
          
          {/* Progress */}
          <View style={styles.listProgressContainer}>
            <View style={styles.listProgressWrapper}>
              <Text style={styles.listProgressText}>{progressPercent}% 已读</Text>
              <View style={styles.listProgressBar}>
                <View style={[styles.progressFill, { width: `${progressPercent}%` }]} />
              </View>
            </View>

            {lastRead && (
              <Text style={styles.listLastRead}>阅读于 {lastRead}</Text>
            )}
          </View>
        </View>
        
        <Ionicons name="chevron-forward" size={20} color="#d1d5db" />
      </TouchableOpacity>
    );
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#374151" />
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
      
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <Text style={styles.headerTitle}>E.G.White Books</Text>
        
        {/* View Toggle */}
        <View style={styles.viewToggle}>
          <TouchableOpacity
            style={[
              styles.toggleBtn,
              viewMode === 'grid' && styles.toggleBtnActive,
            ]}
            onPress={() => handleViewModeChange('grid')}
          >
            <Ionicons
              name="grid-outline"
              size={20}
              color={viewMode === 'grid' ? '#111827' : '#9ca3af'}
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.toggleBtn,
              viewMode === 'list' && styles.toggleBtnActive,
            ]}
            onPress={() => handleViewModeChange('list')}
          >
            <Ionicons
              name="list-outline"
              size={20}
              color={viewMode === 'list' ? '#111827' : '#9ca3af'}
            />
          </TouchableOpacity>
        </View>
      </View>
      
      {/* Book List */}
      <FlatList
        data={books}
        keyExtractor={(item) => item.id}
        renderItem={viewMode === 'grid' ? renderGridItem : renderListItem}
        numColumns={viewMode === 'grid' ? GRID_COLUMNS : 1}
        key={viewMode} // Force re-render when mode changes
        contentContainerStyle={[
          styles.listContainer,
          viewMode === 'grid' && styles.gridContainer,
        ]}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    letterSpacing: -0.5,
  },
  viewToggle: {
    flexDirection: 'row',
    backgroundColor: '#f9fafb',
    borderRadius: 8,
    padding: 4,
    borderWidth: 1,
    borderColor: '#f3f4f6',
  },
  toggleBtn: {
    padding: 8,
    borderRadius: 6,
  },
  toggleBtnActive: {
    backgroundColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  listContainer: {
    padding: 16,
  },
  gridContainer: {
    paddingHorizontal: CARD_GAP / 2,
  },
  
  // Grid Card Styles
  gridCard: {
    width: CARD_WIDTH,
    backgroundColor: '#f9fafb',
    borderRadius: 16,
    marginHorizontal: CARD_GAP / 2,
    marginBottom: CARD_GAP,
    borderWidth: 1,
    borderColor: '#f3f4f6',
    overflow: 'hidden',
  },
  gridCover: {
    aspectRatio: 3 / 4,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  coverTitle: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 8,
  },
  gridInfo: {
    padding: 16,
  },
  bookTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  chapterCount: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 12,
  },
  progressContainer: {
    marginTop: 'auto',
  },
  progressMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  progressText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#9ca3af',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  lastReadText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#9ca3af',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  progressBar: {
    height: 4,
    backgroundColor: '#e5e7eb',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#111827',
    borderRadius: 2,
  },
  
  // List Card Styles
  listCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#f3f4f6',
  },
  listCover: {
    width: 48,
    height: 64,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  listInfo: {
    flex: 1,
  },
  listMeta: {
    marginBottom: 8,
  },
  listTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 2,
  },
  listChapterCount: {
    fontSize: 12,
    color: '#6b7280',
  },
  listProgressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  listLastRead: {
    fontSize: 11,
    color: '#9ca3af',
    marginLeft: 24,
    marginRight: 24,
  },
  listProgressWrapper: {
    flex: 1,
    maxWidth: 120,
    minWidth: 0,
  },
  listProgressText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#9ca3af',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  listProgressBar: {
    height: 4,
    backgroundColor: '#e5e7eb',
    borderRadius: 2,
    overflow: 'hidden',
  },
});
