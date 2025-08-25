import { useState, useEffect, useCallback, useRef } from 'react';
import { fetchNexusBytesFeed, getNexusBytesByCategory, getArticlesByRegion, getTrendingArticles } from '../services/nexusBytesService';
import { debounce } from 'lodash';

/**
 * Hook to manage Nexus Bytes feed state and data fetching
 * @param {Object} options - Options for the feed
 * @param {string} [options.category] - Category to filter by
 * @param {string} [options.region] - Region to filter by
 * @param {boolean} [options.trending] - Whether to fetch trending articles
 * @param {number} [options.limit] - Maximum number of items to fetch
 * @param {boolean} [options.autoFetch] - Whether to fetch data automatically on mount
 * @returns {Object} Feed state and methods
 */
const useNexusBytesFeed = ({
  category,
  region,
  trending = false,
  limit,
  autoFetch = true
} = {}) => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [articles, setArticles] = useState([]);
  const [hasMore, setHasMore] = useState(true);
  const [lastVisible, setLastVisible] = useState(null);
  const [initialLoadComplete, setInitialLoadComplete] = useState(false);
  
  const isMounted = useRef(true);
  
  // Reset state when dependencies change
  useEffect(() => {
    isMounted.current = true;
    setArticles([]);
    setLastVisible(null);
    setHasMore(true);
    setInitialLoadComplete(false);
    
    if (autoFetch) {
      loadArticles({ refresh: true });
    }
    
    return () => {
      isMounted.current = false;
    };
  }, [category, region, trending, limit]);
  
  // Load articles with debouncing
  const loadArticles = useCallback(debounce(async (options = {}) => {
    const { refresh = false, loadMore = false } = options;
    
    // Don't load more if already loading or no more items
    if ((loading || refreshing) || (loadMore && !hasMore)) {
      return;
    }
    
    try {
      if (refresh) {
        setRefreshing(true);
        setError(null);
      } else if (loadMore) {
        setLoading(true);
      } else {
        setLoading(true);
        setError(null);
      }
      
      let result = [];
      
      if (trending) {
        // Fetch trending articles
        result = await getTrendingArticles(limit || 10);
      } else if (category && region) {
        // Fetch by category and region
        result = await getNexusBytesByCategory(category, region);
      } else if (category) {
        // Fetch by category
        result = await getNexusBytesByCategory(category);
      } else if (region) {
        // Fetch by region
        result = await getArticlesByRegion(region);
      } else {
        // Fetch all articles
        result = await fetchNexusBytesFeed(refresh);
      }
      
      // Apply limit if specified
      if (limit) {
        result = result.slice(0, limit);
      }
      
      // Update state
      if (isMounted.current) {
        setArticles(prevArticles => {
          // If refreshing, replace the entire list
          if (refresh) {
            return result;
          }
          
          // If loading more, append to existing list
          if (loadMore) {
            // Remove any duplicates by ID
            const existingIds = new Set(prevArticles.map(item => item.id));
            const newItems = result.filter(item => !existingIds.has(item.id));
            return [...prevArticles, ...newItems];
          }
          
          // Initial load
          return result;
        });
        
        // Update pagination state
        if (result.length > 0) {
          setLastVisible(result[result.length - 1]);
          setHasMore(result.length === (limit || 25)); // Assume there are more if we got a full page
        } else {
          setHasMore(false);
        }
        
        setInitialLoadComplete(true);
      }
    } catch (err) {
      console.error('Error loading Nexus Bytes feed:', err);
      if (isMounted.current) {
        setError(err.message || 'Failed to load feed');
      }
    } finally {
      if (isMounted.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, 300), [category, region, trending, limit, loading, refreshing, hasMore]);
  
  // Handle pull-to-refresh
  const handleRefresh = useCallback(() => {
    if (!loading) {
      loadArticles({ refresh: true });
    }
  }, [loadArticles, loading]);
  
  // Handle load more
  const handleLoadMore = useCallback(() => {
    if (!loading && hasMore && !refreshing) {
      loadArticles({ loadMore: true });
    }
  }, [loadArticles, loading, hasMore, refreshing]);
  
  // Cleanup debounce on unmount
  useEffect(() => {
    return () => {
      loadArticles.cancel();
    };
  }, [loadArticles]);
  
  return {
    // State
    loading,
    refreshing,
    error,
    articles,
    hasMore,
    initialLoadComplete,
    
    // Methods
    refresh: handleRefresh,
    loadMore: handleLoadMore,
    
    // For debugging
    lastVisible
  };
};

export default useNexusBytesFeed;
