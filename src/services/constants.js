/**
 * Message types used in the chat system
 */
export const MESSAGE_TYPES = {
  TEXT: 'text',
  IMAGE: 'image',
  VIDEO: 'video',
  VOICE: 'voice',
  DOCUMENT: 'document',
  SYSTEM: 'system',
  EMOJI: 'emoji',
  GIFT: 'gift'
};

/**
 * Chat types
 */
export const CHAT_TYPES = {
  DIRECT: 'direct',
  GROUP: 'group',
  CHI_CHI: 'chi_chi',
  WORLD: 'world'
};

/**
 * Message statuses
 */
export const MESSAGE_STATUS = {
  SENDING: 'sending',
  SENT: 'sent',
  DELIVERED: 'delivered',
  READ: 'read',
  FAILED: 'failed'
};

/**
 * Chat member roles
 */
export const CHAT_ROLES = {
  OWNER: 'owner',
  ADMIN: 'admin',
  MEMBER: 'member'
};

/**
 * Error messages
 */
export const ERROR_MESSAGES = {
  INVALID_INPUT: 'Invalid input parameters',
  PERMISSION_DENIED: 'You do not have permission to perform this action',
  NOT_FOUND: 'The requested resource was not found',
  UNAUTHORIZED: 'You must be logged in to perform this action',
  RATE_LIMITED: 'Too many requests. Please try again later.',
  NETWORK_ERROR: 'Network error. Please check your connection and try again.',
  SERVER_ERROR: 'An unexpected error occurred. Please try again later.'
};

/**
 * File size limits in bytes
 */
export const FILE_LIMITS = {
  IMAGE: 10 * 1024 * 1024, // 10MB
  VIDEO: 50 * 1024 * 1024, // 50MB
  VOICE: 5 * 1024 * 1024,  // 5MB
  DOCUMENT: 20 * 1024 * 1024 // 20MB
};

/**
 * Allowed file MIME types
 */
export const ALLOWED_MIME_TYPES = {
  IMAGE: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
  VIDEO: ['video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/x-ms-wmv'],
  VOICE: ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp4', 'audio/aac'],
  DOCUMENT: [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/plain',
    'text/csv'
  ]
};

/**
 * XP actions and their corresponding XP values
 */
export const XP_ACTIONS = {
  SEND_MESSAGE: { xp: 10, cooldown: 0 }, // No cooldown for sending messages
  CREATE_CHAT: { xp: 20, cooldown: 0 },
  SEND_GIFT: { xp: 50, cooldown: 0 },
  RECEIVE_GIFT: { xp: 25, cooldown: 0 },
  COMPLETE_DAILY_GOAL: { xp: 100, cooldown: 24 * 60 * 60 * 1000 }, // 24 hours
  COMPLETE_PROFILE: { xp: 50, cooldown: 0 },
  INVITE_FRIEND: { xp: 100, cooldown: 0 },
  ACHIEVEMENT_UNLOCKED: { xp: 200, cooldown: 0 }
};

/**
 * Default chat settings
 */
export const DEFAULT_CHAT_SETTINGS = {
  notifications: {
    enabled: true,
    sound: true,
    preview: true,
    mentionsOnly: false
  },
  theme: 'system', // 'light', 'dark', or 'system'
  fontSize: 'medium', // 'small', 'medium', 'large'
  mediaAutoDownload: {
    wifi: 'all', // 'all', 'images', 'videos', 'documents', 'none'
    cellular: 'images',
    roaming: 'none'
  },
  saveToCameraRoll: true,
  backupEnabled: true,
  autoDeleteMessages: 'never' // '24h', '7d', '30d', 'never'
};

/**
 * Typing indicator timeout in milliseconds
 */
export const TYPING_INDICATOR_TIMEOUT = 10000; // 10 seconds

/**
 * Message read receipt timeout in milliseconds
 */
export const READ_RECEIPT_TIMEOUT = 2000; // 2 seconds

/**
 * Maximum number of messages to load per batch
 */
export const MESSAGES_PER_PAGE = 50;

/**
 * Maximum number of characters in a single message
 */
export const MAX_MESSAGE_LENGTH = 2000;

/**
 * Maximum number of participants in a group chat
 */
export const MAX_GROUP_PARTICIPANTS = 100;

/**
 * File upload chunk size in bytes (for large files)
 */
export const UPLOAD_CHUNK_SIZE = 1024 * 1024; // 1MB

/**
 * Maximum number of files that can be attached to a single message
 */
export const MAX_ATTACHMENTS_PER_MESSAGE = 10;

/**
 * Maximum number of emojis that can be sent in a single message
 */
export const MAX_EMOJIS_PER_MESSAGE = 20;

/**
 * Maximum number of reactions per message
 */
export const MAX_REACTIONS_PER_MESSAGE = 10;

/**
 * Maximum number of pinned messages per chat
 */
export const MAX_PINNED_MESSAGES = 100;

/**
 * Maximum number of characters in a chat title
 */
export const MAX_CHAT_TITLE_LENGTH = 100;

/**
 * Maximum number of characters in a chat description
 */
export const MAX_CHAT_DESCRIPTION_LENGTH = 500;

/**
 * Maximum number of characters in a user's status message
 */
export const MAX_STATUS_LENGTH = 140;
