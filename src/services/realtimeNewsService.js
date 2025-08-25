import { db } from '../config/firebase';
import { collection, query, where, orderBy, onSnapshot, limit, doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { fetchNewsApiArticles } from './newsApiService';
import { NEWS_API_CONFIG } from '../config/newsApi';

const CACHE_TTL = 15 * 60 * 1000; // 15 minutes

// Initialize cache collection
const getCacheRef = (category, region) => {
  return doc(db, 'newsCache', `${category}_${region || 'global'}`);
};

// Save news to Firestore cache
const saveToCache = async (category, region, articles) => {
  try {
    const cacheRef = getCacheRef(category, region);
    await setDoc(cacheRef, {
      articles,
      updatedAt: serverTimestamp(),
      category,
      region,
      ttl: new Date(Date.now() + CACHE_TTL)
    }, { merge: true });
  } catch (error) {
    console.error('Error saving to cache:', error);
  }
};

// Get cached news if valid
const getCachedNews = async (category, region) => {
  try {
    const cacheRef = getCacheRef(category, region);
    const docSnap = await getDoc(cacheRef);
    
    if (docSnap.exists()) {
      const data = docSnap.data();
      const now = new Date();
      const updatedAt = data.updatedAt?.toDate();
      
      // Check if cache is still valid
      if (updatedAt && (now - updatedAt) < CACHE_TTL) {
        return data.articles || [];
      }
    }
    return null;
  } catch (error) {
    console.error('Error getting cached news:', error);
    return null;
  }
};

// Subscribe to news updates
const subscribeToNews = (category, region, callback) => {
  // First try to get cached data
  getCachedNews(category, region).then(cachedArticles => {
    if (cachedArticles) {
      callback(cachedArticles);
    }
    
    // Then fetch fresh data
    fetchNewsApiArticles(category, region)
      .then(articles => {
        callback(articles);
        saveToCache(category, region, articles);
      })
      .catch(error => {
        console.error('Error fetching news:', error);
        if (!cachedArticles) {
          callback([]);
        }
      });
  });

  // Set up real-time listener for updates
  const q = query(
    collection(db, 'newsUpdates'),
    where('category', '==', category),
    where('region', '==', region || 'global'),
    orderBy('publishedAt', 'desc'),
    limit(20)
  );

  return onSnapshot(q, (snapshot) => {
    const updates = [];
    snapshot.forEach((doc) => {
      updates.push(doc.data());
    });
    
    if (updates.length > 0) {
      callback(updates);
    }
  }, (error) => {
    console.error('Error in news subscription:', error);
  });
};

// Background sync function to be called periodically
const syncNews = async () => {
  const categories = Object.keys(NEWS_API_CONFIG.CATEGORIES);
  const regions = ['GLOBAL', 'US', 'GB', 'JP', 'KR'];
  
  for (const category of categories) {
    for (const region of regions) {
      try {
        const articles = await fetchNewsApiArticles(category, region);
        await saveToCache(category, region, articles);
      } catch (error) {
        console.error(`Error syncing ${category} news for ${region}:`, error);
      }
    }
  }
};

export { subscribeToNews, syncNews };
