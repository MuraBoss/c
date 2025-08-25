import axios from 'axios';
import { Platform } from 'react-native';

// API Configuration
const API_CONFIG = {
  PIXABAY: {
    BASE_URL: 'https://pixabay.com/api/audio/',
    API_KEY: 'YOUR_PIXABAY_KEY', // Replace with your API key
    DEFAULT_PARAMS: {
      key: 'YOUR_PIXABAY_KEY',
      per_page: 20,
      min_duration: 60, // Minimum 1 minute
      max_duration: 600, // Maximum 10 minutes
    },
  },
  JAMENDO: {
    BASE_URL: 'https://api.jamendo.com/v3.0/tracks/',
    CLIENT_ID: 'YOUR_JAMENDO_CLIENT_ID', // Register at https://devportal.jamendo.com/
    DEFAULT_PARAMS: {
      format: 'json',
      limit: 20,
      groupby: 'artist_id',
      include: 'musicinfo',
    },
  },
};

// Cache for storing API responses
const cache = new Map();
const CACHE_DURATION = 60 * 60 * 1000; // 1 hour cache

/**
 * Fetches tracks from Pixabay Audio API
 * @param {Object} options - Search options
 * @returns {Promise<Array>} Array of track objects
 */
export const fetchPixabayTracks = async (options = {}) => {
  try {
    const { query = '', limit = 20, mood = '' } = options;
    const cacheKey = `pixabay_${query}_${mood}_${limit}`;
    
    // Check cache first
    const cached = cache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      return cached.data;
    }

    const params = {
      ...API_CONFIG.PIXABAY.DEFAULT_PARAMS,
      q: `${query} ${mood}`.trim(),
      per_page: limit,
    };

    const response = await axios.get(API_CONFIG.PIXABAY.BASE_URL, { params });
    
    const tracks = response.data.hits.map(track => ({
      id: `pixabay_${track.id}`,
      title: track.tags.split(', ')[0] || 'Untitled',
      artist: track.user || 'Unknown Artist',
      url: track.audio,
      artwork: track.image || null,
      duration: track.duration,
      genre: track.genre || 'Unknown',
      mood: mood || 'Neutral',
      source: 'Pixabay',
      explicit: false,
      bpm: null,
    }));

    // Cache the results
    cache.set(cacheKey, {
      data: tracks,
      timestamp: Date.now(),
    });

    return tracks;
  } catch (error) {
    console.error('Error fetching Pixabay tracks:', error);
    throw new Error('Failed to fetch music. Please try again later.');
  }
};

/**
 * Fetches tracks from Jamendo API
 * @param {Object} options - Search options
 * @returns {Promise<Array>} Array of track objects
 */
export const fetchJamendoTracks = async (options = {}) => {
  try {
    const { query = '', limit = 20, mood = '' } = options;
    const cacheKey = `jamendo_${query}_${mood}_${limit}`;
    
    // Check cache first
    const cached = cache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      return cached.data;
    }

    const params = {
      ...API_CONFIG.JAMENDO.DEFAULT_PARAMS,
      client_id: API_CONFIG.JAMENDO.CLIENT_ID,
      search: `${query} ${mood}`.trim(),
      limit,
      tags: 'rock pop electronic', // Example tags, adjust as needed
    };

    const response = await axios.get(API_CONFIG.JAMENDO.BASE_URL, { params });
    
    const tracks = response.data.results.map(track => ({
      id: `jamendo_${track.id}`,
      title: track.name || 'Untitled',
      artist: track.artist_name || 'Unknown Artist',
      url: track.audio,
      artwork: track.album_image || track.artist_image || null,
      duration: track.duration,
      genre: track.musicinfo?.genre_display || 'Unknown',
      mood: mood || 'Neutral',
      source: 'Jamendo',
      explicit: track.language === 'x', // Jamendo marks explicit content with language='x'
      bpm: track.bpm || null,
    }));

    // Cache the results
    cache.set(cacheKey, {
      data: tracks,
      timestamp: Date.now(),
    });

    return tracks;
  } catch (error) {
    console.error('Error fetching Jamendo tracks:', error);
    throw new Error('Failed to fetch music. Please try again later.');
  }
};

/**
 * Fetches tracks from all available sources
 * @param {Object} options - Search options
 * @returns {Promise<Array>} Combined array of tracks from all sources
 */
export const fetchAllTracks = async (options = {}) => {
  try {
    const [pixabayTracks, jamendoTracks] = await Promise.all([
      fetchPixabayTracks(options).catch(() => []),
      fetchJamendoTracks(options).catch(() => []),
    ]);

    // Combine and shuffle tracks from different sources
    return shuffleArray([...pixabayTracks, ...jamendoTracks]);
  } catch (error) {
    console.error('Error fetching tracks:', error);
    throw error;
  }
};

/**
 * Fetches tracks by mood
 * @param {string} mood - Mood to search for
 * @param {number} limit - Number of tracks to return
 * @returns {Promise<Array>} Array of tracks matching the mood
 */
export const fetchTracksByMood = async (mood = '', limit = 20) => {
  try {
    const moodKeywords = {
      happy: 'happy upbeat joyful',
      energetic: 'energetic exciting intense',
      chill: 'chill relaxed mellow',
      focused: 'focused concentration study',
      relaxed: 'calm peaceful ambient',
      romantic: 'romantic love slow',
      adventurous: 'epic adventurous cinematic',
      nostalgic: 'nostalgic retro vintage',
      melancholic: 'sad melancholic emotional',
    };

    const searchQuery = moodKeywords[mood.toLowerCase()] || mood;
    return fetchAllTracks({
      query: searchQuery,
      limit,
      mood,
    });
  } catch (error) {
    console.error('Error fetching tracks by mood:', error);
    throw error;
  }
};

/**
 * Shuffles array in place (Fisher-Yates algorithm)
 * @param {Array} array - Array to shuffle
 * @returns {Array} Shuffled array
 */
const shuffleArray = (array) => {
  const newArray = [...array];
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
  }
  return newArray;
};

/**
 * Clears the API cache
 */
export const clearCache = () => {
  cache.clear();
};

// Export all functions
export default {
  fetchPixabayTracks,
  fetchJamendoTracks,
  fetchAllTracks,
  fetchTracksByMood,
  clearCache,
};
