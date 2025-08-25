import React, { 
  createContext, 
  useContext, 
  useEffect, 
  useState, 
  useCallback, 
  useMemo, 
  useRef 
} from 'react';
import { useAuth } from './AuthContext';
import { 
  getUserXPData, 
  addXP as addXPService, 
  getLevelProgress, 
  canClaimDailyReward,
  calculateDailyReward,
  subscribeToXPUpdates,
  ACHIEVEMENT_TYPES
} from '../services/xpService';
import { ACHIEVEMENTS } from '../data/achievements';
import AchievementToast from '../components/AchievementToast';
import ErrorBoundary from '../components/ErrorBoundary';
import { 
  ERROR_MESSAGES, 
  DEFAULT_XP, 
  DEFAULT_LEVEL, 
  DEFAULT_DAILY_STREAK,
  XP_PER_LEVEL,
  MAX_LEVEL 
} from '../shared/constants';
import PropTypes from 'prop-types';
import { useAsyncState } from '../utils/asyncState';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { useLevelUp } from './LevelUpContext';

export const XPContext = createContext({
  // Data
  xp: 0,
  level: 1,
  totalXp: 0,
  dailyStreak: 0,
  lastDailyLogin: null,
  levelProgress: 0,
  nextLevelXP: 100,
  canClaimDaily: false,
  dailyReward: 0,
  unlockedAchievements: [],
  achievementQueue: [],
  
  // Methods
  addXP: () => {},
  claimDailyReward: () => {},
  checkDailyReward: () => {},
  refresh: () => {},
  showNextAchievement: () => {},
  
  // UI State
  showLevelUp: false,
  showDailyReward: false,
  showAchievement: false,
  currentAchievement: null,
  dailyReward: null,
  levelUpData: null,
  isLoading: true,
  error: null,
});

/**
 * XPProvider - Manages user XP, levels, and daily rewards
 * @param {Object} props - Component props
 * @param {React.ReactNode} props.children - Child components
 */
export const XPProvider = ({ children }) => {
  const { user } = useAuth();
  const asyncState = useAsyncState();
  const isMounted = useRef(true);
  const { showLevelUp } = useLevelUp();
  
  // State
  const [state, setState] = useState({
    // Data
    xp: 0,
    level: 1,
    totalXp: 0,
    dailyStreak: 0,
    lastDailyLogin: null,
    levelProgress: 0,
    nextLevelXP: 100,
    canClaimDaily: false,
    dailyReward: 0,
    unlockedAchievements: [],
    achievementQueue: [],
    
    // UI State
    showLevelUp: false,
    showDailyReward: false,
    showAchievement: false,
    currentAchievement: null,
    dailyReward: null,
    levelUpData: null,
    isLoading: true,
    error: null,
  });

  // Cleanup function for useEffect
  useEffect(() => {
    return () => {
      isMounted.current = false;
    };
  }, []);

  /**
   * Update state safely, only if component is still mounted
   */
  const safeSetState = useCallback((updater) => {
    if (isMounted.current) {
      setState(prevState => ({
        ...prevState,
        ...(typeof updater === 'function' ? updater(prevState) : updater)
      }));
    }
  }, []);

  /**
   * Load user XP data
   */
  const loadXPData = useCallback(async () => {
    if (!user?.uid) return;
    
    try {
      asyncState.startLoading();
      const data = await getUserXPData(user.uid);
      
      if (isMounted.current) {
        const { xp, level, dailyStreak, totalXp } = data;
        const { progress, xpToNextLevel } = getLevelProgress(xp, level);
        
        safeSetState({
          xp,
          level,
          dailyStreak,
          totalXp,
          progress,
          xpToNextLevel,
          lastUpdated: new Date().toISOString(),
        });
      }
    } catch (error) {
      console.error('Failed to load XP data:', error);
      if (isMounted.current) {
        asyncState.setError(error);
      }
    } finally {
      if (isMounted.current) {
        asyncState.finishLoading();
      }
    }
  }, [user?.uid, asyncState, safeSetState]);

  // Subscribe to real-time XP updates
  useEffect(() => {
    if (!user?.uid) return;
    
    const unsubscribe = subscribeToXPUpdates(user.uid, (data) => {
      if (isMounted.current) {
        const { xp, level, dailyStreak, totalXp } = data;
        const { progress, xpToNextLevel } = getLevelProgress(xp, level);
        
        safeSetState({
          xp,
          level,
          dailyStreak,
          totalXp,
          progress,
          xpToNextLevel,
          lastUpdated: new Date().toISOString(),
        });
      }
    });
    
    // Initial load
    loadXPData();
    
    // Cleanup subscription
    return () => {
      if (unsubscribe && typeof unsubscribe === 'function') {
        unsubscribe();
      }
    };
  }, [user?.uid, loadXPData, safeSetState]);

  /**
   * Check if user can claim daily reward
   * @returns {Promise<{canClaim: boolean, reward?: number}>} Whether the user can claim the daily reward
   */
  const checkDailyReward = useCallback(async () => {
    if (!user?.uid) {
      throw new Error(ERROR_MESSAGES.AUTH_REQUIRED);
    }
    
    try {
      const canClaim = await canClaimDailyReward(user.uid);
      
      if (canClaim && isMounted.current) {
        const userData = await getUserXPData(user.uid);
        const currentStreak = userData.dailyStreak || 0;
        const reward = calculateDailyReward(currentStreak);
      
      safeSetState({
        dailyReward: reward,
        canClaimDaily: true,
      });
    }
    
    return canClaim;
  }, [user?.uid]);

  /**
   * Claim the daily reward
   * @returns {Promise<Object>} Result of the claim operation
   */
  const claimDailyReward = useCallback(async () => {
    if (!user?.uid) {
      throw new Error(ERROR_MESSAGES.AUTH_REQUIRED);
    }
    
    const result = await addXPService(user.uid, 'DAILY_LOGIN');
    
    if (!result.success) {
      throw new Error(result.message || 'Failed to claim daily reward');
    }
    
    const progress = getLevelProgress(result.xp);
    const now = new Date().toISOString();
    
    safeSetState(prev => ({
      ...prev,
      xp: result.xp,
      level: result.level,
      dailyStreak: result.streak,
      totalXp: prev.totalXp + result.xpGained,
      progress: progress.progress,
      xpToNextLevel: progress.xpForNextLevel,
      lastUpdated: now,
    }));
    
    // Show level up if applicable
    if (result.levelUp) {
      safeSetState({
        showLevelUp: true,
        levelUpData: {
          oldLevel: result.level - 1,
          newLevel: result.level,
          rewards: {
            xp: result.levelUpBonus,
            gems: Math.floor(result.level * 1.5) // Example: 1.5 gems per level
          }
        }
      });
    }
    
    // Update daily reward state
    safeSetState({
      dailyReward: null,
      canClaimDaily: false,
    });
    
    return {
      success: true,
      xp: result.xpGained,
      streak: result.streak,
      streakBonus: result.streakBonus,
      levelUp: result.levelUp,
      newLevel: result.level,
    };
  }, [user?.uid]);

  // Show next achievement in queue
  const showNextAchievement = useCallback(() => {
    safeSetState(prev => {
      const queue = [...prev.achievementQueue];
      const currentAchievement = queue.shift();
      
      return {
        ...prev,
        achievementQueue: queue,
        currentAchievement,
        showAchievement: !!currentAchievement
      };
    });
  }, []);

  // Add XP and handle level ups and achievements
  const addXP = useCallback(async (amount, actionType) => {
    if (!user?.uid) return { error: 'User not authenticated' };
    
    try {
      const result = await addXPService(user.uid, actionType, { amount });
      
      // Handle achievements
      if (result.unlockedAchievements?.length > 0) {
        safeSetState(prev => ({
          ...prev,
          achievementQueue: [...prev.achievementQueue, ...result.unlockedAchievements],
          unlockedAchievements: [
            ...(prev.unlockedAchievements || []),
            ...result.unlockedAchievements.map(a => a.id)
          ]
        }));
        
        // Show first achievement if none is currently showing
        if (!state.showAchievement) {
          showNextAchievement();
        }
      }
      
      // Handle level up
      if (result.leveledUp) {
        const newLevel = result.level;
        const currentLevel = state.level;
        const newXp = result.xp;
        const levelDiff = newLevel - currentLevel;
        const nextLevelXP = (newLevel + 1) * XP_PER_LEVEL;
        
        // Show level up notification
        showLevelUp(newLevel);
        
        safeSetState(prev => ({
          ...prev,
          level: newLevel,
          levelProgress: (newXp - (newLevel * XP_PER_LEVEL)) / XP_PER_LEVEL * 100,
          nextLevelXP,
          levelUpData: {
            oldLevel: currentLevel,
            newLevel,
            levelsGained: levelDiff,
            reward: levelDiff * 100, // Example: 100 gems per level
            timestamp: new Date().toISOString(),
          },
        }));
      }
      
      // Refresh data
      await loadXPData();
      return result;
      
    } catch (error) {
      console.error('Error adding XP:', error);
      return { error: error.message };
    }
  }, [user?.uid, loadXPData, state.showAchievement, showNextAchievement]);

  // Close achievement notification
  const closeAchievement = useCallback(() => {
    safeSetState({
      showAchievement: false,
      currentAchievement: null
    });
    
    // Show next achievement in queue if any
    setTimeout(showNextAchievement, 300);
  }, [showNextAchievement]);

  // Close level up notification (kept for backward compatibility)
  const closeLevelUp = useCallback(() => {
    safeSetState(prev => ({
      ...prev,
      showLevelUp: false,
      levelUpData: null,
    }));
  }, []);

  // Get current level progress
  const getProgress = useCallback(() => {
    return {
      // Data
      xp: state.xp,
      level: state.level,
      totalXp: state.totalXp,
      dailyStreak: state.dailyStreak,
      lastDailyLogin: state.lastDailyLogin,
      levelProgress: state.levelProgress,
      nextLevelXP: state.nextLevelXP,
      canClaimDaily: state.canClaimDaily,
      dailyReward: state.dailyReward,
      unlockedAchievements: state.unlockedAchievements,
      
      // Methods
      addXP: asyncState.wrap(addXP),
      claimDailyReward: asyncState.wrap(claimDailyReward),
      checkDailyReward: asyncState.wrap(checkDailyReward),
      refresh: asyncState.wrap(loadXPData),
      showNextAchievement,
      
      // UI State
      showLevelUp: state.showLevelUp,
      showDailyReward: state.showDailyReward,
      showAchievement: state.showAchievement,
      currentAchievement: state.currentAchievement,
      levelUpData: state.levelUpData,
      isLoading: state.isLoading,
      error: state.error,
    };
  }, [
    state, 
    addXP, 
    claimDailyReward, 
    checkDailyReward, 
    loadXPData, 
    showNextAchievement, 
    asyncState.wrap
  ]);

  return (
    <ErrorBoundary
      fallbackText="There was an error loading XP data. Please try again."
      onRetry={loadXPData}
    >
      <XPContext.Provider value={getProgress()}>
        {children}
        
        {/* Achievement Toast */}
        {state.showAchievement && state.currentAchievement && (
          <AchievementToast 
            achievement={state.currentAchievement}
            onHide={closeAchievement}
          />
        )}
        
        {/* Daily Reward Modal */}
        {state.showDailyReward && state.dailyReward && (
          <DailyRewardModal
          visible={state.showDailyReward}
          reward={state.dailyReward}
          onClaim={claimDailyReward}
          onClose={() => setState(prev => ({ ...prev, showDailyReward: false }))}
        />
      )}
    </XPContext.Provider>
  );
};

XPProvider.propTypes = {
  children: PropTypes.node.isRequired,
};

XPProvider.defaultProps = {};

/**
 * Hook to access the XP context
 * @returns {Object} XP context value
 * @throws Will throw an error if used outside of an XPProvider
 */
export const useXP = () => {
  const context = useContext(XPContext);
  if (!context) {
    throw new Error('useXP must be used within an XPProvider');
  }
  return context;
};

export default XPContext;
