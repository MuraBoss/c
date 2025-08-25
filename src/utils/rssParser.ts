import { RssFeedItem } from '../types/nexusBytes';
import { api } from './api';

// Cache for storing parsed RSS feed data
const feedCache = new Map<string, { data: RssFeedItem[]; timestamp: number }>();
const CACHE_TTL = 15 * 60 * 1000; // 15 minutes cache TTL

// Parse XML string to JSON using DOMParser
const parseXml = (xmlString: string): Document => {
  const parser = new DOMParser();
  return parser.parseFromString(xmlString, 'text/xml');
};

// Extract text content from XML node
const getText = (node: Element | null, tagName: string): string => {
  const element = node?.getElementsByTagName(tagName)[0];
  return element?.textContent?.trim() || '';
};

// Extract CDATA content from XML node
const getCdata = (node: Element | null, tagName: string): string => {
  const element = node?.getElementsByTagName(tagName)[0];
  if (!element) return '';
  
  // Try to get CDATA content
  const cdata = Array.from(element.childNodes).find(
    (node) => node.nodeType === node.CDATA_SECTION_NODE
  );
  
  return cdata?.nodeValue?.trim() || element.textContent?.trim() || '';
};

// Parse RSS feed XML into array of feed items
export const parseRssFeed = (xml: string): RssFeedItem[] => {
  try {
    const doc = parseXml(xml);
    const items = Array.from(doc.getElementsByTagName('item'));
    
    return items.map((item) => {
      // Extract basic fields
      const title = getText(item, 'title');
      const link = getText(item, 'link');
      const pubDate = getText(item, 'pubDate');
      const creator = getText(item, 'creator') || getText(item, 'dc:creator');
      const content = getCdata(item, 'content:encoded') || getText(item, 'description');
      const contentSnippet = getText(item, 'description');
      const guid = getText(item, 'guid');
      const isoDate = getText(item, 'isoDate') || getText(item, 'pubDate');
      
      // Extract categories
      const categories = Array.from(item.getElementsByTagName('category')).map(
        (cat) => cat.textContent?.trim() || ''
      ).filter(Boolean);
      
      // Extract enclosure (for media)
      const enclosure = item.getElementsByTagName('enclosure')[0];
      const enclosureData = enclosure ? {
        url: enclosure.getAttribute('url') || '',
        length: parseInt(enclosure.getAttribute('length') || '0', 10),
        type: enclosure.getAttribute('type') || ''
      } : undefined;
      
      // Extract media content
      const mediaContent = item.getElementsByTagName('media:content')[0];
      const mediaThumbnail = item.getElementsByTagName('media:thumbnail')[0];
      
      return {
        title,
        link,
        pubDate,
        creator,
        content,
        contentSnippet,
        guid,
        isoDate,
        categories,
        enclosure: enclosureData,
        'content:encoded': content,
        'dc:creator': creator,
        'media:content': mediaContent ? {
          url: mediaContent.getAttribute('url'),
          width: mediaContent.getAttribute('width'),
          height: mediaContent.getAttribute('height'),
          type: mediaContent.getAttribute('type')
        } : undefined,
        'media:thumbnail': mediaThumbnail ? {
          url: mediaThumbnail.getAttribute('url'),
          width: mediaThumbnail.getAttribute('width'),
          height: mediaThumbnail.getAttribute('height')
        } : undefined
      };
    });
  } catch (error) {
    console.error('Error parsing RSS feed:', error);
    return [];
  }
};

// Fetch and parse RSS feed with caching
export const fetchRssFeed = async (url: string): Promise<RssFeedItem[]> => {
  try {
    // Check cache first
    const cached = feedCache.get(url);
    const now = Date.now();
    
    if (cached && now - cached.timestamp < CACHE_TTL) {
      return cached.data;
    }
    
    // Fetch the feed
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch RSS feed: ${response.status} ${response.statusText}`);
    }
    
    const xml = await response.text();
    const items = parseRssFeed(xml);
    
    // Update cache
    feedCache.set(url, { data: items, timestamp: now });
    
    return items;
  } catch (error) {
    console.error(`Error fetching RSS feed from ${url}:`, error);
    throw error;
  }
};

// Convert RSS feed item to NexusBytesItem
export const rssItemToNexusBytes = (
  item: RssFeedItem, 
  sourceId: string,
  category: string,
  region?: string
): NexusBytesItem => {
  // Extract image URL from content or enclosure
  let imageUrl = '';
  
  // Try to find an image in the content
  if (item.content) {
    const imgMatch = item.content.match(/<img[^>]+src="([^">]+)"/);
    if (imgMatch && imgMatch[1]) {
      imageUrl = imgMatch[1];
    }
  }
  
  // Fallback to media:content or enclosure
  if (!imageUrl) {
    imageUrl = item['media:content']?.url || 
               item['media:thumbnail']?.url || 
               item.enclosure?.url || 
               '';
  }
  
  // Clean up content
  const content = (item.content || item['content:encoded'] || item.contentSnippet || '')
    .replace(/<[^>]+>/g, '') // Remove HTML tags
    .replace(/\s+/g, ' ')    // Normalize whitespace
    .trim();
  
  // Create a unique ID from the URL
  const id = createHash(item.link || item.guid || item.title);
  
  return {
    id,
    title: item.title || 'Untitled',
    description: item.contentSnippet || content.substring(0, 200) + '...',
    content,
    image: imageUrl,
    source: sourceId,
    url: item.link || `#${id}`,
    timestamp: item.isoDate || item.pubDate || new Date().toISOString(),
    publishedAt: item.isoDate || item.pubDate,
    author: item.creator || item['dc:creator'],
    keywords: item.categories,
    category: category as NexusBytesCategory,
    region: region as RegionCode,
    _fetchedAt: new Date().toISOString(),
    _expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24 hours
    _sourceType: 'rss',
    _sourceId: sourceId,
  };
};

// Simple hash function to generate IDs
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
  parseRssFeed,
  fetchRssFeed,
  rssItemToNexusBytes,
};
