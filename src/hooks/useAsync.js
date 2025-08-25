import { useState, useCallback } from 'react';

/**
 * A custom hook to handle async operations with loading and error states
 * @param {Function} asyncFunction - The async function to execute
 * @param {Object} options - Configuration options
 * @param {boolean} options.initialLoading - Initial loading state (default: false)
 * @param {Function} options.onSuccess - Callback on successful execution
 * @param {Function} options.onError - Callback on error
 * @returns {Object} - The async state and control functions
 */
const useAsync = (asyncFunction, options = {}) => {
  const { 
    initialLoading = false, 
    onSuccess, 
    onError 
  } = options;

  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(initialLoading);

  /**
   * Execute the async function with proper state management
   * @param {...any} args - Arguments to pass to the async function
   * @returns {Promise<{data: any, error: Error | null}>} - The result of the async operation
   */
  const execute = useCallback(async (...args) => {
    try {
      setIsLoading(true);
      setError(null);
      
      const result = await asyncFunction(...args);
      setData(result);
      
      if (onSuccess) {
        onSuccess(result);
      }
      
      return { data: result, error: null };
    } catch (err) {
      console.error('Async operation failed:', err);
      setError(err);
      
      if (onError) {
        onError(err);
      }
      
      return { data: null, error: err };
    } finally {
      setIsLoading(false);
    }
  }, [asyncFunction, onSuccess, onError]);

  /**
   * Reset the hook state
   */
  const reset = useCallback(() => {
    setData(null);
    setError(null);
    setIsLoading(initialLoading);
  }, [initialLoading]);

  return {
    // State
    data,
    error,
    isLoading,
    
    // Controls
    execute,
    reset,
    
    // Aliases for convenience
    isError: error !== null,
    isSuccess: !isLoading && error === null && data !== null,
    
    // For conditional rendering
    status: isLoading ? 'loading' : error ? 'error' : 'success',
  };
};

export default useAsync;
