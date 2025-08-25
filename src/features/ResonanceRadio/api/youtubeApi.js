import axios from 'axios';

const YOUTUBE_API_KEY = 'AIzaSyASlfMz1kzqzUi3Zi66kIG3QnAa3DDTVz8';

const formatDuration = (duration) => {
  const match = duration.match(/PT(\d+H)?(\d+M)?(\d+S)?/);
  if (!match) return 0;
  
  const hours = (match[1] ? parseInt(match[1]) : 0);
  const minutes = (match[2] ? parseInt(match[2]) : 0);
  const seconds = (match[3] ? parseInt(match[3]) : 0);
  
  return (hours * 3600) + (minutes * 60) + seconds;
};

export const fetchTrendingYouTubeTracks = async (regionCode = 'US', maxResults = 20) => {
  try {
    const response = await axios.get(
      `https://www.googleapis.com/youtube/v3/videos`,
      {
        params: {
          part: 'snippet,contentDetails,statistics',
          chart: 'mostPopular',
          videoCategoryId: '10', // Music category
          regionCode,
          maxResults,
          key: YOUTUBE_API_KEY,
        },
      }
    );

    return response.data.items.map(video => ({
      id: video.id,
      title: video.snippet.title,
      artist: video.snippet.channelTitle,
      url: `https://www.youtube.com/watch?v=${video.id}`,
      artwork: video.snippet.thumbnails?.medium?.url || video.snippet.thumbnails?.default?.url || null,
      duration: formatDuration(video.contentDetails?.duration) || 0,
      genre: 'Music Video',
      mood: 'Trending',
      source: 'YouTube',
      isFavorite: false,
      explicit: video.contentDetails?.contentRating?.ytRating === 'ytAgeRestricted',
    }));
  } catch (error) {
    console.error('Error fetching YouTube tracks:', error);
    return [];
  }
};

export const searchYouTubeTracks = async (query, maxResults = 20) => {
  try {
    // First search for videos
    const searchResponse = await axios.get(
      `https://www.googleapis.com/youtube/v3/search`,
      {
        params: {
          part: 'snippet',
          q: query,
          type: 'video',
          videoCategoryId: '10', // Music category
          maxResults,
          key: YOUTUBE_API_KEY,
        },
      }
    );

    // Get video details for each result
    const videoIds = searchResponse.data.items.map(item => item.id.videoId).join(',');
    const detailsResponse = await axios.get(
      `https://www.googleapis.com/youtube/v3/videos`,
      {
        params: {
          part: 'snippet,contentDetails,statistics',
          id: videoIds,
          key: YOUTUBE_API_KEY,
        },
      }
    );

    return detailsResponse.data.items.map(video => ({
      id: video.id,
      title: video.snippet.title,
      artist: video.snippet.channelTitle,
      url: `https://www.youtube.com/watch?v=${video.id}`,
      artwork: video.snippet.thumbnails?.medium?.url || video.snippet.thumbnails?.default?.url || null,
      duration: formatDuration(video.contentDetails?.duration) || 0,
      genre: 'Music Video',
      mood: 'Search Result',
      source: 'YouTube',
      isFavorite: false,
      explicit: video.contentDetails?.contentRating?.ytRating === 'ytAgeRestricted',
    }));
  } catch (error) {
    console.error('Error searching YouTube:', error);
    return [];
  }
};

export const getYouTubeTrackById = async (videoId) => {
  try {
    const response = await axios.get(
      `https://www.googleapis.com/youtube/v3/videos`,
      {
        params: {
          part: 'snippet,contentDetails,statistics',
          id: videoId,
          key: YOUTUBE_API_KEY,
        },
      }
    );

    if (response.data.items.length === 0) return null;
    
    const video = response.data.items[0];
    return {
      id: video.id,
      title: video.snippet.title,
      artist: video.snippet.channelTitle,
      url: `https://www.youtube.com/watch?v=${video.id}`,
      artwork: video.snippet.thumbnails?.medium?.url || video.snippet.thumbnails?.default?.url || null,
      duration: formatDuration(video.contentDetails?.duration) || 0,
      genre: 'Music Video',
      mood: 'YouTube',
      source: 'YouTube',
      isFavorite: false,
      explicit: video.contentDetails?.contentRating?.ytRating === 'ytAgeRestricted',
    };
  } catch (error) {
    console.error('Error fetching YouTube video by ID:', error);
    return null;
  }
};
