import { db } from '../config/firebase';
import { 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  increment, 
  serverTimestamp,
  collection,
  writeBatch,
  query,
  where,
  orderBy,
  limit,
  getDocs
} from 'firebase/firestore';

// XP required for each level (exponential growth formula: 100 * level^1.5)
const calculateXPForLevel = (level) => Math.floor(100 * Math.pow(level, 1.5));

// Pre-calculate first 100 levels for quick lookup
const XP_LEVELS = Array.from({ length: 100 }, (_, i) => 
  i === 0 ? 0 : calculateXPForLevel(i)
);

// XP rewards for different actions
export const XP_ACTIONS = {
  CHAT_MESSAGE: 10,
  SEND_GIFT: 50,
  RECEIVE_GIFT: 25,
  STREAM_PARTICIPATION: 30,
  DAILY_LOGIN: 50,
  ACHIEVEMENT: 100,
  REFERRAL: 200
};

/**
 * Get level and XP progress for a given XP amount
 * @param {number} xp - Current XP amount
 * @returns {Object} Level and progress information
 */
const getLevelProgress = (xp) => {
  if (xp < 0) xp = 0;
  
  let level = 1;
  let xpToNextLevel = XP_LEVELS[1];
  
  // Find the highest level where xp >= level's required xp
  for (let i = 1; i < XP_LEVELS.length; i++) {
    if (xp >= XP_LEVELS[i]) {
      level = i + 1;
      xpToNextLevel = XP_LEVELS[i + 1] || Math.floor(XP_LEVELS[i] * 1.5);
    } else {
      xpToNextLevel = XP_LEVELS[i];
      break;
    }
  }
  
  const xpForCurrentLevel = level > 1 ? XP_LEVELS[level - 1] : 0;
  const xpNeededForNextLevel = xpToNextLevel - xpForCurrentLevel;
  const xpInCurrentLevel = xp - xpForCurrentLevel;
  
  return {
    level,
    xpToNextLevel,
    xpForCurrentLevel,
    xpNeededForNextLevel,
    xpInCurrentLevel,
    progress: Math.min(100, Math.round((xpInCurrentLevel / xpNeededForNextLevel) * 100))
  };
};

/**
 * Add XP to a user and handle level ups
 * @param {string} uid - User ID
 * @param {number} amount - Amount of XP to add
 * @param {string} type - Type of XP action (from XP_ACTIONS)
 * @param {Object} [metadata] - Additional metadata to store with the XP log
 * @returns {Promise<Object>} Updated user XP data
 */
export const addXP = async (uid, amount, type, metadata = {}) => {
  if (!uid) throw new Error('User ID is required');
  if (!Object.values(XP_ACTIONS).includes(amount) && !Object.values(XP_ACTIONS).some(xp => xp === amount)) {
    console.warn(`XP amount ${amount} is not a standard XP_ACTIONS value`);
  }

  const userRef = doc(db, 'users', uid);
  const xpLogRef = doc(collection(db, `users/${uid}/xpLogs`));
  const batch = writeBatch(db);

  try {
    // Get current user data
    const userSnap = await getDoc(userRef);
    const currentXP = userSnap.data()?.xp || 0;
    const currentLevel = userSnap.data()?.level || 1;
    
    // Calculate new XP and check for level up
    const newXP = currentXP + amount;
    const { level: newLevel, xpToNextLevel } = getLevelProgress(newXP);
    const leveledUp = newLevel > currentLevel;

    // Prepare update data
    const updateData = {
      xp: newXP,
      level: newLevel,
      xpToNextLevel,
      lastUpdated: serverTimestamp(),
      totalXPEarned: increment(amount)
    };

    // Add XP log
    const logData = {
      type,
      amount,
      timestamp: serverTimestamp(),
      ...metadata
    };

    // Update user document
    batch.update(userRef, updateData);
    batch.set(xpLogRef, logData);

    await batch.commit();

    return {
      xp: newXP,
      level: newLevel,
      xpToNextLevel,
      leveledUp,
      progress: getLevelProgress(newXP).progress
    };
  } catch (error) {
    console.error('Error in addXP:', error);
    throw error;
  }
};

    // Log the XP event
    await addDoc(collection(db, `users/${uid}/xpLogs`), {
      action: actionType,
      amount,
      timestamp: serverTimestamp(),
      level: newLevel,
      xp: newXP,
      xpToNextLevel: newXPToNextLevel,
    });

    return { 
      success: true, 
      level: newLevel,
      xp: newXP,
      xpToNextLevel: newXPToNextLevel,
      leveledUp,
    };
export const getUserXPData = async (uid) => {
  try {
    const userRef = doc(db, 'users', uid);
    const userSnap = await getDoc(userRef);
    
    if (!userSnap.exists()) {
      // Initialize new user with default values
      const { xpToNextLevel } = getLevelProgress(0);
      const initialData = {
        xp: 0,
        level: 1,
        xpToNextLevel,
        totalXPEarned: 0,
        lastUpdated: serverTimestamp()
      };
      await setDoc(userRef, initialData);
      return { ...initialData, progress: 0 };
    }
    
    const data = userSnap.data();
    const { progress } = getLevelProgress(data.xp || 0);
    
    return {
      xp: data.xp || 0,
      level: data.level || 1,
      xpToNextLevel: data.xpToNextLevel || XP_LEVELS[1] || 100,
      totalXPEarned: data.totalXPEarned || 0,
      lastUpdated: data.lastUpdated?.toDate(),
      progress
    };
  } catch (error) {
    console.error('Error getting user XP data:', error);
    throw error;
  }
};

// Export XP_LEVELS for reference
export { XP_LEVELS };
