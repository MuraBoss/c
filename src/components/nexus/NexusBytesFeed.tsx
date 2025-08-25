import React, { useState, useCallback, useRef, useMemo } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  TouchableOpacity, 
  RefreshControl,
  ActivityIndicator,
  TextInput,
  Modal,
  SafeAreaView,
  Animated,
  Dimensions,
  Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import * as Haptics from 'expo-haptics';
import * as WebBrowser from 'expo-web-browser';

// Hooks
import useNexusBytesFeed from '../../hooks/useNexusBytesFeed';

// Components
import ArticleCard from './ArticleCard';

// Types
import { NexusBytesItem, NexusBytesCategory, RegionCode } from '../../types/nexusBytes';

// Constants
const { width } = Dimensions.get('window');
const SEARCH_BAR_HEIGHT = 50;
const CATEGORY_BAR_HEIGHT = 48;
const HEADER_HEIGHT = 56;
const HEADER_SCROLL_DISTANCE = 100;

// Categories for the feed
const CATEGORIES = [
  { id: 'all', name: 'All', icon: 'globe' as const },
  { id: 'Asia', name: 'Asia', icon: 'earth' as const },
  { id: 'Anime', name: 'Anime', icon: 'game-controller' as const },
  { id: 'Western', name: 'Western', icon: 'film' as const },
];

// Regions for filtering
const REGIONS: Array<{id: RegionCode | 'all', name: string}> = [
  { id: 'all', name: 'All Regions' },
  { id: 'KR', name: 'Korea' },
  { id: 'JP', name: 'Japan' },
  { id: 'CN', name: 'China' },
  { id: 'PH', name: 'Philippines' },
];

interface NexusBytesFeedProps {
  initialCategory?: NexusBytesCategory | 'all';
  initialRegion?: RegionCode | 'all';
  initialSearchQuery?: string;
  showHeader?: boolean;
  showSearch?: boolean;
  showCategories?: boolean;
  showRegions?: boolean;
  limit?: number;
  style?: any;
  contentContainerStyle?: any;
  onArticlePress?: (article: NexusBytesItem) => void;
  onBookmarkPress?: (article: NexusBytesItem) => void;
  onSharePress?: (article: NexusBytesItem) => void;
  onEndReached?: () => void;
  onRefresh?: () => void;
  onCategoryChange?: (categoryId: string) => void;
  onRegionChange?: (regionId: string) => void;
  onSearch?: (query: string) => void;
  ListHeaderComponent?: React.ReactElement | null;
  ListEmptyComponent?: React.ReactElement | null;
  ListFooterComponent?: React.ReactElement | null;
  ListHeaderComponentStyle?: any;
}

const NexusBytesFeed: React.FC<NexusBytesFeedProps> = ({
  initialCategory = 'all',
  initialRegion = 'all',
  initialSearchQuery = '',
  showHeader = true,
  showSearch = true,
  showCategories = true,
  showRegions = false,
  style,
  contentContainerStyle,
  onArticlePress,
  onBookmarkPress,
  onSharePress,
  onEndReached: externalOnEndReached,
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
  const searchInputRef = useRef<TextInput>(null);
  const flatListRef = useRef<FlatList>(null);
  const navigation = useNavigation();
  
  // State
  const [searchQuery, setSearchQuery] = useState<string>(initialSearchQuery);
  const [isSearchFocused, setIsSearchFocused] = useState<boolean>(false);
  const [selectedCategory, setSelectedCategory] = useState<NexusBytesCategory | 'all'>(initialCategory);
  const [selectedRegion, setSelectedRegion] = useState<RegionCode | 'all'>(initialRegion);
  const [webViewVisible, setWebViewVisible] = useState<boolean>(false);
  const [selectedArticle, setSelectedArticle] = useState<NexusBytesItem | null>(null);
  const [showRegionsMenu, setShowRegionsMenu] = useState<boolean>(false);
  const scrollY = useRef(new Animated.Value(0)).current;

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

  // Filter articles based on selected category, region, and search query
  const filteredArticles = useMemo(() => {
    return articles.filter(article => {
      const matchesCategory = selectedCategory === 'all' || article.category === selectedCategory;
      const matchesRegion = selectedRegion === 'all' || article.region === selectedRegion;
      const matchesSearch = !searchQuery || 
        article.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (article.description && article.description.toLowerCase().includes(searchQuery.toLowerCase()));
      
      return matchesCategory && matchesRegion && matchesSearch;
    });
  }, [articles, selectedCategory, selectedRegion, searchQuery]);

  // Handle search input change
  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query);
    externalOnSearch?.(query);
  }, [externalOnSearch]);

  // Handle refresh
  const handleRefresh = useCallback(() => {
    externalOnRefresh ? externalOnRefresh() : refreshFeed();
  }, [externalOnRefresh, refreshFeed]);

  // Handle end reached for infinite scroll
  const handleEndReached = useCallback(() => {
    if (!loading && hasMore) {
      loadMore();
      externalOnEndReached?.();
    }
  }, [loading, hasMore, loadMore, externalOnEndReached]);

  // Handle article press
  const handleArticlePress = useCallback((article: NexusBytesItem) => {
    setSelectedArticle(article);
    setWebViewVisible(true);
    onArticlePress?.(article);
  }, [onArticlePress]);

  // Handle share press
  const handleSharePress = useCallback((article: NexusBytesItem) => {
    onSharePress?.(article) || WebBrowser.openBrowserAsync(article.url);
  }, [onSharePress]);

  // Handle category change
  const handleCategoryChange = useCallback((categoryId: NexusBytesCategory | 'all') => {
    setSelectedCategory(categoryId);
    flatListRef.current?.scrollToOffset({ animated: true, offset: 0 });
    externalOnCategoryChange?.(categoryId);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, [externalOnCategoryChange]);

  // Handle region change
  const handleRegionChange = useCallback((regionId: RegionCode | 'all') => {
    setSelectedRegion(regionId);
    setShowRegionsMenu(false);
    flatListRef.current?.scrollToOffset({ animated: true, offset: 0 });
    externalOnRegionChange?.(regionId);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  }, [externalOnRegionChange]);

  // Toggle regions menu
  const toggleRegionsMenu = useCallback(() => {
    setShowRegionsMenu(prev => !prev);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, []);

  // Render category chip
  const renderCategoryChip = useCallback(({ item }: { item: typeof CATEGORIES[0] }) => (
    <TouchableOpacity
      style={[
        styles.categoryChip,
        selectedCategory === item.id && styles.categoryChipActive
      ]}
      onPress={() => handleCategoryChange(item.id)}
      activeOpacity={0.7}
    >
      <Ionicons 
        name={item.icon} 
        size={16} 
        color={selectedCategory === item.id ? '#FFFFFF' : '#6A5ACD'} 
        style={styles.categoryIcon} 
      />
      <Text 
        style={[
          styles.categoryText,
          selectedCategory === item.id && styles.categoryTextActive
        ]}
      >
        {item.name}
      </Text>
    </TouchableOpacity>
  ), [selectedCategory, handleCategoryChange]);

  // Render region item
  const renderRegionItem = useCallback(({ item }: { item: typeof REGIONS[0] }) => (
    <TouchableOpacity
      style={[
        styles.regionItem,
        selectedRegion === item.id && styles.regionItemActive
      ]}
      onPress={() => handleRegionChange(item.id)}
      activeOpacity={0.7}
    >
      <Text 
        style={[
          styles.regionText,
          selectedRegion === item.id && styles.regionTextActive
        ]}
      >
        {item.name}
      </Text>
      {selectedRegion === item.id && (
        <Ionicons name="checkmark" size={16} color="#6A5ACD" />
      )}
    </TouchableOpacity>
  ), [selectedRegion, handleRegionChange]);

  // Render list empty component
  const renderEmptyComponent = useCallback(() => {
    if (loading) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#6A5ACD" />
          <Text style={styles.loadingText}>Loading articles...</Text>
        </View>
      );
    }

    if (error) {
      return (
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle-outline" size={48} color="#FF3B30" />
          <Text style={styles.errorText}>Failed to load articles</Text>
          <TouchableOpacity 
            style={styles.retryButton}
            onPress={handleRefresh}
            disabled={refreshing}
          >
            <Ionicons 
              name="refresh" 
              size={16} 
              color="#FFFFFF" 
              style={styles.retryIcon} 
            />
            <Text style={styles.retryButtonText}>
              {refreshing ? 'Refreshing...' : 'Try Again'}
            </Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="newspaper-outline" size={64} color="#E5E5EA" />
        <Text style={styles.emptyText}>No articles found</Text>
        <Text style={styles.emptySubtext}>
          {searchQuery 
            ? 'Try a different search term or check back later for new content.'
            : 'Check back later for new content.'}
        </Text>
      </View>
    );
  }, [loading, error, searchQuery, refreshing, handleRefresh]);

  // Render list footer component
  const renderFooterComponent = useCallback(() => {
    if (loading && !refreshing && articles.length > 0) {
      return (
        <View style={styles.footerLoading}>
          <ActivityIndicator size="small" color="#6A5ACD" />
          <Text style={styles.footerLoadingText}>Loading more articles...</Text>
        </View>
      );
    }

    if (!hasMore && articles.length > 0) {
      return (
        <View style={styles.footerEnd}>
          <Text style={styles.footerEndText}>No more articles to load</Text>
        </View>
      );
    }

    return ListFooterComponent || null;
  }, [loading, refreshing, articles.length, hasMore, ListFooterComponent]);

  return (
    <SafeAreaView style={[styles.container, style]}>
      {/* Header */}
      {showHeader && (
        <Animated.View 
          style={[
            styles.header,
            { transform: [{ translateY: headerTranslateY }], opacity: headerOpacity }
          ]}
        >
          <Text style={styles.headerTitle}>Nexus Bytes</Text>
          <View style={styles.headerActions}>
            <TouchableOpacity 
              style={styles.headerButton} 
              onPress={() => {
                // TODO: Implement bookmark screen navigation
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              }}
            >
              <Ionicons name="bookmark-outline" size={24} color="#1A1A1A" />
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.headerButton}
              onPress={() => {
                // TODO: Implement settings screen navigation
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              }}
            >
              <Ionicons name="settings-outline" size={24} color="#1A1A1A" />
            </TouchableOpacity>
          </View>
        </Animated.View>
      )}

      {/* Search Bar */}
      {showSearch && (
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color="#8A8A8F" style={styles.searchIcon} />
          <TextInput
            ref={searchInputRef}
            style={styles.searchInput}
            placeholder="Search Nexus Bytes..."
            placeholderTextColor="#8A8A8F"
            value={searchQuery}
            onChangeText={handleSearch}
            onFocus={() => setIsSearchFocused(true)}
            onBlur={() => setIsSearchFocused(false)}
            returnKeyType="search"
            clearButtonMode="while-editing"
            autoCorrect={false}
            autoCapitalize="none"
          />
          {isSearchFocused && (
            <TouchableOpacity 
              style={styles.searchClearButton}
              onPress={() => {
                setSearchQuery('');
                searchInputRef.current?.focus();
              }}
            >
              <Ionicons name="close-circle" size={20} color="#8A8A8F" />
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Categories */}
      {showCategories && (
        <View style={styles.categoriesContainer}>
          <FlatList
            data={CATEGORIES}
            renderItem={renderCategoryChip}
            keyExtractor={item => item.id}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoriesList}
          />
          
          {showRegions && (
            <TouchableOpacity 
              style={[
                styles.regionSelector,
                selectedRegion !== 'all' && styles.regionSelectorActive
              ]}
              onPress={toggleRegionsMenu}
              activeOpacity={0.7}
            >
              <Ionicons 
                name="earth" 
                size={16} 
                color={selectedRegion !== 'all' ? '#6A5ACD' : '#8A8A8F'} 
              />
              <Text 
                style={[
                  styles.regionSelectorText,
                  selectedRegion !== 'all' && styles.regionSelectorTextActive
                ]}
              >
                {REGIONS.find(r => r.id === selectedRegion)?.name || 'Region'}
              </Text>
              <Ionicons 
                name={showRegionsMenu ? 'chevron-up' : 'chevron-down'} 
                size={16} 
                color={selectedRegion !== 'all' ? '#6A5ACD' : '#8A8A8F'} 
              />
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Regions Dropdown */}
      {showRegionsMenu && showRegions && (
        <View style={styles.regionsDropdown}>
          <FlatList
            data={REGIONS}
            renderItem={renderRegionItem}
            keyExtractor={item => item.id}
            keyboardShouldPersistTaps="always"
          />
        </View>
      )}

      {/* Articles List */}
      <FlatList
        ref={flatListRef}
        data={filteredArticles}
        renderItem={({ item }) => (
          <ArticleCard
            article={item}
            onPress={handleArticlePress}
            onSharePress={handleSharePress}
            onBookmarkPress={onBookmarkPress}
          />
        )}
        keyExtractor={item => item.id}
        contentContainerStyle={[
          styles.contentContainer,
          contentContainerStyle,
          filteredArticles.length === 0 && styles.emptyContentContainer,
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={['#6A5ACD']}
            tintColor="#6A5ACD"
            progressBackgroundColor="#FFFFFF"
            title="Refreshing..."
            titleColor="#6A5ACD"
          />
        }
        ListHeaderComponent={ListHeaderComponent}
        ListEmptyComponent={renderEmptyComponent()}
        ListFooterComponent={renderFooterComponent()}
        onEndReached={handleEndReached}
        onEndReachedThreshold={0.5}
        scrollEventThrottle={16}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true }
        )}
        showsVerticalScrollIndicator={false}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        {...flatListProps}
      />

      {/* Article WebView Modal */}
      <Modal
        visible={webViewVisible}
        animationType="slide"
        onRequestClose={() => setWebViewVisible(false)}
        statusBarTranslucent
      >
        <View style={styles.webViewContainer}>
          <View style={styles.webViewHeader}>
            <TouchableOpacity
              style={styles.webViewBackButton}
              onPress={() => setWebViewVisible(false)}
            >
              <Ionicons name="close" size={24} color="#1A1A1A" />
            </TouchableOpacity>
            <Text style={styles.webViewTitle} numberOfLines={1}>
              {selectedArticle?.source}
            </Text>
            <View style={styles.webViewActions}>
              <TouchableOpacity
                style={styles.webViewActionButton}
                onPress={() => selectedArticle && handleSharePress(selectedArticle)}
              >
                <Ionicons name="share-social-outline" size={22} color="#1A1A1A" />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.webViewActionButton}
                onPress={() => {
                  if (selectedArticle && onBookmarkPress) {
                    onBookmarkPress(selectedArticle);
                  }
                }}
              >
                <Ionicons name="bookmark-outline" size={22} color="#1A1A1A" />
              </TouchableOpacity>
            </View>
          </View>
          
          {selectedArticle && (
            <WebBrowser.WebView
              source={{ uri: selectedArticle.url }}
              style={styles.webView}
              startInLoadingState={true}
              renderLoading={() => (
                <View style={styles.webViewLoading}>
                  <ActivityIndicator size="large" color="#6A5ACD" />
                  <Text style={styles.webViewLoadingText}>Loading article...</Text>
                </View>
              )}
              onError={(syntheticEvent) => {
                const { nativeEvent } = syntheticEvent;
                console.warn('WebView error: ', nativeEvent);
              }}
              onHttpError={(syntheticEvent) => {
                const { nativeEvent } = syntheticEvent;
                console.warn('WebView HTTP error: ', nativeEvent);
              }}
              onShouldStartLoadWithRequest={(request) => {
                // Only allow navigation within the same domain
                const isSameDomain = request.url.includes(new URL(selectedArticle.url).hostname);
                if (!isSameDomain) {
                  WebBrowser.openBrowserAsync(request.url);
                  return false;
                }
                return true;
              }}
            />
          )}
        </View>
      </Modal>
    </SafeAreaView>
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
    padding: 16,
    paddingBottom: 24,
  },
  emptyContentContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  
  // Header styles
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E5E5EA',
    zIndex: 10,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1A1A1A',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerButton: {
    padding: 8,
    marginLeft: 8,
  },
  
  // Search bar styles
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F2F2F7',
    borderRadius: 10,
    margin: 16,
    marginBottom: 8,
    paddingHorizontal: 12,
    height: 50,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    fontSize: 16,
    color: '#1A1A1A',
  },
  searchClearButton: {
    padding: 4,
  },
  
  // Categories styles
  categoriesContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E5E5EA',
  },
  categoriesList: {
    paddingRight: 12,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F2F2F7',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 8,
  },
  categoryChipActive: {
    backgroundColor: '#6A5ACD',
  },
  categoryIcon: {
    marginRight: 4,
  },
  categoryText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#8A8A8F',
  },
  categoryTextActive: {
    color: '#FFFFFF',
  },
  
  // Region selector styles
  regionSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F2F2F7',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginLeft: 'auto',
  },
  regionSelectorActive: {
    backgroundColor: '#EDEBFF',
  },
  regionSelectorText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#8A8A8F',
    marginHorizontal: 4,
  },
  regionSelectorTextActive: {
    color: '#6A5ACD',
  },
  
  // Regions dropdown styles
  regionsDropdown: {
    maxHeight: 200,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginHorizontal: 16,
    marginTop: -8,
    paddingVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    zIndex: 20,
  },
  regionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  regionItemActive: {
    backgroundColor: '#F7F7FF',
  },
  regionText: {
    fontSize: 16,
    color: '#1A1A1A',
  },
  regionTextActive: {
    color: '#6A5ACD',
    fontWeight: '500',
  },
  
  // Empty and loading states
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#8A8A8F',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  errorText: {
    marginTop: 16,
    fontSize: 16,
    color: '#FF3B30',
    textAlign: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    marginTop: 16,
    fontSize: 18,
    fontWeight: '600',
    color: '#1A1A1A',
    textAlign: 'center',
  },
  emptySubtext: {
    marginTop: 8,
    fontSize: 14,
    color: '#8A8A8F',
    textAlign: 'center',
    maxWidth: 300,
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#6A5ACD',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginTop: 16,
  },
  retryIcon: {
    marginRight: 6,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  
  // Footer styles
  footerLoading: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  footerLoadingText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#8A8A8F',
  },
  footerEnd: {
    padding: 16,
    alignItems: 'center',
  },
  footerEndText: {
    fontSize: 14,
    color: '#8A8A8F',
  },
  
  // WebView styles
  webViewContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
  },
  webViewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E5E5EA',
  },
  webViewBackButton: {
    padding: 8,
    marginRight: 8,
  },
  webViewTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A1A',
    marginHorizontal: 8,
  },
  webViewActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  webViewActionButton: {
    padding: 8,
    marginLeft: 8,
  },
  webView: {
    flex: 1,
  },
  webViewLoading: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
  },
  webViewLoadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#8A8A8F',
  },
});

export default NexusBytesFeed;
