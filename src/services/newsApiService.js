import { API_KEYS, ENDPOINTS, CATEGORY_KEYWORDS, REGIONS, CACHE_TTL } from '../config/api';
import { collection, addDoc, getDocs, query, where, orderBy, limit, serverTimestamp } from 'firebase/firestore';
import { db } from '../config/firebase';

const CACHE_COLLECTION = 'nexusBytesCache';

/**
 * Fetches news articles from NewsAPI.org based on category and region
 * @param {string} category - 'ASIA', 'ANIME', or 'WESTERN'
 * @param {string} [region] - Optional region code (KR, JP, CN, PH)
 * @returns {Promise<Array>} Array of normalized news articles
 */
async function fetchNewsFromApi(category, region) {
  try {
    const keywords = CATEGORY_KEYWORDS[category] || [];
    if (keywords.length === 0) {
      console.warn(`No keywords defined for category: ${category}`);
      return [];
    }

    // Build query parameters
    const params = new URLSearchParams({
      apiKey: API_KEYS.NEWS_API,
      q: keywords.join(' OR '),
      pageSize: 50, // Max allowed by free tier
      sortBy: 'publishedAt',
      language: 'en',
    });

    // Add region filter if specified
    if (region && REGIONS[region]) {
      params.append('country', region.toLowerCase());
    }

    // Make the API request
    const response = await fetch(`${ENDPOINTS.NEWS_API}?${params.toString()}`);
    
    if (!response.ok) {
      throw new Error(`NewsAPI error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    
    // Normalize and filter the response
    return normalizeNewsData(data.articles || [], category, region);
  } catch (error) {
    console.error('Error fetching news from NewsAPI:', error);
    throw error;
  }
}

/**
 * Normalizes news data to NexusBytesItem format
 * @param {Array} articles - Raw articles from NewsAPI
 * @param {string} category - Category of the articles
 * @param {string} [region] - Region code if applicable
 * @returns {Array} Normalized articles
 */
function normalizeNewsData(articles, category, region) {
  return articles
    .filter(article => {
      // Basic validation
      return (
        article.title && 
        article.url && 
        !article.title.toLowerCase().includes('removed') &&
        !article.url.includes('removed')
      );
    })
    .map(article => ({
      id: `newsapi_${article.url?.hashCode() || Date.now()}`,
      title: article.title.trim(),
      description: (article.description || '').substring(0, 250),
      image: article.urlToImage || null,
      source: article.source?.name || 'Unknown Source',
      url: article.url,
      timestamp: article.publishedAt || new Date().toISOString(),
      category: category.toLowerCase(),
      region: region || null,
      sourceType: 'newsapi',
      content: article.content || ''
    }));
}

/**
 * Fetches news with caching support
 * @param {string} category - Category to fetch
 * @param {string} [region] - Optional region code
 * @returns {Promise<Array>} Array of news articles
 */
async function getNewsWithCache(category, region) {
  try {
    // Try to get from cache first
    const cacheKey = `news_${category}${region ? `_${region}` : ''}`;
    const cachedData = await getCachedData(cacheKey);
    
    if (cachedData) {
      return cachedData;
    }

    // If not in cache or expired, fetch from API
    const freshData = await fetchNewsFromApi(category, region);
    
    // Cache the new data
    await cacheData(cacheKey, freshData);
    
    return freshData;
  } catch (error) {
    console.error('Error in getNewsWithCache:', error);
    throw error;
  }
}

/**
 * Gets data from cache if it's still valid
 * @param {string} cacheKey - Cache key
 * @returns {Promise<Array|null>} Cached data or null if expired/not found
 */
async function getCachedData(cacheKey) {
  try {
    const q = query(
      collection(db, CACHE_COLLECTION),
      where('key', '==', cacheKey),
      where('expiresAt', '>', new Date().toISOString()),
      orderBy('expiresAt', 'desc'),
      limit(1)
    );

    const querySnapshot = await getDocs(q);
    
    if (!querySnapshot.empty) {
      const doc = querySnapshot.docs[0];
      return doc.data().value;
    }
    return null;
  } catch (error) {
    console.error('Error getting cached data:', error);
    return null;
  }
}

/**
 * Caches data with expiration
 * @param {string} key - Cache key
 * @param {any} value - Data to cache
 * @returns {Promise<void>}
 */
async function cacheData(key, value) {
  try {
    const expiresAt = new Date(Date.now() + CACHE_TTL).toISOString();
    
    await addDoc(collection(db, CACHE_COLLECTION), {
      key,
      value,
      expiresAt,
      cachedAt: serverTimestamp()
    });
  } catch (error) {
    console.error('Error caching data:', error);
    // Fail silently - caching is optional
  }
}

// Helper function to generate hash code
String.prototype.hashCode = function() {
  let hash = 0;
  for (let i = 0; i < this.length; i++) {
    const char = this.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return hash.toString(16);
};

export {
  fetchNewsFromApi,
  getNewsWithCache,
  normalizeNewsData
};
