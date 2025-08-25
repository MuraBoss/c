// Last.fm API Configuration
export const LAST_FM_CONFIG = {
  API_KEY: process.env.LAST_FM_API_KEY || 'YOUR_LAST_FM_API_KEY',
  BASE_URL: 'https://ws.audioscrobbler.com/2.0/',
  
  // Mood-based tags for music recommendations
  MOOD_TAGS: {
    happy: ['happy', 'upbeat', 'dance', 'pop'],
    sad: ['sad', 'melancholy', 'chill', 'acoustic'],
    energetic: ['energetic', 'workout', 'electronic', 'dance'],
    relaxed: ['chill', 'ambient', 'lounge', 'jazz'],
    focused: ['focus', 'study', 'instrumental', 'classical'],
    nostalgic: ['nostalgia', 'throwback', '90s', '80s'],
    romantic: ['romantic', 'love', 'r&b', 'soul'],
    angry: ['rock', 'metal', 'punk', 'hardcore'],
    calm: ['ambient', 'piano', 'acoustic', 'meditation']
  },
  
  // Default parameters for API requests
  DEFAULT_PARAMS: {
    format: 'json',
    api_key: process.env.LAST_FM_API_KEY || 'YOUR_LAST_FM_API_KEY',
    limit: 50
  }
};

// Spotify API Configuration (for playback)
export const SPOTIFY_CONFIG = {
  CLIENT_ID: process.env.SPOTIFY_CLIENT_ID || 'YOUR_SPOTIFY_CLIENT_ID',
  AUTH_URL: 'https://accounts.spotify.com/authorize',
  API_BASE_URL: 'https://api.spotify.com/v1',
  SCOPES: [
    'user-read-private',
    'user-read-email',
    'user-modify-playback-state',
    'user-read-playback-state',
    'streaming'
  ].join(' '),
  
  // Playback parameters
  PLAYBACK_OPTIONS: {
    volume: 0.8,
    crossfade: 5,
    repeat: 'context',
    shuffle: true
  }
};
