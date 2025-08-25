import { ERROR_MESSAGES, LOADING_STATES } from '../shared/constants';

/**
 * Custom hook to manage async operation state
 * @returns {Object} Async state and handlers
 */
export const useAsyncState = () => {
  const [loadingState, setLoadingState] = useState(LOADING_STATES.IDLE);
  const [error, setError] = useState(null);

  /**
   * Execute an async operation with loading and error handling
   * @param {Function} asyncFn - The async function to execute
   * @param {Object} options - Additional options
   * @param {boolean} [options.throwOnError] - Whether to throw errors instead of returning them
   * @returns {Promise<{data: *, error: Error|null}>} The result of the async operation
   */
  const execute = useCallback(async (asyncFn, { throwOnError = false } = {}) => {
    setLoadingState(LOADING_STATES.LOADING);
    setError(null);

    try {
      const result = await asyncFn();
      setLoadingState(LOADING_STATES.SUCCEEDED);
      return { data: result, error: null };
    } catch (err) {
      console.error('Async operation failed:', err);
      const error = err instanceof Error ? err : new Error(err?.message || ERROR_MESSAGES.UNKNOWN);
      setError(error);
      setLoadingState(LOADING_STATES.FAILED);
      
      if (throwOnError) {
        throw error;
      }
      return { data: null, error };
    }
  }, []);

  /**
   * Reset the async state
   */
  const reset = useCallback(() => {
    setLoadingState(LOADING_STATES.IDLE);
    setError(null);
  }, []);

  return {
    // State
    loading: loadingState === LOADING_STATES.LOADING,
    loadingState,
    error,
    
    // Actions
    execute,
    reset,
    setError,
    setLoadingState,
    
    // Helper methods
    isIdle: loadingState === LOADING_STATES.IDLE,
    isLoading: loadingState === LOADING_STATES.LOADING,
    isSuccess: loadingState === LOADING_STATES.SUCCEEDED,
    isError: loadingState === LOADING_STATES.FAILED,
  };
};

/**
 * Higher-order function to create an async action with loading and error handling
 * @param {Function} asyncFn - The async function to wrap
 * @param {Object} options - Configuration options
 * @returns {Function} Wrapped function with loading and error handling
 */
export const withAsyncHandler = (asyncFn, options = {}) => {
  return async (...args) => {
    const { onStart, onSuccess, onError, onFinally } = options;
    
    try {
      onStart?.();
      const result = await asyncFn(...args);
      onSuccess?.(result);
      return { data: result, error: null };
    } catch (error) {
      console.error('Async handler error:', error);
      onError?.(error);
      return { data: null, error };
    } finally {
      onFinally?.();
    }
  };
};

/**
 * Create a context with async state management
 * @param {string} contextName - Name of the context for error messages
 * @returns {Object} Context and provider
 */
export const createAsyncContext = (contextName) => {
  const Context = createContext();
  
  const Provider = ({ children }) => {
    const asyncState = useAsyncState();
    
    const value = useMemo(() => ({
      ...asyncState,
      // Add any additional context-specific methods here
    }), [asyncState]);
    
    return (
      <Context.Provider value={value}>
        {children}
      </Context.Provider>
    );
  };
  
  Provider.propTypes = {
    children: PropTypes.node.isRequired,
  };
  
  const useAsyncContext = () => {
    const context = useContext(Context);
    if (!context) {
      throw new Error(`use${contextName} must be used within a ${contextName}Provider`);
    }
    return context;
  };
  
  return [Provider, useAsyncContext];
};
