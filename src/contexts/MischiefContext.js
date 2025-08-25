import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { db } from '../config/firebase';
import { doc, onSnapshot, setDoc, serverTimestamp, getDoc } from 'firebase/firestore';
import { useAuth } from './AuthContext';
import { useChiChiState } from './ChiChiStateContext';
import { v4 as uuidv4 } from 'uuid';
import { cooldownManager } from '../utils/cooldown';

const MischiefContext = createContext();

// Mood-based templates and reactions
const MOOD_TEMPLATES = {
  happy: {
    tease_emoji: [
      (user) => `${user.displayName} is looking absolutely delightful today! 😊`,
      (user) => `I'm loving ${user.displayName}'s energy today! ✨`,
      (user) => `${user.displayName} is on fire! 🔥 (In a good way!)`
    ],
    gossip: [
      (user) => `Did you see that? ${user.displayName} is on a roll!`,
      (user) => `Psst... ${user.displayName} is totally nailing it today!`
    ],
    reaction: ['😊', '✨', '🎉', '👏', '💖']
  },
  // ... (keep other mood templates the same)
  default: {
    tease_emoji: [
      (user) => `${user.displayName} is looking a bit... interesting today`,
      (user) => `Hmm, ${user.displayName} is here`
    ],
    gossip: [
      (user) => `Did you see what ${user.displayName} just did?`,
      (user) => `Psst... ${user.displayName} is up to something`
    ],
    reaction: ['👀', '🤔', '👋', '💭', '👁️']
  }
};

// List of mischievous behaviors with weights (higher = more likely)
const MISCHIEF_BEHAVIORS = [
  { 
    id: 'tease_emoji', 
    baseWeight: 0.2,
    cooldown: 60 * 1000, // 1 minute cooldown
    conditions: [
      { check: (user, action, context) => true, weightMultiplier: 1 }
    ]
  },
  // ... (other behaviors)
];

// Constants
const MAX_MESSAGE_HISTORY = 10;
const MIN_MESSAGE_REPEAT_DELAY = 15 * 60 * 1000; // 15 minutes

export const MischiefProvider = ({ children }) => {
  const { user } = useAuth();
  const { mood, energy } = useChiChiState();
  const [behaviors, setBehaviors] = useState([]);
  const [messageHistory, setMessageHistory] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Load behaviors and cooldowns from Firestore
  useEffect(() => {
    if (!user?.uid) return;

    const loadBehaviors = async () => {
      try {
        const docRef = doc(db, 'userSettings', user.uid);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          setBehaviors(docSnap.data().mischiefBehaviors || []);
        }
      } catch (error) {
        console.error('Error loading behaviors:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadBehaviors();
  }, [user?.uid]);

  // Get a random behavior based on weights and conditions
  const getRandomBehavior = useCallback((user, action, context = {}) => {
    const validBehaviors = MISCHIEF_BEHAVIORS.filter(behavior => {
      // Skip if on cooldown
      if (cooldownManager.isOnCooldown(`mischief_${behavior.id}`)) {
        return false;
      }
      
      // Check conditions
      return behavior.conditions.every(condition => 
        condition.check(user, action, context)
      );
    });

    if (validBehaviors.length === 0) return null;

    // Calculate weights
    const totalWeight = validBehaviors.reduce((sum, behavior) => {
      const conditionWeight = behavior.conditions.reduce(
        (weight, condition) => weight * (condition.weightMultiplier || 1),
        1
      );
      return sum + (behavior.baseWeight * conditionWeight);
    }, 0);

    // Select random behavior based on weights
    let random = Math.random() * totalWeight;
    for (const behavior of validBehaviors) {
      const conditionWeight = behavior.conditions.reduce(
        (weight, condition) => weight * (condition.weightMultiplier || 1),
        1
      );
      const weight = behavior.baseWeight * conditionWeight;
      
      if (random < weight) {
        return behavior;
      }
      random -= weight;
    }

    return validBehaviors[0]; // Fallback to first behavior
  }, []);

  // Mirror a user's action with mischief
  const mirrorAction = useCallback(async (action, context = {}) => {
    if (!user?.uid || isLoading) return null;

    try {
      const behavior = getRandomBehavior(user, action, context);
      if (!behavior) return null;

      // Apply cooldown
      cooldownManager.setCooldown(`mischief_${behavior.id}`, behavior.cooldown);

      // Get mood template
      const moodState = mood || 'default';
      const template = MOOD_TEMPLATES[moodState] || MOOD_TEMPLATES.default;
      
      // Generate message based on behavior type
      let message;
      if (behavior.type === 'tease_emoji' && template.tease_emoji) {
        const messages = template.tease_emoji;
        message = messages[Math.floor(Math.random() * messages.length)](user);
      } else if (behavior.type === 'gossip' && template.gossip) {
        const messages = template.gossip;
        message = messages[Math.floor(Math.random() * messages.length)](user);
      }

      if (!message) return null;

      // Update message history
      setMessageHistory(prev => {
        const newHistory = [
          { id: uuidv4(), message, timestamp: new Date() },
          ...prev.slice(0, MAX_MESSAGE_HISTORY - 1)
        ];
        return newHistory;
      });

      return { message, behavior: behavior.id };
    } catch (error) {
      console.error('Error in mirrorAction:', error);
      return null;
    }
  }, [user, mood, isLoading, getRandomBehavior]);

  return (
    <MischiefContext.Provider value={{ mirrorAction, messageHistory, isLoading }}>
      {children}
    </MischiefContext.Provider>
  );
};

export const useMischief = () => {
  const context = useContext(MischiefContext);
  if (!context) {
    throw new Error('useMischief must be used within a MischiefProvider');
  }
  return context;
};

export default MischiefContext;
