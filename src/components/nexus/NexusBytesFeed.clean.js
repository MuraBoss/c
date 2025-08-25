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
  Animated
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useNexusBytesFeed } from '../../hooks/useNexusBytesFeed';
import { shareArticle, trackArticleInteraction } from '../../utils/analytics';
import { formatRelativeTime } from '../../utils/date';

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
  const navigation = useNavigation();
  const flatListRef = useRef(null);
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedRegion, setSelectedRegion] = useState(initialRegion);
  const [webViewVisible, setWebViewVisible] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);

  const {
    articles,
    loading,
    refreshing,
    error,
    loadMore,
    refresh,
    hasMore,
  } = useNexusBytesFeed({
    category: selectedCategory,
    region: selectedRegion,
    searchQuery,
    limit,
  });

  // Handle article press
  const handleArticlePress = useCallback((article) => {
    trackArticleInteraction(article.id, 'view');
    setSelectedItem(article);
    setWebViewVisible(true);
    
    if (onArticlePress) {
      onArticlePress(article);
    } else {
      navigation.navigate('ArticleDetail', { article });
    }
  }, [navigation, onArticlePress]);

  // Handle share press
  const handleSharePress = useCallback((article) => {
    shareArticle(article);
    trackArticleInteraction(article.id, 'share');
    
    if (onSharePress) {
      onSharePress(article);
    }
  }, [onSharePress]);

  // Handle refresh
  const handleRefresh = useCallback(() => {
    if (externalOnRefresh) {
      externalOnRefresh();
    } else {
      refresh();
    }
  }, [externalOnRefresh, refresh]);

  // Handle end reached
  const handleEndReached = useCallback(() => {
    if (!loading && hasMore) {
      loadMore();
      
      if (onEndReached) {
        onEndReached();
      }
    }
  }, [loading, hasMore, loadMore, onEndReached]);

  // Handle search
  const handleSearch = useCallback((query) => {
    setSearchQuery(query);
    
    if (externalOnSearch) {
      externalOnSearch(query);
    }
  }, [externalOnSearch]);

  // Handle category change
  const handleCategoryChange = useCallback((category) => {
    setSelectedCategory(category);
    
    if (externalOnCategoryChange) {
      externalOnCategoryChange(category);
    }
    
    // Scroll to top when category changes
    flatListRef.current?.scrollToOffset({ animated: true, offset: 0 });
  }, [externalOnCategoryChange]);

  // Handle region change
  const handleRegionChange = useCallback((region) => {
    setSelectedRegion(region);
    
    if (externalOnRegionChange) {
      externalOnRegionChange(region);
    }
    
    // Scroll to top when region changes
    flatListRef.current?.scrollToOffset({ animated: true, offset: 0 });
  }, [externalOnRegionChange]);

  // Render header
  const renderHeader = useCallback(() => (
    <View style={styles.header}>
      <Text style={styles.headerTitle}>Nexus Bytes</Text>
      <View style={styles.headerActions}>
        <TouchableOpacity 
          style={styles.headerButton}
          onPress={() => {}}
        >
          <Ionicons name="bookmark-outline" size={24} color="#1A1A1A" />
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.headerButton}
          onPress={() => {}}
        >
          <Ionicons name="settings-outline" size={24} color="#1A1A1A" />
        </TouchableOpacity>
      </View>
    </View>
  ), []);

  // Render search bar
  const renderSearchBar = useCallback(() => (
    <View style={[
      styles.searchContainer,
      isSearchFocused && styles.searchContainerFocused
    ]}>
      <Ionicons 
        name="search" 
        size={20} 
        color="#8A8A8F" 
        style={styles.searchIcon} 
      />
      <TextInput
        style={styles.searchInput}
        placeholder="Search Nexus Bytes..."
        placeholderTextColor="#8A8A8F"
        value={searchQuery}
        onChangeText={handleSearch}
        onFocus={() => setIsSearchFocused(true)}
        onBlur={() => setIsSearchFocused(false)}
        returnKeyType="search"
        autoCapitalize="none"
        autoCorrect={false}
        clearButtonMode="while-editing"
      />
      {searchQuery.length > 0 && (
        <TouchableOpacity 
          style={styles.clearButton}
          onPress={() => handleSearch('')}
        >
          <Ionicons name="close-circle" size={20} color="#8A8A8F" />
        </TouchableOpacity>
      )}
    </View>
  ), [searchQuery, isSearchFocused, handleSearch]);

  // Render empty state
  const renderEmpty = useCallback(() => {
    if (loading) {
      return (
        <View style={styles.emptyContainer}>
          <ActivityIndicator size="large" color="#6A5ACD" />
          <Text style={styles.emptyText}>Loading articles...</Text>
        </View>
      );
    }

    if (error) {
      return (
        <View style={styles.emptyContainer}>
          <Ionicons 
            name="warning-outline" 
            size={48} 
            color="#FF3B30" 
            style={styles.emptyIcon} 
          />
          <Text style={styles.emptyText}>Something went wrong</Text>
          <Text style={styles.emptySubtext}>
            We couldn't load the articles. Please check your connection and try again.
          </Text>
          <TouchableOpacity 
            style={[styles.actionButton, styles.retryButton]}
            onPress={handleRefresh}
          >
            <Ionicons 
              name="refresh" 
              size={20} 
              color="#FFFFFF" 
              style={styles.retryIcon} 
            />
            <Text style={styles.retryButtonText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <View style={styles.emptyContainer}>
        <Ionicons 
          name="newspaper-outline" 
          size={48} 
          color="#D1D1D6" 
          style={styles.emptyIcon} 
        />
        <Text style={styles.emptyText}>No articles found</Text>
        <Text style={styles.emptySubtext}>
          {searchQuery 
            ? 'Try a different search term or check back later for new content.'
            : 'Check back later for new content.'
          }
        </Text>
      </View>
    );
  }, [loading, error, searchQuery, handleRefresh]);

  // Render footer
  const renderFooter = useCallback(() => {
    if (!loading || !hasMore) return null;
    
    return (
      <View style={styles.footer}>
        <ActivityIndicator size="small" color="#6A5ACD" />
        <Text style={styles.loadingText}>Loading more articles...</Text>
      </View>
    );
  }, [loading, hasMore]);

  return (
    <KeyboardAvoidingView 
      style={[styles.container, style]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
    >
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      
      {showHeader && (
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          {renderHeader()}
        </TouchableWithoutFeedback>
      )}
      
      <FlatList
        ref={flatListRef}
        data={articles}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.articleCard}
            onPress={() => handleArticlePress(item)}
            activeOpacity={0.8}
          >
            <View style={styles.articleImageContainer}>
              {/* Add your image component here */}
              <View style={styles.articleImage} />
              <View style={styles.articleCategory}>
                <Text style={styles.articleCategoryText}>
                  {item.category || 'News'}
                </Text>
              </View>
            </View>
            <View style={styles.articleContent}>
              <Text style={styles.articleTitle} numberOfLines={2}>
                {item.title}
              </Text>
              <Text style={styles.articleDescription} numberOfLines={3}>
                {item.description}
              </Text>
              <View style={styles.articleMeta}>
                <Text style={styles.articleSource}>
                  {item.source}
                </Text>
                <Text style={styles.articleTime}>
                  {formatRelativeTime(item.publishedAt)}
                </Text>
              </View>
            </View>
          </TouchableOpacity>
        )}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.contentContainer,
          contentContainerStyle,
          articles.length === 0 && styles.emptyContentContainer
        ]}
        refreshControl={refreshing ? (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={['#6A5ACD']}
            tintColor="#6A5ACD"
            progressBackgroundColor="#FFFFFF"
            title="Refreshing..."
            titleColor="#6A5ACD"
          />
        ) : undefined}
        ListHeaderComponent={
          <>
            {!showHeader && renderHeader()}
            {showSearch && renderSearchBar()}
            {ListHeaderComponent}
          </>
        }
        ListEmptyComponent={ListEmptyComponent || renderEmpty()}
        ListFooterComponent={ListFooterComponent || renderFooter()}
        onEndReached={handleEndReached}
        onEndReachedThreshold={0.3}
        initialNumToRender={8}
        maxToRenderPerBatch={5}
        updateCellsBatchingPeriod={50}
        windowSize={11}
        removeClippedSubviews={true}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={true}
        {...flatListProps}
      />
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  // Container styles
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  contentContainer: {
    paddingBottom: 24,
  },
  emptyContentContainer: {
    flex: 1,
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
    fontFamily: 'Inter-Bold',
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
    margin: 16,
    marginTop: 8,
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
    fontSize: 16,
    fontFamily: 'Inter-Regular',
  },
  clearButton: {
    padding: 4,
    marginLeft: 4,
  },
  
  // Article card styles
  articleCard: {
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    overflow: 'hidden',
  },
  articleImageContainer: {
    width: '100%',
    aspectRatio: 16/9,
    backgroundColor: '#F5F5F7',
    position: 'relative',
  },
  articleImage: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#E5E5EA',
  },
  articleCategory: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: 'rgba(106, 90, 205, 0.9)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 4,
  },
  articleCategoryText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
    fontFamily: 'Inter-SemiBold',
  },
  articleContent: {
    padding: 16,
  },
  articleTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 8,
    fontFamily: 'Inter-SemiBold',
    lineHeight: 24,
  },
  articleDescription: {
    fontSize: 14,
    color: '#666666',
    marginBottom: 12,
    fontFamily: 'Inter-Regular',
    lineHeight: 20,
  },
  articleMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  articleSource: {
    fontSize: 12,
    color: '#8A8A8F',
    fontFamily: 'Inter-Medium',
  },
  articleTime: {
    fontSize: 12,
    color: '#8A8A8F',
    fontFamily: 'Inter-Regular',
  },
  
  // Empty and loading states
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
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
  
  // Action buttons
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#6A5ACD',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    minWidth: 120,
  },
  retryButton: {
    backgroundColor: '#6A5ACD',
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontFamily: 'Inter-SemiBold',
    fontSize: 15,
    lineHeight: 20,
  },
  retryIcon: {
    marginRight: 8,
  },
  
  // Footer
  footer: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 8,
    fontSize: 14,
    color: '#8A8A8F',
    fontFamily: 'Inter-Regular',
  },
});

export default NexusBytesFeed;
