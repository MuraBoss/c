import { db } from './firebase';
import { 
  collection, 
  addDoc, 
  query, 
  where, 
  orderBy, 
  limit, 
  getDocs,
  serverTimestamp,
  Timestamp
} from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';

const CHI_CHI_STATUS_COLLECTION = 'chiChiStatus';
const SESSION_STORAGE_KEY = 'chichi_session_';

// Status message templates for different contexts
const STATUS_TEMPLATES = {
  PROFILE_SNOOP: [
    "Peek-a-boo! I see you snooping 👀",
    "Ooooh, checking out profiles, are we? 😏",
    "Found anyone interesting yet? I won't tell! 🤫"
  ],
  VIBE_SURFER: [
    "Whoa, slow down! You might miss the drama 😜",
    "Scrolling like there's no tomorrow! 🚀",
    "Find what you're looking for? Or just enjoying the ride? 🎢"
  ],
  SECRET_UNLOCK: [
    "You found me! 🎉",
    "Shhh... this is our little secret 🤐",
    "Aren't you clever? I like you! 🧠"
  ],
  AUDIO_DANCER: [
    "Dance break time! 💃",
    "This beat is fire! 🔥",
    "*nods head* Yeah, this slaps! 🎧"
  ]
};

/**
 * Get a random message template for the given context
 */
const getRandomMessage = (context) => {
  const templates = STATUS_TEMPLATES[context] || ["I'm watching you... 👀"];
  return templates[Math.floor(Math.random() * templates.length)];
};

/**
 * Create a new Chi-Chi status
 * @param {string} userId - The user ID this status is for
 * @param {string} context - The context/trigger for this status
 * @param {object} metadata - Additional metadata to include
 * @returns {Promise<string>} The ID of the created status
 */
export const createStatus = async (userId, context, metadata = {}) => {
  try {
    // Check if this status was already triggered in this session
    const sessionKey = `${SESSION_STORAGE_KEY}${context}_${userId}`;
    const hasTriggered = await AsyncStorage.getItem(sessionKey);
    if (hasTriggered) return null;

    // Mark as triggered in this session
    await AsyncStorage.setItem(sessionKey, 'true');

    const statusData = {
      userId,
      context,
      message: `Chichi: ${getRandomMessage(context)}`,
      timestamp: serverTimestamp(),
      ...metadata
    };

    const docRef = await addDoc(collection(db, CHI_CHI_STATUS_COLLECTION), statusData);
    return docRef.id;
  } catch (error) {
    console.error('Error creating Chi-Chi status:', error);
    return null;
  }
};

/**
 * Get recent Chi-Chi statuses for a user
 * @param {string} userId - The user ID to get statuses for
 * @param {number} limitCount - Maximum number of statuses to return
 * @returns {Promise<Array>} Array of status objects
 */
export const getRecentStatuses = async (userId, limitCount = 10) => {
  try {
    const q = query(
      collection(db, CHI_CHI_STATUS_COLLECTION),
      where('userId', '==', userId),
      orderBy('timestamp', 'desc'),
      limit(limitCount)
    );

    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      // Convert Firestore timestamp to JS Date if it exists
      timestamp: doc.data().timestamp?.toDate?.() || new Date()
    }));
  } catch (error) {
    console.error('Error getting Chi-Chi statuses:', error);
    return [];
  }
};

/**
 * Check if a status should be shown based on user's mood
 * @param {object} userMood - User's current mood state
 * @returns {boolean} Whether to show the status
 */
export const shouldShowStatus = (userMood) => {
  // Don't show if user is in a negative mood
  const negativeMoods = ['angry', 'sad', 'stressed', 'frustrated'];
  if (negativeMoods.includes(userMood?.currentMood)) {
    return false;
  }
  
  // Add some randomness to make it feel more natural
  return Math.random() > 0.3; // 70% chance to show
};

/**
 * Clear session storage (useful for testing and logout)
 */
export const clearSessionStorage = async () => {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const chichiKeys = keys.filter(key => key.startsWith(SESSION_STORAGE_KEY));
    await AsyncStorage.multiRemove(chichiKeys);
  } catch (error) {
    console.error('Error clearing Chi-Chi session storage:', error);
  }
};
