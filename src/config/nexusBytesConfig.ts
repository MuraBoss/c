import { NexusBytesSource, RegionCode } from '../types/nexusBytes';

// NewsAPI.org Configuration
export const NEWS_API_KEY = process.env.NEWS_API_KEY || 'YOUR_NEWSAPI_KEY';
export const NEWS_API_BASE_URL = 'https://newsapi.org/v2';

// Asia Entertainment Keywords (K-pop, J-pop, C-pop, etc.)
export const ASIA_ENTERTAINMENT_KEYWORDS = [
  'kpop', 'k-pop', 'kpop news', 'bts', 'blackpink', 'twice', 'nct', 'stray kids',
  'jpop', 'j-pop', 'jpop news', 'arashi', 'news jpop', 'jrock', 'j-rock',
  'cpop', 'c-pop', 'mandopop', 'cantopop', 'jay chou', 'jaychou',
  'korean drama', 'kdrama', 'k-drama', 'korean actor', 'korean actress',
  'japanese drama', 'jdrama', 'j-drama', 'japanese actor', 'japanese actress',
  'chinese drama', 'cdrama', 'c-drama', 'chinese actor', 'chinese actress',
  'philippine showbiz', 'filipino celebrity', 'filipino actor', 'filipino actress'
];

// Western Superhero Keywords (Marvel, DC, etc.)
export const WESTERN_SUPERHERO_KEYWORDS = [
  'marvel', 'mcu', 'marvel cinematic universe', 
  'avengers', 'spider-man', 'iron man', 'captain america', 'thor', 'black panther',
  'dc', 'dceu', 'dc extended universe', 'batman', 'superman', 'wonder woman',
  'superhero movie', 'comic book movie', 'upcoming marvel', 'upcoming dc'
];

// RSS Feed Sources
export const RSS_SOURCES: NexusBytesSource[] = [
  {
    id: 'soompi',
    name: 'Soompi',
    url: 'https://www.soompi.com/feed',
    type: 'rss',
    category: 'Asia',
    region: 'KR',
    active: true
  },
  {
    id: 'allkpop',
    name: 'AllKpop',
    url: 'https://www.allkpop.com/rss.xml',
    type: 'rss',
    category: 'Asia',
    region: 'KR',
    active: true
  },
  {
    id: 'jpopasia',
    name: 'JpopAsia',
    url: 'https://www.jpopasia.com/feed',
    type: 'rss',
    category: 'Asia',
    region: 'JP',
    active: true
  },
  {
    id: 'animenewsnetwork',
    name: 'Anime News Network',
    url: 'https://www.animenewsnetwork.com/encyclopedia/rss.xml',
    type: 'rss',
    category: 'Anime',
    active: true
  },
  {
    id: 'myanimelist',
    name: 'MyAnimeList',
    url: 'https://myanimelist.net/rss/news.xml',
    type: 'rss',
    category: 'Anime',
    active: true
  }
];

// NewsAPI.org Sources
export const NEWS_API_SOURCES: NexusBytesSource[] = [
  {
    id: 'newsapi-asia',
    name: 'Asian Entertainment News',
    url: `${NEWS_API_BASE_URL}/everything`,
    type: 'api',
    category: 'Asia',
    active: true
  },
  {
    id: 'newsapi-western',
    name: 'Western Superhero Movies',
    url: `${NEWS_API_BASE_URL}/everything`,
    type: 'api',
    category: 'Western',
    active: true
  }
];

// Cache Configuration
export const CACHE_CONFIG = {
  // Cache duration in milliseconds (30 minutes)
  CACHE_DURATION: 30 * 60 * 1000,
  // Maximum number of items to keep in cache
  MAX_CACHE_ITEMS: 500,
  // Collection name in Firebase
  COLLECTION_NAME: 'nexusBytesFeed',
  // Last updated timestamp key
  LAST_UPDATED_KEY: 'lastUpdated',
  // Source status key
  SOURCE_STATUS_KEY: 'sourceStatus'
};

// UI Configuration
export const UI_CONFIG = {
  // Maximum description length
  MAX_DESCRIPTION_LENGTH: 250,
  // Number of items per page
  ITEMS_PER_PAGE: 10,
  // Default image placeholder
  DEFAULT_IMAGE: 'https://via.placeholder.com/300x200?text=No+Image',
  // Default source image
  DEFAULT_SOURCE_IMAGE: 'https://via.placeholder.com/64x64?text=Source'
};

// Get all active sources
export const getAllActiveSources = (): NexusBytesSource[] => {
  return [
    ...RSS_SOURCES.filter(source => source.active),
    ...NEWS_API_SOURCES.filter(source => source.active)
  ];
};

// Get sources by category
export const getSourcesByCategory = (category: string): NexusBytesSource[] => {
  return getAllActiveSources().filter(source => source.category === category);
};

// Get region name from code
export const getRegionName = (code: RegionCode): string => {
  const regions: Record<RegionCode, string> = {
    'KR': 'South Korea',
    'JP': 'Japan',
    'CN': 'China',
    'PH': 'Philippines',
    'OTHER': 'Other'
  };
  return regions[code] || 'Unknown';
};

// Get category icon
// @ts-ignore
export const getCategoryIcon = (category: string): string => {
  const icons = {
    'Asia': 'earth',
    'Anime': 'game-controller',
    'Western': 'film'
  };
  return icons[category] || 'newspaper';
};
