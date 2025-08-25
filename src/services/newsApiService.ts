import { get } from '../utils/api';
import { NEWS_API_CONFIG } from '../config/newsApi';
import { NewsApiResponse, NewsApiArticle, NexusBytesItem, RegionCode } from '../types/nexusBytes';

const API_KEY = process.env.NEWS_API_KEY || NEWS_API_CONFIG.API_KEY;
const BASE_URL = NEWS_API_CONFIG.BASE_URL;

// Cache for storing API responses
const responseCache = new Map<string, { data: NexusBytesItem[]; timestamp: number }>();
const CACHE_TTL = 15 * 60 * 1000; // 15 minutes cache TTL

/**
 * Fetch news articles from NewsAPI
 */
export const fetchNewsApiArticles = async (
  category: string,
  region?: string,
  page: number = 1,
  pageSize: number = 20
): Promise<NexusBytesItem[]> => {
  try {
    const cacheKey = `newsapi:${category}:${region || 'all'}:${page}:${pageSize}`;
    const now = Date.now();
    
    // Check cache first
    const cached = responseCache.get(cacheKey);
    if (cached && now - cached.timestamp < CACHE_TTL) {
      return cached.data;
    }
    
    // Get category config
    const categoryConfig = NEWS_API_CONFIG.CATEGORIES[category as keyof typeof NEWS_API_CONFIG.CATEGORIES];
    if (!categoryConfig) {
      throw new Error(`Invalid category: ${category}`);
    }
    
    // Build query parameters
    const params: Record<string, any> = {
      apiKey: API_KEY,
      q: categoryConfig.q,
      language: categoryConfig.language,
      pageSize: Math.min(pageSize, 100), // Max 100 per page
      page: Math.max(1, page),
      sortBy: 'publishedAt',
    };
    
    // Add region filter if specified
    if (region && region !== 'GLOBAL') {
      // Map our region codes to country codes for NewsAPI
      const countryMap: Record<string, string> = {
        'US': 'us',
        'GB': 'gb',
        'JP': 'jp',
        'KR': 'kr',
        'CN': 'cn',
        'PH': 'ph',
        'SG': 'sg',
      };
      
      const countryCode = countryMap[region];
      if (countryCode) {
        params.country = countryCode;
      }
    }
    
    // Make the API request
    const response = await get<NewsApiResponse>(
      `${BASE_URL}/everything`,
      params,
      {
        headers: {
          'X-Api-Key': API_KEY,
        },
      }
    );
    
    // Convert to NexusBytesItem format
    const items = response.articles
      .filter(article => article.url && article.title) // Filter out invalid articles
      .map(article => newsApiArticleToNexusBytes(article, category, region as RegionCode));
    
    // Update cache
    responseCache.set(cacheKey, { data: items, timestamp: now });
    
    return items;
  } catch (error) {
    console.error('Error fetching NewsAPI articles:', error);
    throw error;
  }
};

/**
 * Convert NewsAPI article to NexusBytesItem format
 */
const newsApiArticleToNexusBytes = (
  article: NewsApiArticle,
  category: string,
  region?: string
): NexusBytesItem => {
  // Create a unique ID from the URL
  const id = createHash(article.url);
  
  return {
    id,
    title: article.title,
    description: article.description || '',
    content: article.content || '',
    image: article.urlToImage || '',
    source: article.source.name,
    url: article.url,
    timestamp: article.publishedAt,
    publishedAt: article.publishedAt,
    author: article.author || 'Unknown',
    category: category as any,
    region: region as RegionCode,
    _fetchedAt: new Date().toISOString(),
    _expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24 hours
    _sourceType: 'api',
    _sourceId: 'newsapi',
  };
};

/**
 * Simple hash function to generate IDs
 */
const createHash = (str: string): string => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return Math.abs(hash).toString(36);
};

export default {
  fetchNewsApiArticles,
};
