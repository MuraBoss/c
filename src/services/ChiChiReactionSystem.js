import { Animated, Easing } from 'react-native';
import { eventBus, EVENT_TYPES } from './ChiChiEventBus';
import { useChiChiState } from '../contexts/ChiChiStateContext';

// Reaction types and their properties
const REACTION_TYPES = {
  // Positive reactions
  HAPPY: {
    emoji: '😊',
    duration: 3000,
    cooldown: 5000,
    energyCost: 5,
    moodFilter: ['happy', 'hype', 'neutral'],
    animation: {
      scale: [1, 1.2, 1],
      duration: 800,
      easing: Easing.elastic(1.5),
    },
  },
  EXCITED: {
    emoji: '🤩',
    duration: 4000,
    cooldown: 10000,
    energyCost: 10,
    moodFilter: ['hype', 'happy'],
    animation: {
      scale: [0.8, 1.5, 1],
      rotate: ['-15deg', '0deg', '15deg', '0deg'],
      duration: 1000,
      easing: Easing.bounce,
    },
  },
  
  // Playful reactions
  WINK: {
    emoji: '😉',
    duration: 2000,
    cooldown: 15000,
    energyCost: 3,
    moodFilter: ['happy', 'playful', 'neutral'],
    animation: {
      scale: [1, 1.1, 1],
      duration: 600,
      easing: Easing.out(Easing.quad),
    },
  },
  
  // Negative reactions
  SAD: {
    emoji: '😢',
    duration: 4000,
    cooldown: 30000,
    energyCost: 8,
    moodFilter: ['sad', 'shy', 'neutral'],
    animation: {
      translateY: [0, -5, 0],
      opacity: [1, 0.8, 1],
      duration: 1200,
      easing: Easing.inOut(Easing.ease),
    },
  },
  
  // Special reactions
  HEART_EYES: {
    emoji: '🥰',
    duration: 3000,
    cooldown: 30000,
    energyCost: 15,
    moodFilter: ['happy', 'loving'],
    requiresUnlock: 'secret_love',
    animation: {
      scale: [0.5, 1.2, 1],
      rotate: ['-10deg', '10deg', '0deg'],
      duration: 1500,
      easing: Easing.elastic(1.5),
    },
  },
};

// Reaction manager class
class ReactionManager {
  constructor() {
    this.activeReactions = new Map();
    this.reactionCooldowns = new Map();
    this.animationValues = new Map();
  }

  // Check if a reaction can be triggered
  canTriggerReaction(type, mood) {
    const reaction = REACTION_TYPES[type];
    if (!reaction) return false;
    
    // Check if reaction is unlocked
    if (reaction.requiresUnlock && !this.isSecretUnlocked(reaction.requiresUnlock)) {
      return false;
    }
    
    // Check mood filter
    if (!reaction.moodFilter.includes(mood)) {
      return false;
    }
    
    // Check cooldown
    const lastTrigger = this.reactionCooldowns.get(type) || 0;
    if (Date.now() - lastTrigger < reaction.cooldown) {
      return false;
    }
    
    return true;
  }

  // Trigger a reaction
  triggerReaction(type, onComplete = () => {}) {
    const reaction = REACTION_TYPES[type];
    if (!reaction) return null;
    
    const reactionId = `reaction_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Initialize animation values
    const animValues = {
      opacity: new Animated.Value(0),
      scale: new Animated.Value(0.5),
      translateY: new Animated.Value(20),
      rotate: new Animated.Value(0),
    };
    
    this.animationValues.set(reactionId, animValues);
    
    // Create animation sequence
    const animations = [
      Animated.parallel([
        Animated.timing(animValues.opacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.spring(animValues.scale, {
          toValue: 1,
          friction: 3,
          useNativeDriver: true,
        }),
        Animated.timing(animValues.translateY, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
        }),
      ]),
      Animated.delay(reaction.duration - 600),
      Animated.parallel([
        Animated.timing(animValues.opacity, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(animValues.translateY, {
          toValue: -20,
          duration: 400,
          useNativeDriver: true,
        }),
      ]),
    ];
    
    // Start animation
    Animated.sequence(animations).start(() => {
      this.cleanupReaction(reactionId);
      onComplete();
    });
    
    // Set cooldown
    this.reactionCooldowns.set(type, Date.now());
    
    // Return reaction data
    return {
      id: reactionId,
      type,
      emoji: reaction.emoji,
      animationValues: animValues,
      duration: reaction.duration,
    };
  }
  
  // Clean up reaction resources
  cleanupReaction(reactionId) {
    this.animationValues.delete(reactionId);
  }
  
  // Check if a secret is unlocked (placeholder implementation)
  isSecretUnlocked(secretId) {
    // This would check against the user's unlocked secrets
    return false;
  }
}

// Create a singleton instance
export const reactionManager = new ReactionManager();

// React Hook for using reactions in components
export const useChiChiReactions = () => {
  const { mood, energy, modifyEnergy } = useChiChiState();
  
  const triggerReaction = (type) => {
    const reaction = REACTION_TYPES[type];
    if (!reaction) return null;
    
    // Check energy cost
    if (energy < reaction.energyCost) {
      console.log('Not enough energy for reaction');
      return null;
    }
    
    // Check if reaction can be triggered
    if (!reactionManager.canTriggerReaction(type, mood)) {
      return null;
    }
    
    // Deduct energy
    modifyEnergy(-reaction.energyCost);
    
    // Trigger the reaction
    return reactionManager.triggerReaction(type);
  };
  
  // Get animation style for a reaction
  const getReactionStyle = (reaction) => {
    if (!reaction || !reaction.animationValues) return {};
    
    const { opacity, scale, translateY, rotate } = reaction.animationValues;
    
    return {
      opacity,
      transform: [
        { scale },
        { translateY },
        { rotate: rotate || '0deg' },
      ],
    };
  };
  
  return {
    triggerReaction,
    getReactionStyle,
    REACTION_TYPES,
  };
};

// Initialize event listeners for automatic reactions
const initReactionListeners = () => {
  // Example: React to happy messages
  eventBus.on(EVENT_TYPES.MESSAGE_SENT, (event) => {
    if (event.data.text.toLowerCase().includes('happy')) {
      reactionManager.triggerReaction('HAPPY');
    }
  });
  
  // Example: React to gifts
  eventBus.on(EVENT_TYPES.GIFT_SENT, () => {
    reactionManager.triggerReaction('HEART_EYES');
  });
};

// Initialize the reaction system
initReactionListeners();

export default reactionManager;
