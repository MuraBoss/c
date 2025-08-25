import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { debounce } from 'lodash';
import { doc, onSnapshot, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../config/firebase';
import { useAuth } from './AuthContext';

// Default state
const DEFAULT_STATE = {
  // Core State
  mood: 'neutral', // happy, hype, shy, salty, neutral
  energy: 100, // 0-100
  affinity: 0, // 0-1000
  level: 1,
  xp: 0,
  xpToNextLevel: 100,
  
  // Status System
  statuses: [],
  lastStatus: null,
  statusCooldown: 0, // Cooldown in milliseconds
  
  // Settings
  settings: {
    reactionsEnabled: true,
    mischiefEnabled: true,
    pgMode: true,
    doppelgangerEnabled: false,
    doppelgangerRate: 30, // 0-100%
    statusFrequency: 30, // Minutes between status updates
  },
  
  // Secrets
  unlockedSecrets: [],
  lastActive: null,
  
  // System
  _lastUpdated: null,
  _pendingWrites: 0,
  _isLoading: false,
  _error: null,
};

const ChiChiStateContext = createContext();

// Helper function to check if a status should be shown
const shouldShowStatus = (mood) => {
  // Add any mood-based logic for status frequency
  return true; // Default to showing status
};

export const ChiChiStateProvider = ({ children }) => {
  const { user } = useAuth();
  const [state, setState] = useState(DEFAULT_STATE);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);

  // Load state from Firestore on mount and user change
  useEffect(() => {
    if (!user) return;
    
    setIsLoading(true);
    const userRef = doc(db, 'users', user.uid, 'chichi', 'state');
    
    const unsubscribe = onSnapshot(userRef, (doc) => {
      if (doc.exists()) {
        setState(prev => ({
          ...DEFAULT_STATE,
          ...doc.data(),
          _lastUpdated: doc.data()._lastUpdated?.toDate() || new Date(),
        }));
      } else {
        // Initialize new user state
        const initialState = { ...DEFAULT_STATE, _lastUpdated: new Date() };
        setDoc(userRef, initialState);
        setState(initialState);
      }
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  // Debounced sync to Firestore
  const syncToFirestore = useCallback(debounce(async (newState) => {
    if (!user) return;
    
    try {
      setIsSyncing(true);
      const userRef = doc(db, 'users', user.uid, 'chichi', 'state');
      await setDoc(userRef, {
        ...newState,
        _lastUpdated: serverTimestamp(),
      }, { merge: true });
    } catch (error) {
      console.error('Error syncing ChiChi state:', error);
      // TODO: Implement retry logic with exponential backoff
    } finally {
      setIsSyncing(false);
    }
  }, 1000), [user]);

  // Update state and sync to Firestore
  const updateState = useCallback((updates) => {
    setState(prev => {
      const newState = {
        ...prev,
        ...updates,
        _pendingWrites: prev._pendingWrites + 1,
      };
      syncToFirestore(newState);
      return newState;
    });
  }, [syncToFirestore]);

  // Energy management
  const modifyEnergy = useCallback((amount) => {
    updateState({
      energy: Math.min(100, Math.max(0, state.energy + amount)),
    });
  }, [state.energy, updateState]);

  // Mood management
  const setMood = useCallback((mood, duration = null) => {
    updateState({ mood });
    
    if (duration) {
      setTimeout(() => {
        updateState({ mood: 'neutral' });
      }, duration);
    }
  }, [updateState]);

  // XP and Level management
  const addXP = useCallback((amount) => {
    const newXP = state.xp + amount;
    const xpToNextLevel = calculateXPForLevel(state.level);
    
    if (newXP >= xpToNextLevel) {
      // Level up!
      updateState({
        level: state.level + 1,
        xp: newXP - xpToNextLevel,
        xpToNextLevel: calculateXPForLevel(state.level + 1),
      });
    } else {
      updateState({ xp: newXP });
    }
  }, [state.xp, state.level, updateState]);

  // Helper function to calculate XP needed for next level
  const calculateXPForLevel = (level) => {
    return Math.floor(100 * Math.pow(1.2, level - 1));
  };

  // Status Management
  const addStatus = useCallback(async (context, metadata = {}) => {
    if (!user?.uid || !shouldShowStatus(state.mood)) {
      return null;
    }

    try {
      const newStatus = {
        id: Date.now().toString(),
        userId: user.uid,
        context,
        timestamp: new Date(),
        ...metadata
      };

      updateState({
        statuses: [newStatus, ...state.statuses].slice(0, 20), // Keep only the 20 most recent
        lastStatus: new Date(),
        statusCooldown: state.settings.statusFrequency * 60 * 1000 // Convert minutes to ms
      });

      return newStatus.id;
    } catch (error) {
      console.error('Failed to add status:', error);
      updateState({ _error: error.message });
      return null;
    }
  }, [user?.uid, state.mood, state.statuses, state.settings.statusFrequency, updateState]);

  // Update settings with validation
  const updateSettings = useCallback((newSettings) => {
    updateState({
      settings: {
        ...state.settings,
        ...newSettings,
        // Ensure rate limits are within bounds
        doppelgangerRate: Math.min(100, Math.max(0, newSettings.doppelgangerRate ?? state.settings.doppelgangerRate)),
        statusFrequency: Math.max(1, newSettings.statusFrequency ?? state.settings.statusFrequency)
      }
    });
  }, [state.settings, updateState]);

  // Toggle settings with validation
  const toggleSetting = useCallback((setting) => {
    updateSettings({ [setting]: !state.settings[setting] });
  }, [state.settings, updateSettings]);

  // Unlock secret
  const unlockSecret = useCallback((secretId) => {
    if (!state.unlockedSecrets.includes(secretId)) {
      updateState({
        unlockedSecrets: [...state.unlockedSecrets, secretId],
      });
      return true;
    }
    return false;
  }, [state.unlockedSecrets, updateState]);

  return (
    <ChiChiStateContext.Provider
      value={{
        // State
        ...state,
        isLoading,
        isSyncing,
        
        // Core Actions
        updateState,
        modifyEnergy,
        setMood,
        addXP,
        
        // Status Management
        addStatus,
        updateSettings,
        
        // Settings & Features
        toggleSetting,
        unlockSecret,
      }}
    >
      {children}
    </ChiChiStateContext.Provider>
  );
};

export const useChiChiState = () => {
  const context = useContext(ChiChiStateContext);
  if (!context) {
    throw new Error('useChiChiState must be used within a ChiChiStateProvider');
  }
  return context;
};
