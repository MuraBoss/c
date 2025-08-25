import { useEffect, useCallback } from 'react';
import { eventBus, EVENT_TYPES } from './ChiChiEventBus';
import { useChiChiState } from '../contexts/ChiChiStateContext';

// Mood configuration
const MOOD_CONFIG = {
  // Base mood properties
  moods: {
    neutral: {
      energyDrain: 0.5, // per minute
      energyRecovery: 1.0, // per minute when resting
      moodDecay: 0.2, // tendency to return to neutral
      reactionModifier: 1.0,
    },
    happy: {
      energyDrain: 0.7,
      energyRecovery: 1.2,
      moodDecay: 0.1,
      reactionModifier: 1.3,
    },
    hype: {
      energyDrain: 1.2,
      energyRecovery: 0.8,
      moodDecay: 0.15,
      reactionModifier: 1.5,
    },
    shy: {
      energyDrain: 0.3,
      energyRecovery: 1.5,
      moodDecay: 0.25,
      reactionModifier: 0.7,
    },
    salty: {
      energyDrain: 0.9,
      energyRecovery: 0.5,
      moodDecay: 0.3,
      reactionModifier: 1.1,
    },
  },
  
  // Mood influences from events
  eventInfluences: {
    [EVENT_TYPES.MESSAGE_SENT]: {
      mood: 'happy',
      energy: 5,
      affinity: 1,
    },
    [EVENT_TYPES.GIFT_SENT]: {
      mood: 'hype',
      energy: 10,
      affinity: 5,
    },
    [EVENT_TYPES.MUSIC_PLAYED]: {
      mood: 'happy',
      energy: 3,
      affinity: 2,
    },
    [EVENT_TYPES.PROFILE_VIEWED]: {
      mood: 'shy',
      energy: 2,
      affinity: 3,
    },
  },
  
  // Energy thresholds
  energyThresholds: {
    exhausted: 10,
    tired: 30,
    energized: 70,
  },
};

// Mood change reasons for logging
const MOOD_CHANGE_REASONS = {
  EVENT: 'event',
  ENERGY_LOW: 'energy_low',
  ENERGY_HIGH: 'energy_high',
  IDLE: 'idle',
  MANUAL: 'manual',
};

// Mood system hook
export const useChiChiMoodSystem = () => {
  const {
    mood,
    energy,
    affinity,
    updateState,
    modifyEnergy,
    setMood: setMoodState,
  } = useChiChiState();
  
  // Get current mood config
  const getMoodConfig = useCallback((moodType = mood) => {
    return MOOD_CONFIG.moods[moodType] || MOOD_CONFIG.moods.neutral;
  }, [mood]);
  
  // Calculate energy drain based on current mood
  const calculateEnergyDrain = useCallback(() => {
    const { energyDrain } = getMoodConfig();
    return energyDrain;
  }, [getMoodConfig]);
  
  // Calculate energy recovery based on current mood
  const calculateEnergyRecovery = useCallback(() => {
    const { energyRecovery } = getMoodConfig();
    return energyRecovery;
  }, [getMoodConfig]);
  
  // Update mood based on energy levels
  const updateMoodFromEnergy = useCallback(() => {
    const { energyThresholds } = MOOD_CONFIG;
    let newMood = mood;
    let reason = '';
    
    if (energy < energyThresholds.exhausted) {
      newMood = 'tired';
      reason = MOOD_CHANGE_REASONS.ENERGY_LOW;
    } else if (energy < energyThresholds.tired) {
      newMood = 'shy';
      reason = MOOD_CHANGE_REASONS.ENERGY_LOW;
    } else if (energy > energyThresholds.energized) {
      newMood = 'happy';
      reason = MOOD_CHANGE_REASONS.ENERGY_HIGH;
    }
    
    if (newMood !== mood && reason) {
      setMoodState(newMood);
      logMoodChange(mood, newMood, reason);
      return true;
    }
    
    return false;
  }, [energy, mood, setMoodState]);
  
  // Apply mood decay (tendency to return to neutral)
  const applyMoodDecay = useCallback(() => {
    if (mood === 'neutral') return false;
    
    const { moodDecay } = getMoodConfig();
    if (Math.random() < moodDecay) {
      const prevMood = mood;
      setMoodState('neutral');
      logMoodChange(prevMood, 'neutral', MOOD_CHANGE_REASONS.IDLE);
      return true;
    }
    return false;
  }, [mood, getMoodConfig, setMoodState]);
  
  // Log mood changes (for analytics and debugging)
  const logMoodChange = (fromMood, toMood, reason) => {
    console.log(`Mood changed: ${fromMood} -> ${toMood} (${reason})`);
    eventBus.emit(EVENT_TYPES.MOOD_CHANGED, {
      fromMood,
      toMood,
      reason,
      timestamp: Date.now(),
      energy,
      affinity,
    });
  };
  
  // Handle energy updates over time
  useEffect(() => {
    const interval = setInterval(() => {
      const isResting = energy < 30; // Example condition for resting state
      const energyChange = isResting 
        ? calculateEnergyRecovery() 
        : -calculateEnergyDrain();
      
      modifyEnergy(energyChange);
      updateMoodFromEnergy();
      applyMoodDecay();
      
    }, 60000); // Update every minute
    
    return () => clearInterval(interval);
  }, [calculateEnergyDrain, calculateEnergyRecovery, energy, modifyEnergy, updateMoodFromEnergy, applyMoodDecay]);
  
  // Handle mood changes from events
  useEffect(() => {
    const handleEvent = (event) => {
      const influence = MOOD_CONFIG.eventInfluences[event.type];
      if (!influence) return;
      
      // Update energy
      if (influence.energy) {
        modifyEnergy(influence.energy);
      }
      
      // Update affinity
      if (influence.affinity) {
        updateState({ affinity: Math.min(100, affinity + influence.affinity) });
      }
      
      // Update mood if different
      if (influence.mood && influence.mood !== mood) {
        const prevMood = mood;
        setMoodState(influence.mood);
        logMoodChange(prevMood, influence.mood, MOOD_CHANGE_REASONS.EVENT);
      }
    };
    
    // Listen to mood-affecting events
    const eventTypes = Object.keys(MOOD_CONFIG.eventInfluences);
    eventTypes.forEach(type => {
      eventBus.on(type, handleEvent);
    });
    
    return () => {
      eventTypes.forEach(type => {
        eventBus.off(type, handleEvent);
      });
    };
  }, [affinity, mood, modifyEnergy, setMoodState, updateState]);
  
  // Manually set mood (e.g., from UI)
  const setMood = useCallback((newMood, duration = null) => {
    if (!MOOD_CONFIG.moods[newMood]) {
      console.warn(`Invalid mood: ${newMood}`);
      return;
    }
    
    const prevMood = mood;
    setMoodState(newMood, duration);
    logMoodChange(prevMood, newMood, MOOD_CHANGE_REASONS.MANUAL);
  }, [mood, setMoodState]);
  
  return {
    mood,
    energy,
    affinity,
    setMood,
    getMoodConfig,
    updateMoodFromEnergy,
    applyMoodDecay,
  };
};

// Initialize mood system
export const initMoodSystem = () => {
  // Set up any global mood-related event listeners
  console.log('Mood system initialized');
};

// Initialize the mood system when this module is loaded
initMoodSystem();

export default useChiChiMoodSystem;
