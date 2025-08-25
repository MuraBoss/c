import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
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
  Share,
  Alert,
  Animated,
  Keyboard
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import * as Haptics from 'expo-haptics';

// Components
import ArticleCard from './ArticleCard';
import CategoryChips from './CategoryChips';
import ArticleSkeleton from './ArticleSkeleton';

// Hooks
import useNexusBytesFeed from '../../hooks/useNexusBytesFeed';

// Utils
import { formatRelativeTime } from '../../utils/dateUtils';

// Constants
const { width } = Dimensions.get('window');
const HEADER_HEIGHT = 56;
const HEADER_SCROLL_DISTANCE = 100;

// Categories and regions
const CATEGORIES = [
  { id: 'all', name: 'All' },
  { id: 'entertainment', name: 'Entertainment' },
  { id: 'sports', name: 'Sports' },
  { id: 'technology', name: 'Technology' },
  { id: 'gaming', name: 'Gaming' },
  { id: 'music', name: 'Music' },
  { id: 'movies', name: 'Movies' },
  { id: 'tv', name: 'TV' },
  { id: 'celebrities', name: 'Celebrities' },
];

const REGIONS = [
  { id: 'all', name: 'All Regions' },
  { id: 'east-asia', name: 'East Asia' },
  { id: 'southeast-asia', name: 'Southeast Asia' },
  { id: 'south-asia', name: 'South Asia' },
  { id: 'north-america', name: 'North America' },
  { id: 'europe', name: 'Europe' },
  { id: 'global', name: 'Global' },
];

const NexusBytesFeed = ({
  initialCategory = 'all',
  initialRegion = 'all',
  initialSearchQuery = '',
  showHeader = true,
  showSearch = true,
  showCategories = true,
  showRegions = false,
  limit,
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
  const isMounted = useRef(true);
  const searchInputRef = useRef(null);
  const searchTimeoutRef = useRef(null);
  const flatListRef = useRef(null);
  const scrollY = useRef(new Animated.Value(0)).current;
  const navigation = useNavigation();

  // State
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [showRegionSelector, setShowRegionSelector] = useState(false);
  const [activeCategory, setActiveCategory] = useState(initialCategory);
  const [activeRegion, setActiveRegion] = useState(initialRegion);
  const [page, setPage] = useState(1);

  // Animation values
  const headerTranslateY = scrollY.interpolate({
    inputRange: [0, HEADER_SCROLL_DISTANCE],
    outputRange: [0, -HEADER_HEIGHT],
    extrapolate: 'clamp',
  });
  
  const headerOpacity = scrollY.interpolate({
    inputRange: [0, HEADER_SCROLL_DISTANCE * 0.5, HEADER_SCROLL_DISTANCE],
    outputRange: [1, 0.5, 0],
    extrapolate: 'clamp',
  });

  // Fetch feed data
  const {
    articles,
    loading,
    error,
    refreshing,
    hasMore,
    refresh: refreshFeed,
    loadMore: loadMoreArticles,
  } = useNexusBytesFeed({
    category: activeCategory === 'all' ? undefined : activeCategory,
    region: activeRegion === 'all' ? undefined : activeRegion,
    query: searchQuery || undefined,
    page,
    limit,
  });

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      isMounted.current = false;
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, []);

  // Handle category change
  const handleCategoryChange = useCallback((categoryId) => {
    setActiveCategory(categoryId);
    setPage(1);
    
    if (externalOnCategoryChange) {
      externalOnCategoryChange(categoryId);
    }
  }, [externalOnCategoryChange]);

  // Handle region change
  const handleRegionChange = useCallback((regionId) => {
    setActiveRegion(regionId);
    setPage(1);
    setShowRegionSelector(false);
    
    if (externalOnRegionChange) {
      externalOnRegionChange(regionId);
    }
  }, [externalOnRegionChange]);
  
  // Handle search input change
  const handleSearchChange = useCallback((text) => {
    setSearchQuery(text);
    
    // Debounce the search
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    
    searchTimeoutRef.current = setTimeout(() => {
      if (isMounted.current) {
        setPage(1);
        
        if (externalOnSearch) {
          externalOnSearch(text);
        }
      }
    }, 500);
  }, [externalOnSearch]);
  
  // Handle search submit
  const handleSearchSubmit = useCallback(() => {
    Keyboard.dismiss();
    
    if (searchQuery.trim()) {
      setPage(1);
      
      if (externalOnSearch) {
        externalOnSearch(searchQuery);
      }
    }
  }, [searchQuery, externalOnSearch]);
  
  // Handle refresh
  const handleRefresh = useCallback(() => {
    if (externalOnRefresh) {
      externalOnRefresh();
    } else {
      refreshFeed();
    }
  }, [externalOnRefresh, refreshFeed]);
  
  // Handle load more
  const handleLoadMore = useCallback(() => {
    if (!loading && hasMore) {
      loadMoreArticles();
    }
  }, [loading, hasMore, loadMoreArticles]);
  
  // Handle article press
  const handleArticlePress = useCallback((article) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    if (onArticlePress) {
      onArticlePress(article);
    } else {
      // Default behavior: Open article in WebView
      navigation.navigate('ArticleDetail', { article });
    }
  }, [onArticlePress, navigation]);
  
  // Handle bookmark press
  const handleBookmarkPress = useCallback((article) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    
    if (onBookmarkPress) {
      onBookmarkPress(article);
    } else {
      // Default behavior: Toggle bookmark
      // Implement your default bookmark logic here
      Alert.alert('Bookmark', 'Bookmark functionality will be implemented here');
    }
  }, [onBookmarkPress]);
  
  // Handle share press
  const handleSharePress = useCallback(async (article) => {
    try {
      await Share.share({
        message: `${article.title}\n\n${article.description || ''}\n\nRead more: ${article.url}`,
        title: article.title,
      });
      
      if (onSharePress) {
        onSharePress(article);
      }
    } catch (error) {
      console.error('Error sharing article:', error);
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
  
  // Render footer with loading indicator
  const renderFooter = useCallback(() => {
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
  const renderHeader = useMemo(() => {
    return (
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
  const combinedFooter = useMemo(() => {
    return (
      <>
        {renderFooter()}
        {ListFooterComponent}
      </>
    );
  }, [renderFooter, ListFooterComponent]);
  
  // Render item
  const renderItem = useCallback(({ item }) => {
    return (
      <ArticleCard
        article={item}
        onPress={handleArticlePress}
        onBookmarkPress={handleBookmarkPress}
        onSharePress={handleSharePress}
        style={styles.articleCard}
      />
    );
  }, [handleArticlePress, handleBookmarkPress, handleSharePress]);

  return (
    <View style={[styles.container, style]}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      
      {/* Main content */}
      <FlatList
        ref={flatListRef}
        data={articles}
        renderItem={renderItem}
        keyExtractor={(item) => `article-${item.id}`}
        contentContainerStyle={[
          styles.contentContainer,
          contentContainerStyle
        ]}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmpty}
        ListFooterComponent={combinedFooter}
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

const styles = StyleSheet.create({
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
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#FFFFFF',
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F5F7',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 40,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    height: 40,
    fontSize: 16,
    color: '#1A1A1A',
    padding: 0,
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
  // Category selector styles
  categoryContainer: {
    paddingVertical: 8,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(0, 0, 0, 0.1)',
  },
  categoryList: {
    paddingHorizontal: 12,
  },
  // Region selector styles
  regionSelector: {
    maxHeight: 300,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(0, 0, 0, 0.1)',
  },
  regionList: {
    padding: 8,
  },
  regionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginBottom: 4,
  },
  regionItemActive: {
    backgroundColor: 'rgba(106, 90, 205, 0.1)',
  },
  regionText: {
    flex: 1,
    fontSize: 16,
    color: '#333333',
  },
  regionTextActive: {
    color: '#6A5ACD',
    fontWeight: '500',
  },
  regionCheckmark: {
    marginLeft: 8,
  },
  // Article card styles
  articleCard: {
    marginHorizontal: 16,
    marginBottom: 16,
  },
  // Loading and empty states
  loadingContainer: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333333',
    marginTop: 16,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999999',
    marginTop: 8,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 16,
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: '#6A5ACD',
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  footerLoading: {
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default React.memo(NexusBytesFeed);
