import { Share } from 'react-native';
import * as Haptics from 'expo-haptics';

/**
 * Share an article with a consistent format
 * @param {Object} article - The article to share
 * @param {string} article.title - Article title
 * @param {string} article.description - Article description
 * @param {string} article.url - Article URL
 * @param {string} source - Source of the share action (e.g., 'article_card', 'article_detail')
 * @returns {Promise<void>}
 */
export const shareArticle = async (article, source = 'unknown') => {
  try {
    // Provide haptic feedback
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    const shareOptions = {
      message: `${article.title}\n\n${article.description || ''}\n\nRead more: ${article.url}`,
      title: article.title,
      url: article.url,
    };
    
    const result = await Share.share(shareOptions);
    
    // Track successful share if needed
    if (result.action === Share.sharedAction) {
      // You can add analytics tracking here
      console.log(`Article shared from ${source}`, { 
        articleId: article.id,
        platform: result.activityType || 'unknown',
        source
      });
    }
    
    return result;
  } catch (error) {
    console.error('Error sharing article:', error);
    throw error;
  }
};

/**
 * Format article content for sharing
 * @param {Object} article - The article to format
 * @returns {Object} Formatted share options
 */
export const getArticleShareOptions = (article) => {
  return {
    title: article.title || 'Check out this article',
    message: [
      article.title,
      '',
      article.description || '',
      '',
      'Read more:',
      article.url
    ].filter(Boolean).join('\n'),
    url: article.url,
  };
};

/**
 * Share text content with a title
 * @param {string} title - The title of the content
 * @param {string} content - The content to share
 * @param {string} url - Optional URL to include
 * @returns {Promise<void>}
 */
export const shareContent = async (title, content, url = '') => {
  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    const message = [
      title,
      '',
      content,
      url ? `\n${url}` : ''
    ].filter(Boolean).join('\n');
    
    return await Share.share({
      message,
      title,
      ...(url && { url })
    });
  } catch (error) {
    console.error('Error sharing content:', error);
    throw error;
  }
};

export default {
  shareArticle,
  getArticleShareOptions,
  shareContent,
};
