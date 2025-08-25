// RSS Feed Configuration
export const RSS_FEEDS = {
  // Asia Entertainment
  SOOMPI: {
    name: 'Soompi',
    url: 'https://www.soompi.com/feed',
    category: 'asia',
    region: 'KR',
    parser: 'soompi'
  },
  ALL_KPOP: {
    name: 'AllKpop',
    url: 'https://www.allkpop.com/feed',
    category: 'asia',
    region: 'KR',
    parser: 'allkpop'
  },
  JPOPASIA: {
    name: 'JpopAsia',
    url: 'https://www.jpopasia.com/feed/',
    category: 'asia',
    region: 'JP',
    parser: 'jpopasia'
  },
  
  // Anime
  ANIME_NEWS_NETWORK: {
    name: 'Anime News Network',
    url: 'https://www.animenewsnetwork.com/news/feed',
    category: 'anime',
    region: 'JP',
    parser: 'anime_news_network'
  },
  MY_ANIME_LIST: {
    name: 'MyAnimeList News',
    url: 'https://myanimelist.net/rss/news.xml',
    category: 'anime',
    region: 'JP',
    parser: 'my_anime_list'
  },
  
  // Western Entertainment
  SCREEN_RANT: {
    name: 'Screen Rant',
    url: 'https://screenrant.com/feed/',
    category: 'western',
    region: 'US',
    parser: 'screen_rant'
  },
  COMICBOOK: {
    name: 'Comicbook.com',
    url: 'https://comicbook.com/feed/',
    category: 'western',
    region: 'US',
    parser: 'comicbook'
  },
  
  // Additional Asian Entertainment Sources
  ASIA_ONE: {
    name: 'AsiaOne Entertainment',
    url: 'https://www.asiaone.com/entertainment/feed',
    category: 'asia',
    region: 'SG',
    parser: 'asia_one'
  },
  
  // Additional Anime Sources
  CRUNCHYROLL: {
    name: 'Crunchyroll News',
    url: 'https://www.crunchyroll.com/newsrss?lang=en',
    category: 'anime',
    region: 'JP',
    parser: 'crunchyroll'
  }
} as const;

export type RssSource = keyof typeof RSS_FEEDS;
export type RssParser = typeof RSS_FEEDS[RssSource]['parser'];

// Helper to get all feeds for a specific category
export const getFeedsByCategory = (category: string) => 
  Object.entries(RSS_FEEDS)
    .filter(([_, feed]) => feed.category === category)
    .map(([key, value]) => ({ ...value, id: key as RssSource }));

// Helper to get all unique categories
export const getAllCategories = () => 
  Array.from(new Set(Object.values(RSS_FEEDS).map(feed => feed.category)));

// Helper to get all unique regions
export const getAllRegions = () => 
  Array.from(new Set(Object.values(RSS_FEEDS).map(feed => feed.region)));
