import { useState, useEffect, useCallback } from 'react';
import { fetchPixabayTracks, searchPixabayTracks } from '../api/pixabayApi';
import { fetchTrendingYouTubeTracks, searchYouTubeTracks } from '../api/youtubeApi';

export const SECTIONS = {
  TRENDING: 'trending',
  RECENT: 'recent',
  RECOMMENDED: 'recommended'
};

const useMusicLibrary = () => {
  const [tracks, setTracks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [favorites, setFavorites] = useState({});
  const [history, setHistory] = useState([]);
  const [folders, setFolders] = useState({});
  const [selectedMood, setSelectedMood] = useState(null);

  // Create a new folder
  const createFolder = useCallback(({ name, type = 'playlist', description = '' }) => {
    const newFolder = { 
      id: `folder_${Date.now()}`,
      name, 
      type, 
      description,
      trackIds: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isPrivate: false
    };
    
    setFolders(prev => ({
      ...prev,
      [newFolder.id]: newFolder
    }));
    
    return newFolder;
  }, []);

  // Add track to folder
  const addTrackToFolder = useCallback((folderId, trackId) => {
    setFolders(prev => {
      const folder = prev[folderId];
      if (!folder) return prev;
      
      return {
        ...prev,
        [folderId]: {
          ...folder,
          trackIds: [...new Set([...folder.trackIds, trackId])],
          updatedAt: new Date().toISOString()
        }
      };
    });
  }, []);

  // Remove track from folder
  const removeTrackFromFolder = useCallback((folderId, trackId) => {
    setFolders(prev => {
      const folder = prev[folderId];
      if (!folder) return prev;
      
      return {
        ...prev,
        [folderId]: {
          ...folder,
          trackIds: folder.trackIds.filter(id => id !== trackId),
          updatedAt: new Date().toISOString()
        }
      };
    });
  }, []);
  
  // Get tracks in a specific folder
  const getFolderTracks = useCallback((folderId) => {
    const folder = folders[folderId];
    if (!folder) return [];
    
    return folder.trackIds
      .map(trackId => tracks.find(t => t.id === trackId))
      .filter(Boolean);
  }, [folders, tracks]);
  
  // Update folder details
  const updateFolder = useCallback((folderId, updates) => {
    setFolders(prev => {
      const folder = prev[folderId];
      if (!folder) return prev;
      
      return {
        ...prev,
        [folderId]: {
          ...folder,
          ...updates,
          updatedAt: new Date().toISOString()
        }
      };
    });
  }, []);
  
  // Delete a folder
  const deleteFolder = useCallback((folderId) => {
    setFolders(prev => {
      const newFolders = { ...prev };
      delete newFolders[folderId];
      return newFolders;
    });
  }, []);

  // Load initial data
  const loadLibrary = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      const [pixabayTracks, youtubeTracks] = await Promise.all([
        fetchPixabayTracks('music', 10),
        fetchTrendingYouTubeTracks('US', 10)
      ]);
      
      // Combine and process tracks
      const allTracks = [
        ...pixabayTracks,
        ...youtubeTracks
      ].map(track => ({
        ...track,
        isFavorite: favorites[track.id] || false,
        lastPlayed: history.find(h => h.id === track.id)?.timestamp || null,
        playCount: history.filter(h => h.id === track.id).length
      }));
      
      setTracks(allTracks);
    } catch (err) {
      console.error('Failed to load music library:', err);
      setError('Failed to load music library. Please try again later.');
    } finally {
      setLoading(false);
    }
  }, [favorites, history]);

  // Initial load
  useEffect(() => {
    loadLibrary();
  }, [loadLibrary]);

  // Filter tracks by section
  const filterBySection = useCallback((section) => {
    switch (section) {
      case SECTIONS.TRENDING:
        return [...tracks]
          .sort((a, b) => (b.playCount || 0) - (a.playCount || 0))
          .slice(0, 20);
      case SECTIONS.RECENT:
        return [...tracks]
          .sort((a, b) => (b.lastPlayed || 0) - (a.lastPlayed || 0))
          .slice(0, 20);
      case SECTIONS.RECOMMENDED:
        return [...tracks]
          .sort(() => 0.5 - Math.random())
          .slice(0, 20);
      default:
        return tracks;
    }
  }, [tracks]);

  // Filter tracks by mood
  const filterByMood = useCallback((mood) => {
    return tracks.filter(track => 
      track.mood?.toLowerCase() === mood?.toLowerCase()
    );
  }, [tracks]);

  // Search tracks
  const searchTracks = useCallback(async (query) => {
    setLoading(true);
    try {
      const [pixabayResults, youtubeResults] = await Promise.all([
        searchPixabayTracks(query, 10),
        searchYouTubeTracks(query, 10)
      ]);
      
      const combinedResults = [
        ...pixabayResults,
        ...youtubeResults
      ].map(track => ({
        ...track,
        isFavorite: favorites[track.id] || false,
        lastPlayed: history.find(h => h.id === track.id)?.timestamp || null,
        playCount: history.filter(h => h.id === track.id).length
      }));
      
      return combinedResults;
    } catch (err) {
      console.error('Search failed:', err);
      setError('Search failed. Please try again.');
      return [];
    } finally {
      setLoading(false);
    }
  }, [favorites, history]);

  // Record when a track is played
  const recordPlay = useCallback((trackId) => {
    const now = Date.now();
    setHistory(prev => [
      { id: trackId, timestamp: now },
      ...prev.filter(h => h.id !== trackId).slice(0, 99) // Keep last 100 plays
    ]);
    
    // Update play count in tracks
    setTracks(prev => 
      prev.map(track => 
        track.id === trackId 
          ? { 
              ...track, 
              playCount: (track.playCount || 0) + 1,
              lastPlayed: now 
            } 
          : track
      )
    );
  }, []);

  // Toggle favorite status
  const toggleFavorite = useCallback((trackId) => {
    setFavorites(prev => ({
      ...prev,
      [trackId]: !prev[trackId]
    }));
    
    // Update favorite status in tracks
    setTracks(prev => 
      prev.map(track => 
        track.id === trackId 
          ? { ...track, isFavorite: !track.isFavorite } 
          : track
      )
    );
  }, []);

  // Create a new folder
  const createFolder = useCallback((folderName) => {
    const newFolder = {
      id: `folder_${Date.now()}`,
      name: folderName,
      createdAt: new Date().toISOString(),
      trackIds: []
    };
    
    setFolders(prev => ({
      ...prev,
      [newFolder.id]: newFolder
    }));
    
    return newFolder;
  }, []);

  // Add track to folder
  const addToFolder = useCallback((folderId, trackId) => {
    setFolders(prev => {
      const folder = prev[folderId];
      if (!folder) return prev;
      
      return {
        ...prev,
        [folderId]: {
          ...folder,
          trackIds: [...new Set([...folder.trackIds, trackId])]
        }
      };
    });
  }, []);

  // Remove track from folder
  const removeFromFolder = useCallback((folderId, trackId) => {
    setFolders(prev => {
      const folder = prev[folderId];
      if (!folder) return prev;
      
      return {
        ...prev,
        [folderId]: {
          ...folder,
          trackIds: folder.trackIds.filter(id => id !== trackId)
        }
      };
    });
  }, []);

  // Get tracks from a folder
  const getFolderTracks = useCallback((folderId) => {
    const folder = folders[folderId];
    if (!folder) return [];
    
    return tracks.filter(track => folder.trackIds.includes(track.id));
  }, [folders, tracks]);

  // Delete a folder
  const deleteFolder = useCallback((folderId) => {
    setFolders(prev => {
      const newFolders = { ...prev };
      delete newFolders[folderId];
      return newFolders;
    });
  }, []);

  // Refresh the library
  const refreshLibrary = useCallback(async (mood = null) => {
    setSelectedMood(mood);
    await loadLibrary();
  }, [loadLibrary]);

  return {
    // Track management
    tracks,
    loading,
    error,
    favorites,
    history,
    folders: Object.values(folders),
    selectedMood,
    
    // Folder management
    createFolder,
    addTrackToFolder,
    removeTrackFromFolder,
    getFolderTracks,
    updateFolder,
    deleteFolder,
    
    // Filtering and searching
    setSelectedMood,
    filterBySection,
    filterByMood,
    searchTracks,
    
    // Playback and favorites
    recordPlay,
    toggleFavorite,
    
    // Library management
    refreshLibrary: loadLibrary,
    
    // Constants
    SECTIONS
  };
};

export default useMusicLibrary;
