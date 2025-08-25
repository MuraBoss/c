import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from './AuthContext';
import { db } from '../config/firebase';
import { 
  collection, 
  query, 
  where, 
  orderBy, 
  limit, 
  onSnapshot, 
  doc, 
  getDoc, 
  setDoc, 
  serverTimestamp, 
  updateDoc, 
  arrayUnion, 
  arrayRemove,
  getDocs,
  startAfter,
  endBefore,
  limitToLast
} from 'firebase/firestore';
import { debounce } from 'lodash';
import { 
  getOrCreateDirectChat,
  getOrCreateChiChiChat,
  getWorldChat,
  sendMessage as sendMessageService,
  getChatById,
  getUserChats,
  markMessagesAsRead,
  getMessages
} from '../services/chatService';
import { CHAT_TYPES } from '../data/chatTypes';
import { processUserMessage, simulateTyping } from '../services/chichiAI';

const EnhancedChatContext = createContext();

export const EnhancedChatProvider = ({ children }) => {
  const { user } = useAuth();
  const [chats, setChats] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [isTyping, setIsTyping] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [chichiTyping, setChiChiTyping] = useState(false);
  const [lastVisible, setLastVisible] = useState(null);
  const [hasMore, setHasMore] = useState(true);
  const searchQueryRef = useRef('');
  const lastVisibleDoc = useRef(null);
  const hasMoreResults = useRef(true);
  const unsubscribeRef = useRef({});

  // Load user's chats
  const loadChats = useCallback(async () => {
    if (!user?.uid) return;
    
    try {
      const { chats: userChats, lastVisible: newLastVisible } = await getUserChats(user.uid, {
        limit: 20,
        lastVisible
      });
      
      setChats(prevChats => [...prevChats, ...userChats]);
      setLastVisible(newLastVisible);
      setHasMore(userChats.length > 0);
    } catch (error) {
      console.error('Error loading chats:', error);
    }
  }, [user?.uid, lastVisible]);

  // Start a direct chat with another user
  const startDirectChat = useCallback(async (otherUserId) => {
    if (!user?.uid || !otherUserId) return null;
    
    try {
      const { chatId, isNew } = await getOrCreateDirectChat(user.uid, otherUserId);
      
      if (isNew) {
        const chat = await getChatById(chatId);
        setChats(prev => [chat, ...prev]);
      }
      
      return chatId;
    } catch (error) {
      console.error('Error starting direct chat:', error);
      throw error;
    }
  }, [user?.uid]);

  // Start or resume chat with ChiChi
  const startChiChiChat = useCallback(async () => {
    if (!user?.uid) return null;
    
    try {
      const { chatId, isNew } = await getOrCreateChiChiChat(user.uid);
      
      if (isNew) {
        const chat = await getChatById(chatId);
        setChats(prev => [chat, ...prev]);
      }
      
      return chatId;
    } catch (error) {
      console.error('Error starting ChiChi chat:', error);
      throw error;
    }
  }, [user?.uid]);

  // Join the global world chat
  const joinWorldChat = useCallback(async () => {
    try {
      const { chatId } = await getWorldChat();
      
      const existingChat = chats.find(chat => chat.id === chatId);
      if (!existingChat) {
        const worldChat = await getChatById(chatId);
        setChats(prev => [worldChat, ...prev]);
      }
      
      return chatId;
    } catch (error) {
      console.error('Error joining world chat:', error);
      throw error;
    }
  }, [chats]);

  // Send a message to the active chat
  const sendMessage = useCallback(async (content, metadata = {}) => {
    if (!user?.uid || !activeChat?.id) {
      throw new Error('No active chat or user not authenticated');
    }
    
    try {
      setIsTyping(false);
      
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
        createdAt: new Date()
      };
      
      await sendMessageService(activeChat.id, messageData);
      
      // Handle ChiChi AI response
      if (activeChat.type === CHAT_TYPES.CHI_CHI) {
        setChiChiTyping(true);
        
        try {
          const response = await processUserMessage(user.uid, content);
          await simulateTyping(response.length);
          
          await sendMessageService(activeChat.id, {
            senderId: 'chichi',
            senderName: 'ChiChi',
            content: response,
            type: 'text',
            metadata: { isAiResponse: true },
            createdAt: new Date()
          });
        } finally {
          setChiChiTyping(false);
        }
      }
      
      return true;
    } catch (error) {
      console.error('Error sending message:', error);
      throw error;
    }
  }, [user, activeChat]);

  // Debounced search function
  const debouncedSearch = useCallback(
    debounce(async (query, chatId = null) => {
      if (!query.trim()) {
        setSearchResults([]);
        return;
      }

      setIsSearching(true);
      searchQueryRef.current = query;
      lastVisibleDoc.current = null;
      hasMoreResults.current = true;

      try {
        let q;
        const searchTerm = query.toLowerCase();
        
        // If chatId is provided, search only in that chat
        if (chatId) {
          q = query(
            collection(db, 'chats', chatId, 'messages'),
            where('content', '>=', searchTerm),
            where('content', '<=', searchTerm + '\uf8ff'),
            orderBy('content'),
            limit(20)
          );
        } else {
          // Search across all user's chats
          const userChatsQuery = query(
            collection(db, 'chats'),
            where('participants', 'array-contains', user.uid)
          );
          
          const chatsSnapshot = await getDocs(userChatsQuery);
          const results = [];
          
          // Search in each chat
          for (const chatDoc of chatsSnapshot.docs) {
            const messagesQuery = query(
              collection(db, 'chats', chatDoc.id, 'messages'),
              where('content', '>=', searchTerm),
              where('content', '<=', searchTerm + '\uf8ff'),
              orderBy('content'),
              limit(10)
            );
            
            const messagesSnapshot = await getDocs(messagesQuery);
            messagesSnapshot.forEach(doc => {
              results.push({
                id: doc.id,
                chatId: chatDoc.id,
                ...doc.data()
              });
            });
          }
          
          // Sort by most recent first
          results.sort((a, b) => b.createdAt?.toDate() - a.createdAt?.toDate());
          setSearchResults(results);
          return;
        }

        const querySnapshot = await getDocs(q);
        const results = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        
        setSearchResults(results);
        
        if (querySnapshot.docs.length > 0) {
          lastVisibleDoc.current = querySnapshot.docs[querySnapshot.docs.length - 1];
        }
        
        hasMoreResults.current = results.length === 20;
      } catch (error) {
        console.error('Error searching messages:', error);
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 500),
    [user?.uid]
  );

  // Load more search results
  const loadMoreSearchResults = useCallback(async () => {
    if (!hasMoreResults.current || isSearching || !searchQueryRef.current) return;

    setIsSearching(true);
    
    try {
      const q = query(
        collection(db, 'chats', activeChat?.id, 'messages'),
        where('content', '>=', searchQueryRef.current.toLowerCase()),
        where('content', '<=', searchQueryRef.current.toLowerCase() + '\uf8ff'),
        orderBy('content'),
        startAfter(lastVisibleDoc.current),
        limit(20)
      );

      const querySnapshot = await getDocs(q);
      const newResults = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      
      setSearchResults(prev => [...prev, ...newResults]);
      
      if (querySnapshot.docs.length > 0) {
        lastVisibleDoc.current = querySnapshot.docs[querySnapshot.docs.length - 1];
      }
      
      hasMoreResults.current = newResults.length === 20;
    } catch (error) {
      console.error('Error loading more search results:', error);
    } finally {
      setIsSearching(false);
    }
  }, [activeChat?.id, isSearching]);

  // Set up real-time listeners
  useEffect(() => {
    if (!user?.uid) return;
    
    // Chats listener
    const chatsQuery = {
      collection: 'userChats',
      where: [['participants', 'array-contains', user.uid]],
      orderBy: [['lastMessage.timestamp', 'desc']]
    };
    
    const unsubscribeChats = onSnapshot(chatsQuery, (snapshot) => {
      const updatedChats = [];
      snapshot.forEach((doc) => {
        updatedChats.push({ id: doc.id, ...doc.data() });
      });
      setChats(updatedChats);
    });
    
    // Messages listener for active chat
    let unsubscribeMessages = () => {};
    
    if (activeChat?.id) {
      const messagesQuery = {
        collection: 'chats',
        doc: activeChat.id,
        subcollections: [{ collection: 'messages' }],
        orderBy: [['createdAt', 'desc']],
        limit: 50
      };
      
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
    loadChats();
  }, [loadChats]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      Object.values(unsubscribeRef.current).forEach(unsubscribe => {
        if (typeof unsubscribe === 'function') unsubscribe();
      });
    };
  }, []);

  const value = {
    // State
    chats,
    activeChat,
    messages,
    isTyping,
    searchQuery,
    setSearchQuery,
    searchResults,
    isSearching,
    chichiTyping,
    hasMore,
    
    // Chat management
    setActiveChat,
    startDirectChat,
    startChiChiChat,
    joinWorldChat,
    loadMoreChats: loadChats,
    
    // Message handling
    sendMessage,
    setTyping: setIsTyping,
    
    // Media handling (stub)
    sendMediaMessage: async (file) => {
      // Implementation for media upload would go here
      throw new Error('Media upload not implemented');
    },
    
    // Message actions
    reactToMessage: async (messageId, reaction) => {
      // Implementation for reactions would go here
      console.log(`Reacted with ${reaction} to message ${messageId}`);
    },
    
    deleteMessage: async (messageId) => {
      // Implementation for message deletion would go here
      console.log(`Deleting message ${messageId}`);
    },
    
    editMessage: async (messageId, newContent) => {
      // Implementation for message editing would go here
      console.log(`Editing message ${messageId}: ${newContent}`);
    },
    
    // Utility
    isDirectChat: (chat) => chat?.type === CHAT_TYPES.DIRECT,
    isChiChiChat: (chat) => chat?.type === CHAT_TYPES.CHI_CHI,
    isGroupChat: (chat) => chat?.type === CHAT_TYPES.GROUP,
    isWorldChat: (chat) => chat?.type === CHAT_TYPES.WORLD,
  };

  return (
    <EnhancedChatContext.Provider value={value}>
      {children}
    </EnhancedChatContext.Provider>
  );
};

export const useChat = () => {
  const context = useContext(EnhancedChatContext);
  if (!context) {
    throw new Error('useChat must be used within an EnhancedChatProvider');
  }
  return context;
};

export default EnhancedChatContext;
