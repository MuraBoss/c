import { LAST_FM_CONFIG, SPOTIFY_CONFIG } from '../config/musicApi';
import { get, post } from '../utils/api';
import { db } from '../config/firebase';
import { doc, getDoc, setDoc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';

// Cache for storing music recommendations
const musicCache = new Map();
const CACHE_TTL = 30 * 60 * 1000; // 30 minutes

/**
 * Get music recommendations based on mood
 * @param {string} mood - The mood to get recommendations for
 * @param {number} limit - Number of tracks to return
 * @returns {Promise<Array>} - Array of track recommendations
 */
const getRecommendationsByMood = async (mood = 'happy', limit = 10) => {
  const cacheKey = `recommendations_${mood}_${limit}`;
  const cached = musicCache.get(cacheKey);
  
  // Return cached results if available and not expired
  if (cached && (Date.now() - cached.timestamp < CACHE_TTL)) {
    return cached.data;
  }

  try {
    const tags = LAST_FM_CONFIG.MOOD_TAGS[mood.toLowerCase()] || LAST_FM_CONFIG.MOOD_TAGS.happy;
    const randomTag = tags[Math.floor(Math.random() * tags.length)];
    
    const params = {
      ...LAST_FM_CONFIG.DEFAULT_PARAMS,
      method: 'tag.gettoptracks',
      tag: randomTag,
      limit
    };

    const response = await get(LAST_FM_CONFIG.BASE_URL, params);
    const tracks = response?.tracks?.track || [];
    
    // Cache the results
    musicCache.set(cacheKey, {
      data: tracks,
      timestamp: Date.now()
    });

    return tracks;
  } catch (error) {
    console.error('Error getting music recommendations:', error);
    return [];
  }
};

/**
 * Get user's listening history
 * @param {string} userId - The user's ID
 * @returns {Promise<Array>} - Array of recently played tracks
 */
const getListeningHistory = async (userId) => {
  try {
    const userRef = doc(db, 'users', userId);
    const docSnap = await getDoc(userRef);
    
    if (docSnap.exists()) {
      return docSnap.data().listeningHistory || [];
    }
    return [];
  } catch (error) {
    console.error('Error getting listening history:', error);
    return [];
  }
};

/**
 * Add track to user's listening history
 * @param {string} userId - The user's ID
 * @param {Object} track - The track to add to history
 * @returns {Promise<void>}
 */
const addToListeningHistory = async (userId, track) => {
  try {
    const userRef = doc(db, 'users', userId);
    const now = new Date().toISOString();
    
    await updateDoc(userRef, {
      listeningHistory: arrayUnion({
        ...track,
        playedAt: now
      }),
      lastListenedAt: now
    }, { merge: true });
    
    // Keep only the 100 most recent tracks
    const history = await getListeningHistory(userId);
    if (history.length > 100) {
      const recentHistory = history
        .sort((a, b) => new Date(b.playedAt) - new Date(a.playedAt))
        .slice(0, 100);
      
      await updateDoc(userRef, {
        listeningHistory: recentHistory
      });
    }
  } catch (error) {
    console.error('Error adding to listening history:', error);
  }
};

/**
 * Get personalized recommendations based on listening history
 * @param {string} userId - The user's ID
 * @returns {Promise<Array>} - Array of personalized track recommendations
 */
const getPersonalizedRecommendations = async (userId) => {
  try {
    const history = await getListeningHistory(userId);
    const recentTracks = history
      .sort((a, b) => new Date(b.playedAt) - new Date(a.playedAt))
      .slice(0, 10);
    
    if (recentTracks.length === 0) {
      return getRecommendationsByMood('happy', 10);
    }
    
    // Get similar tracks based on most played artists
    const artistCounts = recentTracks.reduce((acc, track) => {
      const artist = track.artist?.name || 'Unknown';
      acc[artist] = (acc[artist] || 0) + 1;
      return acc;
    }, {});
    
    const topArtist = Object.entries(artistCounts)
      .sort((a, b) => b[1] - a[1])[0][0];
    
    // Get similar artists
    const similarArtists = await getSimilarArtists(topArtist);
    
    // Get top tracks from similar artists
    const recommendations = [];
    for (const artist of similarArtists.slice(0, 3)) {
      const tracks = await getTopTracksByArtist(artist.name);
      recommendations.push(...tracks);
    }
    
    return recommendations.slice(0, 10);
  } catch (error) {
    console.error('Error getting personalized recommendations:', error);
    return getRecommendationsByMood('happy', 10);
  }
};

/**
 * Get similar artists
 * @param {string} artist - The artist name
 * @returns {Promise<Array>} - Array of similar artists
 */
const getSimilarArtists = async (artist) => {
  try {
    const params = {
      ...LAST_FM_CONFIG.DEFAULT_PARAMS,
      method: 'artist.getsimilar',
      artist,
      limit: 5
    };
    
    const response = await get(LAST_FM_CONFIG.BASE_URL, params);
    return response?.similarartists?.artist || [];
  } catch (error) {
    console.error('Error getting similar artists:', error);
    return [];
  }
};

/**
 * Get top tracks by artist
 * @param {string} artist - The artist name
 * @returns {Promise<Array>} - Array of top tracks
 */
const getTopTracksByArtist = async (artist) => {
  try {
    const params = {
      ...LAST_FM_CONFIG.DEFAULT_PARAMS,
      method: 'artist.gettoptracks',
      artist,
      limit: 5
    };
    
    const response = await get(LAST_FM_CONFIG.BASE_URL, params);
    return response?.toptracks?.track || [];
  } catch (error) {
    console.error('Error getting top tracks by artist:', error);
    return [];
  }
};

export {
  getRecommendationsByMood,
  getListeningHistory,
  addToListeningHistory,
  getPersonalizedRecommendations,
  getSimilarArtists,
  getTopTracksByArtist
};
