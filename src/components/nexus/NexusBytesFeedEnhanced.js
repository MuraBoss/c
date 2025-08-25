import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  TouchableOpacity, 
  Image, 
  RefreshControl,
  ActivityIndicator,
  Dimensions,
  Platform,
  Animated,
  Alert,
  ImageBackground
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { WebView } from 'react-native-webview';
import * as WebBrowser from 'expo-web-browser';
import { useFocusEffect } from '@react-navigation/native';
import { Skeleton } from '@rneui/themed';

// Services
import { 
  fetchNexusBytesFeed,
  trackArticleView,
  trackShare,
  toggleBookmark,
  getBookmarkedArticles,
  trackFeedInteraction
} from '../../services/nexusBytesEnhanced';

// Config & Utils
import { 
  getCategoryColor,
  formatRelativeTime
} from '../../config/nexusBytesConfig';
import { addXP } from '../../services/xpService';

// Constants
const { width } = Dimensions.get('window');
const ITEM_HEIGHT = 280;
const LOADING_ITEMS = 6; // Number of skeleton loaders to show

const NexusBytesFeed = ({ 
  activeCategory = 'all',
  activeRegion = 'all',
  searchQuery = '',
  showBookmarks = false
}) => {
  // Refs
  const flatListRef = useRef(null);
  const scrollY = useRef(new Animated.Value(0)).current;
  
  // State
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);
  const [webViewVisible, setWebViewVisible] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [bookmarkedItems, setBookmarkedItems] = useState(new Set());
  const [isInitialLoad, setIsInitialLoad] = useState(true);

  // Fetch data when component mounts or filters change
  const loadData = useCallback(async (isRefreshing = false, isLoadMore = false) => {
    try {
      // Reset states based on load type
      setError(null);
      
      if (isRefreshing) {
        setRefreshing(true);
      } else if (!isLoadMore) {
        setLoading(true);
        setPage(1);
        setHasMore(true);
      } else {
        setLoadingMore(true);
      }
      
      // If showing bookmarks, load them instead of regular feed
      if (showBookmarks) {
        const bookmarks = await getBookmarkedArticles();
        setItems(bookmarks);
        setHasMore(false);
        return;
      }
      
      // Fetch data with current filters
      const result = await fetchNexusBytesFeed({
        category: activeCategory === 'all' ? undefined : activeCategory,
        region: activeRegion === 'all' ? undefined : activeRegion,
        query: searchQuery || undefined,
        page: isLoadMore ? page + 1 : 1,
        forceRefresh: isRefreshing
      });
      
      // Update items based on whether we're loading more or refreshing
      if (isLoadMore) {
        setItems(prevItems => [...prevItems, ...result.items]);
        setPage(prevPage => prevPage + 1);
      } else {
        setItems(result.items);
      }
      
      setHasMore(result.hasMore);
      
      // Track the feed load in analytics if it's the initial load
      if (isInitialLoad) {
        trackFeedInteraction('feed_loaded', { 
          category: activeCategory,
          region: activeRegion,
          hasSearchQuery: !!searchQuery
        });
        setIsInitialLoad(false);
      }
      
    } catch (err) {
      console.error('Error loading data:', err);
      setError('Failed to load content. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  }, [activeCategory, activeRegion, searchQuery, showBookmarks, page, isInitialLoad]);

  // Handle pull-to-refresh
  const onRefresh = useCallback(() => {
    loadData(true);
  }, [loadData]);
  
  // Handle loading more data when scrolling
  const onEndReached = useCallback(() => {
    if (!loading && !loadingMore && hasMore && !showBookmarks) {
      loadData(false, true);
    }
  }, [loading, loadingMore, hasMore, loadData, showBookmarks]);
  
  // Load data when component mounts or when filters change
  useEffect(() => {
    loadData();
  }, [activeCategory, activeRegion, searchQuery, showBookmarks]);
  
  // Refresh data when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadData();
      
      // Load bookmarks if needed
      if (showBookmarks) {
        getBookmarkedArticles().then(bookmarks => {
          setBookmarkedItems(new Set(bookmarks.map(b => b.articleId)));
        });
      }
      
      return () => {
        // Cleanup if needed
      };
    }, [loadData, showBookmarks])
  );
  
  // Toggle bookmark for an article
  const handleToggleBookmark = async (item) => {
    try {
      const wasBookmarked = bookmarkedItems.has(item.id);
      const success = await toggleBookmark(item, wasBookmarked);
      
      if (success) {
        // Update local state
        const newBookmarks = new Set(bookmarkedItems);
        if (wasBookmarked) {
          newBookmarks.delete(item.id);
        } else {
          newBookmarks.add(item.id);
        }
        setBookmarkedItems(newBookmarks);
        
        // Award XP for bookmarking
        if (!wasBookmarked) {
          await addXP(5, 'article_bookmarked');
        }
      }
    } catch (error) {
      console.error('Error toggling bookmark:', error);
    }
  };
  
  // Share article
  const handleShare = async (item) => {
    try {
      await trackShare(item, 'app');
      // Native share dialog would go here
      // For now, we'll just show an alert
      Alert.alert(
        'Share Article',
        `Share ${item.title}?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Share', 
            onPress: () => {
              // Actual sharing implementation would go here
              console.log('Sharing:', item.url);
            }
          },
        ]
      );
    } catch (error) {
      console.error('Error sharing article:', error);
    }
  };
  
  // Open article in WebView
  const openArticle = (item) => {
    trackArticleView(item);
    setSelectedItem(item);
    setWebViewVisible(true);
  };
  
  // Render loading skeleton
  const renderLoadingItem = () => (
    <View style={styles.skeletonItem}>
      <Skeleton 
        width={width - 32} 
        height={ITEM_HEIGHT - 16} 
        style={styles.skeleton}
        animation="wave"
      />
    </View>
  );
  
  // Render article item
  const renderItem = ({ item, index }) => {
    const isBookmarked = bookmarkedItems.has(item.id);
    const inputRange = [
      -1,
      0,
      ITEM_HEIGHT * index,
      ITEM_HEIGHT * (index + 2)
    ];
    
    const opacity = scrollY.interpolate({
      inputRange,
      outputRange: [1, 1, 1, 0],
    });
    
    const scale = scrollY.interpolate({
      inputRange,
      outputRange: [1, 1, 1, 0.9],
    });
    
    return (
      <Animated.View 
        style={[
          styles.itemContainer, 
          { 
            opacity,
            transform: [{ scale }]
          }
        ]}
      >
        <TouchableOpacity 
          activeOpacity={0.9} 
          onPress={() => openArticle(item)}
          style={styles.touchable}
        >
          <ImageBackground
            source={{ uri: item.image || 'https://via.placeholder.com/600x400' }}
            style={styles.image}
            imageStyle={styles.imageStyle}
            resizeMode="cover"
          >
            <LinearGradient
              colors={['transparent', 'rgba(0,0,0,0.7)']}
              style={styles.gradient}
            >
              <View style={styles.categoryContainer}>
                <View style={[
                  styles.categoryBadge, 
                  { backgroundColor: getCategoryColor(item.category) }
                ]}>
                  <Text style={styles.categoryText}>
                    {item.category || 'General'}
                  </Text>
                </View>
                <View style={styles.timeContainer}>
                  <Ionicons name="time-outline" size={12} color="rgba(255,255,255,0.7)" />
                  <Text style={styles.timeText}>
                    {formatRelativeTime(item.publishedAt || item.timestamp)}
                  </Text>
                </View>
              </View>
              
              <View style={styles.contentContainer}>
                <Text style={styles.title} numberOfLines={2}>
                  {item.title}
                </Text>
                <Text style={styles.description} numberOfLines={2}>
                  {item.description}
                </Text>
                <View style={styles.footer}>
                  <Text style={styles.source}>
                    {item.source?.name || item.source || 'Unknown Source'}
                  </Text>
                  <View style={styles.actions}>
                    <TouchableOpacity 
                      style={styles.actionButton}
                      onPress={(e) => {
                        e.stopPropagation();
                        handleToggleBookmark(item);
                      }}
                    >
                      <Ionicons 
                        name={isBookmarked ? 'bookmark' : 'bookmark-outline'} 
                        size={20} 
                        color={isBookmarked ? '#FFD700' : 'white'} 
                      />
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={styles.actionButton}
                      onPress={(e) => {
                        e.stopPropagation();
                        handleShare(item);
                      }}
                    >
                      <Ionicons name="share-social-outline" size={20} color="white" />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </LinearGradient>
          </ImageBackground>
        </TouchableOpacity>
      </Animated.View>
    );
  };
  
  // Render footer with loading indicator or end of list message
  const renderFooter = () => {
    if (loadingMore) {
      return (
        <View style={styles.footerContainer}>
          <ActivityIndicator size="small" color="#8A2BE2" />
        </View>
      );
    }
    
    if (!hasMore && items.length > 0) {
      return (
        <View style={styles.footerContainer}>
          <Text style={styles.endOfListText}>No more articles to load</Text>
        </View>
      );
    }
    
    return null;
  };
  
  // Render error state
  const renderError = () => (
    <View style={styles.errorContainer}>
      <Ionicons name="sad-outline" size={48} color="#8A2BE2" />
      <Text style={styles.errorText}>
        {error || 'Failed to load content'}
      </Text>
      <TouchableOpacity 
        style={styles.retryButton}
        onPress={() => loadData(true)}
      >
        <Text style={styles.retryButtonText}>Try Again</Text>
      </TouchableOpacity>
    </View>
  );
  
  // Render empty state
  const renderEmpty = () => {
    if (loading) return null;
    
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="newspaper-outline" size={64} color="#8A2BE2" />
        <Text style={styles.emptyText}>
          {showBookmarks 
            ? 'No bookmarked articles yet' 
            : searchQuery 
              ? 'No articles found matching your search'
              : 'No articles available at the moment'}
        </Text>
        <TouchableOpacity 
          style={styles.retryButton}
          onPress={() => loadData(true)}
        >
          <Text style={styles.retryButtonText}>
            {showBookmarks ? 'Refresh' : 'Refresh Feed'}
          </Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* WebView Modal for Article Content */}
      {webViewVisible && selectedItem && (
        <View style={StyleSheet.absoluteFill}>
          <WebView 
            source={{ uri: selectedItem.url }}
            style={styles.webview}
            startInLoadingState={true}
            renderLoading={() => (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#8A2BE2" />
              </View>
            )}
            onError={(syntheticEvent) => {
              const { nativeEvent } = syntheticEvent;
              console.warn('WebView error: ', nativeEvent);
              Alert.alert(
                'Error Loading Article',
                'Unable to load the article. Would you like to open it in your browser instead?',
                [
                  { text: 'Cancel', style: 'cancel' },
                  { 
                    text: 'Open in Browser', 
                    onPress: () => Linking.openURL(selectedItem.url)
                  },
                ]
              );
            }}
          />
          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => setWebViewVisible(false)}
          >
            <Ionicons name="close" size={28} color="white" />
          </TouchableOpacity>
        </View>
      )}
      
      {/* Main Feed */}
      {!webViewVisible && (
        <Animated.FlatList
          ref={flatListRef}
          data={loading && items.length === 0 ? Array(LOADING_ITEMS).fill({}) : items}
          renderItem={loading && items.length === 0 ? renderLoadingItem : renderItem}
          keyExtractor={(item, index) => item.id || `loading-${index}`}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#8A2BE2"
              colors={['#8A2BE2']}
              progressBackgroundColor="#1E1E2D"
            />
          }
          ListEmptyComponent={renderEmpty()}
          ListFooterComponent={renderFooter()}
          onEndReached={onEndReached}
          onEndReachedThreshold={0.5}
          scrollEventThrottle={16}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { y: scrollY } } }],
            { useNativeDriver: true }
          )}
          initialNumToRender={4}
          maxToRenderPerBatch={6}
          updateCellsBatchingPeriod={100}
          windowSize={10}
          removeClippedSubviews={true}
        />
      )}
      
      {/* Error Message Overlay */}
      {error && !loading && (
        <View style={styles.errorOverlay}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  // Container styles
  container: {
    flex: 1,
    backgroundColor: '#0F0F1A',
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
    color: 'white',
    fontSize: 16,
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 24,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  errorText: {
    color: 'white',
    fontSize: 16,
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 24,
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
    backgroundColor: '#8A2BE2',
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 20,
  },
  retryButtonText: {
    color: 'white',
    fontWeight: '600',
  },
  
  // WebView styles
  webview: {
    flex: 1,
    backgroundColor: '#0F0F1A',
  },
  closeButton: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 48 : 16,
    right: 16,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
  },
  
  // Footer styles
  footerContainer: {
    padding: 16,
    alignItems: 'center',
  },
  endOfListText: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 14,
    textAlign: 'center',
  },
  loadingMoreContainer: {
    padding: 16,
  },
});

export default NexusBytesFeed;
