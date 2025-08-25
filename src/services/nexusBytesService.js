import { db } from '../config/firebase';
import { collection, getDocs, addDoc, query, where, orderBy, limit, serverTimestamp, writeBatch, doc, setDoc, getDoc } from 'firebase/firestore';
import { Platform, Alert } from 'react-native';
import * as Analytics from 'expo-firebase-analytics';
import { API_KEYS, ENDPOINTS, CATEGORY_KEYWORDS, REGIONS, CACHE_TTL, RSS_FEEDS } from '../config/api';
import parseRssFeed from '../utils/rssParser';
import { fetchNewsFromApi, normalizeNewsData } from './newsApiService';
import * as Network from 'expo-network';
import * as Haptics from 'expo-haptics';

// Constants
const CACHE_DURATION = 15 * 60 * 1000; // 15 minutes in milliseconds
const FEED_COLLECTION = 'nexusBytesFeed';
const ANALYTICS_COLLECTION = 'analytics_nexus_bytes';
const LAST_UPDATED_KEY = 'last_updated_nexus_bytes';
const BATCH_SIZE = 25; // Firestore batch size limit is 500 ops, but we'll be conservative

// In-memory cache
let cache = {
  data: [],
  lastUpdated: null,
  categoryCache: {},
  lastFetchAttempt: null,
  isFetching: false
};

// Track fetch state to prevent concurrent fetches
let fetchPromise = null;

/**
 * Track an analytics event
 */
const trackEvent = async (eventName, params = {}) => {
  try {
    // Add common parameters
    const eventParams = {
      ...params,
      platform: Platform.OS,
      timestamp: new Date().toISOString(),
    };

    // Log to Firebase Analytics
    await Analytics.logEvent(eventName, eventParams);
    
    // Also store in Firestore for detailed analysis
    await addDoc(collection(db, ANALYTICS_COLLECTION), {
      ...eventParams,
      event: eventName,
      createdAt: serverTimestamp()
    });
  } catch (error) {
    console.warn('Analytics error:', error);
  }
};

/**
 * Get performance metrics for API calls
 */
const withPerformanceMetrics = async (fn, metricName) => {
  const startTime = Date.now();
  let success = false;
  
  try {
    const result = await fn();
    success = true;
    return result;
  } finally {
    const duration = Date.now() - startTime;
    trackEvent('performance_metric', {
      metric_name: metricName,
      duration_ms: duration,
      success: success
    });
  }
};

/**
 * Fetch and process articles from all sources
 */
const fetchAndProcessArticles = async () => {
  try {
    const networkState = await Network.getNetworkStateAsync();
    if (!networkState.isConnected) {
      throw new Error('No internet connection');
    }

    // Fetch from NewsAPI
    const newsApiArticles = await Promise.all([
      fetchNewsFromApi('ASIA'),
      fetchNewsFromApi('ANIME'),
      fetchNewsFromApi('WESTERN')
    ]).then(results => results.flat());

    // Fetch from RSS feeds
    const rssPromises = Object.entries(RSS_FEEDS).map(async ([source, url]) => {
      try {
        const response = await fetch(url);
        const xmlText = await response.text();
        return parseRssFeed(xmlText, source, getCategoryFromSource(source));
      } catch (error) {
        console.error(`Error fetching ${source} RSS:`, error);
        return [];
      }
    });

    const rssArticles = (await Promise.all(rssPromises)).flat();
    
    // Combine and deduplicate articles
    const allArticles = [...newsApiArticles, ...rssArticles];
    const uniqueArticles = deduplicateArticles(allArticles);
    
    // Store in Firestore
    await storeArticlesInFirestore(uniqueArticles);
    
    return uniqueArticles;
  } catch (error) {
    console.error('Error in fetchAndProcessArticles:', error);
    throw error;
  }
};

/**
 * Determine category based on source
 */
const getCategoryFromSource = (source) => {
  const lowerSource = source.toLowerCase();
  
  if (lowerSource.includes('anime') || lowerSource.includes('myanimelist')) {
    return 'ANIME';
  } else if (lowerSource.includes('soompi') || lowerSource.includes('allkpop') || lowerSource.includes('jpop')) {
    return 'ASIA';
  }
  
  return 'WESTERN';
};

/**
 * Deduplicate articles by URL
 */
const deduplicateArticles = (articles) => {
  const seen = new Set();
  return articles.filter(article => {
    if (!article || !article.url) return false;
    
    const url = new URL(article.url);
    const cleanUrl = `${url.hostname}${url.pathname}`.toLowerCase();
    
    if (seen.has(cleanUrl)) return false;
    
    seen.add(cleanUrl);
    return true;
  });
};

/**
 * Store articles in Firestore with batching
 */
const storeArticlesInFirestore = async (articles) => {
  const batch = writeBatch(db);
  const now = new Date().toISOString();
  
  // Process articles in batches
  for (let i = 0; i < articles.length; i += BATCH_SIZE) {
    const batchArticles = articles.slice(i, i + BATCH_SIZE);
    
    for (const article of batchArticles) {
      if (!article.url) continue;
      
      const docRef = doc(db, FEED_COLLECTION, article.id || article.url.hashCode());
      batch.set(docRef, {
        ...article,
        updatedAt: now,
        timestamp: article.timestamp || now
      }, { merge: true });
    }
    
    await batch.commit();
    batch = writeBatch(db); // Start a new batch
  }
  
  // Update last updated timestamp
  await setDoc(doc(db, 'metadata', LAST_UPDATED_KEY), {
    lastUpdated: now
  }, { merge: true });
};

/**
 * Check if feed needs refresh
 */
const needsRefresh = async () => {
  try {
    const docRef = doc(db, 'metadata', LAST_UPDATED_KEY);
    const docSnap = await getDoc(docRef);
    
    if (!docSnap.exists()) return true;
    
    const lastUpdated = docSnap.data().lastUpdated?.toDate?.() || new Date(0);
    const now = new Date();
    const hoursSinceUpdate = (now - lastUpdated) / (1000 * 60 * 60);
    
    return hoursSinceUpdate >= 0.5; // 30 minutes
  } catch (error) {
    console.error('Error checking refresh status:', error);
    return true; // Default to refresh on error
  }
};

/**
 * Fetch feed items from the database with caching and auto-refresh
 */
export const fetchNexusBytesFeed = async (forceRefresh = false) => {
  // Prevent concurrent fetches
  if (cache.isFetching && fetchPromise) {
    return fetchPromise;
  }

  const fetchOperation = async () => {
    try {
      cache.isFetching = true;
      const now = Date.now();
      
      // Return cached data if it's still fresh
      if (!forceRefresh && cache.lastUpdated && (now - cache.lastUpdated < CACHE_DURATION)) {
        await trackEvent('cache_hit', { cache_age: now - cache.lastUpdated });
        return cache.data;
      }
      
      // Check if we need to refresh from network
      const shouldRefresh = forceRefresh || await needsRefresh();
      
      if (shouldRefresh) {
        await trackEvent('feed_refresh_attempt');
        await fetchAndProcessArticles();
      }
      
      // Get data from Firestore
      const feedQuery = query(
        collection(db, FEED_COLLECTION),
        orderBy('timestamp', 'desc'),
        limit(100) // Limit to 100 most recent items
      );
      
      const snapshot = await getDocs(feedQuery);
      const items = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));

      // Update cache
      cache = {
        data: items,
        lastUpdated: Date.now(),
        categoryCache: {},
        lastFetchAttempt: now,
        isFetching: false
      };

      await trackEvent('feed_fetch_success', { 
        item_count: items.length,
        from_cache: !shouldRefresh
      });
      
      // Haptic feedback on successful refresh
      if (shouldRefresh) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      
      return items;
    } catch (error) {
      console.error('Error in fetchNexusBytesFeed:', error);
      await trackEvent('feed_fetch_error', { 
        error: error.message,
        code: error.code
      });
      
      // Haptic feedback on error
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      
      // Return cached data if available, even if stale
      if (cache.data.length > 0) {
        return cache.data;
      }
      
      throw error;
    } finally {
      cache.isFetching = false;
      fetchPromise = null;
    }
  };
  
  // Store the promise to prevent concurrent fetches
  fetchPromise = fetchOperation();
  return fetchPromise;
};

/**
 * Get feed items filtered by category and optionally region
 */
export const getNexusBytesByCategory = async (category, region = null) => {
  return withPerformanceMetrics(async () => {
    try {
      const cacheKey = region ? `${category}_${region}` : category;
      
      // Check cache first
      if (cache.categoryCache[cacheKey]) {
        return cache.categoryCache[cacheKey];
      }

      const items = await fetchNexusBytesFeed();
      
      // Filter by category and region
      const filtered = items.filter(item => {
        const matchesCategory = item.category?.toLowerCase() === category.toLowerCase();
        const matchesRegion = !region || item.region === region;
        return matchesCategory && matchesRegion;
      });
      
      // Update category cache
      cache.categoryCache[cacheKey] = filtered;
      
      await trackEvent('category_filter', { 
        category,
        region,
        item_count: filtered.length 
      });
      
      return filtered;
    } catch (error) {
      console.error(`Error getting items for category ${category}:`, error);
      throw error;
    }
  }, `get_nexus_bytes_by_category_${category}${region ? `_${region}` : ''}`);
};

/**
 * Get trending articles (most recent and popular)
 */
export const getTrendingArticles = async (limit = 5) => {
  return withPerformanceMetrics(async () => {
    try {
      const items = await fetchNexusBytesFeed();
      
      // Simple trending algorithm: most recent with some weight to engagement
      // In a real app, you'd use actual engagement metrics
      return items
        .sort((a, b) => {
          const aScore = new Date(a.timestamp).getTime() + 
            (a.viewCount || 0) * 1000 + 
            (a.shareCount || 0) * 500;
            
          const bScore = new Date(b.timestamp).getTime() + 
            (b.viewCount || 0) * 1000 + 
            (b.shareCount || 0) * 500;
            
          return bScore - aScore;
        })
        .slice(0, limit);
    } catch (error) {
      console.error('Error getting trending articles:', error);
      throw error;
    }
  }, 'get_trending_articles');
};

/**
 * Get cached Nexus Bytes items
 */
export const getCachedNexusBytes = () => {
  return cache.data || [];
};

/**
 * Search Nexus Bytes items
 */
export const searchNexusBytes = async (query) => {
  return withPerformanceMetrics(async () => {
    try {
      const items = await fetchNexusBytesFeed();
      const searchTerm = query.toLowerCase();
      
      const results = items.filter(item => 
        item.title.toLowerCase().includes(searchTerm) || 
        (item.description && item.description.toLowerCase().includes(searchTerm))
      );
      
      await trackEvent('search_performed', { 
        query,
        result_count: results.length 
      });
      
      return results;
    } catch (error) {
      console.error('Search error:', error);
      throw error;
    }
  }, 'search_nexus_bytes');
};

/**
 * Track article view and update view count
 */
export const trackArticleView = async (articleId) => {
  try {
    if (!articleId) return;
    
    // Track the view
    await trackEvent('article_view', { article_id: articleId });
    
    // Update view count in Firestore
    const articleRef = doc(db, FEED_COLLECTION, articleId);
    await setDoc(articleRef, {
      viewCount: increment(1),
      lastViewedAt: serverTimestamp()
    }, { merge: true });
    
    // Update cache if needed
    if (cache.data) {
      const articleIndex = cache.data.findIndex(item => item.id === articleId);
      if (articleIndex !== -1) {
        cache.data[articleIndex] = {
          ...cache.data[articleIndex],
          viewCount: (cache.data[articleIndex].viewCount || 0) + 1,
          lastViewedAt: new Date().toISOString()
        };
      }
    }
  } catch (error) {
    console.error('Error tracking article view:', error);
  }
};

/**
 * Track share event and update share count
 */
export const trackShare = async (articleId, platform = 'unknown') => {
  try {
    if (!articleId) return;
    
    // Track the share
    await trackEvent('article_shared', { 
      article_id: articleId,
      platform
    });
    
    // Update share count in Firestore
    const articleRef = doc(db, FEED_COLLECTION, articleId);
    await setDoc(articleRef, {
      shareCount: increment(1),
      lastSharedAt: serverTimestamp()
    }, { merge: true });
    
    // Update cache if needed
    if (cache.data) {
      const articleIndex = cache.data.findIndex(item => item.id === articleId);
      if (articleIndex !== -1) {
        cache.data[articleIndex] = {
          ...cache.data[articleIndex],
          shareCount: (cache.data[articleIndex].shareCount || 0) + 1,
          lastSharedAt: new Date().toISOString()
        };
      }
    }
    
    // Haptic feedback
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  } catch (error) {
    console.error('Error tracking share:', error);
  }
};

/**
 * Track bookmark event
 */
export const trackBookmark = async (articleId, action) => {
  try {
    await trackEvent('article_bookmarked', { 
      article_id: articleId,
      action: action // 'added' or 'removed'
    });
  } catch (error) {
    console.error('Error tracking bookmark:', error);
  }
};

/**
 * Track feed interaction
 */
export const trackFeedInteraction = (interactionType, metadata = {}) => {
  return trackEvent(`feed_interaction_${interactionType}`, metadata);
};

/**
 * Manually trigger a feed refresh
 */
export const refreshFeed = async () => {
  try {
    await fetchNexusBytesFeed(true); // Force refresh
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    return true;
  } catch (error) {
    console.error('Error refreshing feed:', error);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    throw error;
  }
};

/**
 * Get articles by region
 */
export const getArticlesByRegion = async (region) => {
  if (!REGIONS[region]) {
    throw new Error(`Invalid region: ${region}`);
  }
  
  const items = await fetchNexusBytesFeed();
  return items.filter(item => item.region === region);
};

/**
 * Get article by ID
 */
export const getArticleById = async (id) => {
  if (!id) return null;
  
  try {
    // Check cache first
    const cachedArticle = cache.data?.find(item => item.id === id);
    if (cachedArticle) return cachedArticle;
    
    // If not in cache, fetch from Firestore
    const docRef = doc(db, FEED_COLLECTION, id);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() };
    }
    
    return null;
  } catch (error) {
    console.error('Error getting article by ID:', error);
    throw error;
  }
};

// Add hash code helper to String prototype if it doesn't exist
if (!String.prototype.hashCode) {
  String.prototype.hashCode = function() {
    let hash = 0;
    for (let i = 0; i < this.length; i++) {
      const char = this.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return hash.toString(16);
  };
}
