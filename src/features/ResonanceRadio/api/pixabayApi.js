import axios from 'axios';

const PIXABAY_API_KEY = '51942763-70f7aa09dce2d47217ee5af96';

export const fetchPixabayTracks = async (query = '', limit = 20) => {
  try {
    const response = await axios.get(
      `https://pixabay.com/api/audio/?key=${PIXABAY_API_KEY}&q=${encodeURIComponent(query)}&per_page=${limit}`
    );

    return response.data.hits.map(track => ({
      id: track.id.toString(),
      title: track.tags || 'Untitled Track',
      artist: track.user || 'Unknown Artist',
      url: track.audio,
      artwork: track.image || null,
      duration: track.duration || 0,
      genre: track.genre || 'Unknown',
      mood: track.mood || 'Neutral',
      source: 'Pixabay',
      isFavorite: false,
      explicit: false,
    }));
  } catch (error) {
    console.error('Error fetching Pixabay tracks:', error);
    return [];
  }
};

export const searchPixabayTracks = async (query, limit = 20) => {
  return fetchPixabayTracks(query, limit);
};

export const getPixabayTrackById = async (id) => {
  try {
    const response = await axios.get(
      `https://pixabay.com/api/audio/?key=${PIXABAY_API_KEY}&id=${id}`
    );
    
    if (response.data.hits.length > 0) {
      const track = response.data.hits[0];
      return {
        id: track.id.toString(),
        title: track.tags || 'Untitled Track',
        artist: track.user || 'Unknown Artist',
        url: track.audio,
        artwork: track.image || null,
        duration: track.duration || 0,
        genre: track.genre || 'Unknown',
        mood: track.mood || 'Neutral',
        source: 'Pixabay',
        isFavorite: false,
        explicit: false,
      };
    }
    return null;
  } catch (error) {
    console.error('Error fetching Pixabay track by ID:', error);
    return null;
  }
};
