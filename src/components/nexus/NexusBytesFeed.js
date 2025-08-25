import React, { useState, useCallback, useRef, useMemo } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  TouchableOpacity, 
  RefreshControl,
  ActivityIndicator,
  Dimensions,
  StatusBar,
  TextInput,
  Platform,
  Keyboard,
  KeyboardAvoidingView,
  TouchableWithoutFeedback,
  Animated,
  Modal,
  Image,
  ScrollView,
  SafeAreaView
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import * as Haptics from 'expo-haptics';
import * as WebBrowser from 'expo-web-browser';
import { LinearGradient } from 'expo-linear-gradient';

// Hooks
import useNexusBytesFeed from '../../hooks/useNexusBytesFeed';

// Utils
import { formatRelativeTime } from '../../utils/dateUtils';
import { shareArticle, trackArticleView } from '../../utils/analytics';

// Types
import { NexusBytesItem, NexusBytesCategory } from '../../types/nexusBytes';

// Constants
const { width, height } = Dimensions.get('window');
const SEARCH_BAR_HEIGHT = 50;
const CATEGORY_BAR_HEIGHT = 48;
const HEADER_HEIGHT = 56;
const HEADER_SCROLL_DISTANCE = 100; // Distance to scroll before header is fully hidden

// Categories for the feed
const CATEGORIES = [
  { id: 'all', name: 'All', icon: 'globe' },
  { id: 'Asia', name: 'Asia', icon: 'earth' },
  { id: 'Anime', name: 'Anime', icon: 'game-controller' },
  { id: 'Western', name: 'Western', icon: 'film' },
];

// Regions for filtering
const REGIONS = [
  { id: 'all', name: 'All Regions' },
  { id: 'KR', name: 'Korea' },
  { id: 'JP', name: 'Japan' },
  { id: 'CN', name: 'China' },
  { id: 'PH', name: 'Philippines' },
];

const NexusBytesFeed = ({
  initialCategory = 'all',
  initialRegion = 'all',
  initialSearchQuery = '',
  showHeader = true,
  showSearch = true,
  showCategories = true,
  showRegions = false,
  limit = 20,
  style,
  contentContainerStyle,
  onArticlePress,
  onBookmarkPress,
  onSharePress,
  onEndReached,
  onRefresh: externalOnRefresh,
  onCategoryChange: externalOnCategoryChange,
  onRegionChange: externalOnRegionChange,
  onSearch: externalOnSearch,
  ListHeaderComponent,
  ListEmptyComponent,
  ListFooterComponent,
  ListHeaderComponentStyle,
  ...flatListProps
}) => {
  // Refs
  const searchInputRef = useRef(null);
  const navigation = useNavigation();
  
  // State
  const [activeCategory, setActiveCategory] = useState(initialCategory);
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<NexusBytesCategory | 'all'>(initialCategory);
  const [selectedRegion, setSelectedRegion] = useState(initialRegion);
  const [webViewVisible, setWebViewVisible] = useState(false);
  const [selectedArticle, setSelectedArticle] = useState<NexusBytesItem | null>(null);
  const [showRegionsMenu, setShowRegionsMenu] = useState(false);
  const scrollY = useRef(new Animated.Value(0)).current;

  // Use the custom hook for data fetching
  const {
    articles,
    loading,
    refreshing,
    error,
    loadMore,
    refresh: refreshFeed,
    hasMore,
  } = useNexusBytesFeed();

  // Filter articles based on selected category and region
  const filteredArticles = articles.filter(article => {
    const matchesCategory = selectedCategory === 'all' || article.category === selectedCategory;
    const matchesRegion = selectedRegion === 'all' || article.region === selectedRegion;
    const matchesSearch = !searchQuery || 
      article.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (article.description && article.description.toLowerCase().includes(searchQuery.toLowerCase()));
    
    return matchesCategory && matchesRegion && matchesSearch;
    limit
  });
  
  // Track scroll position for header animation
  const scrollY = useRef(new Animated.Value(0)).current;

  // Handle category change
  const handleCategoryChange = useCallback((categoryId) => {
    
    setSelectedCategory(category);
    
    // Scroll to top when category changes
    if (flatListRef.current) {
      flatListRef.current.scrollToOffset({ animated: true, offset: 0 });
    }
    
    if (externalOnCategoryChange) {
      externalOnCategoryChange(category);
    }
    
    // Haptic feedback
    Haptics.selectionAsync();
  }, [externalOnCategoryChange, selectedCategory, searchQuery]);

  // Handle region change
  const handleRegionChange = useCallback((region) => {
    // Track region change
    trackArticleInteraction('region_change', 'navigation', {
      from: selectedRegion,
      to: region,
      hasSearchQuery: !!searchQuery
    });
    
    setSelectedRegion(region);
    
    // Scroll to top when region changes
    if (flatListRef.current) {
      flatListRef.current.scrollToOffset({ animated: true, offset: 0 });
    }
    
    if (externalOnRegionChange) {
      externalOnRegionChange(region);
    }
    
    // Haptic feedback
    Haptics.selectionAsync();
  }, [externalOnRegionChange, selectedRegion, searchQuery]);

  // Handle search with debounce
  const handleSearch = useCallback((query) => {
    setSearchQuery(query);
    
    // Only search if query is empty or has at least 2 characters
    if (!query || query.trim().length >= 2) {
      searchArticles(query);
      
      // Track search event
      trackArticleInteraction('search', 'interaction', {
        query: query.trim(),
        category: selectedCategory,
        region: selectedRegion
      });
    } else if (query.trim() === '') {
      // If query is empty, refresh to show all articles
      refresh();
    }
  }, [searchArticles, refresh, selectedCategory, selectedRegion]);

  // Clear search
  const clearSearch = useCallback(() => {
    setSearchQuery('');
    searchArticles('');
    if (searchInputRef.current) {
      searchInputRef.current.blur();
    }
    Keyboard.dismiss();
    
    // Track clear search
    trackArticleInteraction('clear_search', 'interaction', {
      previousQuery: searchQuery,
      category: selectedCategory,
      region: selectedRegion
    });
  }, [searchArticles, searchQuery, selectedCategory, selectedRegion]);

  // Handle refresh
  const handleRefresh = useCallback(() => {
    // Track pull-to-refresh
    trackArticleInteraction('pull_to_refresh', 'interaction', {
      category: selectedCategory,
      region: selectedRegion,
      hasSearchQuery: !!searchQuery
    });
    
    if (externalOnRefresh) {
      externalOnRefresh();
    } else {
      refresh();
    }
    
    // Haptic feedback
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, [externalOnRefresh, refresh, selectedCategory, selectedRegion, searchQuery]);

  // Handle load more
  const handleLoadMore = useCallback(() => {
    if (!loading && hasMore) {
      loadMore();
    }
  }, [loading, hasMore]);

  // Handle article press
  const handleArticlePress = useCallback((article) => {
    // Track article view
    trackArticleInteraction(article.id, 'article_view', {
      source: 'nexus_bytes_feed',
      category: article.category || 'all',
      position: articles.findIndex(a => a.id === article.id) + 1
    });
    
    if (onArticlePress) {
      onArticlePress(article);
    } else {
      navigation.navigate('ArticleDetail', { 
        article,
        source: 'nexus_bytes_feed',
        category: article.category || 'all'
      });
    }
  }, [navigation, onArticlePress, articles]);

  // Handle share press
  const handleSharePress = useCallback(async (article) => {
    if (onSharePress) {
      onSharePress(article);
    } else {
      try {
        await shareArticle(article, 'nexus_bytes_feed');
        // Track share event
        trackArticleInteraction(article.id, 'share', {
          platform: 'native_share',
          source: 'nexus_bytes_feed',
          category: article.category || 'all'
        });
      } catch (error) {
        console.error('Error sharing article:', error);
      }
    }
  }, [onSharePress]);

  // Render empty state
  const renderEmpty = useCallback(() => {
    if (loading) {
      return <ArticleSkeleton count={3} />;
    }
    
    if (error) {
      return (
        <View style={styles.emptyContainer}>
          <Ionicons name="sad-outline" size={48} color="#999" />
          <Text style={styles.emptyText}>Failed to load articles</Text>
          <TouchableOpacity 
            style={styles.retryButton}
            onPress={handleRefresh}
          >
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      );
    }
    
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="newspaper-outline" size={48} color="#999" />
        <Text style={styles.emptyText}>No articles found</Text>
        <Text style={styles.emptySubtext}>Try adjusting your filters or check back later</Text>
      </View>
    );
  }, [loading, error, handleRefresh]);
  
  // Render footer with loading indicator or empty space
  const renderListFooter = useCallback(() => {
    if (loading && articles.length > 0) {
      return (
        <View style={styles.footerLoading}>
          <ActivityIndicator size="small" color="#6A5ACD" />
        </View>
      );
    }
    
    // Add some padding at the bottom of the list
    return <View style={{ height: 24 }} />;
  }, [loading, articles.length]);
  
  // Combine header components
  const renderListHeader = useMemo(() => {
    const HeaderComponent = () => (
      <>
        {showHeader && (
          <Animated.View 
            style={[
              styles.header,
              {
                transform: [{ translateY: headerTranslateY }],
                opacity: headerOpacity,
              }
            ]}
          >
            <Text style={styles.headerTitle}>Nexus Bytes</Text>
            <View style={styles.headerActions}>
              <TouchableOpacity 
                style={styles.headerButton}
                onPress={() => setShowRegionSelector(!showRegionSelector)}
              >
                <Ionicons name="earth" size={24} color="#6A5ACD" />
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.headerButton}
                onPress={() => navigation.navigate('Bookmarks')}
              >
                <Ionicons name="bookmark-outline" size={24} color="#6A5ACD" />
              </TouchableOpacity>
            </View>
          </Animated.View>
        )}
        {showSearch && (
          <View style={styles.searchContainer}>
            <View style={styles.searchInputContainer}>
              <Ionicons name="search" size={20} color="#999" style={styles.searchIcon} />
              <TextInput
                ref={searchInputRef}
                style={styles.searchInput}
                placeholder="Search Nexus Bytes..."
                placeholderTextColor="#999"
                value={searchQuery}
                onChangeText={handleSearchChange}
                onSubmitEditing={handleSearchSubmit}
                onFocus={() => setIsSearchFocused(true)}
                onBlur={() => setIsSearchFocused(false)}
                returnKeyType="search"
                autoCapitalize="none"
                autoCorrect={false}
                clearButtonMode="while-editing"
              />
            </View>
            {isSearchFocused && (
              <TouchableOpacity 
                style={styles.cancelButton}
                onPress={() => {
                  setSearchQuery('');
                  searchInputRef.current?.blur();
                }}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
        {showCategories && (
          <View style={styles.categoryContainer}>
            <CategoryChips
              categories={CATEGORIES}
              selectedCategory={activeCategory}
              onCategoryChange={handleCategoryChange}
              contentContainerStyle={styles.categoryList}
            />
          </View>
        )}
        {showRegionSelector && (
          <View style={styles.regionSelector}>
            <FlatList
              data={REGIONS}
              keyExtractor={(item) => `region-${item.id}`}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.regionItem,
                    activeRegion === item.id && styles.regionItemActive
                  ]}
                  onPress={() => handleRegionChange(item.id)}
                >
                  <Text 
                    style={[
                      styles.regionText,
                      activeRegion === item.id && styles.regionTextActive
                    ]}
                  >
                    {item.name}
                  </Text>
                  {activeRegion === item.id && (
                    <Ionicons 
                      name="checkmark" 
                      size={20} 
                      color="#6A5ACD" 
                      style={styles.regionCheckmark} 
                    />
                  )}
                </TouchableOpacity>
              )}
              contentContainerStyle={styles.regionList}
            />
          </View>
        )}
        {ListHeaderComponent}
      </>
    );
    
    return <HeaderComponent />;
  }, [
    showHeader, 
    showSearch, 
    showCategories, 
    showRegionSelector,
    headerTranslateY, 
    headerOpacity, 
    activeCategory, 
    activeRegion,
    searchQuery,
    isSearchFocused,
    handleSearchChange,
    handleSearchSubmit,
    handleCategoryChange,
    handleRegionChange,
    ListHeaderComponent,
    navigation
  ]);
  
  // Combine footer components
  const renderCombinedFooter = useMemo(() => {
    return (
      <>
        {renderListFooter()}
        {ListFooterComponent}
      </>
    );
  }, [renderListFooter, ListFooterComponent]);

  // Main component render
  return (
    <View style={[styles.container, style]}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      
      {/* Main content */}
      <FlatList
        ref={flatListRef}
        data={articles}
        renderItem={({ item }) => (
          <ArticleCard
            article={item}
            onPress={handleArticlePress}
            onBookmarkPress={handleBookmarkPress}
            onSharePress={handleSharePress}
            style={styles.articleCard}
          />
        )}
        keyExtractor={(item) => `article-${item.id}`}
        contentContainerStyle={[
          styles.contentContainer,
          contentContainerStyle
        ]}
        ListHeaderComponent={renderListHeader}
        ListEmptyComponent={renderEmpty}
        ListFooterComponent={renderCombinedFooter}
        ListHeaderComponentStyle={ListHeaderComponentStyle}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={['#6A5ACD']}
            tintColor="#6A5ACD"
          />
        }
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.5}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: false }
        )}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        {...flatListProps}
      />
    </View>
  );
};

// Styles
const styles = StyleSheet.create({
  // Container styles
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  contentContainer: {
    paddingBottom: 24,
  },
  // Header styles
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    backgroundColor: '#FFFFFF',
    zIndex: 100,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1A1A1A',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerButton: {
    marginLeft: 16,
    padding: 4,
  },
  // Search bar styles
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  contentContainer: {
    flexGrow: 1,
    paddingBottom: 16,
  },
  emptyContentContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  listContent: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  
  // Item styles
  itemContainer: {
    marginBottom: 16,
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  touchable: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  image: {
    height: ITEM_HEIGHT - 16,
    width: '100%',
    justifyContent: 'flex-end',
  },
  imageStyle: {
    borderRadius: 12,
  },
  gradient: {
    padding: 16,
    paddingTop: 32,
    height: '100%',
    justifyContent: 'flex-end',
  },
  categoryContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  categoryBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  categoryText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  timeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.4)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  timeText: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 11,
    marginLeft: 4,
  },
  contentContainer: {
    marginTop: 8,
  },
  title: {
    color: 'white',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 6,
    lineHeight: 24,
  },
  description: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
    marginBottom: 12,
    lineHeight: 20,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  source: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12,
    fontStyle: 'italic',
  },
  actions: {
    flexDirection: 'row',
  },
  actionButton: {
    marginLeft: 12,
    padding: 4,
  },
  
  // Loading states
  skeletonItem: {
    marginBottom: 16,
    borderRadius: 12,
    overflow: 'hidden',
    height: ITEM_HEIGHT - 16,
    backgroundColor: '#1E1E2D',
  },
  skeleton: {
    borderRadius: 12,
  },
  loadingContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0F0F1A',
  },
  
  // Empty and error states
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1A1A1A',
    textAlign: 'center',
    marginBottom: 8,
    lineHeight: 24,
    fontFamily: 'Inter-SemiBold',
  },
  emptySubtext: {
    fontSize: 15,
    color: '#666666',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
    maxWidth: '80%',
    fontFamily: 'Inter-Regular',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  errorText: {
    fontSize: 16,
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 24,
    fontFamily: 'Inter-Medium',
  },
  errorOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(255, 59, 48, 0.9)',
    padding: 12,
    zIndex: 1000,
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#6A5ACD',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    minWidth: 120,
  },
  retryIcon: {
    marginRight: 8,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontFamily: 'Inter-SemiBold',
    fontSize: 15,
    lineHeight: 20,
  },
  clearSearchButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  clearSearchButtonText: {
    color: '#6A5ACD',
  },
  // Header styles
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E0E0E0',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1A1A1A',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerButton: {
    marginLeft: 16,
    padding: 4,
  },
  // Search bar styles
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F5F7',
    borderRadius: 10,
    paddingHorizontal: 12,
    marginBottom: 12,
    height: 44,
    borderWidth: 1,
    borderColor: '#F5F5F7',
  },
  searchContainerFocused: {
    backgroundColor: '#FFFFFF',
    borderColor: '#6A5ACD',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    color: '#1A1A1A',
    paddingLeft: 8,
    fontSize: 16,
    fontFamily: 'Inter-Regular',
  },
  clearButton: {
    padding: 4,
    marginLeft: 4,
  },
  cancelButton: {
    marginLeft: 8,
    padding: 8,
  },
  cancelButtonText: {
    color: '#6A5ACD',
    fontSize: 16,
    fontWeight: '500',
  },
  // Category and region selector styles
  selectorContainer: {
    paddingVertical: 8,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(0, 0, 0, 0.1)',
  },
  selectorList: {
    paddingHorizontal: 12,
  },
  selectorItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginBottom: 4,
  },
  selectorItemActive: {
    backgroundColor: 'rgba(106, 90, 205, 0.1)',
  },
  selectorText: {
    flex: 1,
    fontSize: 16,
    color: '#333333',
    fontFamily: 'Inter-Regular',
  },
  selectorTextActive: {
    color: '#6A5ACD',
    fontFamily: 'Inter-SemiBold',
  },
  // Loading and empty states
  emptyIcon: {
    marginBottom: 20,
    opacity: 0.7,
  },
  emptyText: {
    fontSize: 18,
    fontFamily: 'Inter-SemiBold',
    color: '#1A1A1A',
    textAlign: 'center',
    marginBottom: 8,
    lineHeight: 24,
  },
  emptySubtext: {
    fontSize: 15,
    fontFamily: 'Inter-Regular',
    color: '#666666',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
    maxWidth: '80%',
  },
  // Skeleton loader
  skeletonContainer: {
    padding: 16,
  },
  skeletonItem: {
    marginBottom: 16,
  },
  // WebView
  webViewContainer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#FFFFFF',
    zIndex: 1000,
  },
  webViewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E0E0E0',
  },
  webViewTitle: {
    flex: 1,
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    color: '#1A1A1A',
  },
  webViewCloseButton: {
    padding: 4,
    marginLeft: 8,
  },
  webView: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  loadingWebView: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#0F0F1A',
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default NexusBytesFeed;
