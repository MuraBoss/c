import * as pandaScore from './pandascore';
import * as rssService from './rss';
import * as firebaseService from './firebaseService';
import { ESportsGames } from './types';
import { logError } from '../../utils/analytics';

// Cache for in-memory storage of feed items
let feedCache = [];
let lastFetchTime = 0;
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

/**
 * Fetches and combines data from all sources
 * @param {Object} options - Options for fetching
 * @param {boolean} options.forceRefresh - Skip cache
 * @param {string} options.game - Filter by game
 * @param {number} options.limit - Max number of items to return
 * @returns {Promise<Array>} - Combined and sorted feed items
 */
// Custom error class for esports service errors
export class EsportsServiceError extends Error {
  constructor(message, code, originalError = null) {
    super(message);
    this.name = 'EsportsServiceError';
    this.code = code;
    this.originalError = originalError;
    
    // Log the error to analytics
    logError({
      error: this,
      context: 'fetchEsportsFeed',
      game,
      forceRefresh,
      limit,
    });
  }
}

export const fetchEsportsFeed = async ({
  forceRefresh = false,
  game = null,
  limit = 20,
} = {}) => {
  try {
    // Check if we have a fresh cache
    const now = Date.now();
    const cacheValid = !forceRefresh && 
                      feedCache.length > 0 && 
                      (now - lastFetchTime) < CACHE_TTL;
    
    if (cacheValid) {
      return filterAndSortItems(feedCache, { game, limit });
    }
    
    // Check if we should use Firestore cache
    const { isStale } = await firebaseService.isCacheStale();
    
    if (!forceRefresh && !isStale) {
      const cachedItems = await firebaseService.getCachedFeedItems({ game, limit });
      if (cachedItems.length > 0) {
        feedCache = cachedItems;
        lastFetchTime = now;
        return filterAndSortItems(cachedItems, { game, limit });
      }
    }
    
    // Fetch fresh data from all sources in parallel with error handling
    const [matches, news, rssItems] = await Promise.all([
      pandaScore.getUpcomingMatches().catch(error => {
        console.warn('Failed to fetch upcoming matches:', error);
        return [];
      }),
      pandaScore.getRecentNews().catch(error => {
        console.warn('Failed to fetch recent news:', error);
        return [];
      }),
      rssService.getLatestNews(),
    ]);
    
    // Combine and sort all items
    const allItems = [...matches, ...news, ...rssItems];
    const sortedItems = allItems.sort((a, b) => new Date(b.published_at) - new Date(a.published_at));
    
    // Cache the results
    feedCache = sortedItems;
    lastFetchTime = now;
    
    // Update Firestore cache in the background
    firebaseService.cacheFeedItems(sortedItems).catch(error => {
      console.warn('Failed to update Firestore cache:', error);
      logError({
        error,
        context: 'cacheFeedItems',
        message: 'Failed to update Firestore cache',
      });
    });
    
    return filterAndSortItems(sortedItems, { game, limit });
  } catch (error) {
    console.error('Error in fetchEsportsFeed:', error);
    
    // Log the error to analytics
    logError({
      error,
      context: 'fetchEsportsFeed',
      message: 'Failed to fetch esports feed',
      game,
      forceRefresh,
      limit,
    });
    
    // If we have cached data, return it even if there was an error
    if (feedCache.length > 0) {
      console.warn('Returning cached data due to error');
      return filterAndSortItems(feedCache, { game, limit });
    }
    
    // Throw a more specific error
    throw new EsportsServiceError(
      'Failed to fetch esports feed. Please try again later.',
      'FETCH_ERROR',
      error
    );
      console.error('Error falling back to Firestore cache:', e);
    }
    
    return [];
  }
};

/**
 * Gets trending matches across all games
 * @param {number} limit - Max number of matches to return
 * @returns {Promise<Array>} - Array of trending matches
 */
export const getTrendingMatches = async (limit = 5) => {
  try {
    const allMatches = await pandaScore.getUpcomingMatches();
    return allMatches
      .sort((a, b) => {
        // Sort by popularity (you could add more sophisticated logic here)
        const aPopularity = a.metadata?.league?.popularity || 0;
        const bPopularity = b.metadata?.league?.popularity || 0;
        return bPopularity - aPopularity;
      })
      .slice(0, limit);
  } catch (error) {
    console.error('Error getting trending matches:', error);
    return [];
  }
};

/**
 * Gets news for a specific game
 * @param {string} game - The game to get news for
 * @param {number} limit - Max number of items to return
 * @returns {Promise<Array>} - Array of news items
 */
export const getGameNews = async (game, limit = 10) => {
  try {
    const allNews = await rssService.getLatestNews(limit * 2); // Get extra to filter
    return allNews
      .filter(item => item.game === game || game === ESportsGames.ALL)
      .slice(0, limit);
  } catch (error) {
    console.error(`Error getting news for ${game}:`, error);
    return [];
  }
};

/**
 * Gets live matches
 * @returns {Promise<Array>} - Array of live matches
 */
export const getLiveMatches = async () => {
  try {
    return await pandaScore.getRunningMatches();
  } catch (error) {
    console.error('Error getting live matches:', error);
    return [];
  }
};

/**
 * Filters and sorts items based on options
 * @private
 */
const filterAndSortItems = (items, { game, limit }) => {
  return items
    .filter(item => !game || item.game === game)
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .slice(0, limit);
};

export default {
  fetchEsportsFeed,
  getTrendingMatches,
  getGameNews,
  getLiveMatches,
  ESportsGames,
};
