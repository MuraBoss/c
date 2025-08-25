// Mock data for Vibe Pods (voice rooms)
export const mockParticipants = [
  { id: '1', name: 'Alex Chen', avatar: '🦸‍♂️', isMuted: false, isSpeaking: true },
  { id: '2', name: 'Maya Singh', avatar: '🌟', isMuted: true, isSpeaking: false },
  { id: '3', name: 'Jordan Kim', avatar: '🎨', isMuted: false, isSpeaking: false },
  { id: '4', name: 'Sam Taylor', avatar: '🚀', isMuted: false, isSpeaking: true },
  { id: '5', name: 'Riley Park', avatar: '🎭', isMuted: true, isSpeaking: false },
  { id: '6', name: 'Casey Wong', avatar: '🎪', isMuted: false, isSpeaking: false },
  { id: '7', name: 'Avery Lee', avatar: '🌈', isMuted: false, isSpeaking: true },
  { id: '8', name: 'Quinn Davis', avatar: '⚡', isMuted: true, isSpeaking: false },
  { id: '9', name: 'Sage Miller', avatar: '🔮', isMuted: false, isSpeaking: false },
  { id: '10', name: 'River Jones', avatar: '🌊', isMuted: false, isSpeaking: true }
];

export const mockVibePods = [
  {
    id: 'pod1',
    name: 'Chill Vibes Only',
    description: 'Late night conversations and good music',
    category: 'chill',
    participantCount: 8,
    maxParticipants: 12,
    isActive: true,
    participants: mockParticipants.slice(0, 8),
    mood: 'chill',
    colors: ['#4ECDC4', '#44A08D']
  },
  {
    id: 'pod2',
    name: 'Gaming Squad',
    description: 'Discussing latest games and strategies',
    category: 'gaming',
    participantCount: 5,
    maxParticipants: 10,
    isActive: true,
    participants: mockParticipants.slice(2, 7),
    mood: 'hype',
    colors: ['#FF6B35', '#F7931E']
  },
  {
    id: 'pod3',
    name: 'Study Together',
    description: 'Focus session with ambient sounds',
    category: 'focus',
    participantCount: 3,
    maxParticipants: 8,
    isActive: true,
    participants: mockParticipants.slice(0, 3),
    mood: 'focus',
    colors: ['#11998e', '#38ef7d']
  },
  {
    id: 'pod4',
    name: 'Music Discovery',
    description: 'Share and discover new tracks together',
    category: 'music',
    participantCount: 6,
    maxParticipants: 15,
    isActive: true,
    participants: mockParticipants.slice(4, 10),
    mood: 'party',
    colors: ['#f093fb', '#f5576c']
  },
  {
    id: 'pod5',
    name: 'Deep Thoughts',
    description: 'Philosophy and meaningful conversations',
    category: 'deep',
    participantCount: 4,
    maxParticipants: 8,
    isActive: true,
    participants: mockParticipants.slice(1, 5),
    mood: 'deep',
    colors: ['#667eea', '#764ba2']
  },
  {
    id: 'pod6',
    name: 'Creative Corner',
    description: 'Artists and creators sharing ideas',
    category: 'creative',
    participantCount: 7,
    maxParticipants: 12,
    isActive: false,
    participants: mockParticipants.slice(3, 10),
    mood: 'experimental',
    colors: ['#4776E6', '#8E54E9']
  }
];

export const podCategories = [
  { id: 'all', name: 'All Pods', icon: '🎙️', colors: ['#DA1F62', '#8A2BE2'] },
  { id: 'chill', name: 'Chill', icon: '🌙', colors: ['#4ECDC4', '#44A08D'] },
  { id: 'gaming', name: 'Gaming', icon: '🎮', colors: ['#FF6B35', '#F7931E'] },
  { id: 'focus', name: 'Focus', icon: '🎯', colors: ['#11998e', '#38ef7d'] },
  { id: 'music', name: 'Music', icon: '🎵', colors: ['#f093fb', '#f5576c'] },
  { id: 'deep', name: 'Deep', icon: '🌊', colors: ['#667eea', '#764ba2'] },
  { id: 'creative', name: 'Creative', icon: '🎨', colors: ['#4776E6', '#8E54E9'] }
];

// Helper functions
export const getPodsByCategory = (category) => {
  if (category === 'all') return mockVibePods;
  return mockVibePods.filter(pod => pod.category === category);
};

export const getActivePods = () => {
  return mockVibePods.filter(pod => pod.isActive);
};

export const getPodById = (podId) => {
  return mockVibePods.find(pod => pod.id === podId);
};

export const getRandomParticipants = (count = 5) => {
  const shuffled = [...mockParticipants].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
};

export const generateMockSpeakingActivity = () => {
  return mockParticipants.map(participant => ({
    ...participant,
    isSpeaking: Math.random() > 0.7, // 30% chance of speaking
    isMuted: Math.random() > 0.8 // 20% chance of being muted
  }));
};
