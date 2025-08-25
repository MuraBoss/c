// Quest types and categories
ex const QUEST_TYPES = {
  DAILY: 'daily',
  WEEKLY: 'weekly',
  ACHIEVEMENT: 'achievement'
};

export const QUEST_CATEGORIES = {
  SOCIAL: 'social',
  GAMEPLAY: 'gameplay',
  CHALLENGE: 'challenge',
  COLLECTION: 'collection'
};

// Quest objectives types
export const OBJECTIVE_TYPES = {
  SEND_MESSAGES: 'send_messages',
  RECEIVE_MESSAGES: 'receive_messages',
  SEND_GIFTS: 'send_gifts',
  RECEIVE_GIFTS: 'receive_gifts',
  COMPLETE_QUESTS: 'complete_quests',
  EARN_XP: 'earn_xp',
  REACH_LEVEL: 'reach_level',
  LOGIN_DAYS: 'login_days',
  COMPLETE_DAILY_QUESTS: 'complete_daily_quests',
  COMPLETE_WEEKLY_QUESTS: 'complete_weekly_quests'
};

// Base quest structure
const createQuest = (id, title, description, type, category, objectives, rewards, options = {}) => ({
  id,
  title,
  description,
  type,
  category,
  objectives,
  rewards,
  repeatable: options.repeatable || false,
  requiredLevel: options.requiredLevel || 1,
  isActive: options.isActive !== false,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
});

// Daily Quests
export const DAILY_QUESTS = [
  createQuest(
    'daily_chat_1',
    'Chat Enthusiast',
    'Send 10 messages',
    QUEST_TYPES.DAILY,
    QUEST_CATEGORIES.SOCIAL,
    [
      { type: OBJECTIVE_TYPES.SEND_MESSAGES, target: 10, progress: 0 }
    ],
    { xp: 100, gems: 5 }
  ),
  createQuest(
    'daily_gift_1',
    'Gift Giver',
    'Send 3 gifts to friends',
    QUEST_TYPES.DAILY,
    QUEST_CATEGORIES.SOCIAL,
    [
      { type: OBJECTIVE_TYPES.SEND_GIFTS, target: 3, progress: 0 }
    ],
    { xp: 150, gems: 10 }
  ),
  createQuest(
    'daily_login_1',
    'Daily Login',
    'Log in to claim your reward',
    QUEST_TYPES.DAILY,
    QUEST_CATEGORIES.GAMEPLAY,
    [
      { type: OBJECTIVE_TYPES.LOGIN_DAYS, target: 1, progress: 0 }
    ],
    { xp: 50, gems: 5 }
  )
];

// Weekly Quests
export const WEEKLY_QUESTS = [
  createQuest(
    'weekly_messages_1',
    'Social Butterfly',
    'Send 50 messages this week',
    QUEST_TYPES.WEEKLY,
    QUEST_CATEGORIES.SOCIAL,
    [
      { type: OBJECTIVE_TYPES.SEND_MESSAGES, target: 50, progress: 0 }
    ],
    { xp: 500, gems: 25 }
  ),
  createQuest(
    'weekly_gifts_1',
    'Generous Heart',
    'Send 15 gifts this week',
    QUEST_TYPES.WEEKLY,
    QUEST_CATEGORIES.SOCIAL,
    [
      { type: OBJECTIVE_TYPES.SEND_GIFTS, target: 15, progress: 0 }
    ],
    { xp: 750, gems: 50 }
  ),
  createQuest(
    'weekly_xp_1',
    'XP Hunter',
    'Earn 1000 XP this week',
    QUEST_TYPES.WEEKLY,
    QUEST_CATEGORIES.GAMEPLAY,
    [
      { type: OBJECTIVE_TYPES.EARN_XP, target: 1000, progress: 0 }
    ],
    { xp: 1000, gems: 75 }
  )
];

// Helper functions
export const getQuestById = (id) => {
  const allQuests = [...DAILY_QUESTS, ...WEEKLY_QUESTS];
  return allQuests.find(quest => quest.id === id);
};

export const getQuestsByType = (type) => {
  switch (type) {
    case QUEST_TYPES.DAILY:
      return DAILY_QUESTS;
    case QUEST_TYPES.WEEKLY:
      return WEEKLY_QUESTS;
    default:
      return [];
  }
};

export const getActiveQuests = (type) => {
  return getQuestsByType(type).filter(quest => quest.isActive);
};

export const updateQuestProgress = (quest, progressData) => {
  const updatedObjectives = quest.objectives.map(objective => {
    if (objective.type in progressData) {
      return {
        ...objective,
        progress: Math.min(objective.target, (objective.progress || 0) + progressData[objective.type])
      };
    }
    return objective;
  });

  const isCompleted = updatedObjectives.every(obj => obj.progress >= obj.target);
  
  return {
    ...quest,
    objectives: updatedObjectives,
    isCompleted,
    updatedAt: new Date().toISOString()
  };
};

export const getQuestProgress = (quest) => {
  if (!quest.objectives || !quest.objectives.length) return 0;
  
  const totalProgress = quest.objectives.reduce((sum, obj) => {
    return sum + (obj.progress || 0);
  }, 0);
  
  const totalTarget = quest.objectives.reduce((sum, obj) => {
    return sum + obj.target;
  }, 0);
  
  return Math.min(100, Math.round((totalProgress / totalTarget) * 100));
};
