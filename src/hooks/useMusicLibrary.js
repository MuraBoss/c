import { useState, useEffect, useCallback } from 'react';
import { Alert } from 'react-native';
import { 
  getFirestore, 
  collection, 
  doc, 
  setDoc, 
  getDocs, 
  query, 
  where, 
  orderBy, 
  limit,
  updateDoc,
  arrayUnion,
  arrayRemove,
  serverTimestamp,
  getDoc
} from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { fetchTracksByMood, fetchAllTracks } from '../services/musicApi';
import { useUserData } from './useUserData';

// Cache expiration time (1 hour)
const CACHE_EXPIRATION = 60 * 60 * 1000;

// Music library sections
const SECTIONS = {
  LATEST: 'Latest',
  TRENDING: 'Hot Trends',
  RECENT: 'Recently Played',
  RECOMMENDED: 'Recommended',
  FAVORITES: 'Favorites',
  MOOD: 'By Mood',
};

/**
 * Custom hook for managing the music library
 * Handles fetching, filtering, and managing music tracks
 */
const useMusicLibrary = () => {
  const [tracks, setTracks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const db = getFirestore();
  const auth = getAuth();
  const { userData } = useUserData();

  /**
   * Fetches tracks from API and updates Firebase
   */
  const refreshLibrary = useCallback(async (mood = null) => {
    if (loading) return;
    
    setLoading(true);
    setError(null);
    
    try {
      // Fetch fresh tracks based on mood or get all tracks
      const freshTracks = mood 
        ? await fetchTracksByMood(mood)
        : await fetchAllTracks();
      
      if (!freshTracks.length) {
        throw new Error('No tracks found');
      }

      // Update Firebase with new tracks
      const batch = [];
      const trackRefs = [];
      
      for (const track of freshTracks) {
        const trackRef = doc(collection(db, 'musicLibrary'), track.id);
        trackRefs.push(trackRef);
        
        batch.push(
          setDoc(trackRef, {
            ...track,
            playCount: 0,
            lastPlayed: null,
            favorites: [],
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }, { merge: true })
        );
      }
      
      await Promise.all(batch);
      
      // Update the last updated timestamp
      setLastUpdated(new Date());
      
      return trackRefs.map(ref => ref.id);
    } catch (err) {
      console.error('Error refreshing library:', err);
      setError('Failed to refresh music library. Using cached data.');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [db, loading]);

  /**
   * Loads tracks from Firebase, refreshes if needed
   */
  const loadLibrary = useCallback(async (options = {}) => {
    const { forceRefresh = false, mood = null } = options;
    
    setLoading(true);
    setError(null);
    
    try {
      // Check if we need to refresh the library
      const shouldRefresh = forceRefresh || 
        !lastUpdated || 
        (Date.now() - lastUpdated.getTime() > CACHE_EXPIRATION);
      
      if (shouldRefresh) {
        await refreshLibrary(mood);
      }
      
      // Build the query
      let q = collection(db, 'musicLibrary');
      
      if (mood) {
        q = query(q, where('mood', '==', mood));
      }
      
      // Execute the query
      const snapshot = await getDocs(q);
      const loadedTracks = [];
      
      snapshot.forEach(doc => {
        loadedTracks.push({
          id: doc.id,
          ...doc.data()
        });
      });
      
      setTracks(loadedTracks);
      return loadedTracks;
      
    } catch (err) {
      console.error('Error loading library:', err);
      setError('Failed to load music library. Please try again.');
      return [];
    } finally {
      setLoading(false);
    }
  }, [db, lastUpdated, refreshLibrary]);

  /**
   * Updates track play statistics
   */
  const recordPlay = useCallback(async (trackId) => {
    if (!trackId || !auth.currentUser) return;
    
    try {
      const trackRef = doc(db, 'musicLibrary', trackId);
      await updateDoc(trackRef, {
        playCount: getFirestore.FieldValue.increment(1),
        lastPlayed: serverTimestamp(),
        'stats.plays': getFirestore.FieldValue.increment(1),
        'stats.lastPlayed': serverTimestamp(),
      });
      
      // Update user's recently played
      if (userData) {
        const userRef = doc(db, 'users', auth.currentUser.uid);
        await updateDoc(userRef, {
          recentlyPlayed: arrayUnion({
            trackId,
            playedAt: serverTimestamp(),
          }),
        });
      }
    } catch (err) {
      console.error('Error recording play:', err);
    }
  }, [auth.currentUser, db, userData]);

  /**
   * Tracks favorite status for the current user
   */
  const toggleFavorite = useCallback(async (trackId) => {
    if (!trackId || !auth.currentUser) return false;
    
    try {
      const trackRef = doc(db, 'musicLibrary', trackId);
      const trackDoc = await getDoc(trackRef);
      
      if (!trackDoc.exists()) {
        throw new Error('Track not found');
      }
      
      const track = trackDoc.data();
      const isFavorite = track.favorites?.includes(auth.currentUser.uid);
      
      await updateDoc(trackRef, {
        favorites: isFavorite 
          ? arrayRemove(auth.currentUser.uid)
          : arrayUnion(auth.currentUser.uid),
        updatedAt: serverTimestamp(),
      });
      
      // Update local state
      setTracks(prevTracks => 
        prevTracks.map(track => 
          track.id === trackId 
            ? { 
                ...track, 
                favorites: isFavorite
                  ? track.favorites.filter(uid => uid !== auth.currentUser.uid)
                  : [...(track.favorites || []), auth.currentUser.uid]
              } 
            : track
        )
      );
      
      return !isFavorite;
    } catch (err) {
      console.error('Error toggling favorite:', err);
      throw err;
    }
  }, [auth.currentUser, db]);

  /**
   * Filters tracks by section
   */
  const filterBySection = useCallback((section) => {
    switch (section) {
      case SECTIONS.LATEST:
        return [...tracks].sort((a, b) => 
          (b.createdAt?.toDate() || 0) - (a.createdAt?.toDate() || 0)
        );
        
      case SECTIONS.TRENDING:
        return [...tracks].sort((a, b) => 
          (b.playCount || 0) - (a.playCount || 0)
        );
        
      case SECTIONS.RECENT:
        return [...tracks].sort((a, b) => 
          (b.lastPlayed?.toDate() || 0) - (a.lastPlayed?.toDate() || 0)
        );
        
      case SECTIONS.RECOMMENDED:
        // Simple recommendation based on user's favorite genres/moods
        const userGenres = userData?.preferences?.genres || [];
        const userMoods = userData?.preferences?.moods || [];
        
        return [...tracks]
          .map(track => {
            let score = 0;
            if (userGenres.includes(track.genre)) score += 2;
            if (userMoods.includes(track.mood)) score += 1;
            if (track.playCount > 0) score += 1;
            return { ...track, _score: score };
          })
          .sort((a, b) => b._score - a._score)
          .map(({ _score, ...track }) => track);
          
      case SECTIONS.FAVORITES:
        return tracks.filter(track => 
          track.favorites?.includes(auth.currentUser?.uid)
        );
        
      default:
        return tracks;
    }
  }, [tracks, auth.currentUser, userData]);

  /**
   * Filters tracks by mood
   */
  const filterByMood = useCallback((mood) => {
    if (!mood) return tracks;
    return tracks.filter(track => 
      track.mood?.toLowerCase() === mood.toLowerCase()
    );
  }, [tracks]);

  /**
   * Searches tracks by query
   */
  const searchTracks = useCallback((query) => {
    if (!query) return tracks;
    
    const searchTerm = query.toLowerCase();
    return tracks.filter(track => 
      track.title?.toLowerCase().includes(searchTerm) ||
      track.artist?.toLowerCase().includes(searchTerm) ||
      track.genre?.toLowerCase().includes(searchTerm) ||
      track.mood?.toLowerCase().includes(searchTerm)
    );
  }, [tracks]);

  // Initial load
  useEffect(() => {
    loadLibrary();
    
    // Set up auto-refresh
    const interval = setInterval(() => loadLibrary(), CACHE_EXPIRATION);
    return () => clearInterval(interval);
  }, [loadLibrary]);

  return {
    // State
    tracks,
    loading,
    error,
    lastUpdated,
    
    // Actions
    refreshLibrary: () => loadLibrary({ forceRefresh: true }),
    loadLibrary,
    recordPlay,
    toggleFavorite,
    
    // Filtering
    filterBySection,
    filterByMood,
    searchTracks,
    
    // Constants
    SECTIONS,
  };
};

export default useMusicLibrary;
