import React, { createContext, useContext, useCallback } from 'react';
import { useChiChiState } from './ChiChiStateContext';

const ChiChiContext = createContext();

/**
 * @deprecated Use useChiChiState() hook directly instead.
 * This context is maintained for backward compatibility.
 */
export const ChiChiProvider = ({ children }) => {
  const {
    // State
    statuses,
    mood,
    isLoading,
    
    // Actions
    addStatus: triggerStatus,
    setMood: updateUserMood,
    
    // Other state values
    ...restState
  } = useChiChiState();
  
  // Format mood to match legacy format
  const userMood = {
    currentMood: mood,
    lastUpdated: restState._lastUpdated
  };
  
  return (
    <ChiChiContext.Provider 
      value={{
        statuses,
        isLoading,
        triggerStatus,
        updateUserMood,
        userMood,
        // Include all other state for backward compatibility
        ...restState
      }}
    >
      {children}
    </ChiChiContext.Provider>
  );
};

/**
 * @deprecated Use useChiChiState() hook directly instead.
 * This hook is maintained for backward compatibility.
 */
export const useChiChi = () => {
  const context = useContext(ChiChiContext);
  if (!context) {
    // Fallback to the new context if the old one isn't available
    return useChiChiState();
  }
  return context;
};

// Re-export the new hook for easier migration
export { useChiChiState } from './ChiChiStateContext';
