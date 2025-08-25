import React, { useState, useRef, useEffect, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  SafeAreaView, 
  TextInput, 
  TouchableOpacity, 
  ScrollView, 
  Image, 
  KeyboardAvoidingView, 
  Platform, 
  ActivityIndicator,
  Animated,
  Keyboard,
  Dimensions,
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';

// Components
import EmojiPicker from '../components/chat/EmojiPicker';
import VoiceNoteRecorder from '../components/chat/VoiceNoteRecorder';
import VoiceNotePlayer from '../components/chat/VoiceNotePlayer';

// Context
import { useAuth } from '../contexts/AuthContext';

// Utils
import { uploadFile } from '../utils/storage';
import { addMessage, markMessageAsRead, subscribeToMessages } from '../services/chatService';

// Constants
const { width: SCREEN_WIDTH } = Dimensions.get('window');
const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10MB

const ChiChatScreen = ({ route, navigation }) => {
  const { chatId, chatName = 'Chi-Chi' } = route.params || {};
  const { user } = useAuth();
  
  // State
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showVoiceRecorder, setShowVoiceRecorder] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);
  
  // Refs
  const scrollViewRef = useRef();
  const inputRef = useRef();
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // Scroll to bottom of messages
  const scrollToBottom = useCallback((animated = true) => {
    if (scrollViewRef.current) {
      scrollViewRef.current.scrollToEnd({ animated });
      setShowScrollToBottom(false);
    }
  }, []);

  // Handle scroll events
  const handleScroll = (event) => {
    const offsetY = event.nativeEvent.contentOffset.y;
    const contentHeight = event.nativeEvent.contentSize.height;
    const layoutHeight = event.nativeEvent.layoutMeasurement.height;
    
    // Show scroll to bottom button if scrolled up
    setShowScrollToBottom(offsetY < contentHeight - layoutHeight - 100);
  };
  
  // Animation on mount
  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, []);
  
  // Load messages and set up real-time listener
  useEffect(() => {
    const loadMessages = async () => {
      try {
        // TODO: Implement message loading from Firebase
        setIsLoading(false);
      } catch (error) {
        console.error('Error loading messages:', error);
        setIsLoading(false);
        Alert.alert('Error', 'Failed to load messages. Please try again.');
      }
    };
    
    loadMessages();
    
    // Subscribe to new messages
    const unsubscribe = subscribeToMessages(chatId, (newMessages) => {
      setMessages(prev => [...prev, ...newMessages]);
      scrollToBottom();
    });
    
    return () => unsubscribe();
  }, [chatId]);
  
  // Handle send message
  const handleSendMessage = async () => {
    if (!inputText.trim()) return;
    
    const message = {
      id: Date.now().toString(),
      content: inputText.trim(),
      senderId: user.uid,
      timestamp: Date.now(),
      readAt: null,
      type: 'text'
    };
    
    try {
      // Add message to local state
      setMessages(prev => [...prev, message]);
      setInputText('');
      setShowEmojiPicker(false);
      scrollToBottom();
      
      // Send message to Firebase
      await addMessage(chatId, message);
      
      // Simulate typing indicator for Chi-Chi
      setIsTyping(true);
      
      // Simulate Chi-Chi's response after a delay
      setTimeout(() => {
        const response = {
          id: Date.now().toString(),
          content: `I'm Chi-Chi! Thanks for your message: "${inputText.trim()}"`,
          senderId: 'chichi',
          timestamp: Date.now(),
          readAt: null,
          type: 'text',
          mood: 'playful'
        };
        
        setMessages(prev => [...prev, response]);
        setIsTyping(false);
        scrollToBottom();
        
        // Mark message as read
        markMessageAsRead(chatId, response.id);
      }, 1500);
      
    } catch (error) {
      console.error('Error sending message:', error);
      Alert.alert('Error', 'Failed to send message. Please try again.');
    }
  };
  
  // Handle send image
  const handleSendImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission required', 'Please grant camera roll permissions to send images.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });
      
      if (!result.canceled) {
        const imageUri = result.assets[0].uri;
        
        // Check file size
        const fileInfo = await FileSystem.getInfoAsync(imageUri);
        if (fileInfo.size > MAX_IMAGE_SIZE) {
          Alert.alert('File too large', 'Please select an image smaller than 10MB');
          return;
        }
        
        // Upload image to storage and get URL
        const imageUrl = await uploadFile(
          `chats/${chatId}/images/${Date.now()}.jpg`,
          imageUri
        );
        
        // Create image message
        const message = {
          id: Date.now().toString(),
          content: imageUrl,
          senderId: user.uid,
          timestamp: Date.now(),
          readAt: null,
          type: 'image'
        };
        
        // Add message to Firebase
        await addMessage(chatId, message);
        
        // Add to local state
        setMessages(prev => [...prev, message]);
        scrollToBottom();
      }
    } catch (error) {
      console.error('Error sending image:', error);
      Alert.alert('Error', 'Failed to send image. Please try again.');
    }
  };
  
  // Handle send voice note
  const [isUploading, setIsUploading] = useState(false);
  
  const handleSendVoiceNote = async (voiceNoteUri, duration) => {
    if (!voiceNoteUri || !duration) return;
    
    // Create temporary message with local URI
    const tempMessageId = `temp-${Date.now()}`;
    const tempMessage = {
      id: tempMessageId,
      content: voiceNoteUri,
      senderId: user.uid,
      timestamp: Date.now(),
      readAt: null,
      type: 'voice',
      duration: duration,
      status: 'uploading',
      uploadProgress: 0
    };
    
    // Add temporary message to local state
    setMessages(prev => [...prev, tempMessage]);
    scrollToBottom();
    setIsUploading(true);
    
    try {
      // Upload voice note to storage with progress tracking
      const uploadTask = uploadFile(
        `chats/${chatId}/voice_notes/${Date.now()}.m4a`,
        voiceNoteUri,
        (progress) => {
          // Update progress in state
          const progressPercent = (progress.loaded / progress.total) * 100;
          setUploadProgress(progressPercent);
          
          // Update progress in messages array
          setMessages(prev => prev.map(msg => 
            msg.id === tempMessageId 
              ? { ...msg, uploadProgress: progressPercent }
              : msg
          ));
        }
      );
      
      // Wait for upload to complete
      const voiceNoteUrl = await uploadTask;
      
      // Create final message with remote URL
      const finalMessage = {
        ...tempMessage,
        content: voiceNoteUrl,
        status: 'sent',
        uploadProgress: 100
      };
      
      // Add message to Firebase
      await addMessage(chatId, finalMessage);
      
      // Update local state with final message
      setMessages(prev => prev.map(msg => 
        msg.id === tempMessageId ? finalMessage : msg
      ));
      
      // Simulate Chi-Chi's response after a delay
      setTimeout(() => {
        const response = {
          id: Date.now().toString(),
          content: voiceNoteUrl, // Chi-Chi responds with a voice note
          senderId: 'chichi',
          timestamp: Date.now(),
          readAt: null,
          type: 'voice',
          duration: Math.floor(duration * 0.8), // Shorter response
          mood: 'playful'
        };
        
        setMessages(prev => [...prev, response]);
        scrollToBottom();
        
        // Mark message as read
        markMessageAsRead(chatId, response.id);
      }, 2000);
      
    } catch (error) {
      console.error('Error sending voice note:', error);
      
      // Update message with error state
      setMessages(prev => prev.map(msg => 
        msg.id === tempMessageId 
          ? { ...msg, status: 'error', error: 'Failed to upload' }
          : msg
      ));
      
      Alert.alert(
        'Upload Failed', 
        'Failed to send voice note. Please check your connection and try again.',
        [
          {
            text: 'Retry',
            onPress: () => handleSendVoiceNote(voiceNoteUri, duration)
          },
          { text: 'Cancel', style: 'cancel' }
        ]
      );
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };
  
  // Toggle emoji picker
  const toggleEmojiPicker = () => {
    setShowEmojiPicker(!showEmojiPicker);
    if (showVoiceRecorder) setShowVoiceRecorder(false);
  };
  
  // Toggle voice recorder
  const toggleVoiceRecorder = () => {
    if (isUploading) {
      Alert.alert(
        'Upload in Progress',
        'Please wait for the current voice note to finish uploading before recording a new one.'
      );
      return;
    }
    setShowVoiceRecorder(!showVoiceRecorder);
    if (showEmojiPicker) setShowEmojiPicker(false);
  };
  
  // Handle emoji selection
  const onEmojiSelected = (emoji) => {
    setInputText(prev => prev + emoji);
  };
  
  // Render upload progress
  const renderUploadProgress = (progress) => {
    return (
      <View style={styles.progressContainer}>
        <View style={styles.progressBar}>
          <View 
            style={[
              styles.progressFill, 
              { width: `${progress}%` }
            ]} 
          />
        </View>
        <Text style={styles.progressText}>
          {Math.round(progress)}%
        </Text>
      </View>
    );
  };

  // Render message bubble
  const renderMessageBubble = (message, index) => {
    const isCurrentUser = message.senderId === user.uid;
    const showAvatar = index === 0 || messages[index - 1]?.senderId !== message.senderId;
    const isUploading = message.status === 'uploading';
    
    return (
      <View 
        key={message.id} 
        style={[
          styles.messageRow,
          isCurrentUser ? styles.currentUserRow : styles.otherUserRow
        ]}
      >
        {!isCurrentUser && showAvatar && (
          <TouchableOpacity 
            style={styles.avatarContainer}
            onPress={() => navigation.navigate('ChiChiProfile')}
          >
            <LinearGradient
              colors={['#8A2BE2', '#DA1F62']}
              style={styles.avatar}
            >
              <Text style={styles.avatarText}>CC</Text>
            </LinearGradient>
          </TouchableOpacity>
        )}
        
        <View style={[
          styles.messageBubble,
          isCurrentUser ? styles.currentUserBubble : styles.otherUserBubble,
          message.mood && { backgroundColor: getMoodColor(message.mood) },
          isUploading && styles.uploadingBubble
        ]}>
          {isUploading ? (
            <View style={styles.uploadingContainer}>
              <ActivityIndicator size="small" color="#8A2BE2" />
              <Text style={styles.uploadingText}>
                Sending voice note...
              </Text>
              {renderUploadProgress(message.uploadProgress || 0)}
            </View>
          ) : message.type === 'image' ? (
            <TouchableOpacity 
              onPress={() => navigation.navigate('ImageViewer', { uri: message.content })}
            >
              <Image 
                source={{ uri: message.content }} 
                style={styles.messageImage}
                resizeMode="cover"
              />
            </TouchableOpacity>
          ) : message.type === 'voice' ? (
            <VoiceNotePlayer
              uri={message.content}
              duration={message.duration}
              isFromCurrentUser={isCurrentUser}
              onPlayComplete={() => markMessageAsRead(chatId, message.id)}
            />
          ) : (
            <Text style={styles.messageText}>{message.content}</Text>
          )}
          
          <Text style={styles.timestamp}>
            {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Text>
        </View>
      </View>
    );
  };
  
  // Get mood-based color for Chi-Chi's messages
  const getMoodColor = (mood) => {
    const moodColors = {
      playful: '#8A2BE2',
      excited: '#FF6B6B',
      calm: '#4ECDC4',
      curious: '#FFD166',
      default: '#6C63FF'
    };
    return moodColors[mood] || moodColors.default;
  };
  
  // Render loading state
  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#8A2BE2" />
        <Text style={styles.loadingText}>Loading conversation...</Text>
      </View>
    );
  }
  
  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['#1a1a2e', '#16213e', '#0f3460']}
        style={styles.background}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          
          <View style={styles.headerInfo}>
            <Text style={styles.chatName}>{chatName}</Text>
            <Text style={styles.statusText}>
              {isTyping ? 'typing...' : 'online'}
            </Text>
          </View>
          
          <TouchableOpacity 
            style={styles.menuButton}
            onPress={() => navigation.navigate('ChatSettings')}
          >
            <Ionicons name="ellipsis-vertical" size={24} color="#fff" />
          </TouchableOpacity>
        </View>
        
        {/* Messages */}
        <View style={styles.messagesContainer}>
          <ScrollView
            ref={scrollViewRef}
            contentContainerStyle={styles.messagesList}
            onScroll={handleScroll}
            scrollEventThrottle={16}
            keyboardDismissMode="interactive"
          >
            {messages.map((message, index) => renderMessageBubble(message, index))}
            {isTyping && (
              <View style={[styles.messageRow, styles.otherUserRow]}>
                <View style={[styles.messageBubble, styles.otherUserBubble]}>
                  <View style={styles.typingIndicator}>
                    <View style={styles.typingDot} />
                    <View style={styles.typingDot} />
                    <View style={styles.typingDot} />
                  </View>
                </View>
              </View>
            )}
          </ScrollView>
          
          {/* Scroll to bottom button */}
          {showScrollToBottom && (
            <TouchableOpacity
              style={styles.scrollToBottomButton}
              onPress={() => scrollToBottom()}
            >
              <Ionicons name="arrow-down" size={20} color="#fff" />
              <Text style={styles.scrollToBottomText}>{unreadCount} new message{unreadCount !== 1 ? 's' : ''}</Text>
            </TouchableOpacity>
          )}
        </View>
        
        {/* Input area */}
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={90}
          style={styles.inputContainer}
        >
          {showEmojiPicker && (
            <EmojiPicker
              onEmojiSelected={onEmojiSelected}
              onClose={() => setShowEmojiPicker(false)}
            />
          )}
          
          {showVoiceRecorder ? (
            <VoiceNoteRecorder
              onSend={handleSendVoiceNote}
              onCancel={toggleVoiceRecorder}
            />
          ) : (
            <View style={styles.inputWrapper}>
              <TouchableOpacity 
                style={styles.emojiButton}
                onPress={toggleEmojiPicker}
              >
                <Ionicons 
                  name={showEmojiPicker ? 'close' : 'happy-outline'} 
                  size={24} 
                  color="#8A2BE2" 
                />
              </TouchableOpacity>
              
              <TextInput
                ref={inputRef}
                style={styles.textInput}
                value={inputText}
                onChangeText={setInputText}
                placeholder="Type a message..."
                placeholderTextColor="#888"
                multiline
                onSubmitEditing={handleSendMessage}
              />
              
              {inputText ? (
                <TouchableOpacity 
                  style={[
                    styles.sendButton, 
                    isUploading && styles.uploadingButton
                  ]}
                  onPress={handleSendMessage}
                  disabled={isUploading}
                >
                  <Ionicons name="send" size={20} color="#fff" />
                </TouchableOpacity>
              ) : (
                <View style={styles.mediaButtons}>
                  <TouchableOpacity 
                    style={styles.mediaButton}
                    onPress={handleSendImage}
                  >
                    <Ionicons name="image-outline" size={24} color="#8A2BE2" />
                  </TouchableOpacity>
                  
                  <TouchableOpacity 
                    style={styles.mediaButton}
                    onPress={toggleVoiceRecorder}
                  >
                    <Ionicons name="mic-outline" size={24} color="#8A2BE2" />
                  </TouchableOpacity>
                </View>
              )}
            </View>
          )}
        </KeyboardAvoidingView>
      </LinearGradient>
    </SafeAreaView>
  );
};

// Styles
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f0c29',
  },
  background: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0f0c29',
  },
  loadingText: {
    color: '#fff',
    marginTop: 16,
    fontSize: 16,
    fontFamily: 'Inter_400Regular',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  backButton: {
    padding: 8,
    marginRight: 8,
  },
  headerInfo: {
    flex: 1,
    marginLeft: 8,
  },
  chatName: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    fontFamily: 'Inter_600SemiBold',
    marginBottom: 2,
  },
  statusText: {
    color: '#8A2BE2',
    fontSize: 12,
  },
  menuButton: {
    padding: 8,
  },
  messagesContainer: {
    flex: 1,
    paddingHorizontal: 12,
    paddingTop: 10,
  },
  messagesList: {
    paddingVertical: 16,
  },
  messageRow: {
    flexDirection: 'row',
    marginBottom: 8,
    alignItems: 'flex-end',
  },
  currentUserRow: {
    justifyContent: 'flex-end',
  },
  otherUserRow: {
    justifyContent: 'flex-start',
  },
  avatarContainer: {
    marginRight: 8,
    marginBottom: 8,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  messageBubble: {
    maxWidth: '80%',
    padding: 12,
    borderRadius: 18,
    marginBottom: 4,
  },
  currentUserBubble: {
    backgroundColor: '#8A2BE2',
    borderBottomRightRadius: 4,
  },
  otherUserBubble: {
    backgroundColor: '#2A2A4A',
    borderBottomLeftRadius: 4,
  },
  messageText: {
    color: '#fff',
    fontSize: 16,
    lineHeight: 22,
    fontFamily: 'Inter_400Regular',
  },
  messageImage: {
    width: 200,
    height: 200,
    borderRadius: 12,
  },
  timestamp: {
    fontSize: 10,
    color: 'rgba(255, 255, 255, 0.6)',
    marginTop: 4,
    alignSelf: 'flex-end',
    fontFamily: 'Inter_400Regular',
  },
  typingIndicator: {
    flexDirection: 'row',
    padding: 8,
  },
  typingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#8A2BE2',
    marginHorizontal: 2,
  },
  scrollToBottomButton: {
    position: 'absolute',
    right: 16,
    bottom: 80,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
  },
  scrollToBottomText: {
    fontSize: 12,
    color: '#fff',
  },
  inputContainer: {
    padding: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2A2A4A',
    borderRadius: 24,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  textInput: {
    flex: 1,
    color: '#fff',
    maxHeight: 100,
    paddingVertical: 8,
    paddingHorizontal: 12,
    fontFamily: 'Inter_400Regular',
  },
  sendButton: {
    backgroundColor: '#8A2BE2',
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  uploadingButton: {
    backgroundColor: '#555',
  },
  mediaButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  mediaButton: {
    padding: 8,
    marginLeft: 4,
  },
  uploadingContainer: {
    padding: 12,
    backgroundColor: '#2A2A4A',
    borderRadius: 18,
  },
  uploadingText: {
    fontSize: 16,
    color: '#fff',
    marginBottom: 8,
    fontFamily: 'Inter_400Regular',
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
  },
  progressBar: {
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    width: 100,
  },
  progressFill: {
    height: 4,
    borderRadius: 2,
    backgroundColor: '#8A2BE2',
  },
  progressText: {
    fontSize: 12,
    color: '#fff',
    marginLeft: 8,
    fontFamily: 'Inter_400Regular',
  },
  uploadProgressContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  uploadProgressBar: {
    height: '100%',
    backgroundColor: '#00ff9d',
  },
  uploadProgressText: {
    color: '#fff',
    fontSize: 10,
    marginTop: 2,
    textAlign: 'right',
    paddingRight: 8,
    fontFamily: 'Inter_400Regular',
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 59, 48, 0.2)',
    padding: 8,
    borderRadius: 16,
    marginTop: 4,
  },
  errorText: {
    color: '#ff3b30',
    fontSize: 12,
    marginLeft: 4,
    fontFamily: 'Inter_400Regular',
  },
  disabledButton: {
    opacity: 0.5,
  },
  voiceNoteContainer: {
    width: '100%',
    borderRadius: 20,
    overflow: 'hidden',
    marginVertical: 4,
  },
  voiceNotePlayer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
  },
  voiceNoteWaveform: {
    flex: 1,
    height: 30,
    marginHorizontal: 8,
  },
  voiceNoteDuration: {
    color: '#fff',
    fontSize: 12,
    marginLeft: 8,
    minWidth: 40,
    textAlign: 'right',
    fontFamily: 'Inter_400Regular',
  },
  messageStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  statusText: {
    fontSize: 10,
    marginLeft: 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  backButton: {
    padding: 8,
    marginRight: 8,
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    color: 'white',
    fontSize: 18,
    fontFamily: 'Inter_600SemiBold',
    marginBottom: 2,
  },
  headerSubtitle: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
  },
  menuButton: {
    padding: 5,
  },
  messagesContainer: {
    flex: 1,
    paddingHorizontal: 12,
    paddingTop: 10,
  },
  messagesScrollContainer: {
    paddingBottom: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    opacity: 0.6,
    padding: 30,
  },
  emptyStateText: {
    color: 'rgba(255, 255, 255, 0.5)',
    fontSize: 16,
    textAlign: 'center',
    marginTop: 16,
    fontFamily: 'Inter_400Regular',
  },
  messageBubbleContainer: {
    flexDirection: 'row',
    marginBottom: 8,
    alignItems: 'flex-end',
  },
  currentUserBubbleContainer: {
    justifyContent: 'flex-end',
  },
  avatarContainer: {
    marginRight: 8,
    marginBottom: 4,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#8A2BE2',
  },
  avatarText: {
    color: 'white',
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
  },
  userAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  messageContent: {
    maxWidth: '75%',
  },
  currentUserContent: {
    alignItems: 'flex-end',
    marginLeft: 'auto',
  },
  senderName: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 12,
    marginBottom: 2,
    marginLeft: 8,
    fontFamily: 'Inter_500Medium',
  },
  messageBubble: {
    maxWidth: '80%',
    padding: 12,
    borderRadius: 18,
    marginBottom: 4,
  },
  currentUserBubble: {
    backgroundColor: '#8A2BE2',
    borderBottomRightRadius: 4,
  },
  otherUserBubble: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderBottomLeftRadius: 4,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 22,
    fontFamily: 'Inter_400Regular',
  },
  currentUserText: {
    color: 'white',
  },
  otherUserText: {
    color: 'white',
  },
  messageImage: {
    width: 200,
    height: 200,
    borderRadius: 12,
  },
  timestamp: {
    fontSize: 10,
    color: 'rgba(255, 255, 255, 0.5)', 
    marginTop: 2,
    marginHorizontal: 8,
    fontFamily: 'Inter_400Regular',
  },
  currentUserTimestamp: {
    textAlign: 'right',
  },
  readReceipt: {
    marginLeft: 4,
  },
  typingIndicatorContainer: {
    marginTop: 8,
    marginBottom: 16,
  },
  typingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  typingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#8A2BE2',
    marginHorizontal: 2,
    opacity: 0.4,
    animationKeyframes: {
      '0%, 80%, 100%': { opacity: 0.4, transform: [{ scale: 0.8 }] },
      '40%': { opacity: 1, transform: [{ scale: 1.2 }] },
    },
    animationDuration: '1.4s',
    animationIterationCount: 'infinite',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
  },
  input: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)', 
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    color: 'white',
    maxHeight: 120,
    fontFamily: 'Inter_400Regular',
  },
  attachmentButton: {
    marginHorizontal: 8,
    padding: 8,
  },
  emojiButton: {
    marginLeft: 4,
    marginRight: 8,
    padding: 8,
  },
  sendButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#8A2BE2',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 4,
  },
  scrollToBottomButton: {
    position: 'absolute',
    right: 16,
    bottom: 80,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 5,
  },
  scrollToBottomText: {
    color: 'white',
    fontSize: 12,
    marginLeft: 4,
    fontFamily: 'Inter_500Medium',
  },
  uploadProgressContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  uploadProgressBar: {
    height: '100%',
    backgroundColor: '#00ff9d',
  },
  messageContainer: {
    flexDirection: 'row',
    marginBottom: 12,
    alignItems: 'flex-end',
  },
  userMessageContainer: {
    justifyContent: 'flex-end',
  },
  chichiMessageContainer: {
    justifyContent: 'flex-start',
  },
  avatarContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(138, 43, 226, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 8,
  },
  avatarText: {
    fontSize: 20,
  },
  messageBubble: {
    maxWidth: '75%',
    padding: 12,
    borderRadius: 18,
    borderBottomLeftRadius: 4,
  },
  userMessageBubble: {
    backgroundColor: 'rgba(138, 43, 226, 0.2)',
    borderBottomRightRadius: 4,
    borderBottomLeftRadius: 18,
  },
  chichiMessageBubble: {
    backgroundColor: '#8A2BE2',
    borderBottomRightRadius: 18,
    borderBottomLeftRadius: 4,
  },
  messageText: {
    fontSize: 16,
    fontFamily: 'Inter_400Regular',
    lineHeight: 22,
  },
  userMessageText: {
    color: '#fff',
  },
  chichiMessageText: {
    color: '#fff',
  },
  timestamp: {
    fontSize: 10,
    marginTop: 4,
    alignSelf: 'flex-end',
    color: 'rgba(255, 255, 255, 0.6)',
  },
  messageImage: {
    width: 200,
    height: 150,
    borderRadius: 12,
    marginBottom: 4,
  },
  typingIndicator: {
    flexDirection: 'row',
    padding: 8,
  },
  typingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: 'rgba(15, 12, 41, 0.8)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  input: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    color: '#fff',
    maxHeight: 120,
    fontFamily: 'Inter_400Regular',
  },
  attachmentButton: {
    marginRight: 8,
    padding: 8,
  },
  voiceButton: {
    marginRight: 8,
    padding: 8,
  },
  emojiButton: {
    marginLeft: 8,
    padding: 8,
  },
  sendButton: {
    marginLeft: 8,
    padding: 8,
  },
  emojiPickerContainer: {
    position: 'absolute',
    bottom: 60,
    left: 0,
    right: 0,
    backgroundColor: '#1a1a2e',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    height: 300,
    padding: 16,
  },
  voiceRecorderContainer: {
    position: 'absolute',
    bottom: 60,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(15, 12, 41, 0.95)', 
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerButton: {
    marginRight: 16,
    padding: 4,
  },
  timestamp: {
    fontSize: 10,
    fontFamily: 'Inter-Regular',
    color: 'rgba(255, 255, 255, 0.6)',
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  typingBubble: {
    borderRadius: 18,
    borderBottomLeftRadius: 4,
    overflow: 'hidden',
  },
  typingDots: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#DA1F62',
    marginHorizontal: 2,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
  },
  inputGradient: {
    flex: 1,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  textInput: {
    flex: 1,
    color: 'white',
    fontFamily: 'Inter-Regular',
    fontSize: 16,
    maxHeight: 100,
    marginRight: 10,
  },
  inputActions: {
    flexDirection: 'row',
    gap: 5,
  },
  inputButton: {
    padding: 5,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    overflow: 'hidden',
  },
  sendGradient: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    maxWidth: 400,
    backgroundColor: 'rgba(26, 26, 46, 0.95)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(218, 31, 98, 0.3)',
  },
  // Voice note specific styles
  voiceNoteContainer: {
    width: '100%',
    borderRadius: 20,
    overflow: 'hidden',
    marginVertical: 4,
  },
  voiceNotePlayer: {
    backgroundColor: 'rgba(138, 43, 226, 0.1)',
    borderRadius: 15,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  voiceNoteInfo: {
    flex: 1,
    marginLeft: 10,
  },
  voiceNoteDuration: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 12,
    marginTop: 4,
  },
  // Upload progress
  uploadProgressContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  uploadProgressBar: {
    height: '100%',
    backgroundColor: '#00ff9d',
  },
  // Message container styles
  messageContainer: {
    flexDirection: 'row',
    marginBottom: 12,
    alignItems: 'flex-end',
  },
  userMessageContainer: {
    justifyContent: 'flex-end',
  },
  chichiMessageContainer: {
    justifyContent: 'flex-start',
  },
  // Avatar styles
  avatarContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(138, 43, 226, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 8,
  },
  avatarText: {
    fontSize: 20,
    color: 'white',
  },
  // Message bubble styles
  messageBubble: {
    maxWidth: '75%',
    padding: 12,
    borderRadius: 18,
  },
  userMessageBubble: {
    backgroundColor: 'rgba(138, 43, 226, 0.2)',
    borderBottomRightRadius: 4,
  },
  chichiMessageBubble: {
    backgroundColor: '#8A2BE2',
    borderBottomLeftRadius: 4,
  },
  // Text styles
  messageText: {
    fontSize: 16,
    fontFamily: 'Inter_400Regular',
    lineHeight: 22,
    color: 'white',
  },
  // Timestamp
  timestamp: {
    fontSize: 10,
    marginTop: 4,
    alignSelf: 'flex-end',
    color: 'rgba(255, 255, 255, 0.6)',
  },
  // Typing indicator
  typingIndicator: {
    flexDirection: 'row',
    padding: 8,
  },
  typingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    marginHorizontal: 2,
  },
  // Input container
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    paddingHorizontal: 20,
    paddingVertical: 10,
    paddingBottom: 20,
  },
  inputGradient: {
    flex: 1,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  textInput: {
    flex: 1,
    color: 'white',
    fontFamily: 'Inter_400Regular',
    fontSize: 16,
    maxHeight: 100,
    marginRight: 10,
  },
  // Action buttons
  inputActions: {
    flexDirection: 'row',
    gap: 5,
  },
  inputButton: {
    padding: 5,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    overflow: 'hidden',
  },
  sendGradient: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    maxWidth: 400,
    backgroundColor: 'rgba(26, 26, 46, 0.95)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(218, 31, 98, 0.3)',
  },
});

export default ChiChatScreen;
