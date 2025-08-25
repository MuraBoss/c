import { 
  saveFavoriteArticle, 
  removeFavoriteArticle, 
  getFavoriteArticles, 
  isArticleFavorite,
  toggleFavoriteArticle
} from '../../src/services/esports/favoritesService';
import { doc, setDoc, deleteDoc, getDoc, getDocs, collection, query, where } from 'firebase/firestore';
import { db } from '../../src/config/firebase';
import { auth } from '../../src/config/firebase';

// Mock Firebase modules
jest.mock('firebase/firestore');
jest.mock('../../src/config/firebase', () => ({
  db: {},
  auth: {
    currentUser: {
      uid: 'test-user-123'
    }
  }
}));

describe('Favorites Service', () => {
  const mockArticle = {
    id: 'article-123',
    title: 'Test Article',
    content: 'Test content',
    image: 'test.jpg'
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('saveFavoriteArticle', () => {
    it('should save an article to favorites', async () => {
      await saveFavoriteArticle('test-user-123', mockArticle);
      
      expect(setDoc).toHaveBeenCalledWith(
        doc(db, 'userFavorites', 'test-user-123_article-123'),
        {
          userId: 'test-user-123',
          articleId: 'article-123',
          articleData: mockArticle,
          savedAt: expect.any(String)
        }
      );
    });

    it('should throw an error for invalid input', async () => {
      await expect(saveFavoriteArticle('', mockArticle)).rejects.toThrow('User ID is required');
      await expect(saveFavoriteArticle('user-123', {})).rejects.toThrow('Invalid article');
    });
  });

  describe('removeFavoriteArticle', () => {
    it('should remove an article from favorites', async () => {
      await removeFavoriteArticle('test-user-123', 'article-123');
      
      expect(deleteDoc).toHaveBeenCalledWith(
        doc(db, 'userFavorites', 'test-user-123_article-123')
      );
    });
  });

  describe('getFavoriteArticles', () => {
    it('should return favorite articles for a user', async () => {
      const mockFavorites = [{
        id: 'fav-123',
        data: () => ({
          userId: 'test-user-123',
          articleId: 'article-123',
          articleData: mockArticle,
          savedAt: new Date().toISOString()
        })
      }];

      getDocs.mockResolvedValueOnce({
        forEach: (callback) => mockFavorites.forEach(doc => callback(doc))
      });

      const result = await getFavoriteArticles('test-user-123');
      
      expect(result).toHaveLength(1);
      expect(result[0]).toHaveProperty('id', 'article-123');
      expect(getDocs).toHaveBeenCalledWith(expect.any(Object));
    });
  });

  describe('isArticleFavorite', () => {
    it('should return true if article is in favorites', async () => {
      getDoc.mockResolvedValueOnce({ exists: () => true });
      
      const result = await isArticleFavorite('test-user-123', 'article-123');
      
      expect(result).toBe(true);
      expect(getDoc).toHaveBeenCalledWith(
        doc(db, 'userFavorites', 'test-user-123_article-123')
      );
    });

    it('should return false if article is not in favorites', async () => {
      getDoc.mockResolvedValueOnce({ exists: () => false });
      
      const result = await isArticleFavorite('test-user-123', 'article-456');
      
      expect(result).toBe(false);
    });
  });

  describe('toggleFavoriteArticle', () => {
    it('should add to favorites if not already favorited', async () => {
      jest.spyOn(global.console, 'error').mockImplementation(() => {});
      
      await toggleFavoriteArticle('test-user-123', mockArticle);
      
      expect(setDoc).toHaveBeenCalled();
    });

    it('should remove from favorites if already favorited', async () => {
      getDoc.mockResolvedValueOnce({ exists: () => true });
      
      await toggleFavoriteArticle('test-user-123', mockArticle);
      
      expect(deleteDoc).toHaveBeenCalled();
    });
  });
});
