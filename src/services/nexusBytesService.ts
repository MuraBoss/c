import { Platform } from 'react-native';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../firebase';
import { 
  collection, 
  addDoc, 
  getDocs, 
  query, 
  where, 
  orderBy, 
  limit, 
  serverTimestamp, 
  doc, 
  updateDoc,
  Timestamp
} from 'firebase/firestore';
import { 
  NexusBytesItem, 
  NexusBytesSource, 
  RegionCode, 
  NexusBytesCategory,
  RssFeedItem
} from '../types/nexusBytes';
import { NEWS_API_CONFIG } from '../config/newsApi';
import { RSS_FEEDS, RssSource } from '../config/rssFeeds';
import { fetchRssFeed, rssItemToNexusBytes } from '../utils/rssParser';
import { fetchNewsApiArticles } from './newsApiService';

// Cache for storing fetched data
const memoryCache = new Map<string, { data: NexusBytesItem[]; timestamp: number }>();
const CACHE_TTL = 10 * 60 * 1000; // 10 minutes cache TTL

// Default sources configuration
const DEFAULT_SOURCES: NexusBytesSource[] = [
  {
    id: 'newsapi',
    name: 'NewsAPI',
    url: 'https://newsapi.org',
    type: 'api',
    category: 'asia',
    active: true,
    priority: 1,
    fetchFrequency: 30, // minutes
    rateLimit: {
      requests: 100,
      perSeconds: 86400 // 1 day
    }
  },
  ...Object.entries(RSS_FEEDS).map(([id, feed]) => ({
    id,
    name: feed.name,
    url: feed.url,
    type: 'rss' as const,
    category: feed.category as NexusBytesCategory,
    region: feed.region as RegionCode,
    active: true,
    priority: 2, // Lower priority than NewsAPI
    fetchFrequency: 60, // minutes
  }))
];

// Get active sources by category
const getActiveSources = (category?: NexusBytesCategory, region?: RegionCode): NexusBytesSource[] => {
  return DEFAULT_SOURCES.filter(source => {
    if (!source.active) return false;
    if (category && source.category !== category) return false;
    if (region && region !== 'GLOBAL' && source.region && source.region !== region) return false;
    return true;
  });
};

/**
 * Fetches articles from all active sources
 */
export const fetchNexusBytesFeed = async (
  category?: NexusBytesCategory,
  region?: RegionCode,
  page: number = 1,
  pageSize: number = 20
): Promise<NexusBytesItem[]> => {
  try {
    const cacheKey = `feed:${category || 'all'}:${region || 'all'}:${page}:${pageSize}`;
    const now = Date.now();
    
    // Check cache first
    const cached = memoryCache.get(cacheKey);
    if (cached && now - cached.timestamp < CACHE_TTL) {
      return cached.data;
    }
    
    // Get active sources based on filters
    const activeSources = getActiveSources(category, region);
    
    // Fetch from all active sources in parallel
    const fetchPromises = activeSources.map(source => {
      if (source.type === 'api') {
        return fetchNewsApiArticles(
          category || 'asia',
          region,
          page,
          pageSize
        );
      } else {
        return fetchRssFeed(source.url).then(items => 
          items.map(item => 
            rssItemToNexusBytes(
              item, 
              source.id, 
              source.category, 
              source.region
            )
          )
        );
      }
    });
    
    // Wait for all fetches to complete
    const results = await Promise.allSettled(fetchPromises);
    
    // Process results
    let allItems: NexusBytesItem[] = [];
    
    results.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        allItems = [...allItems, ...result.value];
      } else {
        console.error(
          `Failed to fetch from source ${activeSources[index].name}:`,
          result.reason
        );
      }
    });
    
    // Deduplicate by URL
    const uniqueItems = Array.from(
      new Map(allItems.map(item => [item.url, item])).values()
    );
    
    // Sort by date (newest first)
    const sortedItems = uniqueItems.sort((a, b) => 
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
    
    // Apply pagination
    const startIndex = (page - 1) * pageSize;
    const paginatedItems = sortedItems.slice(startIndex, startIndex + pageSize);
    
    // Update cache
    memoryCache.set(cacheKey, { data: paginatedItems, timestamp: now });
    
    // Update Firebase cache in the background
    updateFirebaseCache(paginatedItems).catch(console.error);
    
    return paginatedItems;
  } catch (error) {
    console.error('Error in fetchNexusBytesFeed:', error);
    throw error;
  }
};
      id: article.url || uuidv4(),
      title: article.title || 'No title',
      description: article.description ? 
        article.description.substring(0, UI_CONFIG.MAX_DESCRIPTION_LENGTH) : 
        'No description available',
      image: article.urlToImage || UI_CONFIG.DEFAULT_IMAGE,
      source: article.source?.name || 'Unknown Source',
      url: article.url,
      timestamp: article.publishedAt || new Date().toISOString(),
      category: category as 'Asia' | 'Anime' | 'Western',
      author: article.author,
      content: article.content
    }));
  } catch (error) {
    console.error('Error fetching from NewsAPI:', error);
    return [];
  }
};

/**
 * Fetches and parses an RSS feed
 */
const fetchFromRSS = async (source: NexusBytesSource): Promise<NexusBytesItem[]> => {
  try {
    const response = await fetch(source.url);
    const xml = await response.text();
    
    return new Promise((resolve, reject) => {
      parseString(xml, (err, result) => {
        if (err) {
          reject(err);
          return;
        }

        const items = result?.rss?.channel?.[0]?.item || [];
        const parsedItems: NexusBytesItem[] = items.map((item: any) => {
          // Handle different RSS formats
          const title = item.title?.[0] || 'No title';
          const description = item.description?.[0] ? 
            item.description[0].substring(0, UI_CONFIG.MAX_DESCRIPTION_LENGTH) : 
            'No description available';

/**
 * Updates the Firebase cache with new items
 */
const updateFirebaseCache = async (items: NexusBytesItem[]): Promise<void> => {
  try {
    if (!items.length) return;
    
    const batch = [];
    const now = serverTimestamp();
    
    for (const item of items) {
      const docRef = doc(db, 'nexusBytesCache', item.id);
      batch.push(
        updateDoc(docRef, {
          ...item,
          updatedAt: now,
          expiresAt: Timestamp.fromDate(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)) // 7 days
        }, { merge: true })
      );
    }
    
    await Promise.all(batch);
  } catch (error) {
    console.error('Error updating Firebase cache:', error);
    throw error;
  }
};

/**
 * Fetches items from Firebase cache
 */
export const getCachedNexusBytes = async (
  limit: number = 50,
  category?: NexusBytesCategory,
  region?: RegionCode
): Promise<NexusBytesItem[]> => {
  try {
    const conditions = [
      where('expiresAt', '>', Timestamp.now())
    ];
    
    if (category) {
      conditions.push(where('category', '==', category));
    }
    
    if (region && region !== 'GLOBAL') {
      conditions.push(where('region', '==', region));
    }
    
    const q = query(
      collection(db, 'nexusBytesCache'),
      ...conditions,
      orderBy('timestamp', 'desc'),
      limit(limit)
    );
    
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as NexusBytesItem));
  } catch (error) {
    console.error('Error getting cached Nexus Bytes:', error);
    return [];
  }
};

/**
 * Searches Nexus Bytes items by keyword
 */
export const searchNexusBytes = async (
  query: string, 
  category?: NexusBytesCategory,
  region?: RegionCode
): Promise<NexusBytesItem[]> => {
  try {
    // First try to get from cache
    const allItems = await getCachedNexusBytes(100, category, region);
    const searchTerm = query.toLowerCase().trim();
    
    if (!searchTerm) return allItems;
    
    return allItems.filter(item => 
      item.title.toLowerCase().includes(searchTerm) || 
      (item.description || '').toLowerCase().includes(searchTerm) ||
      (item.content || '').toLowerCase().includes(searchTerm) ||
      (item.keywords || []).some(kw => kw.toLowerCase().includes(searchTerm))
    );
  } catch (error) {
    console.error('Error searching Nexus Bytes:', error);
    return [];
  }
};

/**
 * Gets items by category with pagination
 */
export const getNexusBytesByCategory = async (
  category: NexusBytesCategory,
  page: number = 1,
  pageSize: number = 20
): Promise<NexusBytesItem[]> => {
  try {
    const cacheKey = `category:${category}:${page}:${pageSize}`;
    const now = Date.now();
    
    // Check memory cache
    const cached = memoryCache.get(cacheKey);
    if (cached && now - cached.timestamp < CACHE_TTL) {
      return cached.data;
    }
    
    // Try to get from Firebase cache first
    const cachedItems = await getCachedNexusBytes(page * pageSize, category);
    
    if (cachedItems.length >= page * pageSize) {
      const startIndex = (page - 1) * pageSize;
      const paginatedItems = cachedItems.slice(startIndex, startIndex + pageSize);
      memoryCache.set(cacheKey, { data: paginatedItems, timestamp: now });
      return paginatedItems;
    }
    
    // If not enough cached items, fetch from sources
    return fetchNexusBytesFeed(category, undefined, page, pageSize);
  } catch (error) {
    console.error(`Error getting Nexus Bytes for category ${category}:`, error);
    return [];
  }
};

/**
 * Gets items by region with pagination
 */
export const getNexusBytesByRegion = async (
  region: RegionCode,
  page: number = 1,
  pageSize: number = 20
): Promise<NexusBytesItem[]> => {
  try {
    const cacheKey = `region:${region}:${page}:${pageSize}`;
    const now = Date.now();
    
    // Check memory cache
    const cached = memoryCache.get(cacheKey);
    if (cached && now - cached.timestamp < CACHE_TTL) {
      return cached.data;
    }
    
    // Try to get from Firebase cache first
    const cachedItems = await getCachedNexusBytes(page * pageSize, undefined, region);
    
    if (cachedItems.length >= page * pageSize) {
      const startIndex = (page - 1) * pageSize;
      const paginatedItems = cachedItems.slice(startIndex, startIndex + pageSize);
      memoryCache.set(cacheKey, { data: paginatedItems, timestamp: now });
      return paginatedItems;
    }
    
    // If not enough cached items, fetch from sources
    return fetchNexusBytesFeed(undefined, region, page, pageSize);
  } catch (error) {
    console.error(`Error getting Nexus Bytes for region ${region}:`, error);
    return [];
  }
};

/**
 * Gets a single article by ID
 */
export const getArticleById = async (id: string): Promise<NexusBytesItem | null> => {
  try {
    // Check memory cache first
    for (const [_, { data }] of memoryCache.entries()) {
      const found = data.find(item => item.id === id);
      if (found) return found;
    }
    
    // Check Firebase cache
    const docRef = doc(db, 'nexusBytesCache', id);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() } as NexusBytesItem;
    }
    
    return null;
  } catch (error) {
    console.error(`Error getting article ${id}:`, error);
    return null;
  }
};

export default {
  fetchNexusBytesFeed,
  getCachedNexusBytes,
  searchNexusBytes,
  getNexusBytesByCategory,
  getNexusBytesByRegion,
  getArticleById
};
