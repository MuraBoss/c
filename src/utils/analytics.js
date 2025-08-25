import { getAnalytics, logEvent, setUserProperties } from 'firebase/analytics';
import { getAuth } from 'firebase/auth';
import app from '../config/firebase';

// Initialize analytics
const analytics = getAnalytics(app);

// Track screen views
export const logScreenView = (screenName, screenClass = 'App') => {
  try {
    logEvent(analytics, 'screen_view', {
      firebase_screen: screenName,
      firebase_screen_class: screenClass,
    });
  } catch (error) {
    console.warn('Failed to log screen view:', error);
  }
};

// Track user interactions
export const logEvent = (eventName, params = {}) => {
  try {
    const auth = getAuth();
    const user = auth.currentUser;
    
    // Add user ID if available
    const eventParams = {
      ...params,
      timestamp: new Date().toISOString(),
    };
    
    if (user) {
      eventParams.user_id = user.uid;
    }
    
    logEvent(analytics, eventName, eventParams);
  } catch (error) {
    console.warn('Failed to log event:', error);
  }
};

// Track errors
export const logError = ({
  error,
  context = 'unknown',
  message = 'An error occurred',
  ...extraParams
}) => {
  try {
    const errorInfo = {
      name: error?.name || 'UnknownError',
      message: error?.message || message,
      stack: error?.stack,
      code: error?.code,
      context,
      ...extraParams,
    };
    
    logEvent(analytics, 'error_occurred', errorInfo);
    console.error(`[${context}]`, error);
  } catch (loggingError) {
    console.error('Failed to log error:', loggingError);
  }
};

// Track user properties
export const setUserPropertiesOnce = async (properties) => {
  try {
    const auth = getAuth();
    const user = auth.currentUser;
    
    if (!user) return;
    
    // Set user properties
    await setUserProperties(analytics, {
      user_id: user.uid,
      last_active: new Date().toISOString(),
      ...properties,
    });
  } catch (error) {
    console.warn('Failed to set user properties:', error);
  }
};

// Track article interactions
export const trackArticleInteraction = (action, article) => {
  if (!article?.id) return;
  
  logEvent(`article_${action}`, {
    article_id: article.id,
    article_title: article.title,
    source: article.source,
    game: article.game,
  });
};

// Track search queries
export const trackSearch = (query, resultCount = 0, category = null) => {
  logEvent('search_performed', {
    search_query: query,
    result_count: resultCount,
    category,
  });
};

// Track favorite actions
export const trackFavoriteAction = (action, item, itemType = 'article') => {
  logEvent(`${itemType}_${action}`, {
    item_id: item.id,
    item_type: itemType,
    ...(item.game && { game: item.game }),
    ...(item.source && { source: item.source }),
  });
};

export default {
  logScreenView,
  logEvent,
  logError,
  setUserProperties: setUserPropertiesOnce,
  trackArticleInteraction,
  trackSearch,
  trackFavoriteAction,
};
