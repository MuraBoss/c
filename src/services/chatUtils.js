import { Platform } from 'react-native';
import { MESSAGE_TYPES, CHAT_TYPES, ERROR_MESSAGES } from './constants';

/**
 * Validates message data before sending
 * @param {Object} message - Message data to validate
 * @returns {Object} Validation result { isValid: boolean, error?: string }
 */
export const validateMessage = (message) => {
  if (!message) {
    return { isValid: false, error: ERROR_MESSAGES.INVALID_INPUT };
  }

  const { content, type = MESSAGE_TYPES.TEXT, chatId, senderId } = message;

  if (!chatId) {
    return { isValid: false, error: 'Chat ID is required' };
  }

  if (!senderId && type !== MESSAGE_TYPES.SYSTEM) {
    return { isValid: false, error: 'Sender ID is required' };
  }

  if (typeof content === 'undefined' && type !== MESSAGE_TYPES.SYSTEM) {
    return { isValid: false, error: 'Message content is required' };
  }

  // Validate content based on message type
  switch (type) {
    case MESSAGE_TYPES.TEXT:
      if (typeof content !== 'string' || content.trim().length === 0) {
        return { 
          isValid: false, 
          error: 'Text message content must be a non-empty string' 
        };
      }
      break;
      
    case MESSAGE_TYPES.IMAGE:
    case MESSAGE_TYPES.VIDEO:
    case MESSAGE_TYPES.VOICE:
    case MESSAGE_TYPES.DOCUMENT:
      if (typeof content !== 'string' || !content.startsWith('http')) {
        return { 
          isValid: false, 
          error: 'Media message must have a valid URL' 
        };
      }
      break;
      
    case MESSAGE_TYPES.SYSTEM:
      // System messages can have any content type
      break;
      
    default:
      return { 
        isValid: false, 
        error: `Unsupported message type: ${type}` 
      };
  }

  return { isValid: true };
};

/**
 * Validates chat data before creation
 * @param {Object} chatData - Chat data to validate
 * @returns {Object} Validation result { isValid: boolean, error?: string }
 */
export const validateChat = (chatData) => {
  if (!chatData) {
    return { isValid: false, error: ERROR_MESSAGES.INVALID_INPUT };
  }

  const { type, participants = [], createdBy } = chatData;

  if (!Object.values(CHAT_TYPES).includes(type)) {
    return { 
      isValid: false, 
      error: `Invalid chat type. Must be one of: ${Object.values(CHAT_TYPES).join(', ')}` 
    };
  }

  if (!createdBy) {
    return { 
      isValid: false, 
      error: 'Chat creator ID is required' 
    };
  }

  // Validate participants based on chat type
  if (type === CHAT_TYPES.DIRECT) {
    if (participants.length !== 1) {
      return { 
        isValid: false, 
        error: 'Direct chats must have exactly 1 participant' 
      };
    }
    
    if (participants[0] === createdBy) {
      return { 
        isValid: false, 
        error: 'Cannot create a direct chat with yourself' 
      };
    }
  } else if (type === CHAT_TYPES.GROUP) {
    if (participants.length < 1) {
      return { 
        isValid: false, 
        error: 'Group chats must have at least 1 participant' 
      };
    }
  }

  return { isValid: true };
};

/**
 * Processes message content before sending
 * @param {Object} message - Message data to process
 * @returns {Object} Processed message data
 */
export const processMessageContent = (message) => {
  const processed = { ...message };
  
  // Trim whitespace from text content
  if (processed.type === MESSAGE_TYPES.TEXT && typeof processed.content === 'string') {
    processed.content = processed.content.trim();
  }
  
  // Add platform info
  processed.metadata = {
    ...processed.metadata,
    platform: Platform.OS,
    appVersion: '1.0.0', // TODO: Get from app config
    timestamp: new Date().toISOString()
  };
  
  return processed;
};

/**
 * Processes chat data before saving
 * @param {Object} chatData - Chat data to process
 * @returns {Object} Processed chat data
 */
export const processChatData = (chatData) => {
  const processed = { ...chatData };
  
  // Ensure participants is an array and remove duplicates
  if (processed.participants) {
    processed.participants = Array.from(new Set(processed.participants));
  }
  
  // Add system fields if not provided
  if (!processed.createdAt) {
    processed.createdAt = new Date().toISOString();
  }
  
  if (!processed.updatedAt) {
    processed.updatedAt = new Date().toISOString();
  }
  
  // Set default values for optional fields
  if (processed.type === CHAT_TYPES.GROUP && !processed.name) {
    processed.name = 'New Group';
  }
  
  return processed;
};

/**
 * Formats a message for display
 * @param {Object} message - Message to format
 * @param {Object} currentUser - Current user data
 * @returns {Object} Formatted message
 */
export const formatMessage = (message, currentUser) => {
  if (!message) return null;
  
  const formatted = { ...message };
  
  // Convert Firestore timestamp to Date if needed
  if (formatted.timestamp?.toDate) {
    formatted.timestamp = formatted.timestamp.toDate();
  } else if (typeof formatted.timestamp === 'string') {
    formatted.timestamp = new Date(formatted.timestamp);
  }
  
  // Set isCurrentUser flag
  formatted.isCurrentUser = message.senderId === currentUser?.uid;
  
  // Format content based on type
  switch (formatted.type) {
    case MESSAGE_TYPES.IMAGE:
      formatted.displayContent = '📷 Photo';
      break;
      
    case MESSAGE_TYPES.VIDEO:
      formatted.displayContent = '🎥 Video';
      break;
      
    case MESSAGE_TYPES.VOICE:
      formatted.displayContent = '🎤 Voice message';
      break;
      
    case MESSAGE_TYPES.DOCUMENT:
      formatted.displayContent = '📄 Document';
      break;
      
    case MESSAGE_TYPES.SYSTEM:
      formatted.displayContent = formatted.content || 'System message';
      break;
      
    default:
      formatted.displayContent = formatted.content || '';
  }
  
  return formatted;
};

/**
 * Groups messages by date
 * @param {Array} messages - Array of messages
 * @returns {Object} Messages grouped by date
 */
export const groupMessagesByDate = (messages = []) => {
  if (!Array.isArray(messages)) return {};
  
  return messages.reduce((groups, message) => {
    const date = message.timestamp?.toDateString?.() || new Date().toDateString();
    
    if (!groups[date]) {
      groups[date] = [];
    }
    
    groups[date].push(message);
    return groups;
  }, {});
};

/**
 * Checks if a message should show the sender's avatar
 * @param {Object} message - Current message
 * @param {Object} previousMessage - Previous message in the list
 * @param {string} currentUserId - ID of the current user
 * @returns {boolean}
 */
export const shouldShowAvatar = (message, previousMessage, currentUserId) => {
  if (!message || message.senderId === currentUserId) return false;
  
  return (
    !previousMessage ||
    previousMessage.senderId !== message.senderId ||
    (message.timestamp - previousMessage.timestamp) > (15 * 60 * 1000) // 15 minutes
  );
};

/**
 * Checks if a message should show the timestamp
 * @param {Object} message - Current message
 * @param {Object} nextMessage - Next message in the list
 * @returns {boolean}
 */
export const shouldShowTimestamp = (message, nextMessage) => {
  if (!message) return false;
  
  return (
    !nextMessage ||
    nextMessage.senderId !== message.senderId ||
    (nextMessage.timestamp - message.timestamp) > (5 * 60 * 1000) // 5 minutes
  );
};

/**
 * Formats a timestamp for display
 * @param {Date|number|string} timestamp - Timestamp to format
 * @returns {string} Formatted time string
 */
export const formatTime = (timestamp) => {
  if (!timestamp) return '';
  
  const date = timestamp instanceof Date ? timestamp : new Date(timestamp);
  if (isNaN(date.getTime())) return '';
  
  return date.toLocaleTimeString([], { 
    hour: '2-digit', 
    minute: '2-digit',
    hour12: true
  });
};

/**
 * Formats a date for display
 * @param {Date|number|string} date - Date to format
 * @returns {string} Formatted date string
 */
export const formatDate = (date) => {
  if (!date) return '';
  
  const d = date instanceof Date ? date : new Date(date);
  if (isNaN(d.getTime())) return '';
  
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  
  if (d.toDateString() === today.toDateString()) {
    return 'Today';
  } else if (d.toDateString() === yesterday.toDateString()) {
    return 'Yesterday';
  } else if (d.getFullYear() === today.getFullYear()) {
    return d.toLocaleDateString([], { 
      month: 'short', 
      day: 'numeric' 
    });
  } else {
    return d.toLocaleDateString([], { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  }
};
