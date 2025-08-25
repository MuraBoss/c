import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  updateDoc, 
  arrayUnion, 
  arrayRemove, 
  serverTimestamp,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  writeBatch,
  onSnapshot as firestoreOnSnapshot,
  Timestamp
} from 'firebase/firestore';
import { db, storage } from '../config/firebase';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { XP_ACTIONS, addXP } from '../utils/xpSystem';
import { 
  CHAT_TYPES, 
  CHAT_CONFIG, 
  getChatName, 
  canUserSendMessage,
  DEFAULT_CHAT_SETTINGS,
  MESSAGE_TYPES
} from '../data/chatTypes';
import { v4 as uuidv4 } from 'uuid';
import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system';

// Error messages
const ERROR_MESSAGES = {
  PERMISSION_DENIED: 'You do not have permission to perform this action',
  NOT_FOUND: 'The requested resource was not found',
  INVALID_INPUT: 'Invalid input provided',
  NETWORK_ERROR: 'Network error occurred. Please check your connection.',
  UNAUTHORIZED: 'You must be logged in to perform this action',
  RATE_LIMIT: 'Too many requests. Please try again later.',
  UNKNOWN: 'An unknown error occurred'
};

// Maximum file sizes (in bytes)
const MAX_FILE_SIZES = {
  IMAGE: 10 * 1024 * 1024, // 10MB
  VIDEO: 50 * 1024 * 1024, // 50MB
  AUDIO: 10 * 1024 * 1024, // 10MB
  DOCUMENT: 20 * 1024 * 1024 // 20MB
};

// Cache for chat data
const chatCache = new Map();
const MESSAGE_BATCH_SIZE = 20;

/**
 * Handles Firebase errors and throws appropriate application errors
 * @param {Error} error - The Firebase error
 * @param {string} context - Context where the error occurred
 * @throws {Error} Application-specific error
 */
const handleFirebaseError = (error, context = '') => {
  console.error(`[Firebase Error] ${context}:`, error);
  
  let message = ERROR_MESSAGES.UNKNOWN;
  let code = 'unknown';
  
  if (error.code) {
    switch (error.code) {
      case 'permission-denied':
        message = ERROR_MESSAGES.PERMISSION_DENIED;
        code = 'permission_denied';
        break;
      case 'not-found':
        message = ERROR_MESSAGES.NOT_FOUND;
        code = 'not_found';
        break;
      case 'unauthenticated':
        message = ERROR_MESSAGES.UNAUTHORIZED;
        code = 'unauthenticated';
        break;
      case 'resource-exhausted':
        message = ERROR_MESSAGES.RATE_LIMIT;
        code = 'rate_limit';
        break;
      default:
        if (error.message.includes('network-request-failed')) {
          message = ERROR_MESSAGES.NETWORK_ERROR;
          code = 'network_error';
        }
    }
  }
  
  const appError = new Error(`${message}${context ? ` (${context})` : ''}`);
  appError.code = code;
  appError.originalError = error;
  
  throw appError;
};

/**
 * Uploads a file to Firebase Storage
 * @param {string} uri - Local file URI
 * @param {string} type - File type ('image' | 'video' | 'audio' | 'document')
 * @param {string} chatId - ID of the chat
 * @param {string} userId - ID of the user uploading the file
 * @returns {Promise<{url: string, path: string, metadata: Object}>} Download URL and file metadata
 */
export const uploadFile = async (uri, type, chatId, userId) => {
  try {
    if (!uri || !type || !chatId || !userId) {
      throw new Error('Missing required parameters for file upload');
    }

    // Check if file type is supported
    if (!Object.values(MESSAGE_TYPES).includes(type)) {
      throw new Error(`Unsupported file type: ${type}`);
    }

    // Get file info
    const fileInfo = await FileSystem.getInfoAsync(uri);
    
    if (!fileInfo.exists) {
      throw new Error('File does not exist');
    }

    // Check file size
    const maxSize = MAX_FILE_SIZES[type.toUpperCase()] || MAX_FILE_SIZES.DOCUMENT;
    if (fileInfo.size > maxSize) {
      throw new Error(`File size exceeds maximum allowed size of ${maxSize / (1024 * 1024)}MB`);
    }

    // Generate a unique filename
    const fileExtension = uri.split('.').pop();
    const fileName = `${Date.now()}_${Math.random().toString(36).substr(2, 9)}.${fileExtension}`;
    const storagePath = `chats/${chatId}/files/${type}s/${userId}/${fileName}`;
    
    // Upload the file
    const response = await fetch(uri);
    const blob = await response.blob();
    const storageRef = ref(storage, storagePath);
    
    // Set metadata for the file
    const metadata = {
      contentType: type === 'image' ? `image/${fileExtension}` : `${type}/*`,
      customMetadata: {
        uploadedBy: userId,
        uploadedAt: new Date().toISOString(),
        originalName: fileName,
        size: fileInfo.size.toString(),
        type
      }
    };

    // Start the upload
    const uploadTask = uploadBytesResumable(storageRef, blob, metadata);
    
    // Return a promise that resolves with the download URL
    return new Promise((resolve, reject) => {
      uploadTask.on('state_changed', 
        (snapshot) => {
          // Track upload progress if needed
          const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          console.log(`Upload is ${progress}% done`);
        },
        (error) => {
          console.error('Upload error:', error);
          reject(handleFirebaseError(error, 'uploadFile'));
        },
        async () => {
          try {
            const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
            resolve({
              url: downloadURL,
              path: storagePath,
              metadata: {
                ...metadata.customMetadata,
                fullPath: uploadTask.snapshot.ref.fullPath,
                bucket: uploadTask.snapshot.ref.bucket,
                contentType: metadata.contentType
              }
            });
          } catch (error) {
            reject(handleFirebaseError(error, 'getDownloadURL'));
          }
        }
      );
    });
  } catch (error) {
    console.error('File upload error:', error);
    throw handleFirebaseError(error, 'uploadFile');
  }
};

/**
 * Create a new chat room with the specified type
 * @param {string} userId - ID of the user creating the room
 * @param {Object} options - Room creation options
 * @param {string} options.type - Type of chat (CHAT_TYPES.DIRECT | CHAT_TYPES.CHI_CHI | CHAT_TYPES.GROUP | CHAT_TYPES.WORLD)
 * @param {string[]} [options.participants=[]] - Array of participant user IDs (not needed for CHI_CHI or WORLD)
 * @param {string} [options.name] - Optional name for the chat (required for GROUP)
 * @param {Object} [options.metadata] - Additional metadata for the chat
 * @param {string} [options.avatar] - URL or local path to chat avatar
 * @returns {Promise<{chatId: string, isNew: boolean}>} The chat ID and whether it's a new chat
 */
export const createChat = async (userId, { 
  type, 
  participants = [], 
  name, 
  metadata = {},
  avatar
}) => {
  if (!userId) throw new Error(ERROR_MESSAGES.UNAUTHORIZED);
  
  try {
    if (!Object.values(CHAT_TYPES).includes(type)) {
      throw new Error(`Invalid chat type. Must be one of: ${Object.values(CHAT_TYPES).join(', ')}`);
    }

    const chatConfig = CHAT_CONFIG[type];
    const chatId = type === CHAT_TYPES.WORLD ? 'world' : uuidv4();
    const chatRef = doc(db, 'chats', chatId);
    const batch = writeBatch(db);

    // Validate participants based on chat type
    if (type === CHAT_TYPES.DIRECT && participants.length !== 1) {
      throw new Error('Direct chats must have exactly 2 participants');
    }
    
    if (type === CHAT_TYPES.GROUP) {
      if (participants.length < 1) {
        throw new Error('Group chats must have at least 2 participants');
      }
      if (!name) {
        throw new Error('Group name is required');
      }
    }

    // For world chat, just return the ID (it's a singleton)
    if (type === CHAT_TYPES.WORLD) {
      try {
        const worldChat = await getDoc(chatRef);
        if (!worldChat.exists()) {
          const worldData = {
            type: CHAT_TYPES.WORLD,
            name: 'ChiChi World',
            participants: [], // World chat has no explicit participants
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
            settings: DEFAULT_CHAT_SETTINGS[CHAT_TYPES.WORLD],
            metadata: {
              isGlobal: true,
              ...metadata
            }
          };
          batch.set(chatRef, worldData);
          await batch.commit();
          return { chatId, isNew: true };
        }
        return { chatId, isNew: false };
      } catch (error) {
        throw handleFirebaseError(error, 'createWorldChat');
      }
    }

    // For direct chats, check if one already exists
    if (type === CHAT_TYPES.DIRECT) {
      try {
  if (!chatId || !userId) {
    throw new Error(ERROR_MESSAGES.INVALID_INPUT);
  }

  try {
    const typingRef = doc(db, 'chats', chatId, 'typing', userId);
    
    // Set the typing indicator with a 10-second expiration
    await setDoc(typingRef, {
      userId,
      userName,
      timestamp: serverTimestamp(),
      expiresAt: new Date(Date.now() + 10000) // 10 seconds from now
    }, { merge: true });
    
    // Set a timeout to remove the typing indicator
    setTimeout(() => {
      removeTypingIndicator(chatId, userId).catch(console.error);
    }, 10000);
    
  } catch (error) {
    console.error('Error sending typing indicator:', error);
    throw handleFirebaseError(error, 'sendTypingIndicator');
  }
};

/**
 * Remove a typing indicator
 * @param {string} chatId - ID of the chat
 * @param {string} userId - ID of the user who stopped typing
 * @returns {Promise<void>}
 */
export const removeTypingIndicator = async (chatId, userId) => {
  if (!chatId || !userId) {
    throw new Error(ERROR_MESSAGES.INVALID_INPUT);
  }

  try {
    const typingRef = doc(db, 'chats', chatId, 'typing', userId);
    await deleteDoc(typingRef);
  } catch (error) {
    console.error('Error removing typing indicator:', error);
    throw handleFirebaseError(error, 'removeTypingIndicator');
  }
};

/**
 * Subscribe to typing indicators in a chat
 * @param {string} chatId - ID of the chat
 * @param {Function} onTypingUpdate - Callback that receives typing updates
 * @returns {Function} Unsubscribe function
 */
export const subscribeToTypingIndicators = (chatId, onTypingUpdate) => {
  if (!chatId || typeof onTypingUpdate !== 'function') {
    console.error('Invalid parameters for subscribeToTypingIndicators');
    return () => {}; // Return no-op function if invalid params
  }

  try {
    const typingRef = collection(db, 'chats', chatId, 'typing');
    
    // Set up the snapshot listener
    const unsubscribe = firestoreOnSnapshot(
      typingRef,
      (snapshot) => {
        try {
          const typingUsers = [];
          
          snapshot.docChanges().forEach(change => {
            const data = change.doc.data();
            // Skip if the typing indicator has expired
            if (data.expiresAt?.toDate?.() < new Date()) {
              return;
            }
            
            if (change.type === 'added' || change.type === 'modified') {
              typingUsers.push({
                userId: data.userId,
                userName: data.userName,
                timestamp: data.timestamp?.toDate?.() || new Date(),
                expiresAt: data.expiresAt?.toDate?.() || new Date(Date.now() + 10000)
              });
            }
          });
          
          // Filter out expired typing indicators
          const now = new Date();
          const validTypingUsers = typingUsers.filter(user => 
            user.expiresAt > now
          );
          
          // Notify subscriber
          onTypingUpdate({
            chatId,
            typingUsers: validTypingUsers,
            timestamp: now
          });
          
        } catch (error) {
          console.error('Error processing typing indicators:', error);
          onTypingUpdate({
            chatId,
            error: handleFirebaseError(error, 'processTypingIndicators'),
            typingUsers: [],
            timestamp: new Date()
          });
        }
      },
      (error) => {
        console.error('Typing indicators subscription error:', error);
        onTypingUpdate({
          chatId,
          error: handleFirebaseError(error, 'typingIndicatorsSubscription'),
          typingUsers: [],
          timestamp: new Date()
        });
      }
    );

    // Return the unsubscribe function
    return () => {
      try {
        unsubscribe();
      } catch (error) {
        console.error('Error unsubscribing from typing indicators:', error);
      }
    };
  } catch (error) {
    console.error('Error setting up typing indicators subscription:', error);
    // Return no-op function if setup fails
    return () => {};
  }
};

/**
 * Get messages for a chat with pagination and filtering
 * @param {string} chatId - ID of the chat
 * @param {Object} [options] - Options for pagination and filtering
 * @param {number} [options.limit=50] - Maximum number of messages to return
 * @param {Date|Timestamp} [options.before] - Get messages before this timestamp
 * @param {Date|Timestamp} [options.after] - Get messages after this timestamp
 * @param {string} [options.type] - Filter messages by type
 * @param {string} [options.senderId] - Filter messages by sender ID
 * @param {boolean} [options.includeDeleted=false] - Whether to include deleted messages
 * @returns {Promise<{messages: Array<Object>, hasMore: boolean, lastVisible: DocumentSnapshot}>} Messages and pagination info
 */
export const getMessages = async (chatId, { 
  limit = 50, 
  before, 
  after, 
  type, 
  senderId,
  includeDeleted = false 
} = {}) => {
  if (!chatId) {
    throw new Error(ERROR_MESSAGES.INVALID_INPUT);
  }

  try {
    const messagesRef = collection(db, 'chats', chatId, 'messages');
    let q = query(messagesRef);
    
    // Add where clauses based on filters
    const conditions = [];
    
    if (before) {
      conditions.push(where('timestamp', '<', before));
    }
    
    if (after) {
      conditions.push(where('timestamp', '>', after));
    }
    
    if (type) {
      conditions.push(where('type', '==', type));
    }
    
    if (senderId) {
      conditions.push(where('senderId', '==', senderId));
    }
    
    if (!includeDeleted) {
      conditions.push(where('metadata.isDeleted', '!=', true));
    }
    
    // Apply all conditions
    q = query(
      q,
      ...conditions,
      orderBy('timestamp', 'desc'),
      limit(limit + 1) // Get one extra to check if there are more
    );

    const querySnapshot = await getDocs(q);
    const messages = [];
    let lastVisible = null;
    let hasMore = false;

    // Process documents
    querySnapshot.forEach((doc, index) => {
      // Check if this is the extra document
      if (index < limit) {
        const data = doc.data();
        // Convert Firestore timestamp to Date if needed
        if (data.timestamp?.toDate) {
          data.timestamp = data.timestamp.toDate();
        }
        messages.push({ id: doc.id, ...data });
      } else {
        hasMore = true;
      }
      
      // Update last visible document
      if (index === limit - 1) {
        lastVisible = doc;
      }
    });

    // Sort by timestamp in ascending order (oldest first)
    messages.sort((a, b) => 
      (a.timestamp?.getTime?.() || 0) - (b.timestamp?.getTime?.() || 0)
    );

    return {
      messages,
      hasMore,
      lastVisible,
      totalCount: messages.length
    };
  } catch (error) {
    console.error('Error in getMessages:', error);
    throw handleFirebaseError(error, 'getMessages');
  }
};

/**
 * Set up a real-time listener for a Firestore query
 * @param {Object} queryConfig - Configuration for the query
 * @param {Function} callback - Function to call with the query results
 * @returns {Function} Unsubscribe function
 */
export const onSnapshot = (queryConfig, callback) => {
  let q;
  
  if (queryConfig.subcollections) {
    // Handle subcollection queries (e.g., messages in a chat)
    let ref = collection(db, queryConfig.collection, queryConfig.doc, ...queryConfig.subcollections);
    const queryConstraints = [];
    
    if (queryConfig.where) {
      queryConfig.where.forEach(([field, op, value]) => {
        queryConstraints.push(where(field, op, value));
      });
    }
    
    if (queryConfig.orderBy) {
      queryConfig.orderBy.forEach(([field, direction]) => {
        queryConstraints.push(orderBy(field, direction));
      });
    }
    
    if (queryConfig.limit) {
      queryConstraints.push(limit(queryConfig.limit));
    }
    
    q = query(ref, ...queryConstraints);
  } else {
    // Handle top-level collection queries
    let ref = collection(db, queryConfig.collection);
    const queryConstraints = [];
    
    if (queryConfig.where) {
      queryConfig.where.forEach(([field, op, value]) => {
        queryConstraints.push(where(field, op, value));
      });
    }
    
    if (queryConfig.orderBy) {
      queryConfig.orderBy.forEach(([field, direction]) => {
        queryConstraints.push(orderBy(field, direction));
      });
    }
    
    if (queryConfig.limit) {
      queryConstraints.push(limit(queryConfig.limit));
    }
    
    q = query(ref, ...queryConstraints);
  }
  
  // Set up the snapshot listener
  return onSnapshot(q, (querySnapshot) => {
    const results = [];
    querySnapshot.forEach((doc) => {
      results.push({
        id: doc.id,
        ...doc.data(),
        // Convert Firestore timestamps to Date objects
        createdAt: doc.data().createdAt?.toDate?.() || doc.data().createdAt,
        updatedAt: doc.data().updatedAt?.toDate?.() || doc.data().updatedAt
      });
    });
    
    // Call the callback with the results
    callback(results);
  }, (error) => {
    console.error('Error in snapshot listener:', error);
  });
};
