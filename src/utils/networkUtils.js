import { getNetworkStateAsync } from 'expo-network';
import * as Haptics from 'expo-haptics';
import { Alert } from 'react-native';

// Default fetch timeout in milliseconds
const DEFAULT_TIMEOUT = 10000;
// Maximum number of retries for failed requests
const MAX_RETRIES = 2;
// Base delay between retries in milliseconds
const RETRY_DELAY = 1000;

/**
 * Check if the device has an active internet connection
 * @returns {Promise<boolean>} True if connected, false otherwise
 */
export const isConnected = async () => {
  try {
    const networkState = await getNetworkStateAsync();
    return networkState.isConnected && networkState.isInternetReachable !== false;
  } catch (error) {
    console.error('Error checking network state:', error);
    return false;
  }
};

/**
 * Perform a fetch request with retry logic and timeout
 * @param {string} url - The URL to fetch
 * @param {Object} options - Fetch options
 * @param {number} retries - Number of retries remaining
 * @returns {Promise<Response>} The fetch response
 */
export const fetchWithRetry = async (url, options = {}, retries = MAX_RETRIES) => {
  const { timeout = DEFAULT_TIMEOUT, ...fetchOptions } = options;
  
  // Create a timeout promise that rejects after the specified timeout
  const timeoutPromise = new Promise((_, reject) => {
    setTimeout(() => reject(new Error('Request timed out')), timeout);
  });
  
  try {
    // Race the fetch against the timeout
    const response = await Promise.race([
      fetch(url, fetchOptions),
      timeoutPromise
    ]);
    
    // If the response is not ok, throw an error
    if (!response.ok) {
      const error = new Error(`HTTP error! status: ${response.status}`);
      error.status = response.status;
      throw error;
    }
    
    return response;
  } catch (error) {
    // If we have retries left, retry with exponential backoff
    if (retries > 0) {
      const delay = RETRY_DELAY * Math.pow(2, MAX_RETRIES - retries);
      console.warn(`Retrying request to ${url} in ${delay}ms (${retries} retries left)`);
      
      // Wait for the delay
      await new Promise(resolve => setTimeout(resolve, delay));
      
      // Retry the request
      return fetchWithRetry(url, options, retries - 1);
    }
    
    // No more retries, throw the error
    throw error;
  }
};

/**
 * Fetch JSON data with retry and timeout
 * @param {string} url - The URL to fetch
 * @param {Object} options - Fetch options
 * @param {boolean} showError - Whether to show error alerts
 * @returns {Promise<Object>} The parsed JSON response
 */
export const fetchJSON = async (url, options = {}, showError = true) => {
  try {
    // Check network connectivity
    const connected = await isConnected();
    if (!connected) {
      throw new Error('No internet connection');
    }
    
    // Set default headers
    const defaultHeaders = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    };
    
    // Merge headers
    const headers = {
      ...defaultHeaders,
      ...(options.headers || {})
    };
    
    // Make the request
    const response = await fetchWithRetry(url, {
      ...options,
      headers
    });
    
    // Parse and return the JSON response
    return await response.json();
  } catch (error) {
    console.error('Error fetching JSON:', error);
    
    // Show error alert if enabled
    if (showError) {
      const errorMessage = error.message || 'Failed to fetch data';
      Alert.alert('Error', errorMessage);
      
      // Haptic feedback for error
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
    
    // Re-throw the error for the caller to handle
    throw error;
  }
};

/**
 * Simple in-memory cache implementation
 */
const cache = new Map();
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

/**
 * Fetch data with caching
 * @param {string} key - Cache key
 * @param {Function} fetchFn - Function that returns a promise with the data
 * @param {number} ttl - Time to live in milliseconds
 * @returns {Promise<any>} Cached or fresh data
 */
export const fetchWithCache = async (key, fetchFn, ttl = CACHE_DURATION) => {
  const now = Date.now();
  const cached = cache.get(key);
  
  // Return cached data if it exists and isn't expired
  if (cached && (now - cached.timestamp < ttl)) {
    return cached.data;
  }
  
  // Otherwise, fetch fresh data
  try {
    const data = await fetchFn();
    
    // Update cache
    cache.set(key, {
      data,
      timestamp: now
    });
    
    return data;
  } catch (error) {
    // If there's an error but we have cached data, return that
    if (cached) {
      console.warn('Using cached data due to fetch error:', error);
      return cached.data;
    }
    
    // Otherwise, re-throw the error
    throw error;
  }
};

/**
 * Clear the cache for a specific key or all keys
 * @param {string} [key] - Optional key to clear. If not provided, clears all cache.
 */
export const clearCache = (key) => {
  if (key) {
    cache.delete(key);
  } else {
    cache.clear();
  }
};

export default {
  isConnected,
  fetchWithRetry,
  fetchJSON,
  fetchWithCache,
  clearCache,
};
