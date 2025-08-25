// Chi-Chi Secrets data and configurations
export const secretDefinitions = {
  chatMaster: {
    id: 'chatMaster',
    name: 'Chat Master',
    description: 'Send 100 messages across all chats',
    icon: '💬',
    reward: {
      type: 'gems',
      amount: 100,
      title: 'Chatterbox Champion',
      animation: 'sparkle'
    },
    trigger: {
      type: 'behavior',
      condition: 'messagesCount >= 100'
    },
    rarity: 'common'
  },
  
  giftGiver: {
    id: 'giftGiver',
    name: 'Gift Giver',
    description: 'Send 50 gifts to other users',
    icon: '🎁',
    reward: {
      type: 'special_gift',
      item: 'Golden Heart',
      title: 'Generous Soul',
      animation: 'golden_sparkle'
    },
    trigger: {
      type: 'behavior',
      condition: 'giftsGiven >= 50'
    },
    rarity: 'rare'
  },
  
  socialButterfly: {
    id: 'socialButterfly',
    name: 'Social Butterfly',
    description: 'Join 20 different voice pods',
    icon: '🦋',
    reward: {
      type: 'avatar_unlock',
      item: 'Butterfly Wings',
      title: 'Pod Hopper',
      animation: 'flutter'
    },
    trigger: {
      type: 'behavior',
      condition: 'podJoins >= 20'
    },
    rarity: 'uncommon'
  },
  
  nightOwl: {
    id: 'nightOwl',
    name: 'Night Owl',
    description: 'Be active after midnight 5 times',
    icon: '🦉',
    reward: {
      type: 'theme_unlock',
      item: 'Midnight Theme',
      title: 'Nocturnal Navigator',
      animation: 'moon_glow'
    },
    trigger: {
      type: 'time_based',
      condition: 'active_after_midnight >= 5'
    },
    rarity: 'rare'
  },
  
  earlyBird: {
    id: 'earlyBird',
    name: 'Early Bird',
    description: 'Be active before 6 AM 5 times',
    icon: '🐦',
    reward: {
      type: 'theme_unlock',
      item: 'Sunrise Theme',
      title: 'Dawn Warrior',
      animation: 'sunrise_glow'
    },
    trigger: {
      type: 'time_based',
      condition: 'active_before_6am >= 5'
    },
    rarity: 'rare'
  },
  
  streakKeeper: {
    id: 'streakKeeper',
    name: 'Streak Keeper',
    description: 'Stay active for 7 consecutive days',
    icon: '🔥',
    reward: {
      type: 'multiplier',
      item: '2x XP Boost (24h)',
      title: 'Consistency King',
      animation: 'fire_burst'
    },
    trigger: {
      type: 'behavior',
      condition: 'consecutiveDays >= 7'
    },
    rarity: 'epic'
  },
  
  secretFinder: {
    id: 'secretFinder',
    name: 'Secret Finder',
    description: 'Discover 3 hidden Easter eggs',
    icon: '🔍',
    reward: {
      type: 'special_ability',
      item: 'Secret Radar',
      title: 'Mystery Hunter',
      animation: 'radar_pulse'
    },
    trigger: {
      type: 'easter_egg',
      condition: 'easter_eggs_found >= 3'
    },
    rarity: 'legendary'
  },
  
  gemCollector: {
    id: 'gemCollector',
    name: 'Gem Collector',
    description: 'Accumulate 1000 gems total',
    icon: '💎',
    reward: {
      type: 'gems',
      amount: 500,
      title: 'Treasure Hunter',
      animation: 'gem_shower'
    },
    trigger: {
      type: 'behavior',
      condition: 'totalGemsEarned >= 1000'
    },
    rarity: 'epic'
  }
};

// Easter egg locations and triggers
export const easterEggs = {
  konami_code: {
    id: 'konami_code',
    name: 'Konami Code',
    description: 'Enter the classic cheat code',
    sequence: ['up', 'up', 'down', 'down', 'left', 'right', 'left', 'right', 'b', 'a'],
    reward: {
      type: 'gems',
      amount: 200,
      title: 'Code Master'
    },
    location: 'any_screen'
  },
  
  triple_tap_logo: {
    id: 'triple_tap_logo',
    name: 'Logo Secret',
    description: 'Triple tap the ChiMMi logo',
    trigger: 'triple_tap',
    target: 'logo',
    reward: {
      type: 'animation',
      item: 'Logo Dance',
      title: 'Brand Loyalist'
    },
    location: 'header'
  },
  
  midnight_message: {
    id: 'midnight_message',
    name: 'Midnight Whisper',
    description: 'Send a message at exactly midnight',
    trigger: 'time_exact',
    condition: 'hour === 0 && minute === 0',
    reward: {
      type: 'special_message',
      item: 'Midnight Glow Effect',
      title: 'Time Keeper'
    },
    location: 'chat'
  },
  
  shake_device: {
    id: 'shake_device',
    name: 'Shake It Off',
    description: 'Shake your device vigorously',
    trigger: 'device_shake',
    intensity: 'high',
    reward: {
      type: 'animation',
      item: 'Screen Shake Effect',
      title: 'Shake Master'
    },
    location: 'any_screen'
  }
};

// Animation configurations for secret unlocks
export const secretAnimations = {
  sparkle: {
    name: 'sparkle',
    duration: 2000,
    particles: 20,
    colors: ['#FFD700', '#FFA500', '#FF6347'],
    pattern: 'burst'
  },
  
  golden_sparkle: {
    name: 'golden_sparkle',
    duration: 3000,
    particles: 30,
    colors: ['#FFD700', '#FFC107', '#FFEB3B'],
    pattern: 'spiral'
  },
  
  flutter: {
    name: 'flutter',
    duration: 2500,
    particles: 15,
    colors: ['#E91E63', '#9C27B0', '#673AB7'],
    pattern: 'flutter'
  },
  
  moon_glow: {
    name: 'moon_glow',
    duration: 4000,
    particles: 25,
    colors: ['#9E9E9E', '#607D8B', '#455A64'],
    pattern: 'glow'
  },
  
  sunrise_glow: {
    name: 'sunrise_glow',
    duration: 4000,
    particles: 25,
    colors: ['#FF9800', '#FF5722', '#F44336'],
    pattern: 'glow'
  },
  
  fire_burst: {
    name: 'fire_burst',
    duration: 3500,
    particles: 40,
    colors: ['#FF5722', '#FF9800', '#FFC107'],
    pattern: 'explosion'
  },
  
  radar_pulse: {
    name: 'radar_pulse',
    duration: 2000,
    particles: 10,
    colors: ['#00BCD4', '#03DAC6', '#018786'],
    pattern: 'pulse'
  },
  
  gem_shower: {
    name: 'gem_shower',
    duration: 5000,
    particles: 50,
    colors: ['#E91E63', '#9C27B0', '#673AB7', '#3F51B5'],
    pattern: 'rain'
  }
};

// Helper functions
export const getSecretById = (secretId) => {
  return secretDefinitions[secretId];
};

export const getUnlockedSecrets = (userSecrets) => {
  return userSecrets.unlockedSecrets.map(id => secretDefinitions[id]).filter(Boolean);
};

export const getSecretProgress = (userSecrets, secretId) => {
  const secret = secretDefinitions[secretId];
  if (!secret) return 0;
  
  const { behaviorTracking } = userSecrets;
  
  switch (secretId) {
    case 'chatMaster':
      return Math.min(100, (behaviorTracking.messagesCount / 100) * 100);
    case 'giftGiver':
      return Math.min(100, (behaviorTracking.giftsGiven / 50) * 100);
    case 'socialButterfly':
      return Math.min(100, (behaviorTracking.podJoins / 20) * 100);
    case 'streakKeeper':
      return Math.min(100, (behaviorTracking.consecutiveDays / 7) * 100);
    default:
      return 0;
  }
};

export const getRarityColor = (rarity) => {
  switch (rarity) {
    case 'common':
      return '#9E9E9E';
    case 'uncommon':
      return '#4CAF50';
    case 'rare':
      return '#2196F3';
    case 'epic':
      return '#9C27B0';
    case 'legendary':
      return '#FF9800';
    default:
      return '#FFFFFF';
  }
};

export const checkTimeBasedTriggers = () => {
  const now = new Date();
  const hour = now.getHours();
  
  return {
    isNightOwl: hour >= 0 && hour < 6,
    isEarlyBird: hour >= 4 && hour < 8,
    isMidnight: hour === 0 && now.getMinutes() === 0
  };
};
