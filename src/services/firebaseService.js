import { 
  collection, 
  addDoc, 
  getDocs, 
  getDoc,
  doc, 
  updateDoc, 
  deleteDoc, 
  setDoc,
  query, 
  orderBy, 
  limit, 
  limitToLast,
  where,
  onSnapshot,
  serverTimestamp,
  writeBatch,
  increment
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../config/firebase';

// User Management
export const createUser = async (userData) => {
  try {
    const docRef = await addDoc(collection(db, 'users'), {
      ...userData,
      gemDrops: 100, // Starting gem drops
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    return docRef.id;
  } catch (error) {
    console.error('Error creating user:', error);
    throw error;
  }
};

export const getUserProfile = async (userId) => {
  try {
    const userRef = doc(db, 'users', userId);
    const userSnap = await getDoc(userRef);
    
    if (userSnap.exists()) {
      return { id: userSnap.id, ...userSnap.data() };
    } else {
      // Create default user profile if doesn't exist
      const defaultProfile = {
        displayName: 'ChiMMi User',
        bio: 'Living my best life with Chi-Chi 🌟',
        avatar: null,
        level: 1,
        xp: 0,
        xpToNextLevel: 1000,
        gemDrops: 100,
        followers: 0,
        following: 0,
        posts: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      
      await setDoc(userRef, defaultProfile);
      return { id: userId, ...defaultProfile };
    }
  } catch (error) {
    console.error('Error getting user profile:', error);
    throw error;
  }
};

export const updateUserProfile = async (userId, profileData) => {
  try {
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, {
      ...profileData,
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    console.error('Error updating user profile:', error);
    throw error;
  }
};

export const updateUserGemDrops = async (userId, amount) => {
  try {
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, {
      gemDrops: amount,
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    console.error('Error updating gem drops:', error);
    throw error;
  }
};

export const updateUserXP = async (userId, xpGained) => {
  try {
    const userRef = doc(db, 'users', userId);
    const userSnap = await getDoc(userRef);
    
    if (userSnap.exists()) {
      const userData = userSnap.data();
      const newXP = userData.xp + xpGained;
      const currentLevel = userData.level;
      const xpToNextLevel = userData.xpToNextLevel;
      
      let newLevel = currentLevel;
      let newXPToNext = xpToNextLevel;
      
      // Check for level up
      if (newXP >= xpToNextLevel) {
        newLevel = currentLevel + 1;
        newXPToNext = newLevel * 1000; // Each level requires 1000 more XP
      }
      
      await updateDoc(userRef, {
        xp: newXP,
        level: newLevel,
        xpToNextLevel: newXPToNext,
        updatedAt: serverTimestamp()
      });
      
      return { leveledUp: newLevel > currentLevel, newLevel, newXP };
    }
  } catch (error) {
    console.error('Error updating user XP:', error);
    throw error;
  }
};

// Posts Management (Pulse Feed & Nexus Pulse)
export const createPost = async (postData) => {
  try {
    const docRef = await addDoc(collection(db, 'posts'), {
      ...postData,
      likes: 0,
      comments: 0,
      shares: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    return docRef.id;
  } catch (error) {
    console.error('Error creating post:', error);
    throw error;
  }
};

export const getPosts = async (type = null, limitCount = 20) => {
  try {
    let q = query(
      collection(db, 'posts'),
      orderBy('createdAt', 'desc'),
      limit(limitCount)
    );
    
    if (type) {
      q = query(
        collection(db, 'posts'),
        where('type', '==', type),
        orderBy('createdAt', 'desc'),
        limit(limitCount)
      );
    }
    
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error('Error getting posts:', error);
    throw error;
  }
};

// Legacy Chat Messages (Chi-Chi & Group Chats) - DEPRECATED
export const sendChiChiMessage = async (chatId, messageData) => {
  try {
    const docRef = await addDoc(collection(db, 'chats', chatId, 'messages'), {
      ...messageData,
      timestamp: serverTimestamp(),
      reactions: {},
      readBy: []
    });
    return docRef.id;
  } catch (error) {
    console.error('Error sending Chi-Chi message:', error);
    throw error;
  }
};

export const getChiChiMessages = async (chatId, limitCount = 50) => {
  try {
    const q = query(
      collection(db, 'chats', chatId, 'messages'),
      orderBy('timestamp', 'asc'),
      limit(limitCount)
    );
    
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error('Error getting Chi-Chi messages:', error);
    throw error;
  }
};

// Chi-Chi Personality & Memory
export const updateChiChiMemory = async (userId, memoryData) => {
  try {
    const memoryRef = doc(db, 'chichiMemory', userId);
    await updateDoc(memoryRef, {
      ...memoryData,
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    console.error('Error updating Chi-Chi memory:', error);
    throw error;
  }
};

export const getChiChiMemory = async (userId) => {
  try {
    const memoryRef = doc(db, 'chichiMemory', userId);
    const docSnap = await getDoc(memoryRef);
    
    if (docSnap.exists()) {
      return docSnap.data();
    } else {
      // Create default memory profile
      const defaultMemory = {
        personality: 'playful',
        moodHistory: [],
        preferences: {},
        friendsList: [],
        enemiesList: [],
        lastMood: 'neutral',
        behaviorPatterns: {
          emojiUsage: 'moderate',
          responseLength: 'medium',
          playfulness: 'high'
        },
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      
      await setDoc(memoryRef, defaultMemory);
      return defaultMemory;
    }
  } catch (error) {
    console.error('Error getting Chi-Chi memory:', error);
    throw error;
  }
};

// News Articles
export const saveNewsArticle = async (articleData) => {
  try {
    const docRef = await addDoc(collection(db, 'news'), {
      ...articleData,
      createdAt: serverTimestamp()
    });
    return docRef.id;
  } catch (error) {
    console.error('Error saving news article:', error);
    throw error;
  }
};

export const getNewsArticles = async (category, limitCount = 20) => {
  try {
    const q = query(
      collection(db, 'news'),
      where('category', '==', category),
      orderBy('createdAt', 'desc'),
      limit(limitCount)
    );
    
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error('Error getting news articles:', error);
    throw error;
  }
};

// Gift Transactions
export const sendGift = async (giftData) => {
  const { getGiftById } = require('../data/gifts');
  
  try {
    const { senderId, recipientId, giftId } = giftData;
    const batch = writeBatch(db);
    
    // Get gift details
    const gift = getGiftById(giftId);
    if (!gift) {
      throw new Error('Invalid gift');
    }

    // Check if sender has enough gems
    await spendGems(senderId, gift.cost);

    // Create gift data with rarity info
    const giftDocData = {
      ...giftData,
      giftName: gift.name,
      giftEmoji: gift.emoji,
      rarity: gift.rarity.name,
      xpValue: gift.rarity.xpValue,
      timestamp: serverTimestamp()
    };

    // Add gift to database
    const giftRef = doc(collection(db, 'gifts'));
    batch.set(giftRef, giftDocData);

    // Update sender's sent gifts stats
    const senderStatsRef = doc(db, 'users', senderId, 'stats', 'gifts');
    batch.set(senderStatsRef, {
      totalSent: increment(1),
      totalValue: increment(gift.cost),
      lastSent: serverTimestamp()
    }, { merge: true });

    // Update recipient's received gifts stats
    const recipientStatsRef = doc(db, 'users', recipientId, 'stats', 'gifts');
    batch.set(recipientStatsRef, {
      totalReceived: increment(1),
      totalValue: increment(gift.cost),
      lastReceived: serverTimestamp()
    }, { merge: true });

    // Update leaderboard for sender
    const leaderboardSenderRef = doc(db, 'leaderboard', 'gifts_sent', 'users', senderId);
    batch.set(leaderboardSenderRef, {
      userId: senderId,
      count: increment(1),
      lastUpdated: serverTimestamp()
    }, { merge: true });

    // Update leaderboard for recipient
    const leaderboardRecipientRef = doc(db, 'leaderboard', 'gifts_received', 'users', recipientId);
    batch.set(leaderboardRecipientRef, {
      userId: recipientId,
      count: increment(1),
      lastUpdated: serverTimestamp()
    }, { merge: true });

    // Add gift to recipient's received gifts
    const receivedGiftRef = doc(collection(db, `users/${recipientId}/receivedGifts`));
    batch.set(receivedGiftRef, {
      giftId,
      giftName: gift.name,
      giftEmoji: gift.emoji,
      fromUser: senderId,
      rarity: gift.rarity.name,
      xpValue: gift.rarity.xpValue,
      timestamp: serverTimestamp()
    });

    // Add XP to recipient
    const xpLogRef = doc(collection(db, `users/${recipientId}/xpLogs`));
    batch.set(xpLogRef, {
      action: 'receive_gift',
      amount: gift.rarity.xpValue,
      giftId,
      fromUser: senderId,
      timestamp: serverTimestamp()
    });

    // Execute batch
    await batch.commit();

    // Create notification for recipient
    await createNotification(recipientId, {
      type: 'gift_received',
      title: 'Gift Received!',
      message: `You received a ${gift.rarity.name} ${gift.emoji} ${gift.name} gift!`,
      data: { giftId, fromUser: senderId },
      timestamp: serverTimestamp()
    });

    return giftRef.id;
  } catch (error) {
    console.error('Error sending gift:', error);
    throw error;
  }
};

export const getReceivedGifts = async (userId, limitCount = 10) => {
  const { getGiftById } = require('../data/gifts');
  try {
    const q = query(
      collection(db, `users/${userId}/receivedGifts`),
      orderBy('timestamp', 'desc'),
      limit(limitCount)
    );
    
    const querySnapshot = await getDocs(q);
    const gifts = [];
    
    for (const doc of querySnapshot.docs) {
      const giftData = doc.data();
      // If this is a new gift format with rarity, use it directly
      if (giftData.rarity) {
        gifts.push({
          id: doc.id,
          ...giftData,
          timestamp: giftData.timestamp?.toDate() || new Date()
        });
      } else {
        // For backward compatibility with old gift format
        const gift = getGiftById(giftData.giftId);
        gifts.push({
          id: doc.id,
          ...giftData,
          rarity: gift?.rarity?.name || 'Common',
          xpValue: gift?.rarity?.xpValue || 10,
          timestamp: giftData.timestamp?.toDate() || new Date()
        });
      }
    }
    
    return gifts;
  } catch (error) {
    console.error('Error getting received gifts:', error);
    throw error;
  }
};

// Gems Wallet Management
export const getGems = async (userId) => {
  try {
    const walletRef = doc(db, 'users', userId, 'wallet', 'gems');
    const walletSnap = await getDoc(walletRef);
    
    if (walletSnap.exists()) {
      return walletSnap.data().gems || 0;
    } else {
      // Create default wallet with 100 starting gems
      await setDoc(walletRef, {
        gems: 100,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      return 100;
    }
  } catch (error) {
    console.error('Error getting gems:', error);
    throw error;
  }
};

export const addGems = async (userId, amount) => {
  try {
    const walletRef = doc(db, 'users', userId, 'wallet', 'gems');
    const walletSnap = await getDoc(walletRef);
    
    let currentGems = 0;
    if (walletSnap.exists()) {
      currentGems = walletSnap.data().gems || 0;
    }
    
    const newGemAmount = currentGems + amount;
    
    await setDoc(walletRef, {
      gems: newGemAmount,
      updatedAt: serverTimestamp()
    }, { merge: true });
    
    return newGemAmount;
  } catch (error) {
    console.error('Error adding gems:', error);
    throw error;
  }
};

export const spendGems = async (userId, amount) => {
  try {
    const walletRef = doc(db, 'users', userId, 'wallet', 'gems');
    const walletSnap = await getDoc(walletRef);
    
    let currentGems = 0;
    if (walletSnap.exists()) {
      currentGems = walletSnap.data().gems || 0;
    }
    
    if (currentGems < amount) {
      throw new Error(`Insufficient gems. You have ${currentGems} gems but need ${amount}.`);
    }
    
    const newGemAmount = currentGems - amount;
    
    await setDoc(walletRef, {
      gems: newGemAmount,
      updatedAt: serverTimestamp()
    }, { merge: true });
    
    return newGemAmount;
  } catch (error) {
    console.error('Error spending gems:', error);
    throw error;
  }
};

// Chat Rooms Management
export const getUserChatRooms = async (userId) => {
  try {
    const q = query(
      collection(db, 'chatRooms'),
      where('participantIds', 'array-contains', userId),
      orderBy('lastMessageTime', 'desc')
    );
    
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error('Error getting chat rooms:', error);
    throw error;
  }
};

export const getRoomMessages = async (roomId, limitCount = 50) => {
  try {
    const q = query(
      collection(db, 'messages', roomId, 'items'),
      orderBy('timestamp', 'asc'),
      limit(limitCount)
    );
    
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error('Error getting room messages:', error);
    throw error;
  }
};

export const sendMessage = async (roomId, messageData) => {
  try {
    const docRef = await addDoc(collection(db, 'messages', roomId, 'items'), {
      ...messageData,
      timestamp: serverTimestamp()
    });
    
    // Update room's last message info
    const roomRef = doc(db, 'chatRooms', roomId);
    await updateDoc(roomRef, {
      lastMessage: messageData.text,
      lastMessageTime: serverTimestamp(),
      lastSenderId: messageData.senderId
    });
    
    return docRef.id;
  } catch (error) {
    console.error('Error sending message:', error);
    throw error;
  }
};

export const subscribeToMessages = (roomId, callback) => {
  const q = query(
    collection(db, 'messages', roomId, 'items'),
    orderBy('timestamp', 'asc')
  );
  
  return onSnapshot(q, (querySnapshot) => {
    const messages = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    callback(messages);
  });
};

export const createChatRoom = async (roomData) => {
  try {
    const docRef = await addDoc(collection(db, 'chatRooms'), {
      ...roomData,
      createdAt: serverTimestamp(),
      lastMessageTime: serverTimestamp()
    });
    return docRef.id;
  } catch (error) {
    console.error('Error creating chat room:', error);
    throw error;
  }
};

// File Upload
export const uploadFile = async (file, path) => {
  try {
    const storageRef = ref(storage, path);
    const snapshot = await uploadBytes(storageRef, file);
    const downloadURL = await getDownloadURL(snapshot.ref);
    return downloadURL;
  } catch (error) {
    console.error('Error uploading file:', error);
    throw error;
  }
};

// Nebula-Zone Global Chat Functions
export const getNebulaMessages = async (limit = 50) => {
  try {
    const q = query(
      collection(db, 'nebula', 'global', 'messages'),
      orderBy('timestamp', 'desc'),
      limitToLast(limit)
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })).reverse(); // Reverse to show oldest first
  } catch (error) {
    console.error('Error getting nebula messages:', error);
    throw error;
  }
};

export const sendNebulaMessage = async (messageData) => {
  try {
    const messageRef = await addDoc(collection(db, 'nebula', 'global', 'messages'), {
      ...messageData,
      timestamp: serverTimestamp(),
      createdAt: new Date().toISOString()
    });
    return messageRef.id;
  } catch (error) {
    console.error('Error sending nebula message:', error);
    throw error;
  }
};

export const subscribeToNebulaMessages = (callback) => {
  const q = query(
    collection(db, 'nebula', 'global', 'messages'),
    orderBy('timestamp', 'asc')
  );
  
  return onSnapshot(q, (querySnapshot) => {
    const messages = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    callback(messages);
  });
};

// Nexus Pulse Notification Functions
export const getUserNotifications = async (userId, limit = 20) => {
  try {
    const q = query(
      collection(db, 'users', userId, 'notifications'),
      orderBy('timestamp', 'desc'),
      limitToLast(limit)
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error('Error getting notifications:', error);
    throw error;
  }
};

export const subscribeToUserNotifications = (userId, callback) => {
  const q = query(
    collection(db, 'users', userId, 'notifications'),
    orderBy('timestamp', 'desc')
  );
  
  return onSnapshot(q, (querySnapshot) => {
    const notifications = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    callback(notifications);
  });
};

export const createNotification = async (userId, notificationData) => {
  try {
    const notificationRef = await addDoc(collection(db, 'users', userId, 'notifications'), {
      ...notificationData,
      timestamp: serverTimestamp(),
      createdAt: new Date().toISOString(),
      read: false
    });
    return notificationRef.id;
  } catch (error) {
    console.error('Error creating notification:', error);
    throw error;
  }
};

export const markNotificationAsRead = async (userId, notificationId) => {
  try {
    const notificationRef = doc(db, 'users', userId, 'notifications', notificationId);
    await updateDoc(notificationRef, {
      read: true,
      readAt: serverTimestamp()
    });
  } catch (error) {
    console.error('Error marking notification as read:', error);
    throw error;
  }
};

export const getUserXPLogs = async (userId, limit = 10) => {
  try {
    const q = query(
      collection(db, 'users', userId, 'xpLogs'),
      orderBy('timestamp', 'desc'),
      limitToLast(limit)
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error('Error getting XP logs:', error);
    throw error;
  }
};

export const addXPLog = async (userId, xpData) => {
  try {
    const xpLogRef = await addDoc(collection(db, 'users', userId, 'xpLogs'), {
      ...xpData,
      timestamp: serverTimestamp(),
      createdAt: new Date().toISOString()
    });
    
    // Also create a notification for XP earned
    await createNotification(userId, {
      type: 'xp_earned',
      title: 'XP Earned!',
      message: `You earned ${xpData.amount} XP for ${xpData.reason}`,
      data: {
        xpAmount: xpData.amount,
        reason: xpData.reason,
        source: xpData.source
      }
    });
    
    return xpLogRef.id;
  } catch (error) {
    console.error('Error adding XP log:', error);
    throw error;
  }
};

// Pulse Feed Functions
export const getPulseFeedItems = async (limit = 20) => {
  try {
    const q = query(
      collection(db, 'pulseFeed'),
      orderBy('timestamp', 'desc'),
      limitToLast(limit)
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error('Error getting pulse feed items:', error);
    throw error;
  }
};

export const subscribeToPulseFeed = (callback) => {
  const q = query(
    collection(db, 'pulseFeed'),
    orderBy('timestamp', 'desc')
  );
  
  return onSnapshot(q, (querySnapshot) => {
    const items = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    callback(items);
  });
};

export const createPulseFeedItem = async (itemData) => {
  try {
    const itemRef = await addDoc(collection(db, 'pulseFeed'), {
      ...itemData,
      timestamp: serverTimestamp(),
      createdAt: new Date().toISOString()
    });
    return itemRef.id;
  } catch (error) {
    console.error('Error creating pulse feed item:', error);
    throw error;
  }
};

// Helper function to create different types of pulse feed items
export const createChatHighlight = async (messageData) => {
  return createPulseFeedItem({
    type: 'chat_highlight',
    title: 'Chat Highlight',
    message: `"${messageData.text}"`,
    data: {
      roomName: messageData.roomName,
      senderName: messageData.senderName,
      senderAvatar: messageData.senderAvatar,
      messageText: messageData.text,
      roomType: messageData.roomType
    }
  });
};

export const createGiftActivity = async (giftData) => {
  return createPulseFeedItem({
    type: 'gift_activity',
    title: 'Gift Sent',
    message: `${giftData.senderName} sent ${giftData.giftName} to ${giftData.recipientName}`,
    data: {
      senderName: giftData.senderName,
      senderAvatar: giftData.senderAvatar,
      recipientName: giftData.recipientName,
      recipientAvatar: giftData.recipientAvatar,
      giftName: giftData.giftName,
      giftEmoji: giftData.giftEmoji,
      gemValue: giftData.gemValue
    }
  });
};

export const createPodActivity = async (podData) => {
  return createPulseFeedItem({
    type: 'pod_activity',
    title: 'Pod Activity',
    message: `${podData.userName} ${podData.action} "${podData.podName}"`,
    data: {
      userName: podData.userName,
      userAvatar: podData.userAvatar,
      podName: podData.podName,
      podCategory: podData.podCategory,
      action: podData.action, // 'joined', 'created', 'left'
      participantCount: podData.participantCount
    }
  });
};

export const createLevelUpActivity = async (levelData) => {
  return createPulseFeedItem({
    type: 'level_up',
    title: 'Level Up!',
    message: `${levelData.userName} reached Level ${levelData.newLevel}!`,
    data: {
      userName: levelData.userName,
      userAvatar: levelData.userAvatar,
      oldLevel: levelData.oldLevel,
      newLevel: levelData.newLevel,
      xpGained: levelData.xpGained,
      achievement: levelData.achievement
    }
  });
};

// Chi-Chi Secrets Functions
export const getUserSecrets = async (userId) => {
  try {
    const userSecretsRef = doc(db, 'users', userId, 'secrets', 'data');
    const docSnap = await getDoc(userSecretsRef);
    
    if (docSnap.exists()) {
      return docSnap.data();
    } else {
      // Initialize user secrets
      const initialSecrets = {
        unlockedSecrets: [],
        behaviorTracking: {
          messagesCount: 0,
          giftsGiven: 0,
          giftsReceived: 0,
          podJoins: 0,
          consecutiveDays: 0,
          lastActiveDate: new Date().toISOString(),
          specialActions: []
        },
        secretTriggers: {
          chatMaster: false, // 100 messages
          giftGiver: false, // 50 gifts given
          socialButterfly: false, // Join 20 pods
          nightOwl: false, // Active after midnight 5 times
          earlyBird: false, // Active before 6am 5 times
          streakKeeper: false, // 7 consecutive days
          secretFinder: false, // Find 3 hidden Easter eggs
          gemCollector: false // Collect 1000 gems
        }
      };
      
      await setDoc(userSecretsRef, initialSecrets);
      return initialSecrets;
    }
  } catch (error) {
    console.error('Error getting user secrets:', error);
    throw error;
  }
};

export const updateUserBehavior = async (userId, behaviorType, increment = 1) => {
  try {
    const userSecretsRef = doc(db, 'users', userId, 'secrets', 'data');
    const secrets = await getUserSecrets(userId);
    
    // Update behavior tracking
    secrets.behaviorTracking[behaviorType] += increment;
    secrets.behaviorTracking.lastActiveDate = new Date().toISOString();
    
    // Check for secret triggers
    const newSecrets = checkSecretTriggers(secrets);
    
    await updateDoc(userSecretsRef, newSecrets);
    return newSecrets;
  } catch (error) {
    console.error('Error updating user behavior:', error);
    throw error;
  }
};

export const unlockSecret = async (userId, secretId, secretData) => {
  try {
    const secretEventRef = await addDoc(collection(db, 'users', userId, 'secretEvents'), {
      secretId,
      ...secretData,
      timestamp: serverTimestamp(),
      unlockedAt: new Date().toISOString()
    });
    
    // Update user's unlocked secrets
    const userSecretsRef = doc(db, 'users', userId, 'secrets', 'data');
    const secrets = await getUserSecrets(userId);
    
    if (!secrets.unlockedSecrets.includes(secretId)) {
      secrets.unlockedSecrets.push(secretId);
      await updateDoc(userSecretsRef, { unlockedSecrets: secrets.unlockedSecrets });
    }
    
    return secretEventRef.id;
  } catch (error) {
    console.error('Error unlocking secret:', error);
    throw error;
  }
};

const checkSecretTriggers = (secrets) => {
  const { behaviorTracking, secretTriggers } = secrets;
  
  // Chat Master - 100 messages
  if (behaviorTracking.messagesCount >= 100 && !secretTriggers.chatMaster) {
    secretTriggers.chatMaster = true;
    secrets.unlockedSecrets.push('chatMaster');
  }
  
  // Gift Giver - 50 gifts given
  if (behaviorTracking.giftsGiven >= 50 && !secretTriggers.giftGiver) {
    secretTriggers.giftGiver = true;
    secrets.unlockedSecrets.push('giftGiver');
  }
  
  // Social Butterfly - Join 20 pods
  if (behaviorTracking.podJoins >= 20 && !secretTriggers.socialButterfly) {
    secretTriggers.socialButterfly = true;
    secrets.unlockedSecrets.push('socialButterfly');
  }
  
  // Streak Keeper - 7 consecutive days
  if (behaviorTracking.consecutiveDays >= 7 && !secretTriggers.streakKeeper) {
    secretTriggers.streakKeeper = true;
    secrets.unlockedSecrets.push('streakKeeper');
  }
  
  return secrets;
};

// Digital Doppelganger Functions
export const getUserDoppelganger = async (userId) => {
  try {
    const doppelgangerRef = doc(db, 'users', userId, 'doppelganger', 'data');
    const docSnap = await getDoc(doppelgangerRef);
    
    if (docSnap.exists()) {
      return docSnap.data();
    } else {
      // Initialize doppelganger
      const initialDoppelganger = {
        personality: {
          mood: 'neutral', // happy, sad, excited, calm, mischievous
          energy: 50, // 0-100
          chattiness: 50, // 0-100
          playfulness: 50 // 0-100
        },
        appearance: {
          avatar: '🤖',
          color: '#8A2BE2',
          size: 'normal',
          animation: 'idle'
        },
        behaviors: {
          lastAction: 'created',
          actionHistory: [],
          reactions: [],
          mimickedActions: []
        },
        stats: {
          totalInteractions: 0,
          messagesReacted: 0,
          actionsPerformed: 0,
          lastActiveTime: new Date().toISOString()
        }
      };
      
      await setDoc(doppelgangerRef, initialDoppelganger);
      return initialDoppelganger;
    }
  } catch (error) {
    console.error('Error getting user doppelganger:', error);
    throw error;
  }
};

export const updateDoppelgangerAction = async (userId, actionType, actionData) => {
  try {
    const doppelgangerRef = doc(db, 'users', userId, 'doppelganger', 'data');
    const doppelganger = await getUserDoppelganger(userId);
    
    // Update doppelganger based on user action
    const updatedDoppelganger = mirrorUserAction(doppelganger, actionType, actionData);
    
    // Log the action
    updatedDoppelganger.behaviors.actionHistory.push({
      action: actionType,
      data: actionData,
      timestamp: new Date().toISOString()
    });
    
    // Keep only last 50 actions
    if (updatedDoppelganger.behaviors.actionHistory.length > 50) {
      updatedDoppelganger.behaviors.actionHistory = updatedDoppelganger.behaviors.actionHistory.slice(-50);
    }
    
    updatedDoppelganger.stats.lastActiveTime = new Date().toISOString();
    updatedDoppelganger.stats.totalInteractions++;
    
    await updateDoc(doppelgangerRef, updatedDoppelganger);
    
    // Broadcast doppelganger update for real-time display
    await broadcastDoppelgangerUpdate(userId, updatedDoppelganger);
    
    return updatedDoppelganger;
  } catch (error) {
    console.error('Error updating doppelganger action:', error);
    throw error;
  }
};

const mirrorUserAction = (doppelganger, actionType, actionData) => {
  switch (actionType) {
    case 'message':
      doppelganger.personality.chattiness = Math.min(100, doppelganger.personality.chattiness + 2);
      doppelganger.personality.energy = Math.min(100, doppelganger.personality.energy + 1);
      doppelganger.appearance.animation = 'talking';
      break;
      
    case 'gift_sent':
      doppelganger.personality.mood = 'happy';
      doppelganger.personality.playfulness = Math.min(100, doppelganger.personality.playfulness + 5);
      doppelganger.appearance.animation = 'celebrating';
      break;
      
    case 'pod_join':
      doppelganger.personality.mood = 'excited';
      doppelganger.personality.energy = Math.min(100, doppelganger.personality.energy + 3);
      doppelganger.appearance.animation = 'dancing';
      break;
      
    case 'level_up':
      doppelganger.personality.mood = 'excited';
      doppelganger.personality.energy = 100;
      doppelganger.appearance.animation = 'celebrating';
      doppelganger.appearance.size = 'large';
      break;
      
    default:
      doppelganger.appearance.animation = 'idle';
  }
  
  doppelganger.behaviors.lastAction = actionType;
  return doppelganger;
};

export const broadcastDoppelgangerUpdate = async (userId, doppelgangerData) => {
  try {
    // Create a real-time update for global display
    await addDoc(collection(db, 'doppelgangerUpdates'), {
      userId,
      doppelganger: doppelgangerData,
      timestamp: serverTimestamp(),
      ttl: new Date(Date.now() + 30000) // 30 second TTL
    });
  } catch (error) {
    console.error('Error broadcasting doppelganger update:', error);
  }
};

export const subscribeToDoppelgangerUpdates = (callback) => {
  const q = query(
    collection(db, 'doppelgangerUpdates'),
    orderBy('timestamp', 'desc'),
    limit(20)
  );
  
  return onSnapshot(q, (querySnapshot) => {
    const updates = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    callback(updates);
  });
};

// Real-time listeners (Legacy Chi-Chi)
export const subscribeToChiChiMessages = (chatId, callback) => {
  const q = query(
    collection(db, 'chats', chatId, 'messages'),
    orderBy('timestamp', 'asc')
  );
  
  return onSnapshot(q, (querySnapshot) => {
    const messages = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    callback(messages);
  });
};

export const subscribeToPosts = (callback) => {
  const q = query(
    collection(db, 'posts'),
    orderBy('createdAt', 'desc'),
    limit(20)
  );
  
  return onSnapshot(q, (querySnapshot) => {
    const posts = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    callback(posts);
  });
};
