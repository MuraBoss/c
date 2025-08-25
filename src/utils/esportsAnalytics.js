import { logEvent, logError, logScreenView } from './analytics';

export const ES_EVENTS = {
  // User Actions
  VIEW_MATCH: 'esports_view_match',
  VIEW_NEWS: 'esports_view_news',
  FAVORITE_MATCH: 'esports_favorite_match',
  UNFAVORITE_MATCH: 'esports_unfavorite_match',
  SHARE_MATCH: 'esports_share_match',
  
  // Feature Usage
  LIVE_MATCHES_VIEWED: 'esports_live_matches_viewed',
  UPCOMING_MATCHES_VIEWED: 'esports_upcoming_matches_viewed',
  NEWS_VIEWED: 'esports_news_viewed',
  
  // Performance
  MATCH_LOAD_TIME: 'esports_match_load_time',
  NEWS_LOAD_TIME: 'esports_news_load_time',
  
  // Errors
  MATCH_LOAD_ERROR: 'esports_match_load_error',
  NEWS_LOAD_ERROR: 'esports_news_load_error',
  FAVORITE_ERROR: 'esports_favorite_error',
};

/**
 * Track when a user views a match
 * @param {string} matchId - The ID of the match
 * @param {string} game - The game being played (e.g., 'lol', 'dota2')
 * @param {string} league - The league/tournament name
 */
export const trackMatchView = (matchId, game, league) => {
  logEvent(ES_EVENTS.VIEW_MATCH, {
    match_id: matchId,
    game,
    league,
    timestamp: new Date().toISOString(),
  });};

/**
 * Track when a user views a news article
 * @param {string} articleId - The ID of the article
 * @param {string} source - The source of the article
 * @param {string} game - The related game (if any)
 */
export const trackNewsView = (articleId, source, game = null) => {
  logEvent(ES_EVENTS.VIEW_NEWS, {
    article_id: articleId,
    source,
    game,
    timestamp: new Date().toISOString(),
  });};

/**
 * Track when a user favorites/unfavorites a match
 * @param {string} matchId - The ID of the match
 * @param {boolean} isFavorite - Whether the match is being favorited or unfavorited
 */
export const trackFavoriteAction = (matchId, isFavorite) => {
  logEvent(
    isFavorite ? ES_EVENTS.FAVORITE_MATCH : ES_EVENTS.UNFAVORITE_MATCH,
    {
      match_id: matchId,
      timestamp: new Date().toISOString(),
    }
  );
};

/**
 * Track when a user shares a match
 * @param {string} matchId - The ID of the match being shared
 * @param {string} shareMethod - The method used to share (e.g., 'link', 'screenshot')
 */
export const trackShare = (matchId, shareMethod) => {
  logEvent(ES_EVENTS.SHARE_MATCH, {
    match_id: matchId,
    share_method: shareMethod,
    timestamp: new Date().toISOString(),
  });};

/**
 * Track screen views for esports features
 * @param {string} screenName - The name of the screen being viewed
 * @param {Object} [params={}] - Additional parameters to track
 */
export const trackScreenView = (screenName, params = {}) => {
  logScreenView(`esports_${screenName}`, {
    ...params,
    timestamp: new Date().toISOString(),
  });};

/**
 * Track performance metrics
 * @param {string} metricName - The name of the performance metric
 * @param {number} value - The value of the metric (usually time in ms)
 * @param {Object} [metadata={}] - Additional metadata
 */
export const trackPerformance = (metricName, value, metadata = {}) => {
  logEvent('esports_performance_metric', {
    metric_name: metricName,
    value,
    ...metadata,
    timestamp: new Date().toISOString(),
  });};

/**
 * Track errors in esports features
 * @param {string} errorType - The type of error
 * @param {Error} error - The error object
 * @param {Object} [context={}] - Additional context about the error
 */
export const trackEsportsError = (errorType, error, context = {}) => {
  logError(`esports_${errorType}`, error, {
    ...context,
    timestamp: new Date().toISOString(),
  });
};
