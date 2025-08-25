// API Configuration
export const API_CONFIG = {
  // NewsAPI.org (Free Tier)
  NEWS_API: {
    BASE_URL: 'https://newsapi.org/v2',
    API_KEY: process.env.NEWS_API_KEY, // Should be set in environment variables
    ENDPOINTS: {
      EVERYTHING: '/everything',
      TOP_HEADLINES: '/top-headlines',
    },
    // Asia-focused queries
    ASIA_QUERIES: [
      'K-pop', 'J-pop', 'C-pop',
      'Korean actors', 'Japanese actors', 'Chinese actors',
      'K-drama', 'J-drama', 'C-drama',
      'Asian movies', 'Asian TV shows', 'Asian music',
      'K-pop groups', 'J-pop groups', 'C-pop groups'
    ],
    // Western superhero queries (very selective)
    WESTERN_QUERIES: [
      'Marvel', 'DC', 'superhero movies',
      'MCU', 'DCEU', 'upcoming superhero movies'
    ],
    // Regions for Asian content
    ASIA_REGIONS: ['KR', 'JP', 'CN', 'PH'],
    // Page size for pagination
    PAGE_SIZE: 20,
    // Maximum number of requests per day (free tier limit)
    MAX_REQUESTS_PER_DAY: 100,
  },
  
  // RSS Feed URLs
  RSS_FEEDS: {
    // Asia Entertainment
    SOOMPI: 'https://www.soompi.com/feed',
    ALL_KPOP: 'https://www.allkpop.com/rss.xml',
    JPOP_ASIA: 'https://www.jpopasia.com/feed',
    
    // Anime
    ANIME_NEWS_NETWORK: 'https://www.animenewsnetwork.com/encyclopedia/rss.xml',
    MY_ANIME_LIST: 'https://myanimelist.net/rss/news.xml',
  },
  
  // Cache Settings
  CACHE: {
    // Time in milliseconds to cache API responses (15 minutes)
    TTL: 15 * 60 * 1000,
    // Maximum number of items to cache
    MAX_ITEMS: 500,
  },
  
  // UI Settings
  UI: {
    // Maximum length for article descriptions in the feed
    MAX_DESCRIPTION_LENGTH: 250,
    // Number of items to load per page in the feed
    ITEMS_PER_PAGE: 20,
    // Debounce time for search input (in milliseconds)
    SEARCH_DEBOUNCE: 300,
  },
};

// Category Configuration
export const CATEGORIES = [
  {
    id: 'all',
    name: 'All',
    icon: 'globe',
    color: '#8A2BE2',
  },
  {
    id: 'Asia',
    name: 'Asia',
    icon: 'earth',
    color: '#FF6B6B',
    subCategories: [
      { id: 'kpop', name: 'K-pop' },
      { id: 'jpop', name: 'J-pop' },
      { id: 'cpop', name: 'C-pop' },
      { id: 'drama', name: 'Dramas' },
      { id: 'movies', name: 'Movies' },
      { id: 'tv', name: 'TV Shows' },
    ],
  },
  {
    id: 'Anime',
    name: 'Anime',
    icon: 'game-controller',
    color: '#4ECDC4',
    subCategories: [
      { id: 'news', name: 'News' },
      { id: 'releases', name: 'Releases' },
      { id: 'reviews', name: 'Reviews' },
    ],
  },
  {
    id: 'Western',
    name: 'Western',
    icon: 'film',
    color: '#45B7D1',
    subCategories: [
      { id: 'marvel', name: 'Marvel' },
      { id: 'dc', name: 'DC' },
      { id: 'upcoming', name: 'Upcoming' },
    ],
  },
];

// Region Configuration
export const REGIONS = [
  { id: 'all', name: 'All Regions' },
  { id: 'KR', name: 'Korea', emoji: '🇰🇷' },
  { id: 'JP', name: 'Japan', emoji: '🇯🇵' },
  { id: 'CN', name: 'China', emoji: '🇨🇳' },
  { id: 'PH', name: 'Philippines', emoji: '🇵🇭' },
];

// Analytics Events
export const ANALYTICS_EVENTS = {
  // Feed Interactions
  FEED_LOADED: 'feed_loaded',
  FEED_REFRESHED: 'feed_refreshed',
  FEED_SCROLLED: 'feed_scrolled',
  FEED_ITEM_CLICKED: 'feed_item_clicked',
  
  // Article Interactions
  ARTICLE_VIEWED: 'article_viewed',
  ARTICLE_SHARED: 'article_shared',
  ARTICLE_BOOKMARKED: 'article_bookmarked',
  ARTICLE_OPENED_IN_BROWSER: 'article_opened_in_browser',
  
  // Search
  SEARCH_PERFORMED: 'search_performed',
  SEARCH_RESULT_CLICKED: 'search_result_clicked',
  
  // Category/Filter
  CATEGORY_SELECTED: 'category_selected',
  REGION_FILTER_APPLIED: 'region_filter_applied',
  
  // Errors
  ERROR_API: 'error_api',
  ERROR_NETWORK: 'error_network',
  ERROR_CACHE: 'error_cache',
};

/**
 * Get category by ID
 */
export const getCategoryById = (categoryId) => {
  return CATEGORIES.find(cat => cat.id === categoryId) || CATEGORIES[0];
};

/**
 * Get region by ID
 */
export const getRegionById = (regionId) => {
  return REGIONS.find(region => region.id === regionId) || REGIONS[0];
};

/**
 * Get icon for a category
 */
export const getCategoryIcon = (categoryId) => {
  const category = getCategoryById(categoryId);
  return category?.icon || 'help-circle';
};

/**
 * Get color for a category
 */
export const getCategoryColor = (categoryId) => {
  const category = getCategoryById(categoryId);
  return category?.color || '#8A2BE2';
};

/**
 * Format date to relative time (e.g., "2 hours ago")
 */
export const formatRelativeTime = (dateString) => {
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now - date) / 1000);
  
  if (diffInSeconds < 60) return 'just now';
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
  return `${Math.floor(diffInSeconds / 86400)}d ago`;
};

/**
 * Truncate text to a maximum length
 */
export const truncateText = (text, maxLength = 100) => {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return `${text.substring(0, maxLength).trim()}...`;
};

export default {
  API_CONFIG,
  CATEGORIES,
  REGIONS,
  ANALYTICS_EVENTS,
  getCategoryById,
  getRegionById,
  getCategoryIcon,
  getCategoryColor,
  formatRelativeTime,
  truncateText,
};
