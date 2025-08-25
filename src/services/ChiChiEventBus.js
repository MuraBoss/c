import { EventEmitter } from 'events';
import { v4 as uuidv4 } from 'uuid';

// Define event types
export const EVENT_TYPES = {
  // User Actions
  MESSAGE_SENT: 'message_sent',
  GIFT_SENT: 'gift_sent',
  MUSIC_PLAYED: 'music_played',
  PROFILE_VIEWED: 'profile_viewed',
  SECRET_FOUND: 'secret_found',
  
  // System Events
  IDLE_STATE_CHANGED: 'idle_state_changed',
  ENERGY_CHANGED: 'energy_changed',
  MOOD_CHANGED: 'mood_changed',
  
  // Chi-Chi Actions
  CHICHI_REACTION: 'chichi_reaction',
  CHICHI_EMOTE: 'chichi_emote',
  CHICHI_MISCHIEF: 'chichi_mischief',
};

// Initialize event bus
class ChiChiEventBus extends EventEmitter {
  constructor() {
    super();
    this.setMaxListeners(100); // Allow many listeners
    this.reactionCooldowns = new Map();
    this.eventHistory = [];
    this.maxHistory = 100; // Keep last 100 events
  }

  // Emit event with rate limiting
  emit(event, data) {
    const eventId = uuidv4();
    const timestamp = Date.now();
    const eventData = { 
      id: eventId,
      type: event,
      timestamp,
      data 
    };

    // Add to history and trim if needed
    this.eventHistory.push(eventData);
    if (this.eventHistory.length > this.maxHistory) {
      this.eventHistory.shift();
    }

    // Apply rate limiting for reaction events
    if (event === EVENT_TYPES.CHICHI_REACTION || event === EVENT_TYPES.CHICHI_EMOTE) {
      const cooldownKey = `${event}_${data?.reactionType || 'default'}`;
      const lastEventTime = this.reactionCooldowns.get(cooldownKey) || 0;
      const cooldown = this.getCooldownForReaction(data?.reactionType);
      
      if (timestamp - lastEventTime < cooldown) {
        return false; // Skip this event due to cooldown
      }
      
      this.reactionCooldowns.set(cooldownKey, timestamp);
    }

    // Emit the event
    return super.emit(event, eventData);
  }

  // Get events of a specific type within a time window
  getEvents(type, timeWindowMs = 60000) {
    const now = Date.now();
    return this.eventHistory.filter(
      event => event.type === type && 
              (now - event.timestamp) <= timeWindowMs
    );
  }

  // Count events of a specific type within a time window
  countEvents(type, timeWindowMs = 60000) {
    return this.getEvents(type, timeWindowMs).length;
  }

  // Get cooldown duration for different reaction types
  getCooldownForReaction(reactionType) {
    const cooldowns = {
      // Prevent rapid-fire reactions
      default: 5000, // 5 seconds
      small: 2000,   // 2 seconds for subtle reactions
      major: 10000,  // 10 seconds for major reactions
      special: 30000 // 30 seconds for special/rare reactions
    };
    
    return cooldowns[reactionType] || cooldowns.default;
  }

  // Reset all cooldowns (useful for testing)
  resetCooldowns() {
    this.reactionCooldowns.clear();
  }

  // Clear event history
  clearHistory() {
    this.eventHistory = [];
  }
}

// Create a singleton instance
export const eventBus = new ChiChiEventBus();

// Helper function to create event handlers
export const createEventHandler = (eventType, handler) => {
  const wrappedHandler = (eventData) => {
    try {
      return handler(eventData);
    } catch (error) {
      console.error(`Error in ${eventType} handler:`, error);
      // Emit error event that can be handled by error tracking
      eventBus.emit('error', { 
        error, 
        context: `Event handler for ${eventType}`,
        eventData 
      });
    }
  };

  eventBus.on(eventType, wrappedHandler);
  
  // Return cleanup function
  return () => {
    eventBus.off(eventType, wrappedHandler);
  };
};

// Log all events in development
if (__DEV__) {
  eventBus.on('*', (event) => {
    console.log(`[ChiChiEvent] ${event.type}`, event);
  });
}

export default eventBus;
