import { useCallback, useRef, useEffect } from 'react';
import { debounce } from 'lodash';

/**
 * Creates a shared state manager that can be used across components
 * @param {string} namespace - Unique namespace for the state
 * @param {*} initialState - Initial state value
 * @returns {Object} - State manager instance
 */
export const createStateManager = (namespace, initialState) => {
  let state = initialState;
  const subscribers = new Set();
  
  const getState = () => state;
  
  const setState = (newState) => {
    state = typeof newState === 'function' ? newState(state) : newState;
    subscribers.forEach(callback => callback(state));
  };
  
  const subscribe = (callback) => {
    subscribers.add(callback);
    return () => subscribers.delete(callback);
  };
  
  return {
    getState,
    setState,
    subscribe,
    namespace
  };
};

/**
 * React hook to use a shared state
 * @param {Object} stateManager - State manager instance from createStateManager
 * @param {Function} [selector] - Optional selector function to derive state
 * @returns {[*, Function]} - [state, setState]
 */
export const useSharedState = (stateManager, selector = state => state) => {
  const [state, setLocalState] = useState(() => selector(stateManager.getState()));
  const selectorRef = useRef(selector);
  const stateRef = useRef(state);
  
  // Update selector ref if it changes
  useEffect(() => {
    selectorRef.current = selector;
  }, [selector]);
  
  // Subscribe to state changes
  useEffect(() => {
    const updateState = () => {
      const newState = selectorRef.current(stateManager.getState());
      if (newState !== stateRef.current) {
        stateRef.current = newState;
        setLocalState(newState);
      }
    };
    
    // Initial state
    updateState();
    
    // Subscribe to updates
    const unsubscribe = stateManager.subscribe(debounce(updateState, 16)); // ~60fps
    
    return () => {
      unsubscribe();
    };
  }, [stateManager]);
  
  // Wrapped setState to use the state manager
  const setState = useCallback((newState) => {
    stateManager.setState(newState);
  }, [stateManager]);
  
  return [state, setState];
};
