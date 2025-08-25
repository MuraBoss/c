import { db } from './firebase';
import { doc, increment, updateDoc, getDoc, collection, query, orderBy, limit, getDocs } from 'firebase/firestore';

/**
 * Increment the gift sent counter for a user
 * @param {string} userId - The ID of the user who sent the gift
 * @param {number} count - Number of gifts sent (default: 1)
 */
export const incrementGiftsSent = async (userId, count = 1) => {
  try {
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, {
      'giftsSent': increment(count)
    }, { merge: true });
    return true;
  } catch (error) {
    console.error('Error incrementing gifts sent:', error);
    return false;
  }
};

/**
 * Increment the gift received counter for a user
 * @param {string} userId - The ID of the user who received the gift
 * @param {number} count - Number of gifts received (default: 1)
 */
export const incrementGiftsReceived = async (userId, count = 1) => {
  try {
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, {
      'giftsReceived': increment(count)
    }, { merge: true });
    return true;
  } catch (error) {
    console.error('Error incrementing gifts received:', error);
    return false;
  }
};

/**
 * Get the top gift senders
 * @param {number} limitCount - Number of top senders to return (default: 10)
 * @returns {Promise<Array>} - Array of top gift senders
 */
export const getTopGiftSenders = async (limitCount = 10) => {
  try {
    const usersRef = collection(db, 'users');
    const q = query(
      usersRef,
      orderBy('giftsSent', 'desc'),
      limit(limitCount)
    );
    
    const querySnapshot = await getDocs(q);
    const leaders = [];
    let rank = 1;
    
    querySnapshot.forEach((doc) => {
      const userData = doc.data();
      if (userData.giftsSent > 0) {
        leaders.push({
          id: doc.id,
          rank: rank++,
          ...userData,
          count: userData.giftsSent || 0
        });
      }
    });
    
    return leaders;
  } catch (error) {
    console.error('Error getting top gift senders:', error);
    return [];
  }
};

/**
 * Get the top gift receivers
 * @param {number} limitCount - Number of top receivers to return (default: 10)
 * @returns {Promise<Array>} - Array of top gift receivers
 */
export const getTopGiftReceivers = async (limitCount = 10) => {
  try {
    const usersRef = collection(db, 'users');
    const q = query(
      usersRef,
      orderBy('giftsReceived', 'desc'),
      limit(limitCount)
    );
    
    const querySnapshot = await getDocs(q);
    const leaders = [];
    let rank = 1;
    
    querySnapshot.forEach((doc) => {
      const userData = doc.data();
      if (userData.giftsReceived > 0) {
        leaders.push({
          id: doc.id,
          rank: rank++,
          ...userData,
          count: userData.giftsReceived || 0
        });
      }
    });
    
    return leaders;
  } catch (error) {
    console.error('Error getting top gift receivers:', error);
    return [];
  }
};

/**
 * Get user's gift stats
 * @param {string} userId - The ID of the user
 * @returns {Promise<Object>} - Object containing gift stats
 */
export const getUserGiftStats = async (userId) => {
  try {
    const userRef = doc(db, 'users', userId);
    const userDoc = await getDoc(userRef);
    
    if (userDoc.exists()) {
      const userData = userDoc.data();
      return {
        sent: userData.giftsSent || 0,
        received: userData.giftsReceived || 0
      };
    }
    
    return { sent: 0, received: 0 };
  } catch (error) {
    console.error('Error getting user gift stats:', error);
    return { sent: 0, received: 0 };
  }
};
