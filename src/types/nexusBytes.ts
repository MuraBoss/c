export type NexusBytesCategory = 'asia' | 'anime' | 'western';
export type RegionCode = 'KR' | 'JP' | 'CN' | 'PH' | 'US' | 'SG' | 'GLOBAL';

export interface NexusBytesItem {
  // Core fields
  id: string;                    // Unique identifier (hash of URL)
  title: string;                // Article title
  description: string;          // Short summary/description
  content?: string;             // Full article content (if available)
  
  // Media
  image: string;                // Main image URL
  imageAlt?: string;            // Alt text for accessibility
  
  // Source information
  source: string;               // Source name (e.g., 'Soompi', 'Anime News Network')
  sourceLogo?: string;          // URL to source logo
  url: string;                  // Original article URL
  
  // Metadata
  timestamp: string;            // ISO date string
  publishedAt?: string;         // Original publish date (ISO string)
  updatedAt?: string;           // Last update time (ISO string)
  
  // Categorization
  category: NexusBytesCategory;
  region?: RegionCode;
  
  // Additional metadata
  author?: string;              // Author name
  authorAvatar?: string;        // Author avatar URL
  keywords?: string[];          // SEO keywords
  
  // Engagement metrics
  viewCount?: number;           // Number of views
  likeCount?: number;           // Number of likes
  commentCount?: number;        // Number of comments
  
  // System fields
  _fetchedAt: string;           // When we fetched this item (ISO string)
  _expiresAt?: string;          // When this item should be refreshed (ISO string)
  _sourceType: 'rss' | 'api';   // Where this item came from
  _sourceId: string;            // ID of the source this came from
}

export interface NexusBytesSource {
  // Core fields
  id: string;                   // Unique identifier
  name: string;                 // Display name
  url: string;                  // Source URL
  type: 'rss' | 'api';          // Source type
  
  // Categorization
  category: NexusBytesCategory;
  region?: RegionCode;
  
  // Status
  active: boolean;              // Whether this source is active
  priority: number;             // Priority for fetching (1-10)
  
  // Metadata
  description?: string;         // Brief description
  logo?: string;                // URL to source logo
  
  // Timing
  lastFetched?: string;         // ISO date string
  fetchFrequency: number;       // How often to fetch (in minutes)
  
  // Rate limiting
  rateLimit?: {
    requests: number;           // Number of requests
    perSeconds: number;         // Per X seconds
  };
  
  // Additional configuration
  config?: Record<string, any>; // Source-specific configuration
}

// API Response Types
export interface NewsApiResponse {
  status: string;
  totalResults: number;
  articles: NewsApiArticle[];
}

export interface NewsApiArticle {
  source: { id: string | null; name: string };
  author: string | null;
  title: string;
  description: string | null;
  url: string;
  urlToImage: string | null;
  publishedAt: string;
  content: string | null;
}

// RSS Feed Item Type
export interface RssFeedItem {
  title: string;
  link: string;
  pubDate?: string;
  creator?: string;
  content?: string;
  contentSnippet?: string;
  guid?: string;
  isoDate?: string;
  categories?: string[];
  enclosure?: {
    url?: string;
    length?: number;
    type?: string;
  };
  'content:encoded'?: string;
  'dc:creator'?: string;
  'media:content'?: any;
  'media:thumbnail'?: any;
}

// API Error Response
export interface ApiError {
  code: string;
  message: string;
  status: number;
  details?: any;
}

// Fetch Status
export type FetchStatus = 'idle' | 'loading' | 'succeeded' | 'failed';

// Pagination
export interface Pagination {
  page: number;
  pageSize: number;
  total: number;
  hasMore: boolean;
}

// Filter Options
export interface NexusBytesFilter {
  categories?: NexusBytesCategory[];
  regions?: RegionCode[];
  searchQuery?: string;
  sortBy?: 'newest' | 'popular' | 'trending';
  timeRange?: 'day' | 'week' | 'month' | 'all';
  page?: number;
  pageSize?: number;
}

// Feed State
export interface NexusBytesFeedState {
  items: NexusBytesItem[];
  status: FetchStatus;
  error: string | null;
  lastUpdated: string | null;
  pagination: Pagination;
  filters: NexusBytesFilter;
  sources: NexusBytesSource[];
  hasMore: boolean;
  isRefreshing: boolean;
}
