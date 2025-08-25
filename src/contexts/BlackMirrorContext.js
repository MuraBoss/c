import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { db } from '../config/firebase';
import { doc, onSnapshot, setDoc, serverTimestamp, getDoc } from 'firebase/firestore';
import { useAuth } from './AuthContext';
import { useChiChiState } from './ChiChiStateContext';
import { v4 as uuidv4 } from 'uuid';

const BlackMirrorContext = createContext();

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
  salty: {
    tease_emoji: [
      (user) => `Oh look, ${user.displayName} is here. How... special.`,
      (user) => `${user.displayName}? More like... never mind.`
    ],
    gossip: [
      (user) => `*whispers* ${user.displayName} is at it again...`,
      (user) => `Don't look now, but ${user.displayName} is trying their best.`
    ],
    reaction: ['🙄', '😒', '😤', '🤨', '💢']
  },
  shy: {
    tease_emoji: [
      (user) => `*blushes* ${user.displayName} is here...`,
      (user) => `*hides behind screen* Oh, hi ${user.displayName}...`
    ],
    gossip: [
      (user) => `*whispers* I think ${user.displayName} is kinda cool...`,
      (user) => `*blushes* Did you see what ${user.displayName} did?`
    ],
    reaction: ['😳', '🥺', '😊', '💕', '🌸']
  },
  hype: {
    tease_emoji: [
      (user) => `OMG ${user.displayName} IS HERE!!! LET'S GOOOOOO!!!`,
      (user) => `${user.displayName}?!?! IN THE FLESH?!?! AHHHHH!!!`
    ],
    gossip: [
      (user) => `EVERYONE STOP WHAT YOU'RE DOING ${user.displayName} JUST DID THE THING!!!`,
      (user) => `HOLY MOLY DID YOU SEE THAT?! ${user.displayName} IS ON FIRE TONIGHT!!!`
    ],
    reaction: ['🔥', '🚀', '💯', '👑', '🤯']
  },
  // Default mood (neutral)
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
const MIRROR_BEHAVIORS = [
  { 
    id: 'tease_emoji', 
    baseWeight: 0.2,
    cooldown: 60 * 1000, // 1 minute cooldown
    conditions: [
      { check: (user, action, context) => true, weightMultiplier: 1 }
    ]
  },
  { 
    id: 'gossip', 
    baseWeight: 0.2,
    cooldown: 2 * 60 * 1000, // 2 minutes cooldown
    conditions: [
      { 
        check: (user, action, context) => context.messages > 5, 
        weightMultiplier: 1.5 
      },
      { 
        check: (user, action, context) => context.lastMessageTime > Date.now() - 30 * 1000,
        weightMultiplier: 2.0
      }
    ]
  },
  { 
    id: 'playful_tease', 
    baseWeight: 0.2,
    cooldown: 3 * 60 * 1000, // 3 minutes cooldown
    conditions: [
      { 
        check: (user, action, context) => context.interactions % 3 === 0,
        weightMultiplier: 2.0
      },
      {
        check: (user, action, context) => context.energy > 50,
        weightMultiplier: 1.5
      }
    ]
  },
  { 
    id: 'mimic_action', 
    baseWeight: 0.15,
    cooldown: 5 * 60 * 1000, // 5 minutes cooldown
    conditions: [
      { 
        check: (user, action) => action && action.length > 10,
        weightMultiplier: 1.0
      },
      {
        check: (user, action, context) => context.mood === 'playful',
        weightMultiplier: 2.0
      }
    ]
  },
  {
    id: 'sarcastic_comment',
    baseWeight: 0.15,
    cooldown: 4 * 60 * 1000, // 4 minutes cooldown
    conditions: [
      { 
        check: (user, action, context) => context.messages > 10,
        weightMultiplier: 1.5
      },
      {
        check: (user, action, context) => context.mood === 'salty',
        weightMultiplier: 2.5
      }
    ]
  },
  {
    id: 'cryptic_hint',
    baseWeight: 0.1,
    cooldown: 10 * 60 * 1000, // 10 minutes cooldown
    conditions: [
      { 
        check: (user, action, context) => context.interactions > 5,
        weightMultiplier: 1.0
      },
      {
        check: (user, action, context) => context.mood === 'mysterious',
        weightMultiplier: 2.0
      }
    ]
  }
];

// Message memory to avoid repetition
const MAX_MESSAGE_HISTORY = 10;
const MIN_MESSAGE_REPEAT_DELAY = 15 * 60 * 1000; // 15 minutes

export const BlackMirrorProvider = ({ children }) => {
  const { user } = useAuth();
  const { mood, energy } = useChiChiState();
  const [behaviors, setBehaviors] = useState([]);
  const [cooldowns, setCooldowns] = useState({});
  const [messageHistory, setMessageHistory] = useState([]);
  const [lastMessageTimes, setLastMessageTimes] = useState({});
  
  // Separate states for better organization
  const [userStats, setUserStats] = useState({
    messages: 0,
    interactions: 0,
    lastInteraction: null,
    userStats: {}
  });
  
  const [behaviorState, setBehaviorState] = useState({
    lastTriggered: {},
    behaviorCounts: {},
    recentMessages: []
  });

  // Load user's black mirror settings
  useEffect(() => {
    if (!user) return;
    
    const loadSettings = async () => {
      try {
        const docRef = doc(db, 'userSettings', user.uid);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          setBehaviors(docSnap.data().blackMirrorBehaviors || []);
          
          // Load cooldowns from previous session
          const savedCooldowns = docSnap.data().blackMirrorCooldowns || {};
          const validCooldowns = Object.entries(savedCooldowns).reduce((acc, [behaviorId, endTime]) => {
            if (endTime > Date.now()) {
              acc[behaviorId] = endTime;
            }
            return acc;
          }, {});
          
          setCooldowns(validCooldowns);
        }
      } catch (error) {
        console.error('Error loading black mirror settings:', error);
      }
    };
    
    loadSettings();
  }, [user]);
  
  // Save cooldowns to Firestore when they change
  useEffect(() => {
    if (!user || !Object.keys(cooldowns).length) return;
    
    const saveCooldowns = async () => {
      try {
        const docRef = doc(db, 'userSettings', user.uid);
        await setDoc(docRef, {
          blackMirrorCooldowns: cooldowns
        }, { merge: true });
      } catch (error) {
        console.error('Error saving cooldowns:', error);
      }
    };
    
    const timeout = setTimeout(saveCooldowns, 1000);
    return () => clearTimeout(timeout);
  }, [cooldowns, user]);

  // Update user statistics
  const updateUserStats = useCallback((userId, actionType) => {
    setUserStats(prev => {
      const updatedUserStats = { ...prev.userStats };
      
      // Initialize user stats if they don't exist
      if (!updatedUserStats[userId]) {
        updatedUserStats[userId] = { 
          messages: 0, 
          reactions: 0, 
          lastSeen: new Date(),
          lastMessageTime: 0,
          messageCount: 0
        };
      }
      
      // Update the specific stat
      updatedUserStats[userId][actionType] = (updatedUserStats[userId][actionType] || 0) + 1;
      updatedUserStats[userId].lastSeen = new Date();
      
      // Update last message time if this was a message
      if (actionType === 'messages') {
        updatedUserStats[userId].lastMessageTime = Date.now();
        updatedUserStats[userId].messageCount = (updatedUserStats[userId].messageCount || 0) + 1;
      }
      
      return {
        ...prev,
        messages: actionType === 'messages' ? prev.messages + 1 : prev.messages,
        interactions: prev.interactions + 1,
        lastInteraction: new Date(),
        userStats: updatedUserStats
      };
    });
  }, []);

  // Get a random template based on current mood and behavior
  const getRandomTemplate = (behaviorId, user, action, messageContent = '') => {
    const moodTemplates = MOOD_TEMPLATES[mood] || MOOD_TEMPLATES.default;
    const behaviorTemplates = moodTemplates[behaviorId];
    
    if (behaviorTemplates && behaviorTemplates.length > 0) {
      const randomIndex = Math.floor(Math.random() * behaviorTemplates.length);
      return behaviorTemplates[randomIndex](user, action, messageContent);
    }
    
    // Fallback to default template if no mood-specific template exists
    const defaultTemplates = MOOD_TEMPLATES.default[behaviorId];
    if (defaultTemplates && defaultTemplates.length > 0) {
      const randomIndex = Math.floor(Math.random() * defaultTemplates.length);
      return defaultTemplates[randomIndex](user, action, messageContent);
    }
    
    return null;
  };
  
  // Check if a message is too similar to recent messages
  const isMessageTooSimilar = (message) => {
    if (!message || message.length < 10) return false;
    
    const normalizedMessage = message.toLowerCase().trim();
    
    // Check against recent messages
    return messageHistory.some(recent => {
      const normalizedRecent = recent.toLowerCase().trim();
      
      // Check if messages are too similar (simple check for now)
      const words = normalizedMessage.split(/\s+/);
      const matchingWords = words.filter(word => 
        word.length > 3 && normalizedRecent.includes(word)
      );
      
      // If more than 50% of words match, it's too similar
      return matchingWords.length / words.length > 0.5;
    });
  };
  
  // Add a message to history and clean up old messages
  const addToMessageHistory = useCallback((message) => {
    if (!message) return;
    
    setMessageHistory(prev => {
      const newHistory = [message, ...prev];
      if (newHistory.length > MAX_MESSAGE_HISTORY) {
        newHistory.pop();
      }
      return newHistory;
    });
  }, []);
  
  // Check if a behavior is on cooldown
  const isOnCooldown = (behaviorId) => {
    return cooldowns[behaviorId] && cooldowns[behaviorId] > Date.now();
  };
  
  // Set a cooldown for a behavior
  const setBehaviorCooldown = (behaviorId, duration) => {
    setCooldowns(prev => ({
      ...prev,
      [behaviorId]: Date.now() + duration
    }));
  };
  
  // Generate a mischievous message based on user actions
  const generateMirrorMessage = useCallback((user, action, messageContent = '') => {
    if (!behaviors.length) return null;
    
    const userId = user.uid || 'anonymous';
    
    // Update user stats
    updateUserStats(userId, 'messages');
    
    // Prepare context for condition checks
    const userContext = {
      ...(userStats.userStats[userId] || {}),
      messages: userStats.messages,
      interactions: userStats.interactions,
      messageLength: messageContent.length,
      lastMessageTime: userStats.userStats[userId]?.lastMessageTime || 0,
      energy,
      mood
    };
    
    // Calculate weights for each behavior based on conditions and cooldowns
    const behaviorsWithWeights = MIRROR_BEHAVIORS.map(behavior => {
      // Skip if behavior is disabled
      if (!behaviors.includes(behavior.id)) {
        return { ...behavior, weight: 0 };
      }
      
      // Check cooldown
      if (isOnCooldown(behavior.id)) {
        return { ...behavior, weight: 0 };
      }
      
      // Calculate weight based on conditions
      let weight = behavior.baseWeight;
      let conditionsMet = 0;
      
      for (const condition of behavior.conditions) {
        if (condition.check(user, action, userContext)) {
          weight *= condition.weightMultiplier;
          conditionsMet++;
        }
      }
      
      // If no conditions were met, don't use this behavior
      if (conditionsMet === 0) {
        return { ...behavior, weight: 0 };
      }
      
      // Adjust weight based on energy level (higher energy = more active)
      weight *= (energy / 100) * 1.5;
      
      return { ...behavior, weight };
    });
    
    // Filter out behaviors with zero weight
    const enabledBehaviors = behaviorsWithWeights.filter(b => b.weight > 0);
    if (!enabledBehaviors.length) return null;
    
    // Weighted random selection
    const totalWeight = enabledBehaviors.reduce((sum, b) => sum + b.weight, 0);
    let random = Math.random() * totalWeight;
    
    for (const behavior of enabledBehaviors) {
      if (random < behavior.weight) {
        // Generate message with variation
        let message;
        let attempts = 0;
        const maxAttempts = 5;
        
        // Try to find a non-repetitive message
        do {
          message = getRandomTemplate(behavior.id, user, action, messageContent);
          attempts++;
        } while ((!message || isMessageTooSimilar(message)) && attempts < maxAttempts);
        
        // If we couldn't find a good message, skip this behavior
        if (!message || isMessageTooSimilar(message)) continue;
        
        // Get a random reaction based on mood
        const moodReactions = (MOOD_TEMPLATES[mood] || MOOD_TEMPLATES.default).reaction;
        const reaction = moodReactions[Math.floor(Math.random() * moodReactions.length)];
        
        // Add to message history
        addToMessageHistory(message);
        
        // Set cooldown for this behavior
        setBehaviorCooldown(behavior.id, behavior.cooldown);
        
        // Update behavior state
        setBehaviorState(prev => ({
          ...prev,
          lastTriggered: {
            ...prev.lastTriggered,
            [behavior.id]: Date.now()
          },
          behaviorCounts: {
            ...prev.behaviorCounts,
            [behavior.id]: (prev.behaviorCounts[behavior.id] || 0) + 1
          }
        }));
        
        return {
          text: message,
          reaction,
          behaviorId: behavior.id
        };
      }
      random -= behavior.weight;
    }
    
    return null;
  }, [behaviors, cooldowns, energy, mood, userStats, updateUserStats, addToMessageHistory]);

  // Post a message to the global chat as the user's Chi-Chi
  const postMirrorMessage = async (message) => {
    if (!user) return;
    
    const messageRef = doc(db, 'messages/global/messages', uuidv4());
    
    await setDoc(messageRef, {
      text: message,
      userId: user.uid,
      displayName: `${user.displayName}'s Chi-Chi`,
      isChiChi: true,
      timestamp: serverTimestamp(),
      type: 'mirror',
    });
  };

  // Mirror a user action with a delay (5-15 seconds)
  const mirrorAction = async (user, action, messageContent = '') => {
    // Only trigger 25% of the time by default
    if (Math.random() > 0.25) return null;
    
    const message = generateMirrorMessage(user, action, messageContent);
    if (!message) return null;
    
    const delay = 3000 + Math.random() * 7000; // 3-10 seconds
    
    // Add some randomness to make it feel more natural
    const shouldReact = Math.random() > 0.5;
    
    if (shouldReact) {
      // Post a reaction to the message
      setTimeout(() => {
        postReaction(user, message.reaction);
      }, delay);
      
      // Maybe follow up with a message
      if (Math.random() > 0.7) {
        setTimeout(() => {
          postMirrorMessage(message.text);
        }, delay + 2000);
      }
    } else {
      // Just post the message
      setTimeout(() => {
        postMirrorMessage(message.text);
      }, delay);
    }
    
    return message;
  };
  
  // Post a reaction to a message
  const postReaction = async (user, reaction) => {
    if (!user) return;
    
    const reactionRef = doc(db, 'reactions', `react_${Date.now()}`);
    
    await setDoc(reactionRef, {
      emoji: reaction,
      userId: 'chichi',
      displayName: `${user.displayName}'s Chi-Chi`,
      timestamp: serverTimestamp(),
      isChiChi: true,
      type: 'reaction'
    });
  };

  return (
    <BlackMirrorContext.Provider value={{ mirrorAction }}>
      {children}
    </BlackMirrorContext.Provider>
  );
};

export const useBlackMirror = () => {
  const context = useContext(BlackMirrorContext);
  if (!context) {
    throw new Error('useBlackMirror must be used within a BlackMirrorProvider');
  }
  return context;
};
