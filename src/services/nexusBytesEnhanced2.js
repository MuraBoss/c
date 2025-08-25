import { db, auth } from '../config/firebase';
import { 
  collection, 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  arrayUnion, 
  arrayRemove,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  increment
} from 'firebase/firestore';
import { Platform } from 'react-native';
import { v4 as uuidv4 } from 'uuid';

// Config
import { ANALYTICS_EVENTS } from '../config/nexusBytesConfig';
import { 
  filterByKeywords, 
  deduplicateItems, 
  sortByDate, 
  formatRelativeTime
} from '../utils/nexusBytesUtils';
import { addXP } from './xpService';

// Import cache from the first part
import { cache } from './nexusBytesEnhanced';

/**
 * Track article view and update read status
 */
export const trackArticleView = async (article) => {
  try {
    if (!article || !article.id) return;
    
    const userId = auth.currentUser?.uid;
    const articleId = article.id;
    const now = new Date().toISOString();
    
    // Track in analytics
    await trackEvent(ANALYTICS_EVENTS.ARTICLE_VIEWED, { 
      article_id: articleId,
      category: article.category,
      source: article.source,
      word_count: article.content ? article.content.split(/\s+/).length : 0
    });
    
    // Update read articles in cache
    if (!cache.userCache.readArticles) {
      cache.userCache.readArticles = new Set();
    }
    cache.userCache.readArticles.add(articleId);
    
    // Update read status in Firestore (if user is logged in)
    if (userId) {
      const userDocRef = doc(db, 'userArticleHistory', userId);
      await setDoc(userDocRef, {
        readArticles: arrayUnion({
          articleId,
          timestamp: now,
          title: article.title,
          url: article.url,
          category: article.category
        })
      }, { merge: true });
      
      // Award XP for reading articles
      await addXP(10, 'article_read', { articleId });
    }
    
  } catch (error) {
    console.error('Error tracking article view:', error);
    trackEvent(ANALYTICS_EVENTS.ERROR_API, {
      action: 'track_article_view',
      error: error.message
    });
  }
};

/**
 * Track article share and update share count
 */
export const trackShare = async (article, platform = 'unknown') => {
  try {
    if (!article || !article.id) return;
    
    const userId = auth.currentUser?.uid;
    const articleId = article.id;
    const now = new Date().toISOString();
    
    // Track in analytics
    await trackEvent(ANALYTICS_EVENTS.ARTICLE_SHARED, { 
      article_id: articleId,
      platform,
      category: article.category,
      source: article.source
    });
    
    // Update share count in Firestore
    const articleRef = doc(db, 'nexusBytesFeed', articleId);
    await updateDoc(articleRef, {
      shareCount: increment(1),
      lastSharedAt: now,
      updatedAt: serverTimestamp()
    });
    
    // Update user's shared articles (if logged in)
    if (userId) {
      const userDocRef = doc(db, 'userArticleHistory', userId);
      await setDoc(userDocRef, {
        sharedArticles: arrayUnion({
          articleId,
          timestamp: now,
          platform,
          title: article.title,
          url: article.url
        })
      }, { merge: true });
      
      // Award XP for sharing articles
      await addXP(15, 'article_shared', { articleId, platform });
    }
    
  } catch (error) {
    console.error('Error tracking share:', error);
    trackEvent(ANALYTICS_EVENTS.ERROR_API, {
      action: 'track_share',
      error: error.message
    });
  }
};

/**
 * Toggle bookmark status for an article
 */
export const toggleBookmark = async (article, isBookmarked) => {
  try {
    if (!article || !article.id) return false;
    
    const userId = auth.currentUser?.uid;
    const articleId = article.id;
    const now = new Date().toISOString();
    const action = isBookmarked ? 'removed' : 'added';
    
    // Track in analytics
    await trackEvent(ANALYTICS_EVENTS.ARTICLE_BOOKMARKED, { 
      article_id: articleId,
      action,
      category: article.category
    });
    
    // Update in-memory cache
    if (!cache.userCache.bookmarks) {
      cache.userCache.bookmarks = new Set();
    }
    
    if (isBookmarked) {
      cache.userCache.bookmarks.delete(articleId);
    } else {
      cache.userCache.bookmarks.add(articleId);
    }
    
    // Update Firestore (if user is logged in)
    if (userId) {
      const userDocRef = doc(db, 'userArticleHistory', userId);
      
      if (isBookmarked) {
        // Remove bookmark
        await updateDoc(userDocRef, {
          bookmarkedArticles: arrayRemove(articleId)
        });
      } else {
        // Add bookmark
        await setDoc(userDocRef, {
          bookmarkedArticles: arrayUnion({
            articleId,
            timestamp: now,
            title: article.title,
            url: article.url,
            category: article.category,
            image: article.image
          })
        }, { merge: true });
        
        // Award XP for bookmarking
        await addXP(5, 'article_bookmarked', { articleId });
      }
    }
    
    return !isBookmarked; // Return new bookmark status
    
  } catch (error) {
    console.error('Error toggling bookmark:', error);
    trackEvent(ANALYTICS_EVENTS.ERROR_API, {
      action: 'toggle_bookmark',
      error: error.message
    });
    throw error;
  }
};

/**
 * Check if an article is bookmarked
 */
export const isArticleBookmarked = (articleId) => {
  return cache.userCache.bookmarks && cache.userCache.bookmarks.has(articleId);
};

/**
 * Get all bookmarked articles
 */
export const getBookmarkedArticles = async () => {
  try {
    const userId = auth.currentUser?.uid;
    
    if (!userId) {
      return [];
    }
    
    // Get from Firestore
    const userDocRef = doc(db, 'userArticleHistory', userId);
    const userDoc = await getDoc(userDocRef);
    
    if (userDoc.exists()) {
      const data = userDoc.data();
      
      // Update in-memory cache
      if (data.bookmarkedArticles) {
        cache.userCache.bookmarks = new Set(
          data.bookmarkedArticles.map(item => 
            typeof item === 'string' ? item : item.articleId
          )
        );
      }
      
      return data.bookmarkedArticles || [];
    }
    
    return [];
    
  } catch (error) {
    console.error('Error getting bookmarked articles:', error);
    trackEvent(ANALYTICS_EVENTS.ERROR_API, {
      action: 'get_bookmarks',
      error: error.message
    });
    return [];
  }
};

/**
 * Load user data (bookmarks, preferences, etc.)
 */
const loadUserData = async () => {
  try {
    const userId = auth.currentUser?.uid;
    if (!userId) return;
    
    // Load user data from Firestore
    const userDocRef = doc(db, 'userArticleHistory', userId);
    const userDoc = await getDoc(userDocRef);
    
    if (userDoc.exists()) {
      const data = userDoc.data();
      
      // Update in-memory cache
      if (data.bookmarkedArticles) {
        cache.userCache.bookmarks = new Set(
          data.bookmarkedArticles.map(item => 
            typeof item === 'string' ? item : item.articleId
          )
        );
      }
      
      if (data.readArticles) {
        cache.userCache.readArticles = new Set(
          data.readArticles.map(article => 
            typeof article === 'string' ? article : article.articleId
          )
        );
      }
      
      if (data.preferences) {
        cache.userCache.preferences = data.preferences;
      }
    }
    
  } catch (error) {
    console.error('Error loading user data:', error);
    trackEvent(ANALYTICS_EVENTS.ERROR_API, {
      action: 'load_user_data',
      error: error.message
    });
  }
};

/**
 * Search Nexus Bytes items with advanced filtering
 */
export const searchNexusBytes = async (query, options = {}) => {
  const { 
    category,
    region,
    page = 1,
    pageSize = 20,
    searchIn = ['title', 'description'],
    matchAllTerms = false,
    forceRefresh = false
  } = options;
  
  try {
    // Track search event
    await trackEvent(ANALYTICS_EVENTS.SEARCH_PERFORMED, { 
      query,
      category,
      region,
      searchIn: Array.isArray(searchIn) ? searchIn.join(',') : searchIn,
      matchAllTerms
    });
    
    // Check cache first
    const cacheKey = `search_${query}_${category || 'all'}_${region || 'all'}_${page}`;
    if (!forceRefresh && cache.apiCache.has(cacheKey)) {
      return cache.apiCache.get(cacheKey).data;
    }
    
    // Get items (from cache or network)
    const items = await fetchNexusBytesFeed({ 
      category, 
      region, 
      forceRefresh 
    });
    
    // Process search query
    const searchTerms = query.toLowerCase().split(/\s+/).filter(Boolean);
    
    // Filter items based on search query
    const results = items.filter(item => {
      // Determine which fields to search in
      const fieldsToSearch = [];
      if (searchIn.includes('title')) fieldsToSearch.push(item.title || '');
      if (searchIn.includes('description')) fieldsToSearch.push(item.description || '');
      
      const searchText = fieldsToSearch.join(' ').toLowerCase();
      
      if (matchAllTerms) {
        // All terms must be present
        return searchTerms.every(term => searchText.includes(term));
      } else {
        // Any term can match
        return searchTerms.some(term => searchText.includes(term));
      }
    });
    
    // Apply pagination
    const startIdx = (page - 1) * pageSize;
    const paginatedResults = results.slice(startIdx, startIdx + pageSize);
    
    // Prepare response
    const response = {
      items: paginatedResults,
      total: results.length,
      page,
      pageSize,
      hasMore: startIdx + paginatedResults.length < results.length
    };
    
    // Update cache
    cache.apiCache.set(cacheKey, {
      data: response,
      timestamp: Date.now()
    });
    
    return response;
    
  } catch (error) {
    console.error('Search error:', error);
    
    // Fallback to simple client-side search on error
    if (cache.data && cache.data.length > 0) {
      console.log('Falling back to client-side search');
      const searchTerm = query.toLowerCase();
      const results = cache.data.filter(item => 
        (item.title && item.title.toLowerCase().includes(searchTerm)) ||
        (item.description && item.description.toLowerCase().includes(searchTerm))
      );
      
      return {
        items: results,
        total: results.length,
        page: 1,
        pageSize: results.length,
        hasMore: false,
        fromCache: true
      };
    }
    
    throw error;
  }
};

// Export all functions
export default {
  trackArticleView,
  trackShare,
  toggleBookmark,
  isArticleBookmarked,
  getBookmarkedArticles,
  searchNexusBytes
};
