import { useCallback, useEffect, useRef } from 'react';
import FastImage from 'react-native-fast-image';

/**
 * Hook to prefetch images for better performance
 * @param {Array} imageUris - Array of image URIs to prefetch
 * @param {Object} options - Options for prefetching
 * @param {number} options.priority - Priority of the prefetch (low, normal, high)
 * @param {boolean} options.autoPrefetch - Whether to prefetch automatically when the component mounts
 * @returns {Object} - Methods to control prefetching
 */
const useImagePrefetch = (imageUris = [], { 
  priority = FastImage.priority.normal,
  autoPrefetch = true 
} = {}) => {
  const prefetched = useRef(new Set());
  
  /**
   * Prefetch a single image
   * @param {string} uri - The image URI to prefetch
   */
  const prefetchImage = useCallback(async (uri) => {
    if (!uri || prefetched.current.has(uri)) return;
    
    try {
      await FastImage.preload([{ uri, priority }]);
      prefetched.current.add(uri);
    } catch (error) {
      console.warn(`Failed to prefetch image: ${uri}`, error);
    }
  }, [priority]);

  /**
   * Prefetch multiple images
   * @param {Array} uris - Array of image URIs to prefetch
   */
  const prefetchImages = useCallback(async (uris = []) => {
    if (!Array.isArray(uris)) return;
    
    const prefetchPromises = uris
      .filter(uri => uri && !prefetched.current.has(uri))
      .map(uri => prefetchImage(uri));
    
    await Promise.all(prefetchPromises);
  }, [prefetchImage]);

  /**
   * Clear the prefetch cache
   */
  const clearPrefetchCache = useCallback(() => {
    prefetched.current.clear();
  }, []);

  // Auto-prefetch on mount if enabled
  useEffect(() => {
    if (autoPrefetch && Array.isArray(imageUris)) {
      prefetchImages(imageUris);
    }
    
    return () => {
      // Clean up if needed
    };
  }, [imageUris, autoPrefetch, prefetchImages]);

  return {
    prefetchImage,
    prefetchImages,
    clearPrefetchCache,
    isPrefetched: (uri) => uri ? prefetched.current.has(uri) : false,
  };
};

export default useImagePrefetch;
