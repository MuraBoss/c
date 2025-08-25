import { db } from '../../config/firebase';
import { collection, doc, setDoc, getDoc, getDocs, query, where, orderBy, limit, serverTimestamp } from 'firebase/firestore';

const CACHE_DURATION = 30 * 60 * 1000; // 30 minutes in milliseconds
const FEED_COLLECTION = 'nebulaZoeFeed';
const CACHE_METADATA_DOC = 'cacheMetadata';
const LIVE_MATCHES_DOC = 'liveMatches';

/**
 * Saves feed items to Firestore with a timestamp
 * @param {Array} items - Array of feed items to cache
 * @returns {Promise<void>}
 */
export const cacheFeedItems = async (items) => {
  if (!items || !items.length) return;
  
  const batch = [];
  const timestamp = serverTimestamp();
  
  // Add each item to the batch
  items.forEach(item => {
    if (!item.id) return; // Skip items without an ID
    
    const itemRef = doc(db, FEED_COLLECTION, item.id);
    batch.push(
      setDoc(itemRef, {
        ...item,
        cachedAt: timestamp,
        // Ensure we don't nest these fields
        id: undefined,
        _id: item.id,
      }, { merge: true })
    );
  });
  
  // Update cache metadata
  const metadataRef = doc(db, FEED_COLLECTION, CACHE_METADATA_DOC);
  batch.push(
    setDoc(metadataRef, {
      lastUpdated: timestamp,
      itemCount: items.length,
    }, { merge: true })
  );
  
  try {
    await Promise.all(batch);
    console.log(`Cached ${items.length} feed items`);
  } catch (error) {
    console.error('Error caching feed items:', error);
    throw error;
  }
};

/**
 * Retrieves cached feed items from Firestore
 * @param {Object} options - Options for filtering
 * @param {string} options.game - Filter by game
 * @param {number} options.limit - Maximum number of items to return
 * @param {string} options.type - Filter by item type ('match' or 'article')
 * @returns {Promise<Array>} - Array of cached feed items
 */
export const getCachedFeedItems = async ({ game, limit: limitCount = 20, type } = {}) => {
  try {
    let q = collection(db, FEED_COLLECTION);
    const conditions = [];
    
    // Don't include the metadata document in queries
    conditions.push(where('_id', '!=', CACHE_METADATA_DOC));
    
    if (game) {
      conditions.push(where('game', '==', game));
    }
    
    if (type) {
      conditions.push(where('sourceType', '==', type));
    }
    
    // Build the query
    q = query(
      q,
      ...conditions,
      orderBy('timestamp', 'desc'),
      limit(limitCount)
    );
    
    const querySnapshot = await getDocs(q);
    const items = [];
    
    querySnapshot.forEach(doc => {
      const data = doc.data();
      // Skip if the cache is too old (optional, can be handled by client)
      const cacheAge = new Date() - data.cachedAt?.toDate();
      if (cacheAge > CACHE_DURATION * 2) return;
      
      items.push({
        ...data,
        id: data._id, // Restore the original ID
        _id: undefined,
      });
    });
    
    return items;
  } catch (error) {
    console.error('Error getting cached feed items:', error);
    return [];
  }
};

/**
 * Checks if the cache is stale and needs to be refreshed
 * @returns {Promise<{isStale: boolean, lastUpdated: Date}>}
 */
export const isCacheStale = async () => {
  try {
    const metadataRef = doc(db, FEED_COLLECTION, CACHE_METADATA_DOC);
    const docSnap = await getDoc(metadataRef);
    
    if (!docSnap.exists()) {
      return { isStale: true, lastUpdated: null };
    }
    
    const data = docSnap.data();
    const lastUpdated = data.lastUpdated?.toDate();
    const cacheAge = lastUpdated ? Date.now() - lastUpdated.getTime() : Infinity;
    
    return {
      isStale: cacheAge > CACHE_DURATION,
      lastUpdated,
    };
  } catch (error) {
    console.error('Error checking cache status:', error);
    return { isStale: true, lastUpdated: null };
  }
};

/**
 * Clears all cached feed items
 * @returns {Promise<void>}
 */
export const clearCache = async () => {
  // Note: In a real app, you'd want to implement this with batched deletes
  // or a Cloud Function for large collections
  console.warn('Clear cache not fully implemented - use with caution');
  
  // This is a placeholder - in production, you'd want to implement proper batch deletion
  // or use a Cloud Function to handle large deletions
  try {
    const q = query(collection(db, FEED_COLLECTION));
    const querySnapshot = await getDocs(q);
    
    const batch = [];
    querySnapshot.forEach(doc => {
      batch.push(doc.ref.delete());
    });
    
    await Promise.all(batch);
    console.log(`Cleared ${batch.length} cached items`);
  } catch (error) {
    console.error('Error clearing cache:', error);
    throw error;
  }
};

// Cache live matches to Firestore
export const cacheLiveMatches = async (matches) => {
  if (!matches || !matches.length) return;
  
  try {
    const liveMatchesRef = doc(db, FEED_COLLECTION, LIVE_MATCHES_DOC);
    await setDoc(liveMatchesRef, {
      matches,
      updatedAt: serverTimestamp(),
    }, { merge: true });
    
    console.log(`Cached ${matches.length} live matches`);
  } catch (error) {
    console.error('Error caching live matches:', error);
    throw error;
  }
};

// Get cached live matches from Firestore
export const getCachedLiveMatches = async () => {
  try {
    const liveMatchesRef = doc(db, FEED_COLLECTION, LIVE_MATCHES_DOC);
    const docSnap = await getDoc(liveMatchesRef);
    
    if (!docSnap.exists()) return [];
    
    const data = docSnap.data();
    return data.matches || [];
  } catch (error) {
    console.error('Error getting cached live matches:', error);
    return [];
  }
};

export default {
  cacheFeedItems,
  getCachedFeedItems,
  isCacheStale,
  clearCache,
  cacheLiveMatches,
  getCachedLiveMatches,
};
