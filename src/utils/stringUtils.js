/**
 * Extracts URLs from a given text string
 * @param {string} text - The input text to search for URLs
 * @returns {string[]} Array of found URLs
 */
export const extractUrls = (text) => {
  if (!text || typeof text !== 'string') return [];
  
  // This regex matches most common URL patterns
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  return text.match(urlRegex) || [];
};

/**
 * Truncates text to a specified length and adds ellipsis if needed
 * @param {string} text - The text to truncate
 * @param {number} maxLength - Maximum length before truncation
 * @returns {string} Truncated text with ellipsis if needed
 */
export const truncateText = (text, maxLength = 100) => {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return `${text.substring(0, maxLength)}...`;
};

/**
 * Formats a timestamp into a readable time string
 * @param {Date|string|number} timestamp - The timestamp to format
 * @returns {string} Formatted time string (e.g., "2h ago", "Yesterday", "Jan 1")
 */
export const formatTimeAgo = (timestamp) => {
  if (!timestamp) return '';
  
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  if (isNaN(date.getTime())) return '';
  
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);
  
  if (diffMins < 1) return 'now';
  if (diffMins < 60) return `${diffMins}m`;
  if (diffHours < 24) return `${diffHours}h`;
  if (diffDays < 7) return `${diffDays}d`;
  
  // For older dates, return the date in a short format
  return date.toLocaleDateString('en-US', { 
    month: 'short', 
    day: 'numeric' 
  });
};

/**
 * Checks if a string contains any URLs
 * @param {string} text - The text to check
 * @returns {boolean} True if the text contains a URL
 */
export const hasUrl = (text) => {
  return extractUrls(text).length > 0;
};

/**
 * Extracts the domain from a URL
 * @param {string} url - The URL to extract domain from
 * @returns {string} The domain name
 */
export const getDomainFromUrl = (url) => {
  try {
    const domain = new URL(url).hostname.replace('www.', '');
    return domain;
  } catch (e) {
    return '';
  }
};
