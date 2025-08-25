// Sample music tracks for Resonance Radio
export const MUSIC_TRACKS = [
  {
    id: 'track1',
    title: 'Neon Dreams',
    artist: 'ChiMMi Radio',
    album: 'Resonance Vol. 1',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
    duration: 180000, // 3 minutes in milliseconds
    mood: 'energetic',
    genre: 'Electronic',
    artwork: null,
  },
  {
    id: 'track2',
    title: 'Midnight Vibes',
    artist: 'Synthwave Collective',
    album: 'Cyber Nights',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
    duration: 210000, // 3.5 minutes
    mood: 'chill',
    genre: 'Synthwave',
    artwork: null,
  },
  {
    id: 'track3',
    title: 'Digital Pulse',
    artist: 'Future Bass',
    album: 'Resonance Vol. 2',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
    duration: 195000, // 3.25 minutes
    mood: 'upbeat',
    genre: 'Future Bass',
    artwork: null,
  },
  {
    id: 'track4',
    title: 'Cosmic Journey',
    artist: 'Ambient Space',
    album: 'Stellar Sounds',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3',
    duration: 240000, // 4 minutes
    mood: 'relaxed',
    genre: 'Ambient',
    artwork: null,
  },
  {
    id: 'track5',
    title: 'Electric Storm',
    artist: 'Bass Drop',
    album: 'Thunder Beats',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3',
    duration: 165000, // 2.75 minutes
    mood: 'intense',
    genre: 'Dubstep',
    artwork: null,
  },
];

export const MOOD_PLAYLISTS = {
  energetic: ['track1', 'track3', 'track5'],
  chill: ['track2', 'track4'],
  upbeat: ['track1', 'track3'],
  relaxed: ['track2', 'track4'],
  intense: ['track5', 'track1'],
};

export const getTrackById = (id) => {
  return MUSIC_TRACKS.find(track => track.id === id);
};

export const getTracksByMood = (mood) => {
  const trackIds = MOOD_PLAYLISTS[mood] || [];
  return trackIds.map(id => getTrackById(id)).filter(Boolean);
};

export const getRandomTrack = () => {
  const randomIndex = Math.floor(Math.random() * MUSIC_TRACKS.length);
  return MUSIC_TRACKS[randomIndex];
};
