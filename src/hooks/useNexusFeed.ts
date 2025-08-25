import { useState, useEffect, useCallback, useRef } from 'react';
import { Alert } from 'react-native';
import { useNexusBytes } from '../contexts/NexusBytesContext';
import * as Haptics from 'expo-haptics';

export interface UseNexusFeedOptions {
  initialPageSize?: number;
  fetchMoreThreshold?: number;
  debounceTime?: number;
  enablePullToRefresh?: boolean;
  enableInfiniteScroll?: boolean;
  initialCategory?: string;
  initialRegion?: string;
  initialSearchQuery?: string;
}

const useNexusFeed = (options: UseNexusFeedOptions = {}) => {
  const {
    initialPageSize = 10,
    fetchMoreThreshold = 0.7,
    debounceTime = 300,
    enablePullToRefresh = true,
    enableInfiniteScroll = true,
    initialCategory = 'all',
    initialRegion = 'ALL',
    initialSearchQuery = '',
  } = options;

  // Get the NexusBytes context
  const {
    articles,
    loading,
    error,
    hasMore,
    category: contextCategory,
    region: contextRegion,
    searchQuery: contextSearchQuery,
    setCategory: setContextCategory,
    setRegion: setContextRegion,
    setSearchQuery: setContextSearchQuery,
    loadMoreArticles,
    refreshArticles,
    fetchArticles,
  } = useNexusBytes();

  // Local state
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [localError, setLocalError] = useState<Error | null>(null);
  const [category, setLocalCategory] = useState(initialCategory);
  const [region, setLocalRegion] = useState(initialRegion);
  const [searchQuery, setLocalSearchQuery] = useState(initialSearchQuery);
  
  // Refs for debouncing
  const debounceTimeout = useRef<NodeJS.Timeout | null>(null);
  const isMounted = useRef(true);

  // Update context when local state changes
  useEffect(() => {
    if (category !== contextCategory) {
      setContextCategory(category);
    }
  }, [category, contextCategory, setContextCategory]);

  useEffect(() => {
    if (region !== contextRegion) {
      setContextRegion(region);
    }
  }, [region, contextRegion, setContextRegion]);

  // Handle search query with debounce
  useEffect(() => {
    if (debounceTimeout.current) {
      clearTimeout(debounceTimeout.current);
    }

    debounceTimeout.current = setTimeout(() => {
      if (isMounted.current && searchQuery !== contextSearchQuery) {
        setContextSearchQuery(searchQuery);
      }
    }, debounceTime);

    return () => {
      if (debounceTimeout.current) {
        clearTimeout(debounceTimeout.current);
      }
    };
  }, [searchQuery, contextSearchQuery, setContextSearchQuery, debounceTime]);

  // Handle component unmount
  useEffect(() => {
    return () => {
      isMounted.current = false;
      if (debounceTimeout.current) {
        clearTimeout(debounceTimeout.current);
      }
    };
  }, []);

  // Handle pull-to-refresh
  const handleRefresh = useCallback(async () => {
    if (!enablePullToRefresh || isRefreshing) return;
    
    try {
      setIsRefreshing(true);
      setLocalError(null);
      
      await refreshArticles();
      
      // Add haptic feedback
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to refresh articles');
      setLocalError(error);
      console.error('Error refreshing articles:', error);
      
      // Show error alert
      Alert.alert(
        'Refresh Failed',
        'Unable to refresh articles. Please check your connection and try again.',
        [{ text: 'OK' }]
      );
    } finally {
      if (isMounted.current) {
        setIsRefreshing(false);
      }
    }
  }, [enablePullToRefresh, isRefreshing, refreshArticles]);

  // Handle infinite scroll
  const handleLoadMore = useCallback(async () => {
    if (!enableInfiniteScroll || isLoadingMore || !hasMore || loading) return;
    
    try {
      setIsLoadingMore(true);
      setLocalError(null);
      
      await loadMoreArticles();
      
      // Add subtle haptic feedback
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to load more articles');
      setLocalError(error);
      console.error('Error loading more articles:', error);
      
      // Show error toast or alert
      Alert.alert(
        'Load More Failed',
        'Unable to load more articles. Please check your connection and try again.',
        [{ text: 'OK' }]
      );
    } finally {
      if (isMounted.current) {
        setIsLoadingMore(false);
      }
    }
  }, [enableInfiniteScroll, isLoadingMore, hasMore, loading, loadMoreArticles]);

  // Handle scroll events for infinite loading
  const handleScroll = useCallback(
    (event: { nativeEvent: { contentOffset: { y: number }; layoutMeasurement: { height: number }; contentSize: { height: number } } }) => {
      if (!enableInfiniteScroll || isLoadingMore || !hasMore || loading) return;
      
      const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent;
      const isCloseToBottom = layoutMeasurement.height + contentOffset.y >= contentSize.height * fetchMoreThreshold;
      
      if (isCloseToBottom) {
        handleLoadMore();
      }
    },
    [enableInfiniteScroll, isLoadingMore, hasMore, loading, fetchMoreThreshold, handleLoadMore]
  );

  // Handle category change
  const handleCategoryChange = useCallback((newCategory: string) => {
    setLocalCategory(newCategory);
    // Reset scroll position when changing categories
    // This would typically be handled by the parent component
  }, []);

  // Handle region change
  const handleRegionChange = useCallback((newRegion: string) => {
    setLocalRegion(newRegion);
    // Reset scroll position when changing regions
    // This would typically be handled by the parent component
  }, []);

  // Handle search query change
  const handleSearch = useCallback((query: string) => {
    setLocalSearchQuery(query);
  }, []);

  // Combine local and context errors
  const combinedError = error || localError;

  // Determine if we should show a loading state
  const showInitialLoading = loading && !isRefreshing && !isLoadingMore;
  const showSkeleton = showInitialLoading && articles.length === 0;

  return {
    // State
    articles,
    loading: showInitialLoading,
    error: combinedError,
    isRefreshing,
    isLoadingMore,
    hasMore,
    category,
    region,
    searchQuery,
    showSkeleton,
    
    // Handlers
    handleRefresh,
    handleLoadMore,
    handleScroll,
    handleCategoryChange,
    handleRegionChange,
    handleSearch,
    
    // Setters
    setCategory: setLocalCategory,
    setRegion: setLocalRegion,
    setSearchQuery: setLocalSearchQuery,
    
    // Direct context actions
    refreshArticles,
    loadMoreArticles,
    fetchArticles,
  };
};

export default useNexusFeed;
