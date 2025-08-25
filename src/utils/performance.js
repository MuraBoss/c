import { useCallback, useRef, useMemo } from 'react';
import { debounce, throttle } from 'lodash';

/**
 * Custom hook that returns a memoized version of the callback that only changes if one of the dependencies has changed
 * This is a wrapper around useCallback with automatic dependency tracking
 * 
 * @param {Function} callback - The callback function to memoize
 * @param {Array} deps - The dependencies array
 * @returns {Function} - The memoized callback
 */
export const useMemoizedCallback = (callback, deps = []) => {
  return useCallback(callback, deps);
};

/**
 * Custom hook that returns a memoized value that only changes when the dependencies have changed
 * This is a wrapper around useMemo with automatic dependency tracking
 * 
 * @param {Function} factory - The function that returns the value to memoize
 * @param {Array} deps - The dependencies array
 * @returns {any} - The memoized value
 */
export const useMemoizedValue = (factory, deps = []) => {
  return useMemo(factory, deps);
};

/**
 * Custom hook that returns a debounced version of the callback
 * 
 * @param {Function} callback - The callback function to debounce
 * @param {number} delay - The delay in milliseconds
 * @param {Object} options - The options object
 * @returns {Function} - The debounced callback
 */
export const useDebouncedCallback = (callback, delay = 300, options = {}) => {
  const { leading = false, trailing = true } = options;
  
  const callbackRef = useRef(callback);
  callbackRef.current = callback;
  
  return useMemo(
    () =>
      debounce(
        (...args) => callbackRef.current(...args),
        delay,
        { leading, trailing }
      ),
    [delay, leading, trailing]
  );
};

/**
 * Custom hook that returns a throttled version of the callback
 * 
 * @param {Function} callback - The callback function to throttle
 * @param {number} limit - The time in milliseconds to throttle invocations to
 * @param {Object} options - The options object
 * @returns {Function} - The throttled callback
 */
export const useThrottledCallback = (callback, limit = 300, options = {}) => {
  const { leading = true, trailing = true } = options;
  
  const callbackRef = useRef(callback);
  callbackRef.current = callback;
  
  return useMemo(
    () =>
      throttle(
        (...args) => callbackRef.current(...args),
        limit,
        { leading, trailing }
      ),
    [limit, leading, trailing]
  );
};

/**
 * Custom hook that returns a memoized version of the value that is only recalculated when dependencies change
 * and is cached using a stable reference
 * 
 * @param {Function} factory - The function that returns the value to memoize
 * @param {Array} deps - The dependencies array
 * @returns {any} - The memoized value
 */
export const useStableMemo = (factory, deps = []) => {
  const valueRef = useRef();
  const prevDepsRef = useRef(deps);
  
  const hasChanged = deps.length !== prevDepsRef.current.length || 
    deps.some((dep, i) => !Object.is(dep, prevDepsRef.current[i]));
  
  if (hasChanged) {
    valueRef.current = factory();
    prevDepsRef.current = deps;
  }
  
  return valueRef.current;
};

/**
 * Custom hook that logs when a component renders
 * Useful for debugging performance issues
 * 
 * @param {string} componentName - The name of the component
 * @param {Array} props - The props to log
 */
export const useRenderLogger = (componentName, props = []) => {
  const prevPropsRef = useRef({});
  
  useEffect(() => {
    console.log(`[${componentName}] Rendered`);
    
    const changedProps = Object.entries(props).reduce((acc, [key, value]) => {
      if (prevPropsRef.current[key] !== value) {
        acc[key] = {
          from: prevPropsRef.current[key],
          to: value
        };
      }
      return acc;
    }, {});
    
    if (Object.keys(changedProps).length > 0) {
      console.log(`[${componentName}] Changed props:`, changedProps);
    }
    
    prevPropsRef.current = props;
  });
};

/**
 * Higher-order component that logs when a component renders
 * 
 * @param {React.ComponentType} WrappedComponent - The component to wrap
 * @returns {React.ComponentType} - The wrapped component with logging
 */
export const withRenderLogger = (WrappedComponent) => {
  return function WithRenderLogger(props) {
    useRenderLogger(WrappedComponent.displayName || WrappedComponent.name, props);
    return <WrappedComponent {...props} />;
  };
};
