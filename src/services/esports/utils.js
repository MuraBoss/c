import { ESportsGames } from './types';

// List of keywords to filter relevant esports content
export const ESPORTS_KEYWORDS = [
  // Games
  ...Object.values(ESPortsGames).map(game => game.toLowerCase()),
  'esports', 'esport', 'competitive gaming', 'pro gaming',
  'tournament', 'championship', 'worlds', 'champions',
  // Leagues/Events
  'lcs', 'lec', 'lpl', 'lck', 'vct', 'pcs', 'cblol', 'lcl',
  'major', 'msi', 'worlds', 'the international', 'ti',
  // Teams/Orgs
  'fnatic', 'g2', 'tsm', 'cloud9', 'c9', 'team liquid', 'tl', 'fpx', 'dwg',
  't1', 'sk telecom t1', 'sk t1', '100 thieves', '100t', 'team solo mid',
  // General Terms
  'patch notes', 'balance update', 'nerf', 'buff', 'meta', 'esports',
  'pro player', 'pro team', 'roster change', 'transfer', 'signing', 'free agent'
];

// List of keywords that would indicate non-esports content
const NON_ESPORTS_KEYWORDS = [
  'casual', 'single player', 'single-player', 'story mode', 'campaign',
  'offline', 'pve', 'player vs environment', 'speedrun', 'walkthrough',
  'review', 'impressions', 'preview', 'trailer', 'gameplay', 'lets play'
];

/**
 * Filters content based on relevant esports keywords
 * @param {string} content - The content to filter
 * @returns {boolean} - Whether the content is relevant
 */
export const filterContentByKeywords = (content) => {
  if (!content) return false;
  
  const lowerContent = content.toLowerCase();
  
  // First check if it contains any non-esports keywords
  const hasNonEsportsKeyword = NON_ESPORTS_KEYWORDS.some(keyword => 
    lowerContent.includes(keyword)
  );
  
  if (hasNonEsportsKeyword) return false;
  
  // Then check for esports keywords
  return ESPORTS_KEYWORDS.some(keyword => 
    lowerContent.includes(keyword)
  );
};

/**
 * Extracts the game from the content
 * @param {string} content - The content to analyze
 * @returns {string} - The detected game or 'Other'
 */
export const extractGameFromContent = (content) => {
  if (!content) return ESportsGames.OTHER;
  
  const lowerContent = content.toLowerCase();
  
  for (const [game, keywords] of Object.entries(GAME_KEYWORDS)) {
    if (keywords.some(keyword => lowerContent.includes(keyword))) {
      return game;
    }
  }
  
  return ESportsGames.OTHER;
};

/**
 * Formats a timestamp to a relative time string
 * @param {string} timestamp - ISO timestamp
 * @returns {string} - Formatted relative time (e.g., '2h ago')
 */
export const formatRelativeTime = (timestamp) => {
  if (!timestamp) return '';
  
  const date = new Date(timestamp);
  const now = new Date();
  const seconds = Math.floor((now - date) / 1000);
  
  let interval = Math.floor(seconds / 31536000);
  if (interval >= 1) return `${interval}y ago`;
  
  interval = Math.floor(seconds / 2592000);
  if (interval >= 1) return `${interval}mo ago`;
  
  interval = Math.floor(seconds / 86400);
  if (interval >= 1) return `${interval}d ago`;
  
  interval = Math.floor(seconds / 3600);
  if (interval >= 1) return `${interval}h ago`;
  
  interval = Math.floor(seconds / 60);
  if (interval >= 1) return `${interval}m ago`;
  
  return 'Just now';
};

/**
 * Truncates text to a specified length, adding an ellipsis if needed
 * @param {string} text - The text to truncate
 * @param {number} maxLength - Maximum length before truncation
 * @returns {string} - Truncated text
 */
export const truncateText = (text, maxLength = 100) => {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return `${text.substring(0, maxLength).trim()}...`;
};

/**
 * Extracts the first image URL from HTML content
 * @param {string} html - HTML content
 * @returns {string} - First image URL or empty string
 */
export const extractFirstImage = (html) => {
  if (!html) return '';
  
  // Simple regex to find the first img tag's src
  const imgRegex = /<img[^>]+src="([^">]+)"/;
  const match = html.match(imgRegex);
  
  return match ? match[1] : '';
};

export default {
  filterContentByKeywords,
  extractGameFromContent,
  formatRelativeTime,
  truncateText,
  extractFirstImage,
};
