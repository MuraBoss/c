import React, { useState, useRef, useEffect, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  TextInput, 
  TouchableOpacity, 
  KeyboardAvoidingView, 
  Platform, 
  ActivityIndicator, 
  Image,
  Modal,
  TouchableWithoutFeedback,
  Dimensions,
  Animated,
  SafeAreaView,
  Linking,
  Alert
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import EmojiSelector from 'react-native-emoji-selector';
import { uploadFile } from '../services/storageService';
import { useAuth } from '../contexts/AuthContext';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import { useChat } from '../contexts/EnhancedChatContext';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme';
import { format, parseISO, isToday, isYesterday } from 'date-fns';
import { extractUrls } from '../utils/stringUtils';
import LinkPreview from '../components/chat/LinkPreview';
import SearchBar from '../components/chat/SearchBar';
import SearchResults from '../components/chat/SearchResults';
import GiftMessage from '../components/chat/GiftMessage';
import GiftSelectionModal from '../components/chat/GiftSelectionModal';
import * as Haptics from 'expo-haptics';
import { GiftedChat, Bubble, Time, Day, Send } from 'react-native-gifted-chat';

const { width, height } = Dimensions.get('window');

const ChatScreen = () => {
  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [selectedMessageId, setSelectedMessageId] = useState(null);
  
  // Link preview state
  const [linkPreview, setLinkPreview] = useState(null);
  const route = useRoute();
  const navigation = useNavigation();
  const flatListRef = useRef(null);
  const [message, setMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showMediaOptions, setShowMediaOptions] = useState(false);
  const [showGiftModal, setShowGiftModal] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [reactionModal, setReactionModal] = useState({
    visible: false,
    messageId: null,
    position: { x: 0, y: 0 },
  });
  const [isGiftModalVisible, setIsGiftModalVisible] = useState(false);
  const [selectedGift, setSelectedGift] = useState(null);
  const [giftAnimations, setGiftAnimations] = useState({});
  const [newGiftId, setNewGiftId] = useState(null);
  
  // Animation for media options
  const mediaOptionsAnim = useRef(new Animated.Value(0)).current;
  
  const animateMediaOptions = (show) => {
    Animated.spring(mediaOptionsAnim, {
      toValue: show ? 1 : 0,
      useNativeDriver: true,
      tension: 100,
      friction: 10,
    }).start();
  };
  
  const { user: currentUser } = useAuth();
  const {
    activeChat,
    messages,
    sendMessage,
    isTyping,
    chichiTyping,
    startDirectChat,
    startChiChiChat,
    joinWorldChat,
    searchMessages,
    searchResults,
    isSearching,
    clearSearch
  } = useChat();

  // Initialize chat based on route params
  useEffect(() => {
    const initializeChat = async () => {
      const { chatType, userId, chatId } = route.params || {};
      
      if (chatId) {
        // TODO: Load existing chat by ID
        return;
      }
      
      try {
        if (chatType === 'direct' && userId) {
          await startDirectChat(userId);
        } else if (chatType === 'chichi') {
          await startChiChiChat();
        } else if (chatType === 'world') {
          await joinWorldChat();
        }
      } catch (error) {
        console.error('Error initializing chat:', error);
      }
    };
    
    initializeChat();
    
    // Set up header
    navigation.setOptions({
      headerTitle: route.params?.chatName || 'Chat',
      headerBackTitle: 'Back',
      headerRight: () => (
        <TouchableOpacity 
          onPress={() => setShowSearch(true)}
          style={{ marginRight: 16 }}
        >
          <Ionicons name="search" size={24} color={colors.primary} />
        </TouchableOpacity>
      ),
    });
    
  }, [route.params]);

  // Scroll to bottom when messages change
  useEffect(() => {
    if (flatListRef.current && messages.length > 0) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [messages]);
  
  // Clear search when screen loses focus
  useFocusEffect(
    useCallback(() => {
      return () => {
        if (showSearch) {
          setShowSearch(false);
          clearSearch();
        }
      };
    }, [showSearch])
  );
  
  const handleSearchSelect = useCallback((message) => {
    // Scroll to the selected message
    const index = messages.findIndex(m => m.id === message.id);
    if (index !== -1 && flatListRef.current) {
      flatListRef.current.scrollToIndex({
        index,
        viewPosition: 0.5, // Center the message
        animated: true,
      });
    }
    setShowSearch(false);
  }, [messages]);

  const handleSend = async () => {
    if (!message.trim()) return;
    
    setIsSending(true);
    
    try {
      await sendMessage(message);
      setMessage('');
      setShowEmojiPicker(false);
    } catch (error) {
      console.error('Error sending message:', error);
      // Show error to user
      Alert.alert('Error', 'Failed to send message. Please try again.');
    } finally {
      setIsSending(false);
    }
  };

  const handleReaction = async (messageId, emoji) => {
    try {
      // TODO: Implement reaction in your chat service
      console.log(`Reacted with ${emoji} to message ${messageId}`);
      setReactionModal({ ...reactionModal, visible: false });
    } catch (error) {
      console.error('Error adding reaction:', error);
    }
  };

  const renderReactions = (reactions) => {
    if (!reactions || Object.keys(reactions).length === 0) return null;
    
    return (
      <View style={styles.reactionsContainer}>
        {Object.entries(reactions).map(([emoji, users]) => (
          <TouchableOpacity 
            key={emoji} 
            style={styles.reactionPill}
            onPress={() => console.log('Show who reacted')}
          >
            <Text style={styles.reactionEmoji}>{emoji}</Text>
            <Text style={styles.reactionCount}>{users.length}</Text>
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  const renderMessageContent = (item) => {
    if (item.deletedForEveryone) {
      return (
        <Text style={styles.deletedMessage}>
          This message was deleted
        </Text>
      );
    }
    
    if (item.type === 'image' && item.mediaUrl) {
      return (
        <TouchableOpacity 
          onPress={() => setSelectedImage(item.mediaUrl)}
          activeOpacity={0.8}
        >
          <Image 
            source={{ uri: item.mediaUrl }} 
            style={styles.imageMessage}
            resizeMode="cover"
          />
        </TouchableOpacity>
      );
    }
    
    if (item.type === 'file' && item.fileUrl) {
      return (
        <TouchableOpacity 
          style={styles.fileMessage}
          onPress={() => handleFileOpen(item.fileUrl, item.fileName)}
        >
          <Ionicons name="document" size={24} color={colors.primary} />
          <Text style={styles.fileName} numberOfLines={1}>
            {item.fileName || 'Download File'}
          </Text>
        </TouchableOpacity>
      );
    }
    
    if (item.type === 'gift') {
      return (
        <GiftMessage 
          gift={{
            id: item.giftId,
            name: item.giftName,
            emoji: item.giftEmoji,
            rarity: item.rarity || 'common',
            xpValue: item.xpValue || 10
          }}
          sender={item.senderName}
          recipient={item.recipientName || 'You'}
          isOwnMessage={isCurrentUser}
        />
      );
    }
    
    return (
      <Text style={[
        styles.messageText,
        item.senderId === 'current-user-id' ? styles.currentUserText : null,
        item.senderId === 'chichi' && styles.chichiText
      ]}>
        {item.content}
      </Text>
    );
  };

  const renderMessage = ({ item }) => {
    const isCurrentUser = item.senderId === user?.uid;
    const isChiChi = item.senderId === 'chichi';
    
    // Check if this is a gift message
    const isGiftMessage = item.type === 'gift';
    
    // Get the gift data if this is a gift message
    const giftData = isGiftMessage ? {
      id: item.giftId,
      name: item.giftName,
      emoji: item.giftEmoji,
      rarity: item.rarity || 'common',
      xpValue: item.xpValue || 10
    } : null;

    return (
      <View style={styles.messageWrapper}>
        <TouchableWithoutFeedback
          onLongPress={(e) => {
            const { pageX, pageY } = e.nativeEvent;
            setReactionModal({
              visible: true,
              messageId: item.id,
              position: { x: pageX, y: pageY },
            });
          }}
          delayLongPress={300}
        >
          <View 
            style={[
              styles.messageContainer,
              isCurrentUser ? styles.currentUserMessage : styles.otherUserMessage,
              isChiChi && styles.chichiMessage,
              item.type === 'image' && styles.imageMessageContainer,
              item.type === 'file' && styles.fileMessageContainer,
              item.type === 'gift' && styles.giftMessageContainer,
            ]}
          >
            {!isCurrentUser && !isChiChi && (
              <Text style={styles.senderName}>{item.senderName}</Text>
            )}
            
            {renderMessageContent(item)}
            
            <View style={styles.messageFooter}>
              <Text style={styles.timestamp}>
                {format(new Date(item.createdAt), 'h:mm a')}
              </Text>
              {isCurrentUser && (
                <Ionicons 
                  name={item.status === 'read' ? 'checkmark-done' : 'checkmark'}
                  size={16}
                  color={item.status === 'read' ? colors.primary : colors.textSecondary}
                  style={styles.statusIcon}
                />
              )}
            </View>
            
            {renderReactions(item.reactions)}
          </View>
        </TouchableWithoutFeedback>
        
        {/* Reaction Modal */}
        <Modal
          transparent
          visible={reactionModal.visible && reactionModal.messageId === item.id}
          onRequestClose={() => setReactionModal({ ...reactionModal, visible: false })}
          animationType="fade"
        >
          <TouchableWithoutFeedback 
            onPress={() => setReactionModal({ ...reactionModal, visible: false })}
          >
            <View style={styles.modalOverlay}>
              <View 
                style={[
                  styles.reactionPicker,
                  {
                    left: Math.max(10, Math.min(reactionModal.position.x - 100, width - 220)),
                    top: Math.max(10, reactionModal.position.y - 60),
                  }
                ]}
              >
                {['❤️', '😂', '😮', '😢', '👍', '👎'].map((emoji) => (
                  <TouchableOpacity
                    key={emoji}
                    onPress={() => handleReaction(item.id, emoji)}
                    style={styles.reactionButton}
                  >
                    <Text style={styles.reactionEmojiLarge}>{emoji}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </TouchableWithoutFeedback>
        </Modal>
      </View>
    );
  };

  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled) {
        await handleMediaUpload(result.assets[0].uri, 'image');
      }
    } catch (error) {
      console.error('Error picking image:', error);
    }
  };

  const pickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: true,
      });

      if (result.type === 'success') {
        await handleMediaUpload(result.uri, 'file', result.name);
      }
    } catch (error) {
      console.error('Error picking document:', error);
    }
  };

  const { user: currentUser } = useAuth();
  const { user: chatUser } = route.params || {};
  
  // Handle search
  const handleSearch = useCallback((query) => {
    setSearchQuery(query);
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }
    
    setIsSearching(true);
    // Simulate search - replace with actual search implementation
    const results = messages.filter(
      msg => msg.content?.toLowerCase().includes(query.toLowerCase())
    );
    setSearchResults(results);
    setIsSearching(false);
  }, [messages]);
  
  // Handle search cancel
  const handleSearchCancel = useCallback(() => {
    setShowSearch(false);
    setSearchQuery('');
    setSearchResults([]);
  }, []);
  
  // Handle message selection from search results
  const handleSelectMessage = useCallback((message) => {
    setSelectedMessageId(message.id);
    // Scroll to message
    if (flatListRef.current) {
      const index = messages.findIndex(m => m.id === message.id);
      if (index >= 0) {
        flatListRef.current.scrollToIndex({
          index,
          viewPosition: 0.5,
          animated: true
        });
      }
    }
    setShowSearch(false);
  }, [messages]);
  
  // Check for URLs in message and show preview
  const checkForLinks = useCallback((text) => {
    const urls = extractUrls(text);
    if (urls.length > 0) {
      setLinkPreview({
        url: urls[0],
        loading: true,
        error: null
      });
    } else {
      setLinkPreview(null);
    }
  }, []);
  
  // Handle link preview loaded
  const handleLinkPreviewLoad = useCallback(() => {
    if (linkPreview) {
      setLinkPreview(prev => ({
        ...prev,
        loading: false
      }));
    }
  }, [linkPreview]);
  
  // Handle link preview error
  const handleLinkPreviewError = useCallback((error) => {
    setLinkPreview(prev => ({
      ...prev,
      loading: false,
      error: error?.message || 'Failed to load preview'
    }));
  }, []);
  
  const handleMediaUpload = async (uri, type, fileName = null) => {
    if (!activeChat?.id || !user?.uid) {
      console.error('No active chat or user ID');
      return;
    }
    
    setIsUploading(true);
    setUploadProgress(0);
    
    try {
      // Upload the file using our storage service
      const fileInfo = await uploadFile(
        uri,
        activeChat.id,
        user.uid,
        (progress) => setUploadProgress(progress)
      );
      
      // Send the media message
      await sendMessage('', {
        type: fileInfo.type,
        mediaUrl: fileInfo.url,
        fileName: fileName || fileInfo.name,
        mimeType: fileInfo.mimeType,
        fileSize: fileInfo.size,
        caption: message,
      });
      
      setMessage('');
      setShowMediaOptions(false);
      
    } catch (error) {
      console.error('Error uploading file:', error);
      // Show error to user
      Alert.alert(
        'Upload Failed',
        error.message || 'Failed to upload file. Please try again.'
      );
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const handleSendGift = async (gift) => {
    if (!gift || !user?.uid || !activeChat?.id) return;
    
    try {
      setIsGiftModalVisible(false);
      
      // Create a unique ID for this gift to track its animation
      const giftId = Math.random().toString(36).substr(2, 9);
      
      // Create gift message with enhanced metadata
      const giftMessage = {
        _id: giftId,
        text: `🎁 ${currentUser.displayName} sent a ${gift.name} to ${chatUser.displayName}`,
        createdAt: new Date(),
        user: {
          _id: currentUser.uid,
          name: currentUser.displayName,
          avatar: currentUser.photoURL,
        },
        recipientId: chatUser.uid,
        isGift: true,
        giftId,
        giftName: gift.name,
        giftEmoji: gift.emoji,
        rarity: gift.rarity || 'common',
        xpValue: gift.xpValue || 10,
        senderName: currentUser.displayName,
        recipientName: chatUser.displayName,
        isNew: true,
      };
      
      // Set the new gift ID to trigger animation
      setNewGiftId(giftId);
      
      // Add animation state for this gift
      setGiftAnimations(prev => ({
        ...prev,
        [giftId]: {
          isAnimating: true,
          scale: new Animated.Value(0.8),
          opacity: new Animated.Value(0),
        }
      }));
      
      // Play haptic feedback
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      
      // Send the gift message
      await sendMessage(giftMessage);
      
      // Auto-scroll to show the new gift
      setTimeout(() => {
        if (flatListRef.current) {
          flatListRef.current.scrollToEnd({ animated: true });
        }
      }, 300);
      
    } catch (error) {
      console.error('Error sending gift:', error);
      Alert.alert('Error', 'Failed to send gift. Please try again.');
    }
  };

  const toggleEmojiPicker = () => {
    setShowEmojiPicker(!showEmojiPicker);
    if (showMediaOptions) setShowMediaOptions(false);
  };

  const toggleMediaOptions = () => {
    setShowMediaOptions(!showMediaOptions);
    animateMediaOptions(!showMediaOptions);
    if (showEmojiPicker) setShowEmojiPicker(false);
  };

  const handleEmojiSelected = (emoji) => {
    setMessage(prev => prev + emoji);
  };

  // Render message with link preview
  const renderMessageWithPreview = (message) => {
    const urls = extractUrls(message.content || '');
    const hasLink = urls.length > 0;
    
    return (
      <View>
        <Text style={styles.messageText}>
          {message.content}
        </Text>
        {hasLink && (
          <LinkPreview 
            url={urls[0]}
            onLoad={handleLinkPreviewLoad}
            onError={handleLinkPreviewError}
          />
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {showSearch ? (
        <SearchResults
          results={searchResults}
          query={searchQuery}
          onSelect={handleSelectMessage}
          onClose={() => setShowSearch(false)}
          loading={isSearching}
          currentUserId={user?.uid}
        />
      ) : (
        <View style={styles.messagesContainer}>
          <FlatList
            ref={flatListRef}
            data={messages}
            renderItem={renderMessage}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.messagesList}
          />
        </View>
      )}
      
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.inputContainer}
      >
        <TouchableOpacity 
          style={styles.attachmentButton}
          onPress={toggleMediaOptions}
        >
          <Ionicons 
            name={showMediaOptions ? 'close' : 'add'} 
            size={24} 
            color={colors.primary} 
          />
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.emojiButton}
          onPress={toggleEmojiPicker}
        >
          <Ionicons 
            name="happy" 
            size={24} 
            color={showEmojiPicker ? colors.primary : colors.textSecondary} 
          />
        </TouchableOpacity>
        
        <TextInput
          style={styles.input}
          value={message}
          onChangeText={setMessage}
          placeholder="Type a message..."
          placeholderTextColor={colors.textSecondary}
          multiline
          onSubmitEditing={handleSend}
          returnKeyType="send"
          enablesReturnKeyAutomatically
        />
        
        <TouchableOpacity 
          style={styles.giftButton}
          onPress={() => setIsGiftModalVisible(true)}
        >
          <Ionicons name="gift" size={24} color={colors.primary} />
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.sendButton, (!message.trim() || isSending) && styles.sendButtonDisabled]}
          onPress={handleSend}
          disabled={!message.trim() || isSending}
        >
          {isSending ? (
            <ActivityIndicator size="small" color="white" />
          ) : (
            <Ionicons 
              name={message.trim() ? 'send' : 'mic'} 
              size={20} 
              color="white" 
            />
          )}
        </TouchableOpacity>
      </KeyboardAvoidingView>
      
      {/* Full Screen Image Viewer */}
      <Modal
        visible={!!selectedImage}
        transparent={false}
        onRequestClose={() => setSelectedImage(null)}
      >
        <View style={styles.imageViewer}>
          <View style={styles.mediaButtonGroup}>
            <TouchableOpacity 
              style={styles.mediaButton}
              onPress={() => {
                // TODO: Show gift selection modal
                Alert.alert('Gift Shop', 'Gift shop coming soon!');
              }}
            >
              <Ionicons name="gift" size={28} color={colors.primary} />
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.mediaButton}
              onPress={() => setShowMediaOptions(!showMediaOptions)}
            >
              <Ionicons name="add-circle" size={32} color={colors.primary} />
            </TouchableOpacity>
          </View>
          <Image 
            source={{ uri: selectedImage }} 
            style={styles.fullImage}
            resizeMode="contain"
          />
        </View>
      </Modal>
      
      {/* Gift Selection Modal */}
      <GiftSelectionModal
        isVisible={isGiftModalVisible}
        onClose={() => {
          Haptics.selectionAsync();
          setIsGiftModalVisible(false);
        }}
        onSelectGift={(gift) => {
          Haptics.selectionAsync();
          handleSendGift(gift);
        }}
      />
      
      {/* Gift Animation Overlay */}
      {newGiftId && (
        <Animated.View 
          style={[
            styles.giftAnimationOverlay,
            { 
              opacity: giftAnimations[newGiftId]?.opacity || 0,
              transform: [{ scale: giftAnimations[newGiftId]?.scale || 1 }]
            }
          ]}
          pointerEvents="none"
        >
          <Ionicons name="gift" size={120} color={colors.primary} />
        </Animated.View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    position: 'relative',
  },
  giftAnimationOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  messageWrapper: {
    marginVertical: 4,
  },
  messageFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    justifyContent: 'flex-end',
  },
  statusIcon: {
    marginLeft: 4,
  },
  reactionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 4,
  },
  reactionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.1)',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginRight: 4,
    marginTop: 4,
  },
  reactionEmoji: {
    fontSize: 12,
    marginRight: 2,
  },
  reactionCount: {
    fontSize: 10,
    color: colors.textSecondary,
  },
  reactionButton: {
    padding: 8,
  },
  reactionEmojiLarge: {
    fontSize: 24,
  },
  modalOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  reactionPicker: {
    position: 'absolute',
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 8,
    flexDirection: 'row',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  messageImage: {
    width: 200,
    height: 200,
    borderRadius: 12,
    marginBottom: 4,
  },
  captionText: {
    ...typography.body2,
    color: colors.textSecondary,
    marginTop: 4,
  },
  fileContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceVariant,
    borderRadius: 8,
    padding: 12,
  },
  fileName: {
    ...typography.body2,
    color: colors.textPrimary,
    marginLeft: 8,
    flex: 1,
  },
  imageMessageContainer: {
    padding: 4,
  },
  fileMessageContainer: {
    padding: 8,
  },
  giftMessageContainer: {
    padding: 8,
  },
  giftContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
  },
  giftName: {
    ...typography.body1,
    color: colors.textPrimary,
    marginRight: 8,
  },
  giftEmoji: {
    fontSize: 24,
    marginRight: 8,
  },
  giftRarity: {
    ...typography.body2,
    color: colors.textSecondary,
  },
  uploadProgressContainer: {
    padding: 8,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  uploadProgressBar: {
    height: 4,
    backgroundColor: colors.surfaceVariant,
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 4,
  },
  uploadProgressFill: {
    height: '100%',
    backgroundColor: colors.primary,
  },
  uploadProgressText: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  emojiPickerContainer: {
    height: 250,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  mediaOptions: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: 16,
    paddingVertical: 8,
    overflow: 'hidden',
  },
  mediaButtonGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  mediaButton: {
    marginLeft: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emojiButton: {
    padding: 8,
    marginRight: 4,
  },
  imageViewer: {
    flex: 1,
    backgroundColor: 'black',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButton: {
    position: 'absolute',
    top: 40,
    right: 20,
    zIndex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 20,
    padding: 8,
  },
  fullImage: {
    width: '100%',
    height: '100%',
  },
  messagesContainer: {
    padding: spacing.medium,
    paddingBottom: spacing.small,
  },
  messageContainer: {
    maxWidth: '80%',
    padding: spacing.medium,
    borderRadius: 20,
    marginBottom: spacing.small,
    position: 'relative',
  },
  currentUserMessage: {
    alignSelf: 'flex-end',
    backgroundColor: colors.primary,
    borderBottomRightRadius: 4,
  },
  otherUserMessage: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surface,
    borderBottomLeftRadius: 4,
  },
  chichiMessage: {
    backgroundColor: colors.secondary,
  },
  senderName: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  messageText: {
    ...typography.body1,
    color: colors.onPrimary,
  },
  currentUserText: {
    color: 'white',
  },
  chichiText: {
    color: 'white',
  },
  timestamp: {
    ...typography.caption,
    color: colors.textSecondary,
    alignSelf: 'flex-end',
    marginTop: 2,
  },
  typingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.small,
    paddingLeft: spacing.medium,
  },
  typingText: {
    ...typography.caption,
    color: colors.textSecondary,
    marginLeft: spacing.small,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 120,
    backgroundColor: theme.colors.surfaceVariant,
    color: theme.colors.text,
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 8,
    marginRight: 10,
    fontSize: 16,
    borderRadius: 20,
    paddingHorizontal: spacing.medium,
    paddingTop: spacing.small,
    paddingBottom: spacing.small,
    marginHorizontal: spacing.small,
    color: colors.textPrimary,
    ...typography.body1,
  },
  attachmentButton: {
    padding: spacing.small,
  },
  giftButton: {
    padding: spacing.small,
    marginRight: 8,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
});

export default ChatScreen;
