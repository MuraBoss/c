import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { useAuth } from './AuthContext';
import { startLurkingMonitor, handleEmojiMirror, isPlayfulModeEnabled } from '../services/mischiefService';
import { ERROR_MESSAGES } from '../shared/constants';
import PropTypes from 'prop-types';
import { useAsyncState } from '../utils/asyncState';

export const PlayfulContext = createContext();

/**
 * PlayfulProvider - Manages playful mode and mischief features
 */
export const PlayfulProvider = ({ children, onPlayfulMessage }) => {
  const { user } = useAuth();
  const [isEnabled, setIsEnabled] = useState(true);
  const asyncState = useAsyncState();

  // Check playful mode preference on load
  const checkPlayfulMode = useCallback(async () => {
    if (!user?.uid) {
      throw new Error(ERROR_MESSAGES.AUTH_REQUIRED);
    }
    
    const enabled = await isPlayfulModeEnabled(user.uid);
    setIsEnabled(enabled);
    return enabled;
  }, [user?.uid]);
  
  // Load playful mode preference on mount and when user changes
  useEffect(() => {
    if (user?.uid) {
      asyncState.execute(checkPlayfulMode).catch(console.error);
    }
  }, [user?.uid, checkPlayfulMode, asyncState]);

  // Set up lurking monitor
  useEffect(() => {
    if (!user?.uid || !isEnabled) return;
    
    const handleLurkingResponse = (response) => {
      if (onPlayfulMessage) {
        onPlayfulMessage({
          id: `mischief-${Date.now()}`,
          text: response.message,
          timestamp: new Date(),
          type: 'mischief',
          mischiefType: response.type,
          isFromUser: false,
        });
      }
    };
    
    try {
      const cleanup = startLurkingMonitor(user.uid, handleLurkingResponse);
      return () => {
        if (cleanup && typeof cleanup === 'function') {
          cleanup();
        }
      };
    } catch (err) {
      console.error('Failed to start lurking monitor:', err);
      setError('Failed to initialize mischief monitoring');
    }
  }, [user?.uid, isEnabled, onPlayfulMessage]);

  /**
   * Process outgoing message for emoji mirroring
   * @param {string} message - The message to process
   * @returns {Promise<Object|null>} The mischief response or null if not applicable
   */
  const processOutgoingMessage = useCallback(async (message) => {
    if (!user?.uid || !isEnabled) return null;
    
    if (typeof message !== 'string' || message.trim() === '') {
      return null;
    }

    const response = await handleEmojiMirror(user.uid, message);
    
    if (response && onPlayfulMessage) {
      onPlayfulMessage({
        id: `mischief-${Date.now()}`,
        text: response.message,
        timestamp: new Date(),
        type: 'mischief',
        mischiefType: response.type,
        isFromUser: false,
      });
    }
    
    return response || null;
  }, [user?.uid, isEnabled, onPlayfulMessage]);

  /**
   * Toggle playful mode on/off
   * @param {boolean} enabled - Whether to enable or disable playful mode
   * @returns {Promise<boolean>} True if the operation was successful
   */
  const togglePlayfulMode = useCallback(async (enabled) => {
    if (!user?.uid) {
      throw new Error(ERROR_MESSAGES.AUTH_REQUIRED);
    }
    
    // In a real implementation, this would update user preferences in Firestore
    const newState = typeof enabled === 'boolean' ? enabled : !isEnabled;
    
    // Update local state optimistically
    setIsEnabled(newState);
    
    // Here you would typically update Firestore
    // await updateUserPreferences(user.uid, { playfulMode: newState });
    
    return newState;
  }, [user?.uid]);

  const contextValue = useMemo(() => ({
    // State
    isEnabled,
    
    // Loading and error states from asyncState
    loading: asyncState.loading,
    error: asyncState.error,
    
    // Actions (wrapped with async state handling)
    togglePlayfulMode: asyncState.wrap(togglePlayfulMode),
    processOutgoingMessage: async (message) => {
      try {
        return await processOutgoingMessage(message);
      } catch (error) {
        console.error('Error in processOutgoingMessage:', error);
        return null;
      }
    },
    refresh: asyncState.wrap(checkPlayfulMode),
  }), [isEnabled, asyncState, togglePlayfulMode, processOutgoingMessage, checkPlayfulMode]);

  return (
    <PlayfulContext.Provider value={contextValue}>
      {children}
    </PlayfulContext.Provider>
  );
};

PlayfulProvider.propTypes = {
  children: PropTypes.node.isRequired,
  onPlayfulMessage: PropTypes.func,
};

PlayfulProvider.defaultProps = {
  onPlayfulMessage: null,
};

/**
 * Hook to access the playful context
 * @returns {Object} Playful context value
 * @throws Will throw an error if used outside of a PlayfulProvider
 */
export const usePlayful = () => {
  const context = useContext(PlayfulContext);
  if (!context) {
    throw new Error('usePlayful must be used within a PlayfulProvider');
  }
  return context;
};
