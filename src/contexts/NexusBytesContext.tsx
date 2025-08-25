import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { NexusBytesItem, NexusBytesCategory, RegionCode } from '../types/nexusBytes';
import * as nexusBytesService from '../services/nexusBytesService';

type NexusBytesContextType = {
  // State
  items: NexusBytesItem[];
  loading: boolean;
  error: string | null;
  refreshing: boolean;
  hasMore: boolean;
  currentPage: number;
  currentCategory: NexusBytesCategory | null;
  currentRegion: RegionCode | null;
  searchQuery: string;
  
  // Actions
  fetchFeed: (options?: {
    category?: NexusBytesCategory;
    region?: RegionCode;
    page?: number;
    searchQuery?: string;
    refresh?: boolean;
  }) => Promise<void>;
  
  refreshFeed: () => Promise<void>;
  loadMore: () => Promise<void>;
  setCategory: (category: NexusBytesCategory | null) => void;
  setRegion: (region: RegionCode | null) => void;
  setSearchQuery: (query: string) => void;
  getArticleById: (id: string) => Promise<NexusBytesItem | null>;
};

const NexusBytesContext = createContext<NexusBytesContextType | undefined>(undefined);

const PAGE_SIZE = 10;

export const NexusBytesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<NexusBytesItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [hasMore, setHasMore] = useState<boolean>(true);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [currentCategory, setCurrentCategory] = useState<NexusBytesCategory | null>(null);
  const [currentRegion, setCurrentRegion] = useState<RegionCode | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isInitialLoad, setIsInitialLoad] = useState<boolean>(true);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);

  // Load initial data
  useEffect(() => {
    if (isInitialLoad) {
      fetchFeed({ page: 1 });
      setIsInitialLoad(false);
    }
  }, [isInitialLoad]);

  // Main fetch function
  const fetchFeed = useCallback(async ({
    category = currentCategory,
    region = currentRegion,
    page = 1,
    searchQuery: search = searchQuery,
    refresh = false,
  } = {}) => {
    // Don't fetch if we're already loading and not refreshing
    if (loading && !refresh) return;
    
    try {
      // Set loading states
      if (refresh) {
        setRefreshing(true);
      } else if (page === 1) {
        setLoading(true);
      } else {
        setIsLoadingMore(true);
      }
      
      setError(null);
      
      let fetchedItems: NexusBytesItem[] = [];
      
      if (search) {
        // Search mode
        fetchedItems = await nexusBytesService.searchNexusBytes(
          search,
          category || undefined,
          region || undefined
        );
        setHasMore(false); // Search doesn't support pagination
      } else if (category) {
        // Category view
        fetchedItems = await nexusBytesService.getNexusBytesByCategory(
          category,
          page,
          PAGE_SIZE
        );
        setHasMore(fetchedItems.length === PAGE_SIZE);
      } else if (region) {
        // Region view
        fetchedItems = await nexusBytesService.getNexusBytesByRegion(
          region,
          page,
          PAGE_SIZE
        );
        setHasMore(fetchedItems.length === PAGE_SIZE);
      } else {
        // Default feed
        fetchedItems = await nexusBytesService.fetchNexusBytesFeed(
          undefined,
          undefined,
          page,
          PAGE_SIZE
        );
        setHasMore(fetchedItems.length === PAGE_SIZE);
      }
      
      // Update items based on pagination
      if (page === 1) {
        setItems(fetchedItems);
      } else {
        setItems(prevItems => {
          // Create a map to avoid duplicates
          const itemsMap = new Map(prevItems.map(item => [item.id, item]));
          fetchedItems.forEach(item => itemsMap.set(item.id, item));
          return Array.from(itemsMap.values());
        });
      }
      
      setCurrentPage(page);
    } catch (err) {
      console.error('Error fetching Nexus Bytes feed:', err);
      setError(err instanceof Error ? err.message : 'Failed to load feed');
    } finally {
      setLoading(false);
      setRefreshing(false);
      setIsLoadingMore(false);
    }
  }, [currentCategory, currentRegion, loading, searchQuery]);

  // Refresh feed
  const refreshFeed = useCallback(async () => {
    await fetchFeed({ page: 1, refresh: true });
  }, [fetchFeed]);

  // Load more items
  const loadMore = useCallback(async () => {
    if (loading || refreshing || isLoadingMore || !hasMore || searchQuery) return;
    await fetchFeed({ page: currentPage + 1 });
  }, [loading, refreshing, isLoadingMore, hasMore, searchQuery, currentPage, fetchFeed]);

  // Get single article by ID
  const getArticleById = useCallback(async (id: string): Promise<NexusBytesItem | null> => {
    try {
      // Check if we already have the article in state
      const existingItem = items.find(item => item.id === id);
      if (existingItem) return existingItem;
      
      // If not, try to fetch it
      return await nexusBytesService.getArticleById(id);
    } catch (err) {
      console.error(`Error getting article ${id}:`, err);
      return null;
    }
  }, [items]);

  // Handle category change
  const handleCategoryChange = useCallback((category: NexusBytesCategory | null) => {
    setCurrentCategory(category);
    fetchFeed({ category, page: 1 });
  }, [fetchFeed]);

  // Handle region change
  const handleRegionChange = useCallback((region: RegionCode | null) => {
    setCurrentRegion(region);
    fetchFeed({ region, page: 1 });
  }, [fetchFeed]);

  // Handle search query change with debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery.trim() === '' && !isInitialLoad) {
        fetchFeed({ page: 1 });
      } else if (searchQuery.trim().length >= 2) {
        fetchFeed({ searchQuery, page: 1 });
      }
    }, 500);
    
    return () => clearTimeout(timer);
  }, [searchQuery, isInitialLoad, fetchFeed]);

  const value = {
    // State
    items,
    loading,
    error,
    refreshing,
    hasMore,
    currentPage,
    currentCategory,
    currentRegion,
    searchQuery,
    
    // Actions
    fetchFeed,
    refreshFeed,
    loadMore,
    setCategory: handleCategoryChange,
    setRegion: handleRegionChange,
    setSearchQuery,
    getArticleById,
  };

  return (
    <NexusBytesContext.Provider value={value}>
      {children}
    </NexusBytesContext.Provider>
  );
};

export const useNexusBytes = (): NexusBytesContextType => {
  const context = useContext(NexusBytesContext);
  if (context === undefined) {
    throw new Error('useNexusBytes must be used within a NexusBytesProvider');
  }
  return context;
};

export default NexusBytesContext;
