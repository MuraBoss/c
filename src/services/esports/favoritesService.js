import { db } from '../../config/firebase';
import { collection, doc, setDoc, deleteDoc, getDoc, getDocs, query, where, orderBy } from 'firebase/firestore';
import { auth } from '../../config/firebase';

const FAVORITES_COLLECTION = 'userFavorites';

/**
 * Save an article to user's favorites
 * @param {string} userId - The ID of the user
 * @param {object} article - The article to save
 * @returns {Promise<boolean>} - True if successful
 */
export const saveFavoriteArticle = async (userId, article) => {
  try {
    if (!userId) throw new Error('User ID is required');
    if (!article || !article.id) throw new Error('Invalid article');

    const favoriteRef = doc(db, FAVORITES_COLLECTION, `${userId}_${article.id}`);
    
    await setDoc(favoriteRef, {
      userId,
      articleId: article.id,
      articleData: article,
      savedAt: new Date().toISOString(),
    });

    return true;
  } catch (error) {
    console.error('Error saving favorite article:', error);
    throw error;
  }
};

/**
 * Remove an article from user's favorites
 * @param {string} userId - The ID of the user
 * @param {string} articleId - The ID of the article to remove
 * @returns {Promise<boolean>} - True if successful
 */
export const removeFavoriteArticle = async (userId, articleId) => {
  try {
    if (!userId || !articleId) return false;

    const favoriteRef = doc(db, FAVORITES_COLLECTION, `${userId}_${articleId}`);
    await deleteDoc(favoriteRef);
    
    return true;
  } catch (error) {
    console.error('Error removing favorite article:', error);
    throw error;
  }
};

/**
 * Check if an article is in user's favorites
 * @param {string} userId - The ID of the user
 * @param {string} articleId - The ID of the article to check
 * @returns {Promise<boolean>} - True if article is in favorites
 */
export const isArticleFavorite = async (userId, articleId) => {
  try {
    if (!userId || !articleId) return false;

    const favoriteRef = doc(db, FAVORITES_COLLECTION, `${userId}_${articleId}`);
    const docSnap = await getDoc(favoriteRef);
    
    return docSnap.exists();
  } catch (error) {
    console.error('Error checking favorite status:', error);
    return false;
  }
};

/**
 * Get all favorite articles for a user
 * @param {string} userId - The ID of the user
 * @returns {Promise<Array>} - Array of favorite articles
 */
export const getFavoriteArticles = async (userId) => {
  try {
    if (!userId) return [];

    const q = query(
      collection(db, FAVORITES_COLLECTION),
      where('userId', '==', userId),
      orderBy('savedAt', 'desc')
    );

    const querySnapshot = await getDocs(q);
    const favorites = [];

    querySnapshot.forEach((doc) => {
      favorites.push({
        id: doc.data().articleId,
        ...doc.data().articleData,
        savedAt: doc.data().savedAt,
        favoriteId: doc.id
      });
    });

    return favorites;
  } catch (error) {
    console.error('Error getting favorite articles:', error);
    throw error;
  }
};

/**
 * Toggle favorite status of an article
 * @param {string} userId - The ID of the user
 * @param {object} article - The article to toggle
 * @returns {Promise<boolean>} - New favorite status (true if now favorited)
 */
export const toggleFavoriteArticle = async (userId, article) => {
  try {
    if (!userId || !article?.id) return false;

    const isFavorite = await isArticleFavorite(userId, article.id);
    
    if (isFavorite) {
      await removeFavoriteArticle(userId, article.id);
      return false;
    } else {
      await saveFavoriteArticle(userId, article);
      return true;
    }
  } catch (error) {
    console.error('Error toggling favorite article:', error);
    throw error;
  }
};

// Get current user's ID from auth
const getCurrentUserId = () => {
  return auth.currentUser?.uid;
};

// Export default object with all methods bound to current user
export default {
  save: (article) => saveFavoriteArticle(getCurrentUserId(), article),
  remove: (articleId) => removeFavoriteArticle(getCurrentUserId(), articleId),
  isFavorite: (articleId) => isArticleFavorite(getCurrentUserId(), articleId),
  getAll: () => getFavoriteArticles(getCurrentUserId()),
  toggle: (article) => toggleFavoriteArticle(getCurrentUserId(), article),
};
