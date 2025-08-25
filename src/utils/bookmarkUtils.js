import * as Haptics from 'expo-haptics';
import { toggleBookmark as toggleBookmarkService } from '../services/nexusBytesService';

/**
 * Toggle bookmark status for an article
 * @param {string} articleId - The ID of the article to bookmark
 * @param {boolean} currentStatus - Current bookmark status
 * @param {Function} setBookmarked - State setter for bookmark status
 * @param {Function} onSuccess - Optional success callback
 * @param {Function} onError - Optional error callback
 * @returns {Promise<void>}
 */
export const toggleBookmark = async (
  articleId,
  currentStatus,
  setBookmarked,
  onSuccess = null,
  onError = null
) => {
  try {
    // Optimistic UI update
    const newStatus = !currentStatus;
    setBookmarked(newStatus);
    
    // Provide haptic feedback
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    
    // Call the service
    await toggleBookmarkService(articleId, newStatus);
    
    // Call success callback if provided
    if (onSuccess) {
      onSuccess(newStatus);
    }
    
  } catch (error) {
    // Revert UI on error
    setBookmarked(currentStatus);
    
    console.error('Error toggling bookmark:', error);
    
    // Call error callback if provided
    if (onError) {
      onError(error);
    }
    
    // Re-throw the error for the caller to handle if needed
    throw error;
  }
};

/**
 * Check if an article is bookmarked
 * @param {string} articleId - The ID of the article to check
 * @returns {Promise<boolean>} True if the article is bookmarked
 */
export const isArticleBookmarked = async (articleId) => {
  try {
    const { isBookmarked } = await toggleBookmarkService(articleId);
    return isBookmarked;
  } catch (error) {
    console.error('Error checking bookmark status:', error);
    return false;
  }
};

/**
 * Get all bookmarked articles for the current user
 * @returns {Promise<Array>} Array of bookmarked articles
 */
export const getBookmarkedArticles = async () => {
  try {
    // This would typically call a service to get all bookmarked articles
    // For now, we'll return an empty array as a placeholder
    return [];
  } catch (error) {
    console.error('Error getting bookmarked articles:', error);
    return [];
  }
};

export default {
  toggleBookmark,
  isArticleBookmarked,
  getBookmarkedArticles,
};
