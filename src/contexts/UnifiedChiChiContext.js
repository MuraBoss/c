import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { debounce } from 'lodash';
import { doc, onSnapshot, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../config/firebase';
import { useAuth } from './AuthContext';
import { ERROR_MESSAGES, LOADING_STATES } from '../shared/constants';
import PropTypes from 'prop-types';

/** @typedef {import('firebase/firestore').DocumentData} DocumentData */

/**
 * @typedef {Object} ChiChiSettings
 * @property {boolean} reactionsEnabled - Whether reactions are enabled
 * @property {boolean} mischiefEnabled - Whether mischief mode is enabled
 * @property {boolean} pgMode - Whether PG mode is enabled
 * @property {boolean} doppelgangerEnabled - Whether doppelganger feature is enabled
 * @property {number} doppelgangerRate - Doppelganger appearance rate (0-100%)
 * @property {number} statusFrequency - Minutes between status updates
 */

/**
 * @typedef {Object} ChiChiState
 * @property {string} mood - Current mood (happy, hype, shy, salty, neutral)
 * @property {number} energy - Energy level (0-100)
 * @property {number} affinity - Affinity level (0-1000)
 * @property {number} level - Current level
 * @property {number} xp - Current XP
 * @property {number} xpToNextLevel - XP needed for next level
 * @property {Array<Object>} statuses - Active status effects
 * @property {Object|null} lastStatus - Last status update
 * @property {number} statusCooldown - Cooldown in milliseconds
 * @property {ChiChiSettings} settings - Chi-Chi settings
 * @property {string[]} unlockedSecrets - List of unlocked secret IDs
 * @property {Object.<string, number>} behaviorCounts - Count of different behaviors
 * @property {string|null} _lastUpdated - ISO timestamp of last update
 * @property {number} _pendingWrites - Number of pending writes
 * @property {boolean} _isLoading - Whether data is loading
 * @property {Error|null} _error - Any error that occurred
 */

/**
 * @typedef {Object} ChiChiContextValue
 * @property {ChiChiState} state - Current Chi-Chi state
 * @property {boolean} loading - Whether data is loading
 * @property {Error|null} error - Any error that occurred
 * @property {Function} updateMood - Update Chi-Chi's mood
 * @property {Function} updateEnergy - Update Chi-Chi's energy
 * @property {Function} addXP - Add XP to Chi-Chi
 * @property {Function} addStatus - Add a status effect
 * @property {Function} removeStatus - Remove a status effect
 * @property {Function} updateSettings - Update Chi-Chi's settings
 * @property {Function} unlockSecret - Unlock a secret
 * @property {Function} trackBehavior - Track a behavior occurrence
 * @property {Function} refresh - Refresh Chi-Chi's state
 */

/** @type {ChiChiState} */
const DEFAULT_STATE = {
  // Core State
  mood: 'neutral',
  energy: 100,
  affinity: 0,
  level: 1,
  xp: 0,
  xpToNextLevel: 100,
  
  // Status System
  statuses: [],
  lastStatus: null,
  statusCooldown: 0,
  
  // Settings
  settings: {
    reactionsEnabled: true,
    mischiefEnabled: true,
    pgMode: true,
    doppelgangerEnabled: false,
    doppelgangerRate: 30,
    statusFrequency: 30,
  },
  
  // Secrets & Achievements
  unlockedSecrets: [],
  behaviorCounts: {},
  
  // System
  _lastUpdated: null,
  _pendingWrites: 0,
  _isLoading: true,
  _error: null,
};

/** @type {React.Context<ChiChiContextValue>} */
const UnifiedChiChiContext = createContext({
  state: DEFAULT_STATE,
  loading: true,
  error: null,
  updateMood: () => {},
  updateEnergy: () => {},
  addXP: () => {},
  addStatus: () => {},
  removeStatus: () => {},
  updateSettings: () => {},
  unlockSecret: () => {},
  trackBehavior: () => {},
  refresh: () => {},
});

/**
 * Unified ChiChi State Provider
 * Combines functionality from ChiChiStateContext and ChiChiContext
 */
export const UnifiedChiChiProvider = ({ children }) => {
  const { user } = useAuth();
  const [state, setState] = useState(DEFAULT_STATE);
  const [isSyncing, setIsSyncing] = useState(false);

  // Load state from Firestore on mount and user change
  useEffect(() => {
    if (!user?.uid) {
      setState(prev => ({ ...prev, _isLoading: false }));
      return;
    }
    
    const userRef = doc(db, 'users', user.uid, 'chichi', 'state');
    const unsubscribe = onSnapshot(
      userRef,
      (doc) => {
        if (doc.exists()) {
          setState(prev => ({
            ...DEFAULT_STATE,
            ...doc.data(),
            _isLoading: false,
            _lastUpdated: new Date().toISOString()
          }));
        } else {
          // Initialize with default state if no document exists
          setState(prev => ({
            ...DEFAULT_STATE,
            _isLoading: false,
            _lastUpdated: new Date().toISOString()
          }));
        }
      },
      (error) => {
        console.error('Error loading ChiChi state:', error);
        setState(prev => ({
          ...prev,
          _error: ERROR_MESSAGES.LOAD_FAILED,
          _isLoading: false
        }));
      }
    );

    return () => unsubscribe();
  }, [user?.uid]);

  // Debounced state update to Firestore
  const updateFirestore = useMemo(
    () =>
      debounce(async (updates) => {
        if (!user?.uid || state._pendingWrites === 0) return;
        
        try {
          setIsSyncing(true);
          const userRef = doc(db, 'users', user.uid, 'chichi', 'state');
          await setDoc(
            userRef,
            {
              ...updates,
              _lastUpdated: serverTimestamp(),
            },
            { merge: true }
          );
        } catch (error) {
          console.error('Error updating ChiChi state:', error);
          // Consider adding retry logic here
        } finally {
          setIsSyncing(false);
        }
      }, 1000),
    [user?.uid, state._pendingWrites]
  );

  // Update local and remote state
  const updateState = useCallback(
    (updates) => {
      setState((prev) => {
        const newState = {
          ...prev,
          ...updates,
          _pendingWrites: prev._pendingWrites + 1,
        };
        
        // Schedule Firestore update
        updateFirestore(updates);
        
        return newState;
      });
    },
    [updateFirestore]
  );

  // Update mood
  const setMood = useCallback(
    (newMood) => {
      if (!['happy', 'hype', 'shy', 'salty', 'neutral'].includes(newMood)) {
        console.warn(`Invalid mood: ${newMood}`);
        return;
      }
      updateState({ mood: newMood });
    },
    [updateState]
  );

  // Add XP
  const addXP = useCallback(
    (amount) => {
      const xpAmount = Number(amount) || 0;
      if (xpAmount <= 0) return;

      setState((prev) => {
        const newXP = prev.xp + xpAmount;
        const xpForNextLevel = 100 * Math.pow(2, prev.level - 1);
        let level = prev.level;
        let xpToNextLevel = xpForNextLevel - (newXP % xpForNextLevel);
        
        // Check for level up
        if (newXP >= xpForNextLevel) {
          level += Math.floor(newXP / xpForNextLevel);
          xpToNextLevel = 100 * Math.pow(2, level - 1);
        }

        return {
          ...prev,
          xp: newXP,
          level,
          xpToNextLevel,
          _pendingWrites: prev._pendingWrites + 1,
        };
      });
    },
    []
  );

  // Add status
  const addStatus = useCallback(
    (status) => {
      const now = Date.now();
      if (state.lastStatus && now - state.lastStatus < state.statusCooldown) {
        console.warn('Status update on cooldown');
        return false;
      }

      const newStatus = {
        id: `status-${now}`,
        text: status,
        timestamp: now,
      };

      updateState({
        statuses: [...state.statuses.slice(-9), newStatus], // Keep last 10 statuses
        lastStatus: now,
      });

      return true;
    },
    [state.statuses, state.lastStatus, state.statusCooldown, updateState]
  );

  // Toggle setting
  const toggleSetting = useCallback(
    (setting) => {
      if (state.settings[setting] === undefined) {
        console.warn(`Invalid setting: ${setting}`);
        return;
      }
      
      updateState({
        settings: {
          ...state.settings,
          [setting]: !state.settings[setting],
        },
      });
    },
    [state.settings, updateState]
  );

  // Unlock secret
  const unlockSecret = useCallback(
    (secretId) => {
      if (!state.unlockedSecrets.includes(secretId)) {
        updateState({
          unlockedSecrets: [...state.unlockedSecrets, secretId],
        });
        return true;
      }
      return false;
    },
    [state.unlockedSecrets, updateState]
  );

  // Track behavior
  const trackBehavior = useCallback(
    (behaviorType, increment = 1) => {
      const newCount = (state.behaviorCounts[behaviorType] || 0) + increment;
      updateState({
        behaviorCounts: {
          ...state.behaviorCounts,
          [behaviorType]: newCount,
        },
      });
      return newCount;
    },
    [state.behaviorCounts, updateState]
  );

  // Context value
  const contextValue = useMemo(
    () => ({
      // State
      ...state,
      
      // Computed values
      isLoading: state._isLoading,
      error: state._error,
      isSyncing,
      userMood: {
        currentMood: state.mood,
        lastUpdated: state._lastUpdated,
      },
      
      // Actions
      updateState,
      setMood,
      addXP,
      addStatus,
      toggleSetting,
      unlockSecret,
      trackBehavior,
      
      // Aliases for backward compatibility
      triggerStatus: addStatus,
      updateUserMood: setMood,
    }),
    [state, isSyncing, updateState, setMood, addXP, addStatus, toggleSetting, unlockSecret, trackBehavior]
  );

  return (
    <UnifiedChiChiContext.Provider value={contextValue}>
      {children}
    </UnifiedChiChiContext.Provider>
  );
};

UnifiedChiChiProvider.propTypes = {
  children: PropTypes.node.isRequired,
};

/**
 * Hook to access the unified ChiChi context
 */
/**
 * Hook to access the unified ChiChi context
 * @returns {ChiChiContextValue} The ChiChi context value
 * @throws {Error} If used outside of a UnifiedChiChiProvider
 */
export const useChiChi = () => {
  const context = useContext(UnifiedChiChiContext);
  if (!context) {
    throw new Error('useChiChi must be used within a UnifiedChiChiProvider');
  }
  return context;
};

// For backward compatibility
export const useChiChiState = useChiChi;

export default UnifiedChiChiContext;
