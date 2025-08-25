import React, { createContext, useContext, useCallback, useMemo } from 'react';
import { getUserSecrets, updateUserBehavior, unlockSecret } from '../services/firebaseService';
import { secretDefinitions, checkTimeBasedTriggers } from '../data/chiChiSecrets';
import { useAuth } from './AuthContext';
import { ERROR_MESSAGES } from '../shared/constants';
import PropTypes from 'prop-types';
import { useAsyncState } from '../utils/asyncState';

const SecretsContext = createContext();

/**
 * Hook to access the Secrets context
 * @returns {Object} Secrets context value
 * @throws Will throw an error if used outside of a SecretsProvider
 */
export const useSecrets = () => {
  const context = useContext(SecretsContext);
  if (!context) {
    throw new Error('useSecrets must be used within a SecretsProvider');
  }
  return context;
};

/**
 * Provider for managing user secrets and achievements
 */
export const SecretsProvider = ({ children }) => {
  const { user } = useAuth();
  const userId = user?.uid;
  
  // Main state
  const [userSecrets, setUserSecrets] = useState({
    unlockedSecrets: [],
    behaviorCounts: {},
    lastUpdated: null,
  });
  
  const [activeSecret, setActiveSecret] = useState(null);
  
  // Async state management
  const asyncState = useAsyncState();

  // Load user secrets on mount or when user changes
  const loadUserSecrets = useCallback(async () => {
    if (!userId) {
      throw new Error(ERROR_MESSAGES.AUTH_REQUIRED);
    }
    
    const secrets = await getUserSecrets(userId);
    setUserSecrets(secrets);
    
    // Check for time-based secret triggers
    const newSecrets = checkTimeBasedTriggers(secrets);
    if (newSecrets.length > 0) {
      setUserSecrets(prev => ({
        ...prev,
        unlockedSecrets: [...prev.unlockedSecrets, ...newSecrets]
      }));
    }
    
    return secrets;
  }, [userId]);

  // Set up initial load
  useEffect(() => {
    if (userId) {
      asyncState.execute(loadUserSecrets).catch(console.error);
    }
  }, [userId, loadUserSecrets, asyncState]);

  // Check time-based triggers every minute
  useEffect(() => {
    const timeCheckInterval = setInterval(checkTimeBasedSecrets, 60000);
    
    return () => clearInterval(timeCheckInterval);
  }, [userId, loadUserSecrets]);

  /**
   * Track user behavior and check for secret unlocks
   * @param {string} behaviorType - Type of behavior to track
   * @param {number} [increment=1] - Amount to increment the behavior count
   * @returns {Promise<boolean>} True if the behavior was tracked successfully
   */
  const trackBehavior = useCallback(async (behaviorType, increment = 1) => {
    if (!userId) {
      throw new Error(ERROR_MESSAGES.AUTH_REQUIRED);
    }
    
    // Update behavior count
    const updatedSecrets = await updateUserBehavior(userId, behaviorType, increment);
    setUserSecrets(updatedSecrets);
    
    // Check for new secret unlocks
    const newSecrets = checkForNewUnlocks(updatedSecrets);
    
    return { updatedSecrets, newSecrets };
  }, [userId]);

  /**
   * Check for newly unlocked secrets
   * @param {Object} updatedSecrets - The updated secrets object
   */
  const checkForNewUnlocks = useCallback((currentSecrets = userSecrets) => {
    const newUnlocks = [];
    
    // Check each secret definition
    Object.entries(secretDefinitions).forEach(([secretId, definition]) => {
      // Skip if already unlocked
      if (currentSecrets.unlockedSecrets.includes(secretId)) return;
      
      // Check if behavior requirements are met
      const requirementsMet = Object.entries(definition.requirements || {}).every(
        ([behavior, requiredCount]) => {
          const currentCount = currentSecrets.behaviorCounts[behavior] || 0;
          return currentCount >= requiredCount;
        }
      );
      
      if (requirementsMet) {
        newUnlocks.push(secretId);
      }
    });
    
    // Unlock any new secrets
    if (newUnlocks.length > 0) {
      const updatedSecrets = {
        ...currentSecrets,
        unlockedSecrets: [...currentSecrets.unlockedSecrets, ...newUnlocks],
      };
      
      setUserSecrets(updatedSecrets);
      
      // Update Firestore for each new unlock
      if (userId) {
        Promise.all(
          newUnlocks.map(secretId => 
            unlockSecret(userId, secretId, { autoUnlocked: true })
          )
        ).catch(console.error);
      }
      
      return newUnlocks;
    }
    
    return [];
  }, [userSecrets, userId]);

  /**
   * Check and update time-based secret triggers
   */
  const checkTimeBasedSecrets = useCallback(async () => {
    if (!userId) return;
    
    try {
      const timeChecks = checkTimeBasedTriggers();
      const updates = [];
      
      if (timeChecks.isNightOwl) {
        updates.push(trackBehavior('nightOwlSessions', 1));
      }
      
      if (timeChecks.isEarlyBird) {
        updates.push(trackBehavior('earlyBirdSessions', 1));
      }
      
      await Promise.all(updates);
    } catch (err) {
      console.error('Error checking time-based secrets:', err);
      // Don't show error to user for background checks
    }
  }, [trackBehavior, userId]);

  /**
   * Trigger an easter egg secret
   * @param {string} easterEggId - The ID of the easter egg to trigger
   * @param {Object} [easterEggData] - Additional data for the easter egg
   * @returns {Promise<boolean>} True if the easter egg was triggered successfully
   */
  const triggerEasterEgg = useCallback(async (easterEggId, easterEggData = {}) => {
    if (!userId) {
      throw new Error(ERROR_MESSAGES.AUTH_REQUIRED);
    }
    
    if (!easterEggId || typeof easterEggId !== 'string') {
      throw new Error('Invalid easter egg ID');
    }
    
    await unlockSecret(userId, `easter_egg_${easterEggId}`, {
      type: 'easter_egg',
      ...easterEggData,
      triggeredAt: new Date().toISOString(),
    });
    
    // Reload secrets to update local state
    await loadUserSecrets();
    
    return true;
  }, [userId, loadUserSecrets]);

  /**
   * Dismiss the currently active secret
   */
  const dismissActiveSecret = useCallback(() => {
    setActiveSecret(null);
  }, []);

  // Context value
  const value = useMemo(() => ({
    // State
    ...userSecrets,
    activeSecret,
    
    // Loading and error states from asyncState
    loading: asyncState.loading,
    error: asyncState.error,
    
    // Actions
    trackBehavior: asyncState.wrap(trackBehavior),
    triggerEasterEgg: asyncState.wrap(triggerEasterEgg),
    refresh: asyncState.wrap(loadUserSecrets),
    
    // Set active secret for display
    setActiveSecret,
  }), [userSecrets, activeSecret, asyncState, trackBehavior, triggerEasterEgg, loadUserSecrets]);

  return (
    <SecretsContext.Provider value={value}>
      {children}
    </SecretsContext.Provider>
  );
};

SecretsProvider.propTypes = {
  children: PropTypes.node.isRequired,
};

SecretsProvider.defaultProps = {};

export default SecretsContext;
