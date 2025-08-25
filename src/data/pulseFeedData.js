// Mock data for Pulse Feed - Combined activity feed
export const mockPulseFeedItems = [
  {
    id: 'pulse_1',
    type: 'level_up',
    title: 'Level Up!',
    message: 'SkyWalker reached Level 15!',
    timestamp: new Date(Date.now() - 5 * 60 * 1000).toISOString(), // 5 minutes ago
    data: {
      userName: 'SkyWalker',
      userAvatar: '🚀',
      oldLevel: 14,
      newLevel: 15,
      xpGained: 250,
      achievement: 'Cosmic Explorer'
    }
  },
  {
    id: 'pulse_2',
    type: 'gift_activity',
    title: 'Gift Sent',
    message: 'NeonDreamer sent Galaxy Rose to StarGazer',
    timestamp: new Date(Date.now() - 12 * 60 * 1000).toISOString(), // 12 minutes ago
    data: {
      senderName: 'NeonDreamer',
      senderAvatar: '🌈',
      recipientName: 'StarGazer',
      recipientAvatar: '⭐',
      giftName: 'Galaxy Rose',
      giftEmoji: '🌹',
      gemValue: 50
    }
  },
  {
    id: 'pulse_3',
    type: 'chat_highlight',
    title: 'Chat Highlight',
    message: '"Just discovered this amazing new track! 🎵"',
    timestamp: new Date(Date.now() - 18 * 60 * 1000).toISOString(), // 18 minutes ago
    data: {
      roomName: 'Music Lovers',
      senderName: 'BeatMaster',
      senderAvatar: '🎧',
      messageText: 'Just discovered this amazing new track! 🎵',
      roomType: 'group'
    }
  },
  {
    id: 'pulse_4',
    type: 'pod_activity',
    title: 'Pod Activity',
    message: 'CosmicVibes joined "Chill Lounge"',
    timestamp: new Date(Date.now() - 25 * 60 * 1000).toISOString(), // 25 minutes ago
    data: {
      userName: 'CosmicVibes',
      userAvatar: '🌌',
      podName: 'Chill Lounge',
      podCategory: 'Music',
      action: 'joined',
      participantCount: 8
    }
  },
  {
    id: 'pulse_5',
    type: 'gift_activity',
    title: 'Gift Sent',
    message: 'MysticWave sent Shooting Star to LunarEcho',
    timestamp: new Date(Date.now() - 32 * 60 * 1000).toISOString(), // 32 minutes ago
    data: {
      senderName: 'MysticWave',
      senderAvatar: '🌊',
      recipientName: 'LunarEcho',
      recipientAvatar: '🌙',
      giftName: 'Shooting Star',
      giftEmoji: '⭐',
      gemValue: 25
    }
  },
  {
    id: 'pulse_6',
    type: 'level_up',
    title: 'Level Up!',
    message: 'QuantumDancer reached Level 8!',
    timestamp: new Date(Date.now() - 45 * 60 * 1000).toISOString(), // 45 minutes ago
    data: {
      userName: 'QuantumDancer',
      userAvatar: '💃',
      oldLevel: 7,
      newLevel: 8,
      xpGained: 180,
      achievement: 'Rhythm Master'
    }
  },
  {
    id: 'pulse_7',
    type: 'chat_highlight',
    title: 'Chat Highlight',
    message: '"Anyone up for a late night gaming session? 🎮"',
    timestamp: new Date(Date.now() - 52 * 60 * 1000).toISOString(), // 52 minutes ago
    data: {
      roomName: 'Gaming Hub',
      senderName: 'PixelWarrior',
      senderAvatar: '⚔️',
      messageText: 'Anyone up for a late night gaming session? 🎮',
      roomType: 'group'
    }
  },
  {
    id: 'pulse_8',
    type: 'pod_activity',
    title: 'Pod Activity',
    message: 'AuroraSeeker created "Midnight Thoughts"',
    timestamp: new Date(Date.now() - 58 * 60 * 1000).toISOString(), // 58 minutes ago
    data: {
      userName: 'AuroraSeeker',
      userAvatar: '🌅',
      podName: 'Midnight Thoughts',
      podCategory: 'Philosophy',
      action: 'created',
      participantCount: 1
    }
  },
  {
    id: 'pulse_9',
    type: 'gift_activity',
    title: 'Gift Sent',
    message: 'VoidWalker sent Cosmic Heart to NebulaDream',
    timestamp: new Date(Date.now() - 65 * 60 * 1000).toISOString(), // 1 hour 5 minutes ago
    data: {
      senderName: 'VoidWalker',
      senderAvatar: '🕳️',
      recipientName: 'NebulaDream',
      recipientAvatar: '☁️',
      giftName: 'Cosmic Heart',
      giftEmoji: '💜',
      gemValue: 100
    }
  },
  {
    id: 'pulse_10',
    type: 'level_up',
    title: 'Level Up!',
    message: 'EtherealSoul reached Level 22!',
    timestamp: new Date(Date.now() - 72 * 60 * 1000).toISOString(), // 1 hour 12 minutes ago
    data: {
      userName: 'EtherealSoul',
      userAvatar: '👻',
      oldLevel: 21,
      newLevel: 22,
      xpGained: 320,
      achievement: 'Spirit Guide'
    }
  },
  {
    id: 'pulse_11',
    type: 'chat_highlight',
    title: 'Chat Highlight',
    message: '"The sunset tonight is absolutely breathtaking! 🌅"',
    timestamp: new Date(Date.now() - 85 * 60 * 1000).toISOString(), // 1 hour 25 minutes ago
    data: {
      roomName: 'Nature Lovers',
      senderName: 'SunsetChaser',
      senderAvatar: '🌇',
      messageText: 'The sunset tonight is absolutely breathtaking! 🌅',
      roomType: 'group'
    }
  },
  {
    id: 'pulse_12',
    type: 'pod_activity',
    title: 'Pod Activity',
    message: 'CrystalMind joined "Deep Conversations"',
    timestamp: new Date(Date.now() - 92 * 60 * 1000).toISOString(), // 1 hour 32 minutes ago
    data: {
      userName: 'CrystalMind',
      userAvatar: '💎',
      podName: 'Deep Conversations',
      podCategory: 'Philosophy',
      action: 'joined',
      participantCount: 12
    }
  }
];

// Helper functions
export const formatTimeAgo = (timestamp) => {
  const now = new Date();
  const time = new Date(timestamp);
  const diffInMinutes = Math.floor((now - time) / (1000 * 60));
  
  if (diffInMinutes < 1) return 'Just now';
  if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
  
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours}h ago`;
  
  const diffInDays = Math.floor(diffInHours / 24);
  return `${diffInDays}d ago`;
};

export const getActivityIcon = (type) => {
  switch (type) {
    case 'level_up':
      return '⬆️';
    case 'gift_activity':
      return '🎁';
    case 'chat_highlight':
      return '💬';
    case 'pod_activity':
      return '🎙️';
    default:
      return '📱';
  }
};

export const getActivityColor = (type) => {
  switch (type) {
    case 'level_up':
      return '#FFD700'; // Gold
    case 'gift_activity':
      return '#FF69B4'; // Hot Pink
    case 'chat_highlight':
      return '#00BFFF'; // Deep Sky Blue
    case 'pod_activity':
      return '#9370DB'; // Medium Purple
    default:
      return '#FFFFFF';
  }
};

export const getPulseFeedByType = (type) => {
  return mockPulseFeedItems.filter(item => item.type === type);
};

export const getRecentPulseFeed = (hours = 24) => {
  const cutoffTime = new Date(Date.now() - hours * 60 * 60 * 1000);
  return mockPulseFeedItems.filter(item => new Date(item.timestamp) > cutoffTime);
};
