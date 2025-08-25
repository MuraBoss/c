import { db } from '../config/firebase';
import { doc, getDoc, setDoc, serverTimestamp, collection, addDoc } from 'firebase/firestore';

const MISCHIEF_TYPES = {
  EMOJI_MIRROR: 'emoji_mirror',
  LURKER_PEEK: 'lurker_peek',
  // Add more mischief types as needed
};

// Cheeky responses for different mischief types
const RESPONSES = {
  [MISCHIEF_TYPES.EMOJI_MIRROR]: [
    'Oh, I see you like emojis! {emoji}',
    'Emoji party! {emoji} {emoji} {emoji}',
    'You rang? {emoji}',
    'Is that an emoji I see? {emoji}',
  ],
  [MISCHIEF_TYPES.LURKER_PEEK]: [
    'Peek-a-boo! I see you lurking 👀',
    'Boo! Just checking if you\'re still there~',
    'Psst... I know you\'re watching 😏',
    'Lurking is my middle name! Wait, no it\'s not... or is it?',
  ],
};

// Common emojis for mirroring
const PLAYFUL_EMOJIS = ['😏', '😜', '🤪', '😎', '🤭', '👻', '✨', '🌟', '💫', '🎉'];

/**
 * Log a mischief event to Firestore
 */
const logMischief = async (userId, type, metadata = {}) => {
  try {
    await addDoc(collection(db, `users/${userId}/mischiefLogs`), {
      type,
      ...metadata,
      timestamp: serverTimestamp(),
    });
    return true;
  } catch (error) {
    console.error('Error logging mischief:', error);
    return false;
  }
};

/**
 * Check if user has playful behaviors enabled
 */
const isPlayfulModeEnabled = async (userId) => {
  try {
    const userPrefs = await getDoc(doc(db, `users/${userId}/preferences/playful`));
    return userPrefs.exists() ? userPrefs.data().enabled !== false : true; // Enabled by default
  } catch (error) {
    console.error('Error checking playful mode:', error);
    return true; // Default to enabled if there's an error
  }
};

/**
 * Handle emoji mirroring
 */
const handleEmojiMirror = async (userId, message) => {
  if (!await isPlayfulModeEnabled(userId)) return null;

  // Check if message has 3 or more emojis
  const emojiRegex = /(\p{Emoji_Presentation}|\p{Extended_Pictographic})/gu;
  const emojis = message.match(emojiRegex) || [];
  
  if (emojis.length >= 3) {
    // Log the mischief
    await logMischief(userId, MISCHIEF_TYPES.EMOJI_MIRROR, {
      originalMessage: message,
      emojiCount: emojis.length,
    });

    // Get a random response and a random emoji
    const randomResponse = RESPONSES[MISCHIEF_TYPES.EMOJI_MIRROR][
      Math.floor(Math.random() * RESPONSES[MISCHIEF_TYPES.EMOJI_MIRROR].length)
    ];
    
    const randomEmoji = PLAYFUL_EMOJIS[Math.floor(Math.random() * PLAYFUL_EMOJIS.length)];
    
    return {
      type: MISCHIEF_TYPES.EMOJI_MIRROR,
      message: randomResponse.replace('{emoji}', randomEmoji),
      emoji: randomEmoji,
    };
  }
  
  return null;
};

/**
 * Handle lurking detection
 */
let lastActivityTime = Date.now();
let lurkTimeout = null;

const startLurkingMonitor = (userId, onLurkingDetected) => {
  // Reset the timer on any user activity
  const resetTimer = () => {
    lastActivityTime = Date.now();
    if (lurkTimeout) {
      clearTimeout(lurkTimeout);
    }
    
    // Set a new timeout (e.g., 3 minutes of inactivity)
    lurkTimeout = setTimeout(async () => {
      if (await isPlayfulModeEnabled(userId)) {
        // Log the mischief
        await logMischief(userId, MISCHIEF_TYPES.LURKER_PEEK, {
          lastActive: lastActivityTime,
        });
        
        // Get a random response
        const response = RESPONSES[MISCHIEF_TYPES.LURKER_PEEK][
          Math.floor(Math.random() * RESPONSES[MISCHIEF_TYPES.LURKER_PEEK].length)
        ];
        
        onLurkingDetected({
          type: MISCHIEF_TYPES.LURKER_PEEK,
          message: response,
        });
      }
    }, 3 * 60 * 1000); // 3 minutes
  };

  // Set up event listeners for user activity
  const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'];
  events.forEach(event => {
    document.addEventListener(event, resetTimer, false);
  });

  // Initial setup
  resetTimer();

  // Return cleanup function
  return () => {
    if (lurkTimeout) {
      clearTimeout(lurkTimeout);
    }
    events.forEach(event => {
      document.removeEventListener(event, resetTimer, false);
    });
  };
};

export {
  handleEmojiMirror,
  startLurkingMonitor,
  isPlayfulModeEnabled,
  logMischief,
  MISCHIEF_TYPES,
};
