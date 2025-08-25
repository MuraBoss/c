/**
 * Format a date to a relative time string (e.g., "2 hours ago")
 * @param {Date|string|number} date - The date to format
 * @returns {string} Formatted relative time string
 */
export const formatRelativeTime = (date) => {
  if (!date) return 'Just now';
  
  const d = typeof date === 'string' || typeof date === 'number' 
    ? new Date(date) 
    : date;
    
  if (isNaN(d.getTime())) return 'Just now';
  
  const now = new Date();
  const seconds = Math.round((now - d) / 1000);
  const minutes = Math.round(seconds / 60);
  const hours = Math.round(minutes / 60);
  const days = Math.round(hours / 24);
  const months = Math.round(days / 30);
  const years = Math.round(days / 365);
  
  if (seconds < 10) return 'Just now';
  if (seconds < 60) return `${seconds}s ago`;
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 30) return `${days}d ago`;
  if (months < 12) return `${months}mo ago`;
  return `${years}y ago`;
};

/**
 * Format a date to a compact string (e.g., "Mar 15, 2023")
 * @param {Date|string|number} date - The date to format
 * @returns {string} Formatted date string
 */
export const formatCompactDate = (date) => {
  if (!date) return '';
  
  const d = typeof date === 'string' || typeof date === 'number' 
    ? new Date(date) 
    : date;
    
  if (isNaN(d.getTime())) return '';
  
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

/**
 * Format a date to a time string (e.g., "2:30 PM")
 * @param {Date|string|number} date - The date to format
 * @returns {string} Formatted time string
 */
export const formatTime = (date) => {
  if (!date) return '';
  
  const d = typeof date === 'string' || typeof date === 'number' 
    ? new Date(date) 
    : date;
    
  if (isNaN(d.getTime())) return '';
  
  return d.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
};

/**
 * Get the difference in days between two dates
 * @param {Date} date1 - First date
 * @param {Date} date2 - Second date (defaults to now)
 * @returns {number} Difference in days
 */
export const getDaysDifference = (date1, date2 = new Date()) => {
  if (!date1) return 0;
  
  const d1 = typeof date1 === 'string' || typeof date1 === 'number'
    ? new Date(date1)
    : date1;
    
  const d2 = date2 instanceof Date ? date2 : new Date();
  
  if (isNaN(d1.getTime()) || isNaN(d2.getTime())) return 0;
  
  const diffTime = Math.abs(d2 - d1);
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

/**
 * Check if a date is today
 * @param {Date|string|number} date - The date to check
 * @returns {boolean} True if the date is today
 */
export const isToday = (date) => {
  if (!date) return false;
  
  const d = typeof date === 'string' || typeof date === 'number'
    ? new Date(date)
    : date;
    
  if (isNaN(d.getTime())) return false;
  
  const today = new Date();
  return d.getDate() === today.getDate() &&
         d.getMonth() === today.getMonth() &&
         d.getFullYear() === today.getFullYear();
};

/**
 * Check if a date is yesterday
 * @param {Date|string|number} date - The date to check
 * @returns {boolean} True if the date is yesterday
 */
export const isYesterday = (date) => {
  if (!date) return false;
  
  const d = typeof date === 'string' || typeof date === 'number'
    ? new Date(date)
    : date;
    
  if (isNaN(d.getTime())) return false;
  
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  
  return d.getDate() === yesterday.getDate() &&
         d.getMonth() === yesterday.getMonth() &&
         d.getFullYear() === yesterday.getFullYear();
};

/**
 * Format a date to a human-readable string (e.g., "Today, 2:30 PM" or "Yesterday, 10:00 AM")
 * @param {Date|string|number} date - The date to format
 * @param {Object} options - Formatting options
 * @param {boolean} options.includeTime - Whether to include the time (default: true)
 * @returns {string} Formatted date string
 */
export const formatHumanReadable = (date, options = {}) => {
  const { includeTime = true } = options;
  
  if (!date) return '';
  
  const d = typeof date === 'string' || typeof date === 'number'
    ? new Date(date)
    : date;
    
  if (isNaN(d.getTime())) return '';
  
  if (isToday(d)) {
    return includeTime ? `Today, ${formatTime(d)}` : 'Today';
  }
  
  if (isYesterday(d)) {
    return includeTime ? `Yesterday, ${formatTime(d)}` : 'Yesterday';
  }
  
  const daysDiff = getDaysDifference(d);
  
  if (daysDiff < 7) {
    // Within the last week, show day name
    const dayName = d.toLocaleDateString('en-US', { weekday: 'long' });
    return includeTime 
      ? `${dayName}, ${formatTime(d)}` 
      : dayName;
  }
  
  if (daysDiff < 365) {
    // Within the last year, show month and day
    const monthDay = d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric'
    });
    return includeTime
      ? `${monthDay}, ${formatTime(d)}`
      : monthDay;
  }
  
  // Older than a year, show full date
  const fullDate = d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
  
  return includeTime
    ? `${fullDate}, ${formatTime(d)}`
    : fullDate;
};

/**
 * Get the start of the day for a given date
 * @param {Date} date - The date
 * @returns {Date} Start of the day (00:00:00)
 */
export const getStartOfDay = (date = new Date()) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
};

/**
 * Get the end of the day for a given date
 * @param {Date} date - The date
 * @returns {Date} End of the day (23:59:59.999)
 */
export const getEndOfDay = (date = new Date()) => {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
};

export default {
  formatRelativeTime,
  formatCompactDate,
  formatTime,
  getDaysDifference,
  isToday,
  isYesterday,
  formatHumanReadable,
  getStartOfDay,
  getEndOfDay,
};
