import React, { useState, useRef, useEffect, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  TouchableOpacity, 
  KeyboardAvoidingView, 
  Platform,
  ActivityIndicator,
  Image,
  Dimensions,
  SafeAreaView,
  StatusBar
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useChat } from '../../contexts/ChatContext';
import { useAuth } from '../../contexts/AuthContext';
import { sendMessage } from '../../services/chatService';
import ChatInput from './ChatInput';
import MediaPreview from './MediaPreview';
import { formatDistanceToNow } from 'date-fns';
import { MEDIA_TYPES } from '../../services/mediaService';
import * as Haptics from 'expo-haptics';
import PropTypes from 'prop-types';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const MESSAGE_MAX_WIDTH = SCREEN_WIDTH * 0.8;
const MEDIA_MAX_WIDTH = SCREEN_WIDTH * 0.7;

const ChatScreen = ({ route, navigation }) => {
  const { chatId, chatType = 'private', otherUser } = route.params || {};
  const { user } = useAuth();
  const { 
    messages, 
    loading, 
    sendMessage: contextSendMessage,
    isTyping,
    setTyping
  } = useChat();
  
  const [isTyping, setIsTyping] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const flatListRef = useRef(null);
  const [mediaToSend, setMediaToSend] = useState([]);
  const [message, setMessage] = useState('');
  
  // Scroll to bottom when messages change
  useEffect(() => {
    if (flatListRef.current && messages.length > 0) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [messages]);
  
  const handleSend = useCallback(async (messageObj) => {
    if ((!messageObj.text?.trim() && messageObj.media?.length === 0) || isSending) {
      return;
    }
    
    setIsSending(true);
    
    try {
      await contextSendMessage({
        chatId,
        text: messageObj.text || '',
        media: messageObj.media || [],
        senderId: user.uid,
        chatType,
        timestamp: new Date().toISOString(),
        status: 'sent'
      });
      
      // Clear media after sending
      if (messageObj.media?.length > 0) {
        setMediaToSend([]);
      }
      
      // Haptic feedback
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      
    } catch (error) {
      console.error('Error sending message:', error);
      // TODO: Show error message to user
    } finally {
      setIsSending(false);
    }
  }, [user.uid, chatId, contextSendMessage, isSending]);
  
  const handleMediaSelected = (media) => {
    setMediaToSend(prev => [...prev, { ...media, id: Date.now().toString() }]);
  };
  
  const removeMedia = (id) => {
    setMediaToSend(prev => prev.filter(item => item.id !== id));
  };
  
  const renderMessage = ({ item }) => {
    const isCurrentUser = item.senderId === user.uid;
    const isChiChi = item.senderId === 'chichi-ai';
    const showAvatar = !isCurrentUser && chatType !== 'chichi';
    const showUsername = !isCurrentUser && (chatType === 'group' || chatType === 'world');
    
    // Format timestamp
    const messageDate = new Date(item.timestamp);
    const timeString = messageDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const dateString = formatDistanceToNow(messageDate, { addSuffix: true });
    
    // Render media attachments
    const renderMedia = () => {
      if (!item.media || item.media.length === 0) return null;
      
      return (
        <View style={styles.mediaContainer}>
          {item.media.map((media, index) => (
            <View 
              key={media.id || index} 
              style={[
                styles.mediaItem,
                { marginBottom: index < item.media.length - 1 ? 8 : 0 }
              ]}
            >
              {media.type === MEDIA_TYPES.IMAGE && (
                <Image
                  source={{ uri: media.url || media.uri }}
                  style={[
                    styles.mediaImage,
                    { 
                      width: media.width ? Math.min(media.width, MEDIA_MAX_WIDTH) : MEDIA_MAX_WIDTH,
                      aspectRatio: media.width && media.height ? media.width / media.height : 1,
                      maxHeight: 300,
                      borderRadius: 12,
                    }
                  ]}
                  resizeMode="contain"
                />
              )}
              
              {media.type === MEDIA_TYPES.VIDEO && (
                <View style={styles.videoContainer}>
                  <View style={styles.videoThumbnail}>
                    <Ionicons name="play" size={32} color="#fff" />
                  </View>
                  <Text style={styles.mediaCaption} numberOfLines={1}>
                    Video • {formatFileSize(media.size || 0)}
                  </Text>
                </View>
              )}
              
              {media.type === MEDIA_TYPES.FILE && (
                <View style={styles.fileContainer}>
                  <View style={styles.fileIcon}>
                    <Ionicons name="document" size={32} color="#8a2be2" />
                  </View>
                  <View style={styles.fileInfo}>
                    <Text style={styles.fileName} numberOfLines={1}>
                      {media.name || 'File'}
                    </Text>
                    <Text style={styles.fileSize}>
                      {formatFileSize(media.size || 0)} • {media.extension?.toUpperCase() || 'FILE'}
                    </Text>
                  </View>
                </View>
              )}
            </View>
          ))}
        </View>
      );
    };
    
    return (
      <View 
        style={[
          styles.messageWrapper,
          isCurrentUser ? styles.currentUserWrapper : styles.otherUserWrapper
        ]}
      >
        {showAvatar && (
          <TouchableOpacity 
            style={styles.avatarContainer}
            onPress={() => {
              // Navigate to user profile
              if (item.senderId && item.senderId !== user.uid) {
                navigation.navigate('Profile', { userId: item.senderId });
              }
            }}
          >
            <Image 
              source={{ uri: item.senderAvatar || 'https://via.placeholder.com/40' }} 
              style={styles.avatar}
            />
          </TouchableOpacity>
        )}
        
        <View style={styles.messageContent}>
          {showUsername && (
            <Text style={styles.username}>
              {item.senderName || 'User'}
            </Text>
          )}
          
          <View style={[
            styles.messageBubble,
            isCurrentUser ? styles.currentUserBubble : styles.otherUserBubble,
            isChiChi && styles.chichiBubble,
            item.media?.length > 0 && styles.mediaMessageBubble
          ]}>
            {renderMedia()}
            
            {item.text ? (
              <Text style={[
                styles.messageText,
                isCurrentUser ? styles.currentUserText : styles.otherUserText,
                isChiChi && styles.chichiText
              ]}>
                {item.text}
              </Text>
            ) : null}
            
            <View style={styles.messageFooter}>
              <Text style={[
                styles.timestamp,
                isCurrentUser ? styles.currentUserTimestamp : styles.otherUserTimestamp
              ]}>
                {timeString}
              </Text>
              
              {isCurrentUser && (
                <View style={styles.statusIcon}>
                  {item.status === 'sending' ? (
                    <ActivityIndicator size={12} color="#888" />
                  ) : item.status === 'sent' ? (
                    <Ionicons name="checkmark-done" size={14} color="#888" />
                  ) : item.status === 'delivered' ? (
                    <Ionicons name="checkmark-done" size={14} color="#4CAF50" />
                  ) : item.status === 'read' ? (
                    <Ionicons name="checkmark-done" size={14} color="#2196F3" />
                  ) : null}
                </View>
              )}
            </View>
          </View>
        </View>
      </View>
    );
  };
  
  // Helper function to format file size
  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  if (loading && messages.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#8a2be2" />
      </View>
    );
  }
  
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      {/* Messages List */}
      <FlatList
        ref={flatListRef}
        data={[...messages].reverse()} // Reverse to show newest at bottom
        renderItem={renderMessage}
        keyExtractor={(item) => item.id || item.timestamp.toString()}
        contentContainerStyle={styles.messagesContainer}
        inverted={false}
        onContentSizeChange={() => {
          if (messages.length > 0) {
            flatListRef.current?.scrollToEnd({ animated: true });
          }
        }}
        onLayout={() => {
          if (messages.length > 0) {
            setTimeout(() => {
              flatListRef.current?.scrollToEnd({ animated: true });
            }, 100);
          }
        }}
        onScrollToIndexFailed={() => {}}
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="chatbubbles" size={64} color="#444" />
            <Text style={styles.emptyText}>No messages yet</Text>
            <Text style={styles.emptySubtext}>
              {chatType === 'chichi' 
                ? 'Start chatting with ChiChi!' 
                : 'Send your first message'}
            </Text>
          </View>
        }
      />
      
      {/* Input Area */}
      <ChatInput
        onSend={handleSend}
        onTypingStart={() => {
          if (chatType === 'chichi') {
            // Notify ChiChi that user is typing
            // This could be used to trigger ChiChi's "typing" indicator
          }
        }}
        onTypingEnd={() => {
          // Handle typing end if needed
        }}
        chatId={chatId}
        userId={user.uid}
        disabled={isSending}
        selectedMedia={mediaToSend}
        onMediaSelected={handleMediaSelected}
        onRemoveMedia={removeMedia}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1a1a2e',
  },
  // Empty state
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    color: '#888',
    textAlign: 'center',
    fontSize: 14,
  },
  
  // Message list
  messagesContainer: {
    flexGrow: 1,
    paddingHorizontal: 12,
    paddingTop: 16,
    paddingBottom: 8,
  },
  
  // Message wrapper
  messageWrapper: {
    flexDirection: 'row',
    marginBottom: 8,
    maxWidth: '100%',
  },
  currentUserWrapper: {
    alignSelf: 'flex-end',
    marginLeft: '20%',
  },
  otherUserWrapper: {
    alignSelf: 'flex-start',
    marginRight: '20%',
  },
  
  // Avatar
  avatarContainer: {
    marginRight: 8,
    alignSelf: 'flex-end',
    marginBottom: 4,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#333',
  },
  
  // Message content
  messageContent: {
    flex: 1,
    maxWidth: '100%',
  },
  username: {
    color: '#888',
    fontSize: 12,
    marginBottom: 2,
    marginLeft: 8,
  },
  
  // Message bubble
  messageBubble: {
    padding: 12,
    borderRadius: 16,
    maxWidth: MESSAGE_MAX_WIDTH,
  },
  currentUserBubble: {
    backgroundColor: '#8a2be2',
    borderTopRightRadius: 4,
    marginLeft: 'auto',
  },
  otherUserBubble: {
    backgroundColor: '#2a2a3a',
    borderTopLeftRadius: 4,
  },
  chichiBubble: {
    backgroundColor: '#4a1a7a',
  },
  mediaMessageBubble: {
    padding: 8,
  },
  
  // Message text
  messageText: {
    fontSize: 16,
    lineHeight: 22,
  },
  currentUserText: {
    color: '#fff',
  },
  otherUserText: {
    color: '#fff',
  },
  chichiText: {
    color: '#fff',
  },
  
  // Message footer (timestamp, status)
  messageFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 4,
  },
  timestamp: {
    fontSize: 10,
    marginRight: 4,
    color: 'rgba(255, 255, 255, 0.6)',
  },
  statusIcon: {
    marginLeft: 4,
  },
  
  // Media styles
  mediaContainer: {
    marginBottom: 8,
  },
  mediaItem: {
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    borderRadius: 12,
    marginLeft: 16,
    marginBottom: 8,
  },
  typingText: {
    color: '#8a2be2',
    fontSize: 12,
    fontStyle: 'italic',
  },
});

ChatScreen.propTypes = {
  route: PropTypes.shape({
    params: PropTypes.shape({
      chatId: PropTypes.string.isRequired,
      chatType: PropTypes.oneOf(['private', 'group', 'chichi', 'world']),
      otherUser: PropTypes.object,
    }),
  }).isRequired,
};

export default ChatScreen;
