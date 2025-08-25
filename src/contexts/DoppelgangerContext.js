import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { 
  getUserDoppelganger, 
  updateDoppelgangerAction, 
  subscribeToDoppelgangerUpdates,
  getDoppelgangerByUserId as fetchDoppelgangerByUserId
} from '../services/firebaseService';
import { useAuth } from './AuthContext';
import { cooldownManager } from '../utils/cooldown';
import { useAsyncState } from '../utils/asyncState';
import { ERROR_MESSAGES } from '../shared/constants';

const DoppelgangerContext = createContext();

/**
 * Hook to access the Doppelganger context
 * @returns {Object} Doppelganger context value
 * @throws Will throw an error if used outside of a DoppelgangerProvider
 */
export const useDoppelganger = () => {
  const context = useContext(DoppelgangerContext);
  if (!context) {
    throw new Error('useDoppelganger must be used within a DoppelgangerProvider');
  }
  return context;
};

// Action types and their cooldowns (in milliseconds)
const ACTION_COOLDOWNS = {
  MIRROR_ACTION: 5000, // 5 seconds
  UPDATE_PERSONALITY: 10000, // 10 seconds
  FETCH_DOPPELGANGER: 2000, // 2 seconds
};

/**
 * Provider component for the Doppelganger context
 */
export const DoppelgangerProvider = ({ children }) => {
  const { user } = useAuth();
  const [userDoppelganger, setUserDoppelganger] = useState(null);
  const [globalDoppelgangers, setGlobalDoppelgangers] = useState([]);
  const asyncState = useAsyncState();
  
  const userId = user?.uid;

  // Load user's doppelganger data
  const loadUserDoppelganger = useCallback(async () => {
    if (!userId) {
      throw new Error(ERROR_MESSAGES.AUTH_REQUIRED);
    }
    
    const doppelganger = await getUserDoppelganger(userId);
    setUserDoppelganger(doppelganger);
    return doppelganger;
  }, [userId]);
  
  // Subscribe to global doppelganger updates
  useEffect(() => {
    if (!userId) return;
    
    // Initial load
    asyncState.execute(loadUserDoppelganger).catch(console.error);
    
    const handleUpdate = (updates) => {
      setGlobalDoppelgangers(prev => {
        // Merge updates with existing state
        const updated = [...prev];
        updates.forEach(update => {
          const index = updated.findIndex(u => u.userId === update.userId);
          if (index >= 0) {
            updated[index] = { ...updated[index], ...update };
          } else {
            updated.push(update);
          }
        });
        return updated;
      });
    };
    
    const unsubscribe = subscribeToDoppelgangerUpdates(handleUpdate);
    
    return () => {
      if (unsubscribe && typeof unsubscribe === 'function') {
        unsubscribe();
      }
    };
  }, [userId, loadUserDoppelganger]);

  /**
   * Perform a doppelganger action with cooldown management
   * @param {string} actionType - Type of action to perform
   * @param {Object} actionData - Data associated with the action
   * @returns {Promise<Object>} Updated doppelganger data
   */
  const performDoppelgangerAction = useCallback(async (actionType, actionData) => {
    if (!userId) {
      throw new Error(ERROR_MESSAGES.AUTH_REQUIRED);
    }
    
    // Check cooldown
    const actionId = `doppelganger_${actionType}`;
    if (cooldownManager.isOnCooldown(actionId)) {
      throw new Error(`Action ${actionType} is on cooldown`);
    }
    
    // Set cooldown
    cooldownManager.setCooldown(
      actionId, 
      ACTION_COOLDOWNS[actionType] || ACTION_COOLDOWNS.MIRROR_ACTION
    );
    
    const updatedDoppelganger = await updateDoppelgangerAction(userId, actionType, actionData);
    setUserDoppelganger(updatedDoppelganger);
    
    // Reset animation after a delay if needed
    if (updatedDoppelganger?.appearance?.animation !== 'idle') {
      const resetTimer = setTimeout(() => {
        setUserDoppelganger(prev => ({
          ...prev,
          appearance: {
            ...prev?.appearance,
            animation: 'idle',
            size: 'normal'
          }
        }));
      }, 3000);
      
      return () => clearTimeout(resetTimer);
    }
    
    return updatedDoppelganger;
  });

  /**
   * Update the doppelganger's personality traits
   * @param {Object} personalityUpdates - Object containing personality traits to update
   * @returns {Promise<Object>} Updated doppelganger data
   */
  const updatePersonality = useCallback(async (personalityUpdates) => {
    if (!userId) {
      throw new Error(ERROR_MESSAGES.AUTH_REQUIRED);
    }
    
    const actionId = 'doppelganger_update_personality';
    if (cooldownManager.isOnCooldown(actionId)) {
      throw new Error('Personality update is on cooldown');
    }
    
    cooldownManager.setCooldown(actionId, ACTION_COOLDOWNS.UPDATE_PERSONALITY);
    
    const updatedDoppelganger = await updateDoppelgangerAction(userId, 'updatePersonality', personalityUpdates);
    
    setUserDoppelganger(prev => ({
      ...prev,
      ...updatedDoppelganger,
      lastUpdated: new Date().toISOString()
    }));
    
    return updatedDoppelganger;
  }, [userId]);

  /**
   * Get a list of recent doppelganger updates
   * @param {number} limit - Maximum number of doppelgangers to return
   * @returns {Array} Array of doppelganger updates
   */
  const getRecentDoppelgangers = useCallback((limit = 10) => {
    return [...globalDoppelgangers]
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, limit);
  }, [globalDoppelgangers]);

  /**
   * Get a doppelganger by user ID with optional refresh
   * @param {string} targetUserId - ID of the user to get doppelganger for
   * @param {boolean} forceRefresh - Whether to force a fresh fetch
   * @returns {Promise<Object>} The doppelganger data
   */
  const getDoppelgangerByUserId = useCallback(async (targetUserId, forceRefresh = false) => {
    if (!targetUserId) {
      throw new Error('No target user ID provided');
    }
    
    // Check cache first if not forcing refresh
    if (!forceRefresh) {
      const cached = globalDoppelgangers.find(d => d.userId === targetUserId);
      if (cached) return cached;
    }
    
    // Check cooldown
    const actionId = `fetch_doppelganger_${targetUserId}`;
    if (cooldownManager.isOnCooldown(actionId)) {
      throw new Error('Doppelganger fetch is on cooldown');
    }
    
    cooldownManager.setCooldown(actionId, ACTION_COOLDOWNS.FETCH_DOPPELGANGER);
    
    const doppelganger = await fetchDoppelgangerByUserId(targetUserId);
    
    if (!doppelganger) {
      throw new Error('Doppelganger not found');
    }
    
    // Update global state
    setGlobalDoppelgangers(prev => {
      const existingIndex = prev.findIndex(d => d.userId === targetUserId);
      if (existingIndex >= 0) {
        const updated = [...prev];
        updated[existingIndex] = { ...updated[existingIndex], ...doppelganger };
        return updated;
      }
      return [...prev, doppelganger];
    });
    
    return doppelganger;
  }, [globalDoppelgangers]);

  // Context value
  const value = useMemo(() => ({
    // State
    doppelganger: userDoppelganger,
    recentDoppelgangers: getRecentDoppelgangers(),
    loading: asyncState.loading,
    error: asyncState.error,
    
    // Actions
    performAction: asyncState.wrap(performDoppelgangerAction),
    updatePersonality: asyncState.wrap(updatePersonality),
    getDoppelganger: asyncState.wrap(getDoppelgangerByUserId),
    refresh: asyncState.wrap(loadUserDoppelganger),
    getRecentDoppelgangers: getRecentDoppelgangers,
    
    // Cooldown methods
    isActionOnCooldown: (actionType) => 
      cooldownManager.isOnCooldown(`doppelganger_${actionType}`),
    getRemainingCooldown: (actionType) =>
      cooldownManager.getRemainingCooldown(`doppelganger_${actionType}`)
  }), [
    userDoppelganger,
    globalDoppelgangers,
    asyncState,
    performDoppelgangerAction,
    updatePersonality,
    getDoppelgangerByUserId,
    loadUserDoppelganger,
    getRecentDoppelgangers
  ]);

  return (
    <DoppelgangerContext.Provider value={value}>
      {children}
    </DoppelgangerContext.Provider>
  );
};

export default DoppelgangerContext;
