import { API_CONFIG } from '../config/nexusBytesConfig';
import { Platform } from 'react-native';
import { parseString } from 'react-native-xml2js';
import { v4 as uuidv4 } from 'uuid';

/**
 * Fetch data from NewsAPI
 */
export const fetchFromNewsAPI = async (query, options = {}) => {
  try {
    const { category, region, page = 1, pageSize = 20 } = options;
    const baseUrl = API_CONFIG.NEWS_API.BASE_URL;
    const apiKey = API_CONFIG.NEWS_API.API_KEY;
    
    // Build query parameters
    const params = new URLSearchParams({
      q: query,
      apiKey,
      pageSize,
      page,
      ...(category && { category }),
      ...(region && { country: region }),
      sortBy: 'publishedAt',
      language: 'en',
    });

    const response = await fetch(`${baseUrl}/everything?${params.toString()}`);
    
    if (!response.ok) {
      throw new Error(`NewsAPI error: ${response.status}`);
    }

    const data = await response.json();
    return data.articles || [];
  } catch (error) {
    console.error('Error fetching from NewsAPI:', error);
    throw error;
  }
};

/**
 * Fetch and parse RSS feed
 */
export const fetchRSSFeed = async (url) => {
  try {
    const response = await fetch(url);
    const xmlString = await response.text();
    
    return new Promise((resolve, reject) => {
      parseString(xmlString, { explicitArray: false }, (err, result) => {
        if (err) {
          reject(err);
        } else {
          resolve(parseRSSItems(result));
        }
      });
    });
  } catch (error) {
    console.error(`Error fetching RSS feed (${url}):`, error);
    throw error;
  }
};

/**
 * Parse RSS items into standardized format
 */
const parseRSSItems = (rssData) => {
  try {
    const items = rssData?.rss?.channel?.item || [];
    const itemsArray = Array.isArray(items) ? items : [items];
    
    return itemsArray.map(item => {
      // Handle different RSS formats
      const title = item.title?._text || item.title || 'No title';
      const description = extractDescription(item);
      const link = item.link?._text || item.link || '';
      const pubDate = item.pubDate?._text || item.pubDate || new Date().toISOString();
      const image = extractImage(item);
      
      return {
        id: uuidv4(),
        title,
        description: truncateText(description, API_CONFIG.UI.MAX_DESCRIPTION_LENGTH),
        image,
        url: link,
        source: extractSource(link) || 'RSS Feed',
        timestamp: new Date(pubDate).toISOString(),
        // These will be set by the service layer based on the feed source
        category: '',
        region: '',
      };
    });
  } catch (error) {
    console.error('Error parsing RSS items:', error);
    return [];
  }
};

/**
 * Extract description from RSS item
 */
const extractDescription = (item) => {
  if (item.description?._cdata) return item.description._cdata;
  if (item.description?._text) return item.description._text;
  if (item.description) return item.description;
  if (item.content?._cdata) return item.content._cdata;
  if (item.content?._text) return item.content._text;
  if (item.content) return item.content;
  if (item['content:encoded']?._cdata) return item['content:encoded']._cdata;
  if (item['content:encoded']?._text) return item['content:encoded']._text;
  if (item['content:encoded']) return item['content:encoded'];
  return '';
};

/**
 * Extract image URL from RSS item
 */
const extractImage = (item) => {
  // Check for media:content
  if (item['media:content']?.['$']?.url) {
    return item['media:content']['$'].url;
  }
  
  // Check for enclosure
  if (item.enclosure?.['$']?.url) {
    return item.enclosure['$'].url;
  }
  
  // Check for itunes:image
  if (item['itunes:image']?.['$']?.href) {
    return item['itunes:image']['$'].href;
  }
  
  // Try to extract from description
  const description = extractDescription(item);
  const imgRegex = /<img[^>]+src="([^">]+)"/;
  const match = description.match(imgRegex);
  
  return match ? match[1] : null;
};

/**
 * Extract source name from URL
 */
const extractSource = (url) => {
  try {
    if (!url) return 'Unknown';
    const domain = new URL(url).hostname.replace('www.', '').split('.')[0];
    return domain.charAt(0).toUpperCase() + domain.slice(1);
  } catch (e) {
    return 'Unknown';
  }
};

/**
 * Truncate text to a maximum length
 */
export const truncateText = (text, maxLength = 100) => {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  
  // Remove HTML tags
  const cleanText = text.replace(/<[^>]*>?/gm, '').trim();
  
  if (cleanText.length <= maxLength) return cleanText;
  return `${cleanText.substring(0, maxLength).trim()}...`;
};

/**
 * Filter items by keywords
 */
export const filterByKeywords = (items, keywords, field = 'title') => {
  if (!keywords || !keywords.length) return items;
  
  const keywordRegex = new RegExp(
    keywords.map(kw => `\\b${kw}\\b`).join('|'), 
    'i'
  );
  
  return items.filter(item => {
    const text = item[field] || '';
    return keywordRegex.test(text);
  });
};

/**
 * Deduplicate items by URL
 */
export const deduplicateItems = (items) => {
  const seen = new Set();
  return items.filter(item => {
    if (!item.url || seen.has(item.url)) return false;
    seen.add(item.url);
    return true;
  });
};

/**
 * Sort items by date (newest first)
 */
export const sortByDate = (items) => {
  return [...items].sort((a, b) => 
    new Date(b.timestamp) - new Date(a.timestamp)
  );
};

/**
 * Get user's region based on device settings
 */
export const getUserRegion = async () => {
  try {
    // Try to get from device settings
    const locale = 
      Platform.OS === 'ios'
        ? require('react-native').NativeModules.SettingsManager.settings.AppleLocale ||
          require('react-native').NativeModules.SettingsManager.settings.AppleLanguages[0]
        : require('react-native').I18nManager.localeIdentifier;
    
    // Extract country code
    const countryCode = locale.split('-')[1] || locale.split('_')[1] || 'US';
    return countryCode.toUpperCase();
  } catch (error) {
    console.error('Error getting user region:', error);
    return 'US'; // Default to US
  }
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
