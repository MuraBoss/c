export const ACHIEVEMENTS = {
  // Social Achievements
  SOCIAL_BUTTERFLY: {
    id: 'social_butterfly',
    title: 'Social Butterfly',
    description: 'Send 100 messages',
    type: 'social',
    target: 100,
    xpReward: 100,
    icon: '💬'
  },
  GIFT_MASTER: {
    id: 'gift_master',
    title: 'Gift Master',
    description: 'Send 50 gifts',
    type: 'social',
    target: 50,
    xpReward: 200,
    icon: '🎁'
  },
  
  // Level Achievements
  RISING_STAR: {
    id: 'rising_star',
    title: 'Rising Star',
    description: 'Reach level 10',
    type: 'level',
    target: 10,
    xpReward: 250,
    icon: '⭐'
  },
  
  // Daily Streak
  DEDICATED: {
    id: 'dedicated',
    title: 'Dedicated',
    description: 'Maintain a 7-day streak',
    type: 'streak',
    target: 7,
    xpReward: 150,
    icon: '🔥'
  },
  
  // XP Milestones
  XP_MASTER: {
    id: 'xp_master',
    title: 'XP Master',
    description: 'Earn 10,000 XP',
    type: 'xp',
    target: 10000,
    xpReward: 500,
    icon: '🏆'
  }
};

export const ACHIEVEMENT_CATEGORIES = {
  SOCIAL: 'social',
  LEVEL: 'level',
  STREAK: 'streak',
  XP: 'xp'
};

export const getAchievementById = (id) => ACHIEVEMENTS[id];

export const getAchievementsByType = (type) => 
  Object.values(ACHIEVEMENTS).filter(ach => ach.type === type);

export const checkAchievementProgress = (achievement, userStats) => {
  switch(achievement.type) {
    case ACHIEVEMENT_CATEGORIES.SOCIAL:
      return userStats.messagesSent >= achievement.target;
    case ACHIEVEMENT_CATEGORIES.LEVEL:
      return userStats.level >= achievement.target;
    case ACHIEVEMENT_CATEGORIES.STREAK:
      return userStats.dailyStreak >= achievement.target;
    case ACHIEVEMENT_CATEGORIES.XP:
      return userStats.totalXp >= achievement.target;
    default:
      return false;
  }
};
