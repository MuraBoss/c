import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useAuth } from './AuthContext';
import { db } from '../config/firebase';
import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  updateDoc, 
  arrayUnion, 
  arrayRemove, 
  onSnapshot,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  Timestamp
} from 'firebase/firestore';
import { useAsyncState } from '../utils/asyncState';
import PropTypes from 'prop-types';
import { processUserMessage, simulateTyping } from '../services/chichiAI';
import { 
  getOrCreateChiChiChat, 
  getOrCreateDirectChat,
  getWorldChat,
  sendMessage as sendMessageService,
  getChatById,
  getUserChats,
  markMessagesAsRead
} from '../services/chatService';
import { CHAT_TYPES } from '../data/chatTypes';

/**
 * @typedef {Object} MediaItem
 * @property {string} id - Unique media ID
 * @property {string} uri - Local or remote URI of the media
 * @property {string} url - Remote URL of the media (after upload)
 * @property {string} type - Media type ('image' | 'video' | 'file')
 * @property {string} mimeType - MIME type of the media
 * @property {number} size - File size in bytes
 * @property {string} [name] - Original file name
 * @property {string} [extension] - File extension
 * @property {number} [width] - Image/Video width (if applicable)
 * @property {number} [height] - Image/Video height (if applicable)
 * @property {string} [thumbnail] - Thumbnail URL (for videos)
 * @property {number} [duration] - Duration in seconds (for audio/video)
 */

/**
 * @typedef {Object} ChatMessage
 * @property {string} id - Unique message ID
 * @property {string} [text] - Message text content
 * @property {MediaItem[]} [media] - Array of media items
 * @property {string} senderId - ID of the sender
 * @property {string} senderName - Display name of the sender
 * @property {string} senderAvatar - URL of sender's avatar
 * @property {Timestamp} timestamp - When the message was sent
 * @property {string} status - Message status ('sending' | 'sent' | 'delivered' | 'read' | 'error')
 * @property {Object} [reactions] - Message reactions { [userId]: reaction }
 * @property {string} [replyTo] - ID of the message this is replying to
 * @property {boolean} [isEdited] - Whether the message has been edited
 */

/**
 * @typedef {'direct' | 'group' | 'chichi' | 'world'} ChatType
 * 
 * @typedef {Object} ChatParticipant
 * @property {string} id - User ID
 * @property {string} displayName - User's display name
 * @property {string} [avatar] - URL to user's avatar
 * @property {'member' | 'admin' | 'owner'} [role] - User's role in the chat
 * @property {Timestamp} [joinedAt] - When the user joined the chat
 * 
 * @typedef {Object} ChatRoom
 * @property {string} id - Unique chat ID
 * @property {string} name - Chat display name
 * @property {ChatType} type - Type of chat
 * @property {string} [description] - Optional chat description
 * @property {string} [avatar] - URL to chat avatar
 * @property {string} createdBy - ID of the user who created the chat
 * @property {Timestamp} createdAt - When the chat was created
 * @property {Timestamp} updatedAt - Last update timestamp
 * @property {ChatParticipant[]} participants - Array of participants
 * @property {ChatMessage} [lastMessage] - Last message in the chat
 * @property {number} [unreadCount] - Number of unread messages for current user
 * @property {Object} metadata - Additional metadata
 * @property {boolean} [metadata.isMuted] - Whether the chat is muted
 * @property {string[]} [metadata.pinnedMessages] - Array of pinned message IDs
 * @property {Object} [metadata.permissions] - Chat-specific permissions
 */

const ChatContext = createContext({
  // State
  activeChat: null,
  chats: [],
  messages: [],
  isLoading: false,
  error: null,
  hasMore: true,
  lastVisible: null,
  
  // Chat Management
  startDirectChat: () => Promise.resolve(),
  startChiChiChat: () => Promise.resolve(),
  joinWorldChat: () => Promise.resolve(),
  createGroupChat: () => Promise.resolve(),
  leaveChat: () => Promise.resolve(),
  
  // Message Handling
  sendMessage: () => Promise.resolve(),
  sendMediaMessage: () => Promise.resolve(),
  uploadMedia: () => Promise.resolve(),
  loadOlderMessages: () => Promise.resolve(),
  markAsRead: () => Promise.resolve(),
  reactToMessage: async (messageId, reaction) => {
    if (!user?.uid || !activeRoom?.id || !messageId || !reaction) return;
    
    try {
      const messageRef = doc(db, 'chats', activeRoom.id, 'messages', messageId);
      
      await updateDoc(messageRef, {
        [`reactions.${user.uid}`]: reaction,
        updatedAt: serverTimestamp()
      });
      
      // Update local state
      setMessages(prev => 
        prev.map(msg => 
          msg.id === messageId
            ? {
                ...msg,
                reactions: {
                  ...msg.reactions,
                  [user.uid]: reaction
                }
              }
            : msg
        )
      );
      
    } catch (error) {
      console.error('Error reacting to message:', error);
      throw error;
    }
  },
  deleteMessage: async (messageId, forEveryone = false) => {
    if (!user?.uid || !activeRoom?.id) return;
    
    try {
      const messageRef = doc(db, 'chats', activeRoom.id, 'messages', messageId);
      
      if (forEveryone) {
        // Soft delete for all users
        await updateDoc(messageRef, {
          deletedForEveryone: true,
          updatedAt: serverTimestamp()
        });
      } else {
        // Delete only for current user
        await updateDoc(messageRef, {
          [`deletedFor.${user.uid}`]: true,
          updatedAt: serverTimestamp()
        });
      }
      
      // Update local state
      setMessages(prev => 
        prev.filter(msg => {
          if (msg.id === messageId) {
            return !(msg.deletedFor?.[user.uid] || msg.deletedForEveryone);
          }
          return true;
        })
      );
      
    } catch (error) {
      console.error('Error deleting message:', error);
      throw error;
    }
  },
  editMessage: async (messageId, newContent) => {
    if (!user?.uid || !activeRoom?.id || !newContent?.trim()) return;
    
    try {
      const messageRef = doc(db, 'chats', activeRoom.id, 'messages', messageId);
      
      // Update Firestore
      await updateDoc(messageRef, {
        content: newContent.trim(),
        isEdited: true,
        updatedAt: serverTimestamp()
      });
      
      // Update local state
      setMessages(prev => 
        prev.map(msg => 
          msg.id === messageId
            ? {
                ...msg,
                content: newContent.trim(),
                isEdited: true,
                updatedAt: new Date()
              }
            : msg
        )
      );
      
    } catch (error) {
      console.error('Error editing message:', error);
      throw error;
    }
  },
  replyToMessage: async (messageId, content, media = []) => {
    if (!user?.uid || !activeRoom?.id || (!content?.trim() && media.length === 0)) {
      throw new Error('Message must have content or media');
    }
    
    const messageRef = collection(db, 'chats', activeRoom.id, 'messages');
    const replyData = {
      senderId: user.uid,
      content: content?.trim(),
      media,
      replyTo: messageId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      status: 'sending',
      metadata: {
        isEdited: false,
        reactions: {},
        readBy: { [user.uid]: new Date() }
      }
    };
    
    try {
      // Add to local state immediately for instant feedback
      const newMessageRef = doc(messageRef);
      const newMessage = {
        ...replyData,
        id: newMessageRef.id,
        senderName: user.displayName,
        senderAvatar: user.photoURL
      };
      
      setMessages(prev => [...prev, newMessage]);
      
      // Upload media files if any
      const uploadedMedia = [];
      for (const item of media) {
        const url = await uploadFile(item.uri, `chats/${activeRoom.id}/media`);
        uploadedMedia.push({
          ...item,
          uri: url
        });
      }
      
      // Update with final data
      const finalMessage = {
        ...newMessage,
        media: uploadedMedia,
        status: 'sent'
      };
      
      await setDoc(newMessageRef, finalMessage);
      
      // Update local state with final message
      setMessages(prev => 
        prev.map(msg => 
          msg.id === newMessageRef.id ? finalMessage : msg
        )
      );
      
      return finalMessage;
      
    } catch (error) {
      console.error('Error sending reply:', error);
      
      // Update local state with error
      setMessages(prev => 
        prev.map(msg => 
          msg.id === newMessageRef?.id 
            ? { ...msg, status: 'error', error: error.message }
            : msg
        )
      );
      
      throw error;
    }
  },
  forwardMessage: async (message, targetChatIds) => {
    if (!user?.uid || !message || !targetChatIds?.length) return;
    
    try {
      const batch = writeBatch(db);
      const forwardedMessages = [];
      
      for (const chatId of targetChatIds) {
        const messageRef = collection(db, 'chats', chatId, 'messages');
        const newMessageRef = doc(messageRef);
        
        const forwardedMessage = {
          ...message,
          id: newMessageRef.id,
          forwardedBy: user.uid,
          forwardedAt: serverTimestamp(),
          originalMessageId: message.id,
          originalChatId: activeRoom.id,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          status: 'sent',
          metadata: {
            ...message.metadata,
            isForwarded: true
          }
        };
        
        batch.set(newMessageRef, forwardedMessage);
        forwardedMessages.push(forwardedMessage);
      }
      
      await batch.commit();
      return forwardedMessages;
      
    } catch (error) {
      console.error('Error forwarding message:', error);
      throw error;
    }
  },
  
  // UI State
  isTyping: false,
  chichiTyping: false,
  uploadProgress: 0,
  setTyping: () => {},
  setChiChiTyping: () => {},
  setUploadProgress: () => {},
});

/**
 * ChatProvider - Manages chat state and real-time updates
 */
export const ChatProvider = ({ children }) => {
  const { user } = useAuth();
  const asyncState = useAsyncState();
  const isMounted = useRef(true);
  const unsubscribeRefs = useRef({});
  
  // State
  const [chats, setChats] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [isTyping, setIsTyping] = useState(false);
  const [chichiTyping, setChiChiTyping] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [lastVisible, setLastVisible] = useState(null);
  const [hasMore, setHasMore] = useState(true);
  
  // Cleanup on unmount
  // Load user's chats
  const loadChats = useCallback(async () => {
    if (!user?.uid) return;
    
    try {
      asyncState.startLoading();
      const { chats: userChats, lastVisible: newLastVisible } = await getUserChats(user.uid, {
        limit: 20,
        lastVisible
      });
      
      setChats(prevChats => [...prevChats, ...userChats]);
      setLastVisible(newLastVisible);
      setHasMore(userChats.length > 0);
    } catch (error) {
      console.error('Error loading chats:', error);
      asyncState.setError(error);
    } finally {
      asyncState.stopLoading();
    }
  }, [user?.uid, lastVisible]);
  
  // Load messages for active chat
  const loadMessages = useCallback(async (chatId) => {
    if (!chatId) return;
    
    try {
      asyncState.startLoading();
      const messages = await getMessages(chatId, { limit: 50 });
      setMessages(messages);
      
      // Mark messages as read
      await markMessagesAsRead(chatId, user.uid);
    } catch (error) {
      console.error('Error loading messages:', error);
      asyncState.setError(error);
    } finally {
      asyncState.stopLoading();
    }
  }, [user?.uid]);
  
  // Start a direct chat with another user
  const startDirectChat = useCallback(async (otherUserId) => {
    if (!user?.uid || !otherUserId) return null;
    
    try {
      asyncState.startLoading();
      const { chatId, isNew } = await getOrCreateDirectChat(user.uid, otherUserId);
      
      if (isNew) {
        // If it's a new chat, add it to the list
        const chat = await getChatById(chatId);
        setChats(prev => [chat, ...prev]);
      }
      
      return chatId;
    } catch (error) {
      console.error('Error starting direct chat:', error);
      asyncState.setError(error);
      throw error;
    } finally {
      asyncState.stopLoading();
    }
  }, [user?.uid]);
  
  // Start or resume chat with ChiChi
  const startChiChiChat = useCallback(async () => {
    if (!user?.uid) return null;
    
    try {
      asyncState.startLoading();
      const { chatId, isNew } = await getOrCreateChiChiChat(user.uid);
      
      if (isNew) {
        // If it's a new chat, add it to the list
        const chat = await getChatById(chatId);
        setChats(prev => [chat, ...prev]);
      }
      
      return chatId;
    } catch (error) {
      console.error('Error starting ChiChi chat:', error);
      asyncState.setError(error);
      throw error;
    } finally {
      asyncState.stopLoading();
    }
  }, [user?.uid]);
  
  // Join the global world chat
  const joinWorldChat = useCallback(async () => {
    try {
      asyncState.startLoading();
      const { chatId } = await getWorldChat();
      
      // Check if we already have this chat loaded
      const existingChat = chats.find(chat => chat.id === chatId);
      if (!existingChat) {
        const worldChat = await getChatById(chatId);
        setChats(prev => [worldChat, ...prev]);
      }
      
      return chatId;
    } catch (error) {
      console.error('Error joining world chat:', error);
      asyncState.setError(error);
      throw error;
    } finally {
      asyncState.stopLoading();
    }
  }, [chats]);
  
  // Create a new group chat
  const createGroupChat = useCallback(async ({ name, participants = [], metadata = {} }) => {
    if (!user?.uid) throw new Error('User not authenticated');
    if (!name?.trim()) throw new Error('Group name is required');
    
    try {
      asyncState.startLoading();
      const { chatId } = await createChat(user.uid, {
        type: CHAT_TYPES.GROUP,
        name: name.trim(),
        participants,
        metadata
      });
      
      // The chat will be added to the list via the real-time listener
      return chatId;
    } catch (error) {
      console.error('Error creating group chat:', error);
      asyncState.setError(error);
      throw error;
    } finally {
      asyncState.stopLoading();
    }
  }, [user?.uid]);
  
  // Leave a chat
  const leaveChat = useCallback(async (chatId) => {
    if (!user?.uid || !chatId) return false;
    
    try {
      asyncState.startLoading();
      const chatRef = doc(db, 'chats', chatId);
      const userChatRef = doc(db, 'userChats', `${user.uid}_${chatId}`);
      
      const batch = writeBatch(db);
      
      // Remove user from participants
      batch.update(chatRef, {
        participants: arrayRemove(user.uid),
        updatedAt: serverTimestamp()
      });
      
      // Remove chat from user's chat list
      batch.delete(userChatRef);
      
      await batch.commit();
      
      // Update local state
      setChats(prev => prev.filter(chat => chat.id !== chatId));
      if (activeChat?.id === chatId) {
        setActiveChat(null);
        setMessages([]);
      }
      
      return true;
    } catch (error) {
      console.error('Error leaving chat:', error);
      asyncState.setError(error);
      throw error;
    } finally {
      asyncState.stopLoading();
    }
  }, [user?.uid, activeChat?.id]);
  
  // Send a message to the active chat
  const sendMessage = useCallback(async (content, metadata = {}) => {
    if (!user?.uid || !activeChat?.id) {
      throw new Error('No active chat or user not authenticated');
    }
    
    try {
      setIsTyping(false);
      
      // Create message data
      const messageData = {
        senderId: user.uid,
        senderName: user.displayName || 'Anonymous',
        content,
        type: 'text',
        metadata: {
          ...metadata,
          isEdited: false,
          reactions: {},
          readBy: { [user.uid]: new Date() }
        },
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      
      // Send message via service
      await sendMessageService(activeChat.id, messageData);
      
      // For ChiChi chats, process the message with AI
      if (activeChat.type === CHAT_TYPES.CHI_CHI) {
        setChiChiTyping(true);
        
        try {
          // Process the message with ChiChi AI
          const response = await processUserMessage(user.uid, content);
          
          // Simulate typing delay
          await simulateTyping(response.length);
          
          // Add ChiChi's response
          await sendMessageService(activeChat.id, {
            senderId: 'chichi',
            senderName: 'ChiChi',
            content: response,
            type: 'text',
            metadata: {
              isAiResponse: true
            },
            createdAt: serverTimestamp()
          });
        } catch (error) {
          console.error('Error processing ChiChi response:', error);
        } finally {
          setChiChiTyping(false);
        }
      }
      
      return true;
    } catch (error) {
      console.error('Error sending message:', error);
      asyncState.setError(error);
      throw error;
    }
  }, [user, activeChat]);
  
  // Set up real-time listeners
  useEffect(() => {
    if (!user?.uid) return;
    
    // Set up chats listener
    const chatsQuery = query(
      collection(db, 'userChats'),
      where('participants', 'array-contains', user.uid),
      orderBy('lastMessage.timestamp', 'desc')
    );
    
    const unsubscribeChats = onSnapshot(chatsQuery, (snapshot) => {
      const updatedChats = [];
      snapshot.forEach((doc) => {
        updatedChats.push({ id: doc.id, ...doc.data() });
      });
      setChats(updatedChats);
    });
    
    // Set up messages listener for active chat
    let unsubscribeMessages = () => {};
    
    if (activeChat?.id) {
      const messagesQuery = query(
        collection(db, 'chats', activeChat.id, 'messages'),
        orderBy('createdAt', 'desc'),
        limit(50)
      );
      
      unsubscribeMessages = onSnapshot(messagesQuery, (snapshot) => {
        const updatedMessages = [];
        snapshot.forEach((doc) => {
          updatedMessages.push({ id: doc.id, ...doc.data() });
        });
        setMessages(updatedMessages);
        
        // Mark messages as read when viewing the chat
        if (updatedMessages.length > 0) {
          markMessagesAsRead(activeChat.id, user.uid);
        }
      });
    }
    
    // Clean up on unmount or when active chat changes
    return () => {
      unsubscribeChats();
      unsubscribeMessages();
    };
  }, [user?.uid, activeChat?.id]);
  
  // Initial data load
  useEffect(() => {
  useEffect(() => {
    if (!user?.uid) return;
    
    const q = query(
      collection(db, 'userChats'),
      where('participants', 'array-contains', user.uid),
      orderBy('updatedAt', 'desc')
    );
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const updatedRooms = [];
      snapshot.forEach((doc) => {
        updatedRooms.push({
          id: doc.id,
          ...doc.data()
        });
      });
      
      if (isMounted.current) {
        setRooms(updatedRooms);
      }
    }, (error) => {
      console.error('Error fetching chat rooms:', error);
      asyncState.setError(error);
    });
    
    return () => unsubscribe();
  }, [user?.uid, asyncState]);
  
  // Subscribe to active room messages and typing indicators
  useEffect(() => {
    if (!activeRoom?.id) return;
    
    const messagesRef = collection(db, 'chats', activeRoom.id, 'messages');
    const messagesQuery = query(
      messagesRef,
      orderBy('timestamp', 'desc'),
      limit(50)
    );
    
    // Subscribe to messages
    const unsubscribeMessages = onSnapshot(messagesQuery, (snapshot) => {
      const updatedMessages = [];
      snapshot.forEach((doc) => {
        updatedMessages.push({
          id: doc.id,
          ...doc.data()
        });
      });
      
      if (isMounted.current) {
        setMessages(updatedMessages.reverse());
      }
      
      // Mark messages as read
      if (isMounted.current && updatedMessages.length > 0) {
        markMessagesAsRead(activeRoom.id, updatedMessages);
      }
    }, (error) => {
      console.error('Error fetching messages:', error);
      asyncState.setError(error);
    });
    
    // Subscribe to typing indicators
    const chatRef = doc(db, 'chats', activeRoom.id);
    const unsubscribeTyping = onSnapshot(chatRef, (doc) => {
      if (doc.exists()) {
        const data = doc.data();
        if (data.typing) {
          setChiChiTyping(!!data.typing.chichi);
        }
      }
    });
    
    return () => {
      unsubscribeMessages();
      unsubscribeTyping();
    };
  }, [activeRoom?.id, asyncState]);
  
  // Handle ChiChi AI responses
  useEffect(() => {
  /**
   * Handle ChiChi AI response to user message
   * @param {Object} userMessage - The user's message
   */
  const handleChiChiResponse = useCallback(async (userMessage) => {
    if (activeRoom?.type !== 'chichi' || !user?.uid) return;
    
    try {
      // Simulate typing
      setChiChiTyping(true);
      
      // Process the message with ChiChi AI
      const response = await processUserMessage({
        userId: user.uid,
        message: userMessage.text || '',
        media: userMessage.media,
        chatId: activeRoom.id
      });
      
      // Simulate typing delay based on response length
      const typingDelay = Math.min(Math.max(response.text?.length * 20 || 0, 1000), 3000);
      await new Promise(resolve => setTimeout(resolve, typingDelay));
      
      // Send ChiChi's response
      return await sendMessage({
        text: response.text,
        media: response.media,
        senderId: 'chichi-ai',
        senderName: 'ChiChi',
        senderAvatar: 'https://example.com/chichi-avatar.jpg',
        timestamp: serverTimestamp(),
        status: 'sent'
      });
    } catch (error) {
      console.error('Error processing ChiChi response:', error);
      
      // Send error message if something went wrong
      await sendMessage({
        text: "Oops! I'm having trouble thinking of a response. Please try again later.",
        senderId: 'chichi-ai',
        senderName: 'ChiChi',
        senderAvatar: 'https://example.com/chichi-avatar.jpg',
        timestamp: serverTimestamp(),
        status: 'sent'
      });
      
      throw error;
    } finally {
      setChiChiTyping(false);
    }
  }, [activeRoom, user?.uid, sendMessage]);
  
  /**
   * React to a message
   * @param {string} messageId - ID of the message to react to
   * @param {string} reaction - Reaction emoji
   * @returns {Promise<void>}
   */
  const reactToMessage = useCallback(async (messageId, reaction) => {
    if (!user?.uid || !activeRoom?.id) return;
    
    try {
      const messageRef = doc(db, 'chats', activeRoom.id, 'messages', messageId);
      
      // Update Firestore
      await updateDoc(messageRef, {
        [`reactions.${user.uid}`]: reaction
      });
      
      // Update local state
      setMessages(prev => 
        prev.map(msg => 
          msg.id === messageId
            ? {
                ...msg,
                reactions: {
                  ...msg.reactions,
                  [user.uid]: reaction
                }
              }
            : msg
        )
      );
    } catch (error) {
      console.error('Error reacting to message:', error);
      throw error;
    }
  }, [user?.uid, activeRoom?.id]);
  
  /**
   * Delete a message
   * @param {string} messageId - ID of the message to delete
   * @param {boolean} [forEveryone=false] - Whether to delete for everyone or just the sender
   * @returns {Promise<void>}
   */
  const deleteMessage = useCallback(async (messageId, forEveryone = false) => {
    if (!user?.uid || !activeRoom?.id) return;
    
    try {
      const messageRef = doc(db, 'chats', activeRoom.id, 'messages', messageId);
      
      if (forEveryone) {
        // Permanently delete the message
        await deleteDoc(messageRef);
      } else {
        // Soft delete (mark as deleted)
        await updateDoc(messageRef, {
          deleted: true,
          deletedAt: serverTimestamp()
        });
      }
      
      // Update local state
      setMessages(prev => prev.filter(msg => msg.id !== messageId));
    } catch (error) {
      console.error('Error deleting message:', error);
      throw error;
    }
  }, [user?.uid, activeRoom?.id]);
  
  /**
   * Edit a message
   * @param {string} messageId - ID of the message to edit
   * @param {string} newText - New message text
   * @returns {Promise<void>}
   */
  const editMessage = useCallback(async (messageId, newText) => {
    if (!user?.uid || !activeRoom?.id || !newText?.trim()) return;
    
    try {
      const messageRef = doc(db, 'chats', activeRoom.id, 'messages', messageId);
      
      // Update Firestore
      await updateDoc(messageRef, {
        text: newText,
        isEdited: true,
        updatedAt: serverTimestamp()
      });
      
      // Update local state
      setMessages(prev => 
        prev.map(msg => 
          msg.id === messageId
            ? {
                ...msg,
                text: newText,
                isEdited: true,
                updatedAt: new Date()
              }
            : msg
        )
      );
    } catch (error) {
      console.error('Error editing message:', error);
      throw error;
    }
  }, [user?.uid, activeRoom?.id]);
  
  /**
   * Upload media file to storage
   * @param {string} uri - Local file URI
   * @param {string} [path] - Storage path
   * @param {function} [onProgress] - Progress callback
   * @returns {Promise<MediaItem>} Uploaded media info
   */
  const uploadMedia = useCallback(async (uri, path = 'chats/media', onProgress) => {
    if (!user?.uid) throw new Error('User not authenticated');
    
    try {
      const mediaService = (await import('../services/mediaService')).default;
      const fileInfo = await mediaService.getFileInfo(uri);
      
      const uploadedFile = await mediaService.uploadFile(
        uri,
        `${path}/${user.uid}/${Date.now()}_${fileInfo.name}`,
        (progress) => {
          const percent = Math.round(progress);
          setUploadProgress(percent);
          onProgress?.(percent);
        }
      );
      
      return {
        id: uploadedFile.id || Date.now().toString(),
        uri: uploadedFile.url,
        url: uploadedFile.url,
        type: fileInfo.type,
        mimeType: fileInfo.mimeType,
        size: fileInfo.size,
        name: fileInfo.name,
        extension: fileInfo.extension,
        width: fileInfo.width,
        height: fileInfo.height
      };
    } catch (error) {
      console.error('Error uploading media:', error);
      throw error;
    } finally {
      setUploadProgress(0);
    }
  }, [user?.uid]);
  
  /**
   * Send a new message with optional media
   * @param {Object} messageData - Message data
   * @param {string} [messageData.text] - Message text
   * @param {Array} [messageData.media] - Array of media items
   * @param {string} [messageData.replyTo] - ID of message being replied to
   * @returns {Promise<ChatMessage>} The sent message
   */
  const sendMessage = useCallback(async (messageData) => {
    if ((!messageData.text?.trim() && !messageData.media?.length) || !user?.uid || !activeRoom?.id) {
      throw new Error('Message must have text or media');
    }
    
    const messageRef = doc(collection(db, 'chats', activeRoom.id, 'messages'));
    const messageId = messageRef.id;
    
    try {
      // Upload media files if any
      let mediaItems = [];
      if (messageData.media?.length) {
        mediaItems = await Promise.all(
          messageData.media.map(media => 
            media.uri.startsWith('http') ? media : uploadMedia(media.uri)
          )
        );
      }
      
      const newMessage = {
        id: messageId,
        text: messageData.text,
        media: mediaItems,
        senderId: user.uid,
        senderName: user.displayName || 'Anonymous',
        senderAvatar: user.photoURL || null,
        timestamp: serverTimestamp(),
        status: 'sending',
        replyTo: messageData.replyTo,
        reactions: {}
      };
      
      // Optimistic update
      setMessages(prev => [{
        ...newMessage,
        timestamp: new Date() // Use local timestamp for optimistic update
      }, ...prev]);
      
      // Save to Firestore
      await setDoc(messageRef, newMessage);
      
      // Update last message in room
      const lastMessage = {
        id: messageId,
        text: messageData.text || (mediaItems.length ? `Sent ${mediaItems[0].type}` : ''),
        senderId: user.uid,
        senderName: user.displayName || 'Anonymous',
        timestamp: serverTimestamp(),
      };
      
      await updateDoc(doc(db, 'chats', activeRoom.id), {
        lastMessage,
        updatedAt: serverTimestamp(),
      });
      
      // Update message status
      setMessages(prev => 
        prev.map(msg => 
          msg.id === messageId 
            ? { ...msg, status: 'sent' } 
            : msg
        )
      );
      
      // If this is a ChiChi chat, process the message
      if (activeRoom.type === 'chichi') {
        await handleChiChiResponse({
          ...newMessage,
          id: messageId
        });
      }
      
      return { ...newMessage, id: messageId };
    } catch (error) {
      console.error('Error sending message:', error);
      
      // Update message status to error
      setMessages(prev => 
        prev.map(msg => 
          msg.id === messageId
            ? { ...msg, status: 'error', error: error.message } 
            : msg
        )
      );
      
      throw error;
    }
  }, [user, activeRoom, uploadMedia]);
  
  /**
   * Send a message with media
   * @param {string} uri - Local media URI
   * @param {string} type - Media type ('image' | 'video' | 'file')
   * @param {Object} [options] - Additional options
   * @returns {Promise<ChatMessage>} The sent message
   */
  const sendMediaMessage = useCallback(async (uri, type, options = {}) => {
    if (!user?.uid || !activeRoom?.id) {
      throw new Error('User not authenticated or no active room');
    }
    
    try {
      // Upload the media file
      const mediaItem = await uploadMedia(uri, `chats/${activeRoom.id}/media`, options.onProgress);
      
      // Send the message with the uploaded media
      return await sendMessage({
        text: options.text || '',
        media: [{
          ...mediaItem,
          type: type || mediaItem.type
        }]
      });
    } catch (error) {
      console.error('Error sending media message:', error);
      throw error;
    }
  }, [user, activeRoom, uploadMedia, sendMessage]);
  
  const contextValue = useMemo(() => ({
    // State
    activeRoom,
    rooms,
    messages,
    loading: asyncState.loading,
    error: asyncState.error,
    isTyping: isTyping || chichiTyping,
    uploadProgress,
    
    // Methods
    setActiveRoom,
    sendMessage,
    sendMediaMessage,
    uploadMedia,
    createRoom: () => Promise.resolve(),
    joinRoom: () => Promise.resolve(),
    leaveRoom: () => Promise.resolve(),
    loadOlderMessages: () => Promise.resolve(),
    markAsRead: () => {},
    reactToMessage,
    deleteMessage,
    editMessage,
    
    // Setters
    setTyping,
    setChiChiTyping,
    setUploadProgress,
  }), [
    activeRoom,
    rooms,
    messages,
    asyncState.loading,
    asyncState.error,
    isTyping,
    chichiTyping,
    uploadProgress,
    sendMessage,
    sendMediaMessage,
    uploadMedia,
    reactToMessage,
    deleteMessage,
    editMessage,
  ]);
  
  return (
    <ChatContext.Provider value={contextValue}>
      {children}
    </ChatContext.Provider>
  );
};

ChatProvider.propTypes = {
  children: PropTypes.node.isRequired,
};

export const useChat = () => {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
};

export default ChatContext;
