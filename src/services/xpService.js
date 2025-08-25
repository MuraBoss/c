import { db } from '../config/firebase';
import { 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  increment, 
  serverTimestamp,
  arrayUnion,
  writeBatch,
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs
} from 'firebase/firestore';
import { ACHIEVEMENTS, checkAchievementProgress } from '../data/achievements';
import { getLevelProgress, XP_LEVELS } from '../utils/xpUtils';

// Achievement types for tracking
const ACHIEVEMENT_TYPES = {
  MESSAGE_SENT: 'MESSAGE_SENT',
  GIFT_SENT: 'GIFT_SENT',
  LEVEL_UP: 'LEVEL_UP',
  DAILY_LOGIN: 'DAILY_LOGIN',
  QUEST_COMPLETED: 'QUEST_COMPLETED'
};

// XP rewards for different actions
const XP_REWARDS = {
  SEND_MESSAGE: 10,        // 10 XP per message sent
  RECEIVE_MESSAGE: 0,      // No XP for receiving messages
  SEND_GIFT: 50,           // 50 XP for sending a gift
  RECEIVE_GIFT: 25,        // 25 XP for receiving a gift
  COMPLETE_STREAM: 30,     // 30 XP for streams >30s
  WATCH_STREAM: 30,        // 30 XP for watching streams
  COMPLETE_DAILY_QUEST: 100,
  ACHIEVEMENT_UNLOCKED: 50,
  DAILY_LOGIN: 30,
  DAILY_STREAK_BONUS: 15,  // Additional XP per day of streak
  MAX_DAILY_STREAK_BONUS: 100, // Max bonus XP from streak
  INVITE_FRIEND: 100,
};

/**
 * Initialize or get user's XP data
 * @param {string} userId - User ID
 * @returns {Promise<Object>} User's XP data
 */
export const initUserXPData = async (userId) => {
  const userRef = doc(db, 'users', userId);
  const userSnap = await getDoc(userRef);
  
  // Default XP data structure
  const defaultData = {
    xp: 0,
    level: 1,
    xpToNextLevel: XP_LEVELS[1] || 100,
    lastUpdated: serverTimestamp(),
    achievements: {},
    totalXPEarned: 0,
    dailyStreak: 0,
    lastLogin: null
  };
  
  if (!userSnap.exists()) {
    // Create new user with default XP data
    await setDoc(userRef, defaultData, { merge: true });
    return defaultData;
  }
  
  const userData = userSnap.data();
  
  // Ensure all required fields exist (migration for existing users)
  const updatedData = {
    ...defaultData,
    ...userData,
    xp: userData.xp || 0,
    level: userData.level || 1,
    xpToNextLevel: userData.xpToNextLevel || XP_LEVELS[1] || 100,
    totalXPEarned: userData.totalXPEarned || userData.xp || 0,
    achievements: userData.achievements || {}
  };
  
  // Only update if migration was needed
  if (JSON.stringify(userData) !== JSON.stringify(updatedData)) {
    await updateDoc(userRef, updatedData);
  }
  
  return updatedData;
};

/**
 * Get user's XP and level data
 * @param {string} userId - User ID
 * @returns {Promise<Object>} User's XP data
 */
export const getUserXPData = async (userId) => {
  try {
    const userRef = doc(db, 'users', userId);
    const userSnap = await getDoc(userRef);
    
    if (!userSnap.exists()) {
      return initUserXPData(userId);
    }
    
    const data = userSnap.data();
    return {
      xp: data.xp || 0,
      level: data.level || 1,
      xpToNextLevel: data.xpToNextLevel || XP_LEVELS[1] || 100,
      totalXPEarned: data.totalXPEarned || data.xp || 0,
      lastUpdated: data.lastUpdated?.toDate() || new Date()
    };
  } catch (error) {
    console.error('Error getting user XP data:', error);
    throw error;
  }
};

// Legacy level calculation (prefer getLevelProgress from xpUtils)
const calculateLevel = (xp) => getLevelProgress(xp).level;

// Calculate progress to next level (0-100)
const calculateProgress = (xp, level) => {
  const currentLevelXP = level > 1 ? XP_LEVELS[level - 1] : 0;
  const nextLevelXP = XP_LEVELS[level] || (XP_LEVELS[XP_LEVELS.length - 1] * 1.2);
  const xpForNextLevel = nextLevelXP - currentLevelXP;
  const xpInCurrentLevel = xp - currentLevelXP;
  
  return Math.min(100, Math.round((xpInCurrentLevel / xpForNextLevel) * 100));
};

// Calculate daily login reward with streak bonus
const calculateDailyReward = (currentStreak = 0) => {
  const baseReward = XP_REWARDS.DAILY_LOGIN;
  const streakBonus = Math.min(
    Math.floor(currentStreak / 7) * XP_REWARDS.DAILY_STREAK_BONUS,
    XP_REWARDS.MAX_DAILY_STREAK_BONUS
  );
  return {
    xp: baseReward + streakBonus,
    base: baseReward,
    streakBonus,
    streak: currentStreak + 1
  };
};

// Check if user can claim daily reward
const canClaimDailyReward = async (userId) => {
  try {
    const userRef = doc(db, 'users', userId);
    const userDoc = await getDoc(userRef);
    
    if (!userDoc.exists()) return true;
    
    const userData = userDoc.data();
    if (!userData.lastDailyLogin) return true;
    
    const lastLogin = userData.lastDailyLogin.toDate();
    const today = new Date();
    
    // Reset time components to compare only dates
    lastLogin.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);
    
    return lastLogin.getTime() < today.getTime();
  } catch (error) {
    console.error('Error checking daily reward:', error);
    return false;
  }
};

// Check and unlock achievements
const checkAndUnlockAchievements = async (userId, userData, actionType) => {
  const achievementsToCheck = Object.values(ACHIEVEMENTS).filter(ach => 
    ach.triggerType === actionType
  );
  
  const unlocked = [];
  const batch = writeBatch(db);
  const userRef = doc(db, 'users', userId);
  
  for (const achievement of achievementsToCheck) {
    const progress = checkAchievementProgress(achievement, userData);
    if (progress && !(userData.unlockedAchievements || []).includes(achievement.id)) {
      unlocked.push(achievement);
      
      // Add to batch
      batch.update(userRef, {
        unlockedAchievements: arrayUnion(achievement.id),
        xp: increment(achievement.xpReward),
        totalXp: increment(achievement.xpReward),
        updatedAt: serverTimestamp()
      });
    }
  }
  
  if (unlocked.length > 0) {
    await batch.commit();
  }
  
  return unlocked;
};

/**
 * Add XP to user and handle level ups
 * @param {string} userId - User ID
 * @param {string} actionType - Type of action that triggered XP gain
 * @param {Object} metadata - Additional metadata for the XP log
 * @returns {Promise<Object>} Updated XP data and level up status
 */
export const addXP = async (userId, actionType, metadata = {}) => {
  if (!userId) {
    throw new Error('User ID is required');
  }

  const batch = writeBatch(db);
  const userRef = doc(db, 'users', userId);
  const xpLogRef = doc(collection(db, `users/${userId}/xpLogs`));
  
  try {
    // Get current XP data
    const { xp = 0, level = 1 } = await getUserXPData(userId);
    
    // Calculate XP to add based on action type
    const xpToAdd = XP_REWARDS[actionType] || 0;
    
    if (xpToAdd <= 0) {
      return { 
        xp, 
        level, 
        leveledUp: false, 
        xpToNextLevel: XP_LEVELS[level + 1] || 0 
      };
    }
    
    // Calculate new XP and check for level up
    const newXP = xp + xpToAdd;
    const { level: newLevel, xpToNextLevel } = getLevelProgress(newXP);
    const leveledUp = newLevel > level;
    
    // Prepare user update data
    const updateData = {
      xp: newXP,
      level: newLevel,
      xpToNextLevel: xpToNextLevel,
      lastUpdated: serverTimestamp(),
      totalXPEarned: increment(xpToAdd)
    };
    
    // If this is a daily login, update streak
    if (actionType === 'DAILY_LOGIN') {
      updateData.dailyStreak = increment(1);
      updateData.lastLogin = serverTimestamp();
    }
    
    // Update user document
    batch.update(userRef, updateData);
    
    // Add XP log
    batch.set(xpLogRef, {
      type: actionType,
      amount: xpToAdd,
      timestamp: serverTimestamp(),
      ...metadata
    });
    
    // Commit the batch
    await batch.commit();
    
    // Check for achievements
    if (leveledUp) {
      try {
        await checkAndUnlockAchievements(userId, { xp: newXP, level: newLevel }, 'LEVEL_UP');
      } catch (achError) {
        console.error('Error checking achievements:', achError);
      }
    }
    
    return { 
      xp: newXP, 
      level: newLevel, 
      leveledUp, 
      xpToNextLevel 
    };
    
  } catch (error) {
    console.error('Error adding XP:', error);
    throw error;
  }
};

// Re-export getLevelProgress from xpUtils for backward compatibility
export { getLevelProgress } from '../utils/xpUtils';

/**
 * Get XP analytics data for a user
 * @param {string} userId - User ID
 * @param {string} timeRange - Time range for analytics ('day', 'week', 'month', 'all')
 * @returns {Promise<Object>} Analytics data
 */
export const getXPAnalytics = async (userId, timeRange = 'week') => {
  if (!userId) {
    throw new Error('User ID is required');
  }

  const now = new Date();
  let startDate = new Date();
  
  // Calculate start date based on time range
  switch (timeRange) {
    case 'day':
      startDate.setDate(now.getDate() - 1);
      break;
    case 'week':
      startDate.setDate(now.getDate() - 7);
      break;
    case 'month':
      startDate.setMonth(now.getMonth() - 1);
      break;
    case 'all':
    default:
      startDate = new Date(0); // Unix epoch
  }

  try {
    // Get XP history
    const xpLogsQuery = query(
      collection(db, `users/${userId}/xpLogs`),
      where('timestamp', '>=', startDate),
      orderBy('timestamp', 'asc')
    );
    
    const xpLogsSnapshot = await getDocs(xpLogsQuery);
    
    // Process XP history
    const xpHistory = [];
    const xpByActivity = {};
    
    xpLogsSnapshot.forEach((doc) => {
      const log = doc.data();
      
      // Group by time period based on selected range
      let timeKey;
      if (timeRange === 'day') {
        // Group by 4-hour blocks for daily view
        const hours = log.timestamp.toDate().getHours();
        timeKey = Math.floor(hours / 4);
      } else if (timeRange === 'week') {
        // Group by day for weekly view (0-6, where 0 is Sunday)
        timeKey = log.timestamp.toDate().getDay();
      } else {
        // Group by week for monthly/all view
        const date = log.timestamp.toDate();
        const firstDay = new Date(date.getFullYear(), date.getMonth(), 1);
        const pastDaysOfMonth = (date - firstDay) / (24 * 60 * 60 * 1000);
        timeKey = Math.floor(pastDaysOfMonth / 7);
      }
      
      // Initialize time slot if it doesn't exist
      if (!xpHistory[timeKey]) {
        xpHistory[timeKey] = 0;
      }
      xpHistory[timeKey] += log.amount || 0;
      
      // Track XP by activity type
      const activity = log.actionType || 'other';
      if (!xpByActivity[activity]) {
        xpByActivity[activity] = 0;
      }
      xpByActivity[activity] += log.amount || 0;
    });
    
    // Ensure all time slots have values (fill gaps with 0)
    const maxTimeSlots = timeRange === 'day' ? 6 : timeRange === 'week' ? 7 : 4;
    const filledXpHistory = Array(maxTimeSlots).fill(0).map((_, i) => xpHistory[i] || 0);
    
    // Get user's current achievements progress
    const userDoc = await getDoc(doc(db, 'users', userId));
    const userData = userDoc.data() || {};
    const achievements = Object.values(ACHIEVEMENTS).map(ach => ({
      id: ach.id,
      name: ach.title,
      progress: userData[`ach_${ach.id}`] || 0,
      target: ach.target,
      unlocked: userData.unlockedAchievements?.includes(ach.id) || false
    }));
    
    // Get streak history (last 7 days)
    const streakHistory = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      // In a real app, you would query the actual login data
      // This is a simplified version that assumes the user logged in every day of their streak
      streakHistory.push({
        date: date.toISOString().split('T')[0],
        loggedIn: i >= (7 - (userData.dailyStreak || 0)) ? 1 : 0
      });
    }
    
    return {
      xpHistory: filledXpHistory,
      xpByActivity,
      streakHistory,
      achievements: achievements.filter(a => !a.unlocked) // Only show in-progress achievements
    };
    
  } catch (error) {
    console.error('Error fetching XP analytics:', error);
    throw error;
  }
};

// Export all public functions
export {
  // Core functions
  initUserXPData,
  addXP,
  getUserXPData,
  
  // XP data retrieval
  getXPLogs,
  getUserLevelProgress,
  getXPLeaderboard,
  
  // Constants
  ACHIEVEMENT_TYPES,
  XP_REWARDS,
  XP_LEVELS,
  
  // Re-export from xpUtils for backward compatibility
  getLevelProgress
};
