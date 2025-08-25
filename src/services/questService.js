import { db } from '../config/firebase';
import { 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  arrayUnion, 
  increment, 
  serverTimestamp,
  collection,
  query,
  where,
  getDocs,
  writeBatch
} from 'firebase/firestore';
import { 
  DAILY_QUESTS, 
  WEEKLY_QUESTS, 
  QUEST_TYPES,
  updateQuestProgress,
  getQuestProgress
} from '../data/quests';

// Initialize user quests if they don't exist
const initializeUserQuests = async (userId) => {
  const userRef = doc(db, 'users', userId);
  const questsRef = doc(collection(userRef, 'quests'), 'progress');
  
  try {
    const questsDoc = await getDoc(questsRef);
    
    if (!questsDoc.exists()) {
      const now = new Date();
      const resetTime = new Date();
      resetTime.setHours(24, 0, 0, 0); // Reset at midnight
      
      const weeklyReset = new Date();
      weeklyReset.setDate(weeklyReset.getDate() + (7 - weeklyReset.getDay())); // Next Sunday
      weeklyReset.setHours(0, 0, 0, 0);
      
      await setDoc(questsRef, {
        dailyQuests: DAILY_QUESTS.map(quest => ({
          ...quest,
          progress: 0,
          isClaimed: false,
          lastUpdated: now.toISOString()
        })),
        weeklyQuests: WEEKLY_QUESTS.map(quest => ({
          ...quest,
          progress: 0,
          isClaimed: false,
          lastUpdated: now.toISOString()
        })),
        dailyReset: resetTime.toISOString(),
        weeklyReset: weeklyReset.toISOString(),
        lastUpdated: now.toISOString()
      });
    }
    
    return true;
  } catch (error) {
    console.error('Error initializing user quests:', error);
    throw error;
  }
};

// Get user's quests
const getUserQuests = async (userId) => {
  const userRef = doc(db, 'users', userId);
  const questsRef = doc(collection(userRef, 'quests'), 'progress');
  
  try {
    const questsDoc = await getDoc(questsRef);
    
    if (!questsDoc.exists()) {
      await initializeUserQuests(userId);
      return getUserQuests(userId); // Recursively get after initialization
    }
    
    const data = questsDoc.data();
    const now = new Date();
    const lastReset = new Date(data.lastUpdated);
    const needsReset = now.getDate() !== lastReset.getDate();
    
    if (needsReset) {
      return resetQuests(userId, data);
    }
    
    return data;
  } catch (error) {
    console.error('Error getting user quests:', error);
    throw error;
  }
};

// Reset quests based on their type
export const resetQuests = async (userId, currentData) => {
  const now = new Date();
  const questsRef = doc(db, 'users', userId, 'quests', 'progress');
  const batch = writeBatch(db);
  
  const dailyReset = new Date();
  dailyReset.setHours(24, 0, 0, 0); // Next midnight
  
  const weeklyReset = new Date();
  weeklyReset.setDate(weeklyReset.getDate() + (7 - weeklyReset.getDay())); // Next Sunday
  weeklyReset.setHours(0, 0, 0, 0);
  
  const isNewWeek = now.getDay() === 1; // Monday
  
  const updateData = {
    lastUpdated: now.toISOString(),
    dailyReset: dailyReset.toISOString(),
  };
  
  // Reset daily quests
  if (currentData) {
    updateData.dailyQuests = DAILY_QUESTS.map(quest => ({
      ...quest,
      progress: 0,
      isClaimed: false,
      lastUpdated: now.toISOString()
    }));
  }
  
  // Reset weekly quests on new week
  if (isNewWeek) {
    updateData.weeklyReset = weeklyReset.toISOString();
    updateData.weeklyQuests = WEEKLY_QUESTS.map(quest => ({
      ...quest,
      progress: 0,
      isClaimed: false,
      lastUpdated: now.toISOString()
    }));
  }
  
  batch.update(questsRef, updateData);
  
  try {
    await batch.commit();
    return {
      ...currentData,
      ...updateData
    };
  } catch (error) {
    console.error('Error resetting quests:', error);
    throw error;
  }
};

// Update quest progress
export const updateQuest = async (userId, questType, objectiveType, amount = 1) => {
  const questsRef = doc(db, 'users', userId, 'quests', 'progress');
  
  try {
    const questsDoc = await getDoc(questsRef);
    if (!questsDoc.exists()) {
      await initializeUserQuests(userId);
      return updateQuest(userId, questType, objectiveType, amount);
    }
    
    const data = questsDoc.data();
    const quests = data[`${questType}Quests`] || [];
    
    const updatedQuests = quests.map(quest => {
      const objective = quest.objectives?.find(obj => obj.type === objectiveType);
      if (!objective) return quest;
      
      return updateQuestProgress(quest, { [objectiveType]: amount });
    });
    
    await updateDoc(questsRef, {
      [`${questType}Quests`]: updatedQuests,
      lastUpdated: serverTimestamp()
    });
    
    // Check for completed quests
    const completedQuests = updatedQuests.filter(
      quest => getQuestProgress(quest) === 100 && !quest.isClaimed
    );
    
    return {
      success: true,
      completedQuests,
      updatedQuests
    };
  } catch (error) {
    console.error('Error updating quest:', error);
    throw error;
  }
};

// Claim quest rewards
export const claimQuestReward = async (userId, questType, questId) => {
  const userRef = doc(db, 'users', userId);
  const questsRef = doc(collection(userRef, 'quests'), 'progress');
  
  try {
    const questsDoc = await getDoc(questsRef);
    if (!questsDoc.exists()) {
      throw new Error('Quests not initialized');
    }
    
    const data = questsDoc.data();
    const quests = data[`${questType}Quests`] || [];
    const questIndex = quests.findIndex(q => q.id === questId);
    
    if (questIndex === -1) {
      throw new Error('Quest not found');
    }
    
    const quest = quests[questIndex];
    
    if (getQuestProgress(quest) < 100) {
      throw new Error('Quest not completed');
    }
    
    if (quest.isClaimed) {
      throw new Error('Reward already claimed');
    }
    
    // Update quest as claimed
    const updatedQuests = [...quests];
    updatedQuests[questIndex] = {
      ...quest,
      isClaimed: true,
      claimedAt: new Date().toISOString()
    };
    
    // Update user's XP and gems
    const batch = writeBatch(db);
    
    // Update quests
    batch.update(questsRef, {
      [`${questType}Quests`]: updatedQuests,
      lastUpdated: serverTimestamp()
    });
    
    // Update user's XP and gems
    batch.update(userRef, {
      'wallet.gems': increment(quest.rewards.gems),
      'xp.totalXp': increment(quest.rewards.xp),
      'xp.updatedAt': serverTimestamp()
    });
    
    await batch.commit();
    
    return {
      success: true,
      rewards: quest.rewards,
      quest: updatedQuests[questIndex]
    };
  } catch (error) {
    console.error('Error claiming quest reward:', error);
    throw error;
  }
};

export default {
  initializeUserQuests,
  getUserQuests,
  updateQuest,
  claimQuestReward,
  resetQuests,
  QUEST_TYPES
};
