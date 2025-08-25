import * as Haptics from 'expo-haptics';
import { trackArticleView as trackArticleViewService, trackShare as trackShareService } from '../services/nexusBytesService';

/**
 * Track when a user views an article
 * @param {string} articleId - The ID of the article being viewed
 * @param {Object} [options] - Additional options
 * @param {string} [options.source] - Source of the view (e.g., 'feed', 'bookmarks')
 * @param {number} [options.viewDuration] - Duration of the view in seconds
 * @returns {Promise<void>}
 */
export const trackArticleView = async (articleId, options = {}) => {
  try {
    if (!articleId) {
      console.warn('No article ID provided for tracking');
      return;
    }
    
    // Track the view with the service
    await trackArticleViewService(articleId, {
      timestamp: new Date().toISOString(),
      ...options
    });
    
    // You can add additional tracking here (e.g., analytics events)
    console.log(`Tracked view for article: ${articleId}`, options);
    
  } catch (error) {
    console.error('Error tracking article view:', error);
    // Don't throw to avoid breaking the UI
  }
};

/**
 * Track when a user shares an article
 * @param {string} articleId - The ID of the article being shared
 * @param {Object} [options] - Additional options
 * @param {string} [options.platform] - Platform shared to (e.g., 'twitter', 'whatsapp')
 * @param {string} [options.source] - Source of the share action
 * @returns {Promise<void>}
 */
export const trackShare = async (articleId, options = {}) => {
  try {
    if (!articleId) {
      console.warn('No article ID provided for share tracking');
      return;
    }
    
    // Provide haptic feedback
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    // Track the share with the service
    await trackShareService(articleId, {
      timestamp: new Date().toISOString(),
      ...options
    });
    
    console.log(`Tracked share for article: ${articleId}`, options);
    
  } catch (error) {
    console.error('Error tracking share:', error);
    // Don't throw to avoid breaking the UI
  }
};

/**
 * Track when a user interacts with an article
 * @param {string} articleId - The ID of the article
 * @param {string} action - The action performed (e.g., 'bookmark', 'like', 'comment')
 * @param {Object} [metadata] - Additional metadata about the interaction
 * @returns {Promise<void>}
 */
export const trackArticleInteraction = async (articleId, action, metadata = {}) => {
  try {
    if (!articleId || !action) {
      console.warn('Missing required parameters for tracking interaction');
      return;
    }
    
    // You would typically send this to your analytics service
    console.log(`Tracked ${action} for article: ${articleId}`, metadata);
    
  } catch (error) {
    console.error('Error tracking article interaction:', error);
  }
};

/**
 * Track when a user scrolls through an article
 * @param {string} articleId - The ID of the article
 * @param {number} scrollPosition - Current scroll position
 * @param {number} contentLength - Total length of the content
 * @returns {Promise<void>}
 */
export const trackArticleScroll = async (articleId, scrollPosition, contentLength) => {
  try {
    if (!articleId) return;
    
    const scrollPercentage = Math.round((scrollPosition / contentLength) * 100);
    
    // Only log at certain intervals to reduce noise
    const logPoints = [25, 50, 75, 90, 100];
    if (logPoints.includes(scrollPercentage)) {
      console.log(`User scrolled to ${scrollPercentage}% of article ${articleId}`);
      // Here you would typically send this to your analytics service
    }
    
  } catch (error) {
    console.error('Error tracking article scroll:', error);
  }
};

export default {
  trackArticleView,
  trackShare,
  trackArticleInteraction,
  trackArticleScroll,
};
