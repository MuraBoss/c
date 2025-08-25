const functions = require('firebase-functions');
const admin = require('firebase-admin');
const { fetchNewsApiArticles } = require('../../src/services/newsApiService');
const { NEWS_API_CONFIG } = require('../../src/config/newsApi');

const CACHE_TTL = 15 * 60 * 1000; // 15 minutes

exports.scheduledNewsSync = functions.pubsub
  .schedule('every 15 minutes')
  .onRun(async (context) => {
    const db = admin.firestore();
    const batch = db.batch();

    try {
      const categories = Object.keys(NEWS_API_CONFIG.CATEGORIES);
      const regions = ['GLOBAL', 'US', 'GB', 'JP', 'KR'];
      const now = admin.firestore.Timestamp.now();
      const ttl = new Date(now.toDate().getTime() + CACHE_TTL);

      for (const category of categories) {
        for (const region of regions) {
          try {
            const articles = await fetchNewsApiArticles(category, region);
            
            // Update cache
            const cacheRef = db.collection('newsCache').doc(`${category}_${region}`);
            batch.set(cacheRef, {
              articles,
              updatedAt: now,
              ttl: admin.firestore.Timestamp.fromDate(ttl),
              category,
              region
            });

            // Add to updates collection for real-time listeners
            const updateRef = db.collection('newsUpdates').doc();
            batch.set(updateRef, {
              ...articles[0], // Only send the latest article
              category,
              region,
              publishedAt: now
            });

            console.log(`Synced ${category} news for ${region}`);
          } catch (error) {
            console.error(`Error syncing ${category} news for ${region}:`, error);
          }
        }
      }

      // Clean up old updates (keep only last 100 per category/region)
      const cleanupPromises = [];
      for (const category of categories) {
        for (const region of regions) {
          const updatesRef = db.collection('newsUpdates')
            .where('category', '==', category)
            .where('region', '==', region)
            .orderBy('publishedAt', 'desc')
            .offset(100);
          
          const snapshot = await updatesRef.get();
          snapshot.docs.forEach(doc => {
            cleanupPromises.push(doc.ref.delete());
          });
        }
      }

      await Promise.all(cleanupPromises);
      await batch.commit();
      
      console.log('News sync completed successfully');
      return null;
    } catch (error) {
      console.error('Error in scheduled news sync:', error);
      return null;
    }
  });
