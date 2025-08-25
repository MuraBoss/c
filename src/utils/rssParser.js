import { parseString } from 'react-native-xml2js';
import { CATEGORY_KEYWORDS } from '../config/api';

/**
 * Parses an RSS feed XML string into an array of articles
 * @param {string} xmlString - The raw XML string from the RSS feed
 * @param {string} source - The source of the feed (e.g., 'soompi', 'allkpop')
 * @param {string} category - The category of the feed
 * @returns {Promise<Array>} Array of normalized articles
 */
async function parseRssFeed(xmlString, source, category) {
  return new Promise((resolve, reject) => {
    parseString(xmlString, (error, result) => {
      if (error) {
        console.error(`Error parsing ${source} RSS feed:`, error);
        reject(error);
        return;
      }

      try {
        let items = [];
        
        // Handle different RSS feed structures
        if (result?.rss?.channel?.[0]?.item) {
          items = result.rss.channel[0].item;
        } else if (result?.feed?.entry) {
          // Handle Atom feeds
          items = result.feed.entry.map(entry => ({
            title: entry.title?.[0]?._ || entry.title?.[0],
            link: entry.link?.[0]?.$?.href || entry.link?.[0],
            pubDate: entry.published?.[0] || entry.updated?.[0],
            description: entry.summary?.[0]?._ || entry.summary?.[0] || '',
            'content:encoded': entry.content?.[0]?._ || entry.content?.[0] || ''
          }));
        }

        // Normalize and filter the items
        const normalizedItems = items
          .map(item => normalizeRssItem(item, source, category))
          .filter(item => item && isRelevant(item, category));

        resolve(normalizedItems);
      } catch (parseError) {
        console.error(`Error processing ${source} RSS feed:`, parseError);
        reject(parseError);
      }
    });
  });
}

/**
 * Normalizes an RSS item to NexusBytesItem format
 * @param {Object} item - Raw RSS item
 * @param {string} source - Source identifier
 * @param {string} category - Category of the item
 * @returns {Object} Normalized article
 */
function normalizeRssItem(item, source, category) {
  try {
    // Extract content from different possible fields
    const content = 
      item['content:encoded']?.[0] || 
      item['content']?.[0]?._ || 
      item['content']?.[0] || 
      item.description?.[0] ||
      '';

    // Extract image URL from content if not available in media:content
    let imageUrl = null;
    if (item['media:content']?.[0]?.$?.url) {
      imageUrl = item['media:content'][0].$.url;
    } else if (content) {
      // Try to extract first image from content
      const imgMatch = content.match(/<img[^>]+src="([^">]+)"/);
      if (imgMatch && imgMatch[1]) {
        imageUrl = imgMatch[1];
      }
    }

    // Clean up HTML from description
    const description = (item.description?.[0] || '')
      .replace(/<[^>]*>?/gm, '') // Remove HTML tags
      .replace(/\s+/g, ' ') // Normalize whitespace
      .trim()
      .substring(0, 250);

    // Determine region based on source or content
    const region = detectRegion(item, source);

    return {
      id: `rss_${(item.link?.[0] || item.id?.[0] || '').hashCode()}`,
      title: (item.title?.[0] || 'Untitled').trim(),
      description,
      image: imageUrl,
      source: getSourceName(source),
      url: item.link?.[0] || item.id?.[0],
      timestamp: item.pubDate?.[0] || item.published?.[0] || new Date().toISOString(),
      category: category.toLowerCase(),
      region,
      sourceType: 'rss',
      content: cleanHtmlContent(content)
    };
  } catch (error) {
    console.error('Error normalizing RSS item:', error, item);
    return null;
  }
}

/**
 * Cleans HTML content by removing scripts, styles, and unnecessary tags
 * @param {string} html - Raw HTML content
 * @returns {string} Cleaned HTML
 */
function cleanHtmlContent(html = '') {
  if (!html) return '';
  
  // Remove scripts, styles, and other unwanted tags
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '') // Remove HTML comments
    .replace(/<\?[\s\S]*?\?>/g, '') // Remove PHP tags
    .replace(/\s+/g, ' ') // Normalize whitespace
    .trim();
}

/**
 * Determines if an article is relevant to its category
 * @param {Object} article - Normalized article
 * @param {string} category - Expected category
 * @returns {boolean} True if relevant
 */
function isRelevant(article, category) {
  if (!article.title || !article.url) return false;
  
  const title = article.title.toLowerCase();
  const description = article.description?.toLowerCase() || '';
  const content = article.content?.toLowerCase() || '';
  
  // Check for blacklisted terms
  const blacklist = ['removed', 'deleted', '404', 'not found'];
  if (blacklist.some(term => title.includes(term) || description.includes(term))) {
    return false;
  }
  
  // Check for category-specific keywords
  const keywords = CATEGORY_KEYWORDS[category.toUpperCase()] || [];
  if (keywords.length === 0) return true; // If no keywords, assume relevant
  
  const searchText = `${title} ${description} ${content}`.toLowerCase();
  return keywords.some(keyword => 
    searchText.includes(keyword.toLowerCase())
  );
}

/**
 * Detects the region based on source or content
 * @param {Object} item - RSS item
 * @param {string} source - Source identifier
 * @returns {string|null} Region code or null
 */
function detectRegion(item, source) {
  // First check if source is region-specific
  if (source.toLowerCase().includes('soompi') || source.toLowerCase().includes('kpop')) {
    return 'KR';
  } else if (source.toLowerCase().includes('japan') || source.toLowerCase().includes('jpop')) {
    return 'JP';
  } else if (source.toLowerCase().includes('china') || source.toLowerCase().includes('cpop')) {
    return 'CN';
  } else if (source.toLowerCase().includes('philippines')) {
    return 'PH';
  }
  
  // Then check content for region indicators
  const text = `${item.title?.[0] || ''} ${item.description?.[0] || ''}`.toLowerCase();
  
  if (text.includes('korea') || text.includes('korean') || text.includes('k-pop')) {
    return 'KR';
  } else if (text.includes('japan') || text.includes('japanese') || text.includes('j-pop') || text.includes('anime')) {
    return 'JP';
  } else if (text.includes('china') || text.includes('chinese') || text.includes('c-pop')) {
    return 'CN';
  } else if (text.includes('philippines') || text.includes('filipino')) {
    return 'PH';
  }
  
  return null;
}

/**
 * Gets a display name for a source
 * @param {string} source - Source identifier
 * @returns {string} Display name
 */
function getSourceName(source) {
  const sourceMap = {
    'soompi': 'Soompi',
    'allkpop': 'AllKpop',
    'jpopasia': 'JpopAsia',
    'animenewsnetwork': 'Anime News Network',
    'myanimelist': 'MyAnimeList',
  };
  
  return sourceMap[source.toLowerCase()] || source;
}

// Add hash code helper to String prototype if it doesn't exist
if (!String.prototype.hashCode) {
  String.prototype.hashCode = function() {
    let hash = 0;
    for (let i = 0; i < this.length; i++) {
      const char = this.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return hash.toString(16);
  };
}

export default parseRssFeed;
