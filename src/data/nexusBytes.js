// Mock data for Nexus Bytes entertainment news feed
export const mockUsers = [
  { id: '1', username: 'TechGuru_Alex', avatar: '🤖', verified: true },
  { id: '2', username: 'MovieBuff_Maya', avatar: '🎬', verified: false },
  { id: '3', username: 'MusicLover_Jordan', avatar: '🎵', verified: true },
  { id: '4', username: 'GameMaster_Sam', avatar: '🎮', verified: false },
  { id: '5', username: 'PopCulture_Riley', avatar: '⭐', verified: true },
  { id: '6', username: 'StreamQueen_Casey', avatar: '📺', verified: false },
  { id: '7', username: 'BookWorm_Avery', avatar: '📚', verified: false },
  { id: '8', username: 'ArtCritic_Quinn', avatar: '🎨', verified: true },
  { id: '9', username: 'TrendSpotter_Sage', avatar: '🔮', verified: false },
  { id: '10', username: 'ViralHunter_River', avatar: '🌊', verified: true }
];

export const mockPosts = [
  {
    id: 'post1',
    userId: '1',
    type: 'text',
    content: 'Just watched the latest Marvel trailer and I\'m SHOOK! 🤯 The CGI looks incredible and that plot twist at the end... who else caught that Easter egg? #Marvel #MCU',
    timestamp: Date.now() - 3600000, // 1 hour ago
    likes: 247,
    comments: 89,
    shares: 34,
    hashtags: ['#Marvel', '#MCU', '#Trailer'],
    category: 'movies'
  },
  {
    id: 'post2',
    userId: '2',
    type: 'image',
    content: 'Behind the scenes from the new Netflix series! The attention to detail in these costumes is absolutely mind-blowing 🎭✨',
    imageUrl: 'https://picsum.photos/400/300?random=1',
    timestamp: Date.now() - 7200000, // 2 hours ago
    likes: 156,
    comments: 42,
    shares: 18,
    hashtags: ['#Netflix', '#BehindTheScenes', '#Costumes'],
    category: 'tv'
  },
  {
    id: 'post3',
    userId: '3',
    type: 'text',
    content: 'New album drop from Billie Eilish hits different! 🎶 Track 3 is already on repeat. The production quality is next level. Anyone else getting major nostalgic vibes?',
    timestamp: Date.now() - 10800000, // 3 hours ago
    likes: 892,
    comments: 203,
    shares: 156,
    hashtags: ['#BillieEilish', '#NewMusic', '#Album'],
    category: 'music'
  },
  {
    id: 'post4',
    userId: '4',
    type: 'image',
    content: 'Finally beat the final boss after 47 attempts! 🎮💪 This game is absolutely brutal but so rewarding. The graphics in this final sequence are insane!',
    imageUrl: 'https://picsum.photos/400/300?random=2',
    timestamp: Date.now() - 14400000, // 4 hours ago
    likes: 324,
    comments: 67,
    shares: 29,
    hashtags: ['#Gaming', '#FinalBoss', '#Achievement'],
    category: 'gaming'
  },
  {
    id: 'post5',
    userId: '5',
    type: 'text',
    content: 'Celebrity drama update: Did you see what happened at the red carpet last night? 👀 The fashion choices were... questionable. That dress though! 💅',
    timestamp: Date.now() - 18000000, // 5 hours ago
    likes: 445,
    comments: 178,
    shares: 92,
    hashtags: ['#RedCarpet', '#Fashion', '#CelebDrama'],
    category: 'celebrity'
  },
  {
    id: 'post6',
    userId: '6',
    type: 'image',
    content: 'Streaming setup tour! Finally got my dream setup complete 🖥️✨ RGB everything because why not? The cable management took forever but so worth it!',
    imageUrl: 'https://picsum.photos/400/300?random=3',
    timestamp: Date.now() - 21600000, // 6 hours ago
    likes: 267,
    comments: 89,
    shares: 45,
    hashtags: ['#StreamSetup', '#RGB', '#TechSetup'],
    category: 'tech'
  },
  {
    id: 'post7',
    userId: '7',
    type: 'text',
    content: 'Just finished reading the latest fantasy novel and I\'m emotionally destroyed 😭📚 The character development was incredible but that ending... why do authors do this to us?',
    timestamp: Date.now() - 25200000, // 7 hours ago
    likes: 189,
    comments: 56,
    shares: 23,
    hashtags: ['#BookReview', '#Fantasy', '#EmotionalDamage'],
    category: 'books'
  },
  {
    id: 'post8',
    userId: '8',
    type: 'image',
    content: 'Art exhibition opening night! 🎨 This piece speaks to my soul. The way the artist uses color to convey emotion is absolutely breathtaking.',
    imageUrl: 'https://picsum.photos/400/300?random=4',
    timestamp: Date.now() - 28800000, // 8 hours ago
    likes: 134,
    comments: 34,
    shares: 12,
    hashtags: ['#ArtExhibition', '#ContemporaryArt', '#Inspiration'],
    category: 'art'
  },
  {
    id: 'post9',
    userId: '9',
    type: 'text',
    content: 'Calling it now: this TikTok trend is going to be EVERYWHERE next week 📱 The creativity people have is insane. Already seeing 50+ variations!',
    timestamp: Date.now() - 32400000, // 9 hours ago
    likes: 678,
    comments: 145,
    shares: 234,
    hashtags: ['#TikTok', '#Viral', '#Trending'],
    category: 'social'
  },
  {
    id: 'post10',
    userId: '10',
    type: 'image',
    content: 'Concert was UNREAL! 🎤🔥 The energy in the crowd was electric. Best live performance I\'ve ever seen. My ears are still ringing but totally worth it!',
    imageUrl: 'https://picsum.photos/400/300?random=5',
    timestamp: Date.now() - 36000000, // 10 hours ago
    likes: 523,
    comments: 98,
    shares: 67,
    hashtags: ['#Concert', '#LiveMusic', '#Epic'],
    category: 'music'
  },
  {
    id: 'post11',
    userId: '1',
    type: 'text',
    content: 'Breaking: New iPhone features leaked! 📱 The camera upgrades look insane. That 10x zoom is going to change mobile photography forever. Thoughts?',
    timestamp: Date.now() - 39600000, // 11 hours ago
    likes: 892,
    comments: 267,
    shares: 145,
    hashtags: ['#iPhone', '#TechLeak', '#Photography'],
    category: 'tech'
  },
  {
    id: 'post12',
    userId: '3',
    type: 'image',
    content: 'Studio session vibes ✨🎵 Working on something special. Can\'t reveal too much yet but this beat is going to be fire! Stay tuned...',
    imageUrl: 'https://picsum.photos/400/300?random=6',
    timestamp: Date.now() - 43200000, // 12 hours ago
    likes: 445,
    comments: 123,
    shares: 78,
    hashtags: ['#StudioLife', '#NewMusic', '#ComingSoon'],
    category: 'music'
  }
];

export const categories = [
  { id: 'all', name: 'All', icon: '📰', color: '#DA1F62' },
  { id: 'movies', name: 'Movies', icon: '🎬', color: '#FF6B35' },
  { id: 'tv', name: 'TV', icon: '📺', color: '#4ECDC4' },
  { id: 'music', name: 'Music', icon: '🎵', color: '#f093fb' },
  { id: 'gaming', name: 'Gaming', icon: '🎮', color: '#11998e' },
  { id: 'celebrity', name: 'Celebrity', icon: '⭐', color: '#667eea' },
  { id: 'tech', name: 'Tech', icon: '📱', color: '#FF6B9D' },
  { id: 'books', name: 'Books', icon: '📚', color: '#38ef7d' },
  { id: 'art', name: 'Art', icon: '🎨', color: '#4776E6' },
  { id: 'social', name: 'Social', icon: '📱', color: '#f5576c' }
];

// Helper functions
export const getPostsByCategory = (category) => {
  if (category === 'all') return mockPosts;
  return mockPosts.filter(post => post.category === category);
};

export const getUserById = (userId) => {
  return mockUsers.find(user => user.id === userId);
};

export const getPostById = (postId) => {
  return mockPosts.find(post => post.id === postId);
};

export const formatTimestamp = (timestamp) => {
  const now = Date.now();
  const diff = now - timestamp;
  
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  
  if (minutes < 60) {
    return `${minutes}m ago`;
  } else if (hours < 24) {
    return `${hours}h ago`;
  } else {
    return `${days}d ago`;
  }
};

export const formatNumber = (num) => {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + 'M';
  } else if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'K';
  }
  return num.toString();
};
