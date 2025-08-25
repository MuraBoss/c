import { db, auth } from '../config/firebase';
import { 
  collection, 
  getDocs, 
  addDoc, 
  query, 
  where, 
  orderBy, 
  limit, 
  serverTimestamp, 
  doc, 
  setDoc, 
  getDoc, 
  updateDoc, 
  arrayUnion, 
  arrayRemove,
  increment
} from 'firebase/firestore';
import { Platform, Alert } from 'react-native';
import * as Analytics from 'expo-firebase-analytics';
import * as FileSystem from 'expo-file-system';
import { v4 as uuidv4 } from 'uuid';

// Config
import { API_CONFIG, CATEGORIES, ANALYTICS_EVENTS } from '../config/nexusBytesConfig';
import { 
  fetchFromNewsAPI, 
  fetchRSSFeed, 
  filterByKeywords, 
  deduplicateItems, 
  sortByDate, 
  formatRelativeTime,
  getUserRegion
} from '../utils/nexusBytesUtils';
import { addXP } from './xpService';

// Constants
const CACHE_DURATION = 15 * 60 * 1000; // 15 minutes in milliseconds
const FEED_COLLECTION = 'nexusBytesFeed';
const ANALYTICS_COLLECTION = 'analytics_nexus_bytes';

// In-memory cache with TTL support
let cache = {
  data: [],
  lastUpdated: null,
  categoryCache: {},
  apiCache: new Map(),
  userCache: {
    bookmarks: new Set(),
    readArticles: new Set(),
    preferences: {}
  },
  sessionId: null
};

/**
 * Track an analytics event with enhanced error handling and retry logic
 */
const trackEvent = async (eventName, params = {}) => {
  const MAX_RETRIES = 2;
  let retryCount = 0;
  
  const attemptTrack = async () => {
    try {
      // Add common parameters
      const eventParams = {
        ...params,
        platform: Platform.OS,
        timestamp: new Date().toISOString(),
        sessionId: cache.sessionId || 'unknown',
      };

      // Log to Firebase Analytics
      await Analytics.logEvent(eventName, eventParams);
      
      // Also store in Firestore for detailed analysis
      await addDoc(collection(db, ANALYTICS_COLLECTION), {
        ...eventParams,
        event: eventName,
        createdAt: serverTimestamp(),
        // Add user ID if available
        userId: auth.currentUser?.uid || 'anonymous',
      });
      
      return true; // Success
      
    } catch (error) {
      console.warn(`Analytics error (attempt ${retryCount + 1}):`, error);
      
      // Queue failed events for retry
      if (!cache.failedEvents) cache.failedEvents = [];
      cache.failedEvents.push({ eventName, params, timestamp: Date.now() });
      
      // Retry with exponential backoff
      if (retryCount < MAX_RETRIES) {
        retryCount++;
        const delay = Math.pow(2, retryCount) * 1000; // Exponential backoff
        await new Promise(resolve => setTimeout(resolve, delay));
        return attemptTrack();
      }
      
      return false; // Failed after retries
    }
  };
  
  // Start tracking (don't await to avoid blocking)
  attemptTrack().catch(console.error);
  return true; // Assume success for non-blocking
};

/**
 * Wrapper for async functions to track performance metrics
 */
const withPerformanceMetrics = async (fn, metricName, metadata = {}) => {
  const startTime = Date.now();
  let success = false;
  let result;
  
  try {
    result = await fn();
    success = true;
    return result;
  } catch (error) {
    // Track the error
    await trackEvent(ANALYTICS_EVENTS.ERROR_API, {
      metric_name: metricName,
      error: error.message,
      stack: error.stack,
      ...metadata
    });
    throw error; // Re-throw the error after tracking
  } finally {
    const duration = Date.now() - startTime;
    
    // Track performance metrics
    trackEvent('performance_metric', {
      metric_name: metricName,
      duration_ms: duration,
      success,
      ...metadata
    });
    
    // Log slow operations
    if (duration > 1000) { // Warn if operation took more than 1 second
      console.warn(`Slow operation (${metricName}): ${duration}ms`);
    }
  }
};

/**
 * Process and filter feed items
 */
const processFeedItems = (items, { category, region }) => {
  // 1. Deduplicate by URL
  let processed = deduplicateItems(items);
  
  // 2. Filter by category if specified
  if (category && category !== 'all') {
    processed = processed.filter(item => item.category === category);
  }
  
  // 3. Filter by region if specified
  if (region && region !== 'all') {
    processed = processed.filter(item => 
      !item.region || item.region === region
    );
  }
  
  // 4. Sort by date (newest first)
  return sortByDate(processed);
};

/**
 * Save items to Firestore for offline access
 */
const saveToFirestore = async (items) => {
  if (!items.length) return;
  
  try {
    const batchSize = 500; // Firestore batch limit
    
    for (let i = 0; i < items.length; i += batchSize) {
      const batchItems = items.slice(i, i + batchSize);
      const batchPromises = batchItems.map(item => {
        const docRef = doc(db, FEED_COLLECTION, item.id || uuidv4());
        return setDoc(docRef, {
          ...item,
          updatedAt: serverTimestamp()
        }, { merge: true });
      });
      
      await Promise.all(batchPromises);
    }
    
    console.log(`Saved ${items.length} items to Firestore`);
  } catch (error) {
    console.error('Error saving to Firestore:', error);
    trackEvent(ANALYTICS_EVENTS.ERROR_API, {
      action: 'save_to_firestore',
      error: error.message
    });
  }
};

/**
 * Fetch and process Nexus Bytes feed from multiple sources
 */
export const fetchNexusBytesFeed = async (options = {}) => {
  const {
    forceRefresh = false,
    category = 'all',
    region = 'all',
    page = 1,
    pageSize = API_CONFIG.UI.ITEMS_PER_PAGE,
  } = options;
  
  return withPerformanceMetrics(async () => {
    const cacheKey = `${category}_${region}_${page}`;
    const now = Date.now();
    
    // Return cached data if it's still fresh
    if (!forceRefresh && 
        cache.apiCache.has(cacheKey) && 
        (now - (cache.apiCache.get(cacheKey).timestamp || 0) < CACHE_DURATION)) {
      await trackEvent(ANALYTICS_EVENTS.FEED_LOADED, { 
        source: 'cache',
        category,
        region,
        page,
        itemCount: cache.apiCache.get(cacheKey).data.length
      });
      return cache.apiCache.get(cacheKey).data;
    }
    
    try {
      // Track the fetch attempt
      await trackEvent(ANALYTICS_EVENTS.FEED_LOADED, { 
        source: 'network',
        category,
        region,
        page,
        forceRefresh
      });
      
      // Fetch from different sources based on category
      let items = [];
      
      // 1. Fetch from NewsAPI for Asia and Western content
      if (category === 'all' || category === 'Asia' || category === 'Western') {
        const queries = category === 'Asia' 
          ? API_CONFIG.NEWS_API.ASIA_QUERIES
          : category === 'Western'
            ? API_CONFIG.NEWS_API.WESTERN_QUERIES
            : [];
            
        // Fetch in parallel for each query
        const newsPromises = queries.map(query => 
          fetchFromNewsAPI(query, { 
            category: category === 'all' ? undefined : category,
            region: region === 'all' ? undefined : region,
            page,
            pageSize
          }).catch(error => {
            console.warn(`Failed to fetch query "${query}":`, error);
            return [];
          })
        );
        
        const newsResults = await Promise.all(newsPromises);
        items = items.concat(...newsResults);
      }
      
      // 2. Fetch from RSS feeds for Anime and other content
      if (category === 'all' || category === 'Anime') {
        const rssPromises = Object.values(API_CONFIG.RSS_FEEDS).map(url => 
          fetchRSSFeed(url).catch(error => {
            console.warn(`Failed to fetch RSS feed (${url}):`, error);
            return [];
          })
        );
        
        const rssResults = await Promise.all(rssPromises);
        items = items.concat(...rssResults);
      }
      
      // 3. Process and filter the results
      let processedItems = processFeedItems(items, { category, region });
      
      // 4. Apply pagination
      const startIdx = (page - 1) * pageSize;
      const paginatedItems = processedItems.slice(startIdx, startIdx + pageSize);
      
      // 5. Update cache
      cache.apiCache.set(cacheKey, {
        data: paginatedItems,
        timestamp: now,
        total: processedItems.length
      });
      
      // 6. Update in-memory cache with all items (for offline access)
      cache.data = sortByDate([...cache.data, ...processedItems]);
      cache.lastUpdated = now;
      
      // 7. Save to Firestore in the background
      saveToFirestore(processedItems);
      
      return paginatedItems;
      
    } catch (error) {
      console.error('Error in fetchNexusBytesFeed:', error);
      
      // Fallback to cached data if available
      if (cache.apiCache.has(cacheKey)) {
        console.log('Falling back to cached data');
        return cache.apiCache.get(cacheKey).data;
      }
      
      throw error;
    }
  }, 'fetch_nexus_bytes_feed', { category, region, page });
};

/**
 * Initialize Nexus Bytes service
 */
export const initializeNexusBytes = async () => {
  try {
    // Generate a session ID for this session
    cache.sessionId = uuidv4();
    
    // Load user preferences and bookmarks if logged in
    await loadUserData();
    
    // Preload some data
    await Promise.all([
      fetchNexusBytesFeed(),
      getBookmarkedArticles()
    ]);
    
    // Track app open
    await trackEvent('app_open', {
      platform: Platform.OS,
      version: '1.0.0', // TODO: Get from app config
      sessionId: cache.sessionId
    });
    
    console.log('Nexus Bytes service initialized');
    return true;
    
  } catch (error) {
    console.error('Error initializing Nexus Bytes service:', error);
    trackEvent(ANALYTICS_EVENTS.ERROR_API, {
      action: 'initialize',
      error: error.message
    });
    return false;
  }
};

// Export the enhanced service
export default {
  initializeNexusBytes,
  fetchNexusBytesFeed,
  // Other functions will be added in subsequent files
};
