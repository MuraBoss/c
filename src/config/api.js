// API Configuration for Nexus Bytes
// Note: In production, use environment variables or a secure secrets management solution

const API_KEYS = {
  NEWS_API: 'YOUR_NEWSAPI_ORG_API_KEY', // Replace with your actual API key
};

const ENDPOINTS = {
  NEWS_API: 'https://newsapi.org/v2/everything',
};

const CATEGORY_KEYWORDS = {
  ASIA: [
    'K-pop', 'J-pop', 'C-pop',
    'Korean actors', 'Japanese actors', 'Chinese actors',
    'K-drama', 'J-drama', 'C-drama',
    'Asian drama', 'Asian movies', 'Asian TV shows', 'Asian music',
    'BTS', 'BLACKPINK', 'TWICE', 'NCT', 'SEVENTEEN', 'TXT', 'ENHYPEN',
    'IU', 'BOL4', 'AKB48', 'Nogizaka46', 'IZ*ONE', 'IVE', 'LE SSERAFIM',
    'EXO', 'Red Velvet', 'aespa', 'ITZY', 'Stray Kids', 'ATEEZ'
  ],
  ANIME: [
    'anime', 'manga', 'seasonal anime', 'anime news',
    'My Hero Academia', 'Attack on Titan', 'Jujutsu Kaisen', 'Demon Slayer',
    'One Piece', 'Chainsaw Man', 'Spy x Family', 'Jujutsu Kaisen',
    'Studio Ghibli', 'Makoto Shinkai', 'Mappa', 'Ufotable', 'Kyoto Animation'
  ],
  WESTERN: [
    'Marvel', 'MCU', 'DC', 'superhero movies',
    'Avengers', 'Spider-Man', 'Black Panther', 'Doctor Strange',
    'Batman', 'Superman', 'Wonder Woman', 'The Flash',
    'upcoming movie releases', 'comic book movies'
  ]
};

const REGIONS = {
  KR: 'Korea',
  JP: 'Japan',
  CN: 'China',
  PH: 'Philippines'
};

const CACHE_TTL = 15 * 60 * 1000; // 15 minutes in milliseconds

const RSS_FEEDS = {
  SOOMPI: 'https://www.soompi.com/feed',
  ALLKPOP: 'https://www.allkpop.com/rss.xml',
  JPOPASIA: 'https://www.jpopasia.com/feed',
  ANIME_NEWS_NETWORK: 'https://www.animenewsnetwork.com/encyclopedia/rss.xml',
  MYANIMELIST: 'https://myanimelist.net/rss/news.xml'
};

export {
  API_KEYS,
  ENDPOINTS,
  CATEGORY_KEYWORDS,
  REGIONS,
  CACHE_TTL,
  RSS_FEEDS
};
