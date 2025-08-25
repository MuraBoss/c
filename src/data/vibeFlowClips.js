// Mock data for Vibe Flow short-form clips
export const mockClips = [
  {
    id: '1',
    type: 'audio',
    title: 'Chill Beats Session',
    description: 'Late night vibes with some smooth jazz fusion 🎷✨',
    creator: {
      id: 'user1',
      username: 'BeatMaster',
      avatar: '🎧',
      isVerified: true,
      level: 15
    },
    audioUrl: 'https://www.soundjay.com/misc/sounds/bell-ringing-05.wav', // Mock audio
    duration: 45000, // 45 seconds in milliseconds
    thumbnail: 'https://via.placeholder.com/400x600/1a1a2e/DA1F62?text=🎵',
    likes: 1247,
    comments: 89,
    shares: 23,
    gifts: 156,
    hashtags: ['#chillbeats', '#jazz', '#latenight'],
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
  },
  {
    id: '2',
    type: 'video',
    title: 'Neon City Vibes',
    description: 'Walking through the cyberpunk streets at midnight 🌃💜',
    creator: {
      id: 'user2',
      username: 'NeonWalker',
      avatar: '🌆',
      isVerified: false,
      level: 8
    },
    videoUrl: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4', // Mock video
    duration: 30000, // 30 seconds
    thumbnail: 'https://via.placeholder.com/400x600/16213e/8A2BE2?text=🌃',
    likes: 892,
    comments: 45,
    shares: 12,
    gifts: 78,
    hashtags: ['#cyberpunk', '#neon', '#midnight'],
    createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000), // 4 hours ago
  },
  {
    id: '3',
    type: 'audio',
    title: 'Vocal Harmony',
    description: 'Experimenting with layered vocals and reverb effects 🎤🌊',
    creator: {
      id: 'user3',
      username: 'VocalVibes',
      avatar: '🎤',
      isVerified: true,
      level: 22
    },
    audioUrl: 'https://www.soundjay.com/misc/sounds/bell-ringing-05.wav',
    duration: 60000, // 60 seconds
    thumbnail: 'https://via.placeholder.com/400x600/0f3460/4ECDC4?text=🎤',
    likes: 2156,
    comments: 234,
    shares: 67,
    gifts: 289,
    hashtags: ['#vocals', '#harmony', '#experimental'],
    createdAt: new Date(Date.now() - 6 * 60 * 60 * 1000), // 6 hours ago
  },
  {
    id: '4',
    type: 'video',
    title: 'Light Show Magic',
    description: 'Creating mesmerizing patterns with LED strips ✨🌈',
    creator: {
      id: 'user4',
      username: 'LightArtist',
      avatar: '💡',
      isVerified: false,
      level: 12
    },
    videoUrl: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4',
    duration: 25000, // 25 seconds
    thumbnail: 'https://via.placeholder.com/400x600/1a1a2e/FF6B6B?text=✨',
    likes: 1534,
    comments: 123,
    shares: 45,
    gifts: 201,
    hashtags: ['#lightshow', '#led', '#art'],
    createdAt: new Date(Date.now() - 8 * 60 * 60 * 1000), // 8 hours ago
  },
  {
    id: '5',
    type: 'audio',
    title: 'Synthwave Dreams',
    description: 'Retro-futuristic soundscape for your daily commute 🚗🌅',
    creator: {
      id: 'user5',
      username: 'SynthDreamer',
      avatar: '🌅',
      isVerified: true,
      level: 18
    },
    audioUrl: 'https://www.soundjay.com/misc/sounds/bell-ringing-05.wav',
    duration: 55000, // 55 seconds
    thumbnail: 'https://via.placeholder.com/400x600/16213e/DA1F62?text=🌅',
    likes: 987,
    comments: 67,
    shares: 34,
    gifts: 145,
    hashtags: ['#synthwave', '#retro', '#commute'],
    createdAt: new Date(Date.now() - 12 * 60 * 60 * 1000), // 12 hours ago
  },
  {
    id: '6',
    type: 'video',
    title: 'Dance Energy',
    description: 'Quick choreography to get your energy up! 💃⚡',
    creator: {
      id: 'user6',
      username: 'DanceEnergy',
      avatar: '💃',
      isVerified: false,
      level: 14
    },
    videoUrl: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4',
    duration: 35000, // 35 seconds
    thumbnail: 'https://via.placeholder.com/400x600/0f3460/96CEB4?text=💃',
    likes: 2341,
    comments: 178,
    shares: 89,
    gifts: 334,
    hashtags: ['#dance', '#energy', '#choreography'],
    createdAt: new Date(Date.now() - 16 * 60 * 60 * 1000), // 16 hours ago
  },
  {
    id: '7',
    type: 'audio',
    title: 'Ambient Forest',
    description: 'Nature sounds mixed with soft piano melodies 🌲🎹',
    creator: {
      id: 'user7',
      username: 'NatureSounds',
      avatar: '🌲',
      isVerified: true,
      level: 20
    },
    audioUrl: 'https://www.soundjay.com/misc/sounds/bell-ringing-05.wav',
    duration: 70000, // 70 seconds
    thumbnail: 'https://via.placeholder.com/400x600/1a1a2e/45B7D1?text=🌲',
    likes: 1678,
    comments: 92,
    shares: 56,
    gifts: 223,
    hashtags: ['#ambient', '#nature', '#relaxing'],
    createdAt: new Date(Date.now() - 20 * 60 * 60 * 1000), // 20 hours ago
  },
  {
    id: '8',
    type: 'video',
    title: 'Digital Art Process',
    description: 'Speed painting a cyberpunk portrait 🎨🤖',
    creator: {
      id: 'user8',
      username: 'DigitalArtist',
      avatar: '🎨',
      isVerified: false,
      level: 16
    },
    videoUrl: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4',
    duration: 40000, // 40 seconds
    thumbnail: 'https://via.placeholder.com/400x600/16213e/FF6B6B?text=🎨',
    likes: 1123,
    comments: 134,
    shares: 67,
    gifts: 189,
    hashtags: ['#digitalart', '#speedpaint', '#cyberpunk'],
    createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000), // 1 day ago
  }
];

// Helper functions
export const getClipById = (id) => {
  return mockClips.find(clip => clip.id === id);
};

export const getClipsByType = (type) => {
  return mockClips.filter(clip => clip.type === type);
};

export const getClipsByCreator = (creatorId) => {
  return mockClips.filter(clip => clip.creator.id === creatorId);
};

export const formatDuration = (milliseconds) => {
  const seconds = Math.floor(milliseconds / 1000);
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  
  if (minutes > 0) {
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  }
  return `0:${remainingSeconds.toString().padStart(2, '0')}`;
};

export const formatNumber = (num) => {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + 'M';
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'K';
  }
  return num.toString();
};

export const getRandomClips = (count = 5) => {
  const shuffled = [...mockClips].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
};
