// NewsAPI.org Configuration
export const NEWS_API_CONFIG = {
  BASE_URL: 'https://newsapi.org/v2',
  API_KEY: process.env.NEWS_API_KEY || 'YOUR_NEWS_API_KEY', // Replace with environment variable in production
  
  // Categories and their corresponding keywords for NewsAPI
  CATEGORIES: {
    asia: {
      q: '(k-pop OR kpop OR kdrama OR k-drama OR korean OR korea OR kpop OR j-pop OR jpop OR j-pop OR japan OR japanese OR c-pop OR cpop OR chinese OR china OR hong kong OR taiwan OR thai OR thailand OR vietnam OR vietnamese OR philippines OR filipino OR indonesia OR indonesian OR malaysia OR malaysian OR singapore OR singaporean)',
      language: 'en',
      pageSize: 20
    },
    anime: {
      q: '(anime OR manga OR "japanese animation" OR "anime series" OR "anime news" OR "anime updates")',
      language: 'en',
      pageSize: 20
    },
    western: {
      q: '(marvel OR dc OR "superhero" OR "hollywood" OR "netflix" OR "disney+" OR "hbo max" OR "prime video")',
      language: 'en',
      pageSize: 15
    }
  },
  
  // Rate limiting
  RATE_LIMIT: {
    REQUESTS_PER_DAY: 100, // Free tier limit
    REQUESTS_PER_SECOND: 1 // Be nice to the API
  }
} as const;

export type NewsApiCategory = keyof typeof NEWS_API_CONFIG.CATEGORIES;
