import React, { createContext, useState, useEffect, useContext } from 'react';
import { auth } from '../config/firebase';
import favoritesService from '../services/esports/favoritesService';
import { useXP } from './XPContext';

export const FavoritesContext = createContext({
  favorites: [],
  isLoading: true,
  toggleFavorite: () => {},
  isFavorite: () => false,
  refreshFavorites: () => {},
});

export const FavoritesProvider = ({ children }) => {
  const [favorites, setFavorites] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);
  
  // Get the addXP function from the XP context
  const xpContext = useXP();
  const addXP = xpContext?.addXP || (() => {
    console.warn('XP context not available');
    return Promise.resolve();
  });

  // Listen for auth state changes
  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      setCurrentUser(user);
      if (user) {
        loadFavorites(user.uid);
      } else {
        setFavorites([]);
        setIsLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  // Load user's favorite articles
  const loadFavorites = async (userId) => {
    try {
      setIsLoading(true);
      const userFavorites = await favoritesService.getAll();
      setFavorites(userFavorites);
    } catch (error) {
      console.error('Error loading favorites:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Refresh favorites list
  const refreshFavorites = async () => {
    if (currentUser) {
      await loadFavorites(currentUser.uid);
    }
  };

  // Toggle favorite status of an article
  const toggleFavorite = async (article) => {
    if (!currentUser) return false;
    
    try {
      const isCurrentlyFavorite = favorites.some(fav => fav.id === article.id);
      
      if (isCurrentlyFavorite) {
        await favoritesService.remove(article.id);
        setFavorites(prev => prev.filter(item => item.id !== article.id));
        return false;
      } else {
        await favoritesService.save(article);
        setFavorites(prev => [
          { ...article, savedAt: new Date().toISOString() },
          ...prev
        ]);
        
        // Award XP for saving an article
        addXP({
          amount: 5, // 5 XP for saving an article
          category: 'engagement',
          description: 'Saved an article',
          metadata: {
            articleId: article.id,
            articleTitle: article.title,
            timestamp: new Date().toISOString()
          }
        });
        
        return true;
      }
    } catch (error) {
      console.error('Error toggling favorite:', error);
      throw error;
    }
  };

  // Check if an article is in favorites
  const isFavorite = (articleId) => {
    return favorites.some(item => item.id === articleId);
  };

  return (
    <FavoritesContext.Provider
      value={{
        favorites,
        isLoading,
        toggleFavorite,
        isFavorite,
        refreshFavorites,
      }}
    >
      {children}
    </FavoritesContext.Provider>
  );
};

// Custom hook to use the favorites context
export const useFavorites = () => {
  const context = useContext(FavoritesContext);
  if (context === undefined) {
    throw new Error('useFavorites must be used within a FavoritesProvider');
  }
  return context;
};

export default FavoritesContext;
