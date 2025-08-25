// Chat type definitions and configurations
export const CHAT_TYPES = {
  DIRECT: 'direct',
  CHI_CHI: 'chichi',
  GROUP: 'group',
  WORLD: 'world'
};

// Chat type configurations
export const CHAT_CONFIG = {
  [CHAT_TYPES.DIRECT]: {
    name: 'Direct Message',
    icon: 'person',
    maxParticipants: 2,
    canAddMembers: false,
    canRename: false,
    canLeave: true,
    canDelete: false,
    storagePath: (chatId) => `chats/direct/${chatId}`,
    notificationTitle: (sender) => `New message from ${sender}`,
    placeholder: 'Type a message...'
  },
  [CHAT_TYPES.CHI_CHI]: {
    name: 'ChiChi Chat',
    icon: 'android',
    maxParticipants: 2,
    canAddMembers: false,
    canRename: false,
    canLeave: false,
    canDelete: false,
    storagePath: (userId) => `chats/chichi/${userId}`,
    notificationTitle: () => 'New message from ChiChi',
    placeholder: 'Chat with ChiChi...',
    isAiChat: true
  },
  [CHAT_TYPES.GROUP]: {
    name: 'Group Chat',
    icon: 'group',
    maxParticipants: 50,
    canAddMembers: true,
    canRename: true,
    canLeave: true,
    canDelete: true,
    storagePath: (chatId) => `chats/group/${chatId}`,
    notificationTitle: (sender, chatName) => `${sender} in ${chatName}`,
    placeholder: 'Message the group...',
    defaultName: 'New Group Chat'
  },
  [CHAT_TYPES.WORLD]: {
    name: 'ChiChi World',
    icon: 'public',
    maxParticipants: Infinity,
    canAddMembers: false,
    canRename: false,
    canLeave: false,
    canDelete: false,
    storagePath: () => 'chats/world/global',
    notificationTitle: (sender) => `World Chat: ${sender}`,
    placeholder: 'Message the world...',
    isGlobal: true
  }
};

// Helper functions
export const getChatConfig = (type) => CHAT_CONFIG[type] || CHAT_CONFIG[CHAT_TYPES.DIRECT];

export const getChatName = (chat, currentUserId) => {
  if (chat.name) return chat.name;
  if (chat.type === CHAT_TYPES.DIRECT) {
    return chat.participants
      .filter(p => p.id !== currentUserId)
      .map(p => p.displayName)
      .join(', ');
  }
  return CHAT_CONFIG[chat.type]?.name || 'Chat';
};

export const canUserSendMessage = (chat, userId) => {
  if (!chat || !userId) return false;
  
  // In direct/group chats, user must be a participant
  if ([CHAT_TYPES.DIRECT, CHAT_TYPES.GROUP].includes(chat.type)) {
    return chat.participants.some(p => p.id === userId);
  }
  
  // World and ChiChi chats are open to all authenticated users
  return true;
};

export const getChatAvatar = (chat, currentUserId) => {
  if (chat.avatar) return { uri: chat.avatar };
  
  switch (chat.type) {
    case CHAT_TYPES.DIRECT:
      const otherUser = chat.participants.find(p => p.id !== currentUserId);
      return otherUser?.photoURL ? { uri: otherUser.photoURL } : null;
    case CHAT_TYPES.CHI_CHI:
      return require('../assets/images/chichi-avatar.png');
    case CHAT_TYPES.GROUP:
      // Generate a gradient based on chat ID
      const colors = ['#6e45e2', '#88d3ce', '#b8b6e3', '#e0c3fc'];
      const colorIndex = chat.id?.split('').reduce((a, b) => a + b.charCodeAt(0), 0) % colors.length;
      return { backgroundColor: colors[colorIndex] };
    case CHAT_TYPES.WORLD:
      return { backgroundColor: '#4CAF50' };
    default:
      return null;
  }
};

// Default chat configurations
export const DEFAULT_CHAT_SETTINGS = {
  [CHAT_TYPES.DIRECT]: {
    mute: false,
    customNotification: null
  },
  [CHAT_TYPES.CHI_CHI]: {
    mute: false,
    aiPersonality: 'default',
    responseSpeed: 'normal'
  },
  [CHAT_TYPES.GROUP]: {
    mute: false,
    adminOnlyMessages: false,
    showJoinLeaveMessages: true
  },
  [CHAT_TYPES.WORLD]: {
    mute: false,
    showJoinLeaveMessages: false,
    showTypingIndicators: false
  }
};

export default {
  CHAT_TYPES,
  CHAT_CONFIG,
  getChatConfig,
  getChatName,
  canUserSendMessage,
  getChatAvatar,
  DEFAULT_CHAT_SETTINGS
};
