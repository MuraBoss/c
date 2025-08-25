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
  const [unreadCount, setUnreadCount] = useState(0);
  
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
      setMessages(newMessages);
      scrollToBottom();
    });
    
    return () => {
      unsubscribe();
    };
  }, [chatId]);

  // Handle sending a text message
  const handleSendMessage = async () => {
    if (!inputText.trim()) return;
    
    const message = {
      id: Date.now().toString(),
      content: inputText.trim(),
      senderId: user.uid,
      timestamp: new Date().toISOString(),
      type: 'text',
    };
    
    try {
      setInputText('');
      setShowEmojiPicker(false);
      
      // Add message to local state
      setMessages(prev => [...prev, message]);
      scrollToBottom();
      
      // Add message to Firebase
      await addMessage(chatId, message);
      
      // Simulate Chi-Chi typing
      setTimeout(() => {
        setIsTyping(true);
        
        // Simulate Chi-Chi response after a delay
        setTimeout(async () => {
          const chichiResponse = {
            id: Date.now().toString(),
            content: 'This is a sample response from Chi-Chi!',
            senderId: 'chichi',
            timestamp: new Date().toISOString(),
            type: 'text',
            mood: 'playful'
          };
          
          setMessages(prev => [...prev, chichiResponse]);
          setIsTyping(false);
          scrollToBottom();
          
          // Add Chi-Chi's response to Firebase
          await addMessage(chatId, chichiResponse);
        }, 1500);
      }, 500);
      
    } catch (error) {
      console.error('Error sending message:', error);
      Alert.alert('Error', 'Failed to send message. Please try again.');
    }
  };

  // Handle sending an image
  const handleSendImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled) {
        const imageUri = result.assets[0].uri;
        
        // Check image size
        const response = await fetch(imageUri);
        const blob = await response.blob();
        
        if (blob.size > MAX_IMAGE_SIZE) {
          Alert.alert('Error', 'Image size should be less than 10MB');
          return;
        }
        
        // Upload image to storage
        const downloadURL = await uploadFile(blob, `chats/${chatId}/images/${Date.now()}`);
        
        const message = {
          id: Date.now().toString(),
          content: downloadURL,
          senderId: user.uid,
          timestamp: new Date().toISOString(),
          type: 'image',
        };
        
        // Add message to local state
        setMessages(prev => [...prev, message]);
        scrollToBottom();
        
        // Add message to Firebase
        await addMessage(chatId, message);
      }
    } catch (error) {
      console.error('Error sending image:', error);
      Alert.alert('Error', 'Failed to send image. Please try again.');
    }
  };

  // Handle sending a voice note
  const handleSendVoiceNote = async (audioUri, duration) => {
    try {
      const response = await fetch(audioUri);
      const blob = await response.blob();
      
      // Upload audio to storage
      const downloadURL = await uploadFile(blob, `chats/${chatId}/voice_notes/${Date.now()}.m4a`);
      
      const message = {
        id: Date.now().toString(),
        content: downloadURL,
        senderId: user.uid,
        timestamp: new Date().toISOString(),
        type: 'voice',
        duration,
      };
      
      // Add message to local state
      setMessages(prev => [...prev, message]);
      scrollToBottom();
      
      // Add message to Firebase
      await addMessage(chatId, message);
      
    } catch (error) {
      console.error('Error sending voice note:', error);
      Alert.alert('Error', 'Failed to send voice note. Please try again.');
    }
  };

  // Render message bubble
  const renderMessageBubble = (message, index) => {
    const isCurrentUser = message.senderId === user.uid;
    const showAvatar = index === 0 || messages[index - 1]?.senderId !== message.senderId;

    return (
      <View 
        key={message.id} 
        style={[
          styles.messageBubbleContainer,
          isCurrentUser ? styles.currentUserBubbleContainer : null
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
          message.mood && { backgroundColor: getMoodColor(message.mood) }
        ]}>
          {message.type === 'image' ? (
            <TouchableOpacity 
              onPress={() => navigation.navigate('ImageViewer', { uri: message.content })}
              activeOpacity={0.8}
            >
              <Image 
                source={{ uri: message.content }} 
                style={styles.imageMessage}
                resizeMode="cover"
              />
            </TouchableOpacity>
          ) : message.type === 'voice' ? (
            <VoiceNotePlayer
              uri={message.content}
              duration={message.duration}
              isFromCurrentUser={isCurrentUser}
            />
          ) : (
            <Text style={[
              styles.messageText,
              isCurrentUser ? styles.currentUserText : styles.otherUserText
            ]}>
              {message.content}
            </Text>
          )}
          
          <Text style={[
            styles.timestamp,
            isCurrentUser ? styles.currentUserTimestamp : styles.otherUserTimestamp
          ]}>
            {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Text>
        </View>
      </View>
    );
  };

  // Render typing indicator
  const renderTypingIndicator = () => (
    <View style={styles.typingIndicatorContainer}>
      <View style={styles.typingIndicator}>
        <View style={styles.typingDot} />
        <View style={[styles.typingDot, { animationDelay: '0.2s' }]} />
        <View style={[styles.typingDot, { animationDelay: '0.4s' }]} />
      </View>
    </View>
  );

  // Render scroll to bottom button
  const renderScrollToBottomButton = () => (
    <TouchableOpacity
      style={styles.scrollToBottomButton}
      onPress={() => scrollToBottom()}
    >
      <Ionicons name="arrow-down" size={20} color="white" />
      {unreadCount > 0 && (
        <Text style={styles.scrollToBottomText}>
          {unreadCount} new message{unreadCount !== 1 ? 's' : ''}
        </Text>
      )}
    </TouchableOpacity>
  );

  // Get mood color
  const getMoodColor = (mood) => {
    const moodColors = {
      playful: '#FF69B4',
      excited: '#FF4500',
      calm: '#4CAF50',
      sad: '#2196F3',
      angry: '#F44336',
      thoughtful: '#9C27B0',
      default: '#8A2BE2',
    };
    
    return moodColors[mood] || moodColors.default;
  };

  // Toggle emoji picker
  const toggleEmojiPicker = () => {
    setShowEmojiPicker(!showEmojiPicker);
    if (showVoiceRecorder) setShowVoiceRecorder(false);
    if (showEmojiPicker) Keyboard.dismiss();
  };

  // Handle emoji selection
  const handleEmojiSelected = (emoji) => {
    setInputText(prev => prev + emoji);
  };

  // Toggle voice recorder
  const toggleVoiceRecorder = () => {
    setShowVoiceRecorder(!showVoiceRecorder);
    if (showEmojiPicker) setShowEmojiPicker(false);
    if (!showVoiceRecorder) Keyboard.dismiss();
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <LinearGradient
        colors={['#0f0c29', '#302b63', '#24243e']}
        style={styles.gradient}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.headerTitleContainer}
            onPress={() => navigation.navigate('ChiChiProfile')}
          >
            <Text style={styles.headerTitle}>{chatName}</Text>
            <Text style={styles.headerSubtitle}>
              {isTyping ? 'typing...' : 'online'}
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.menuButton}>
            <Ionicons name="ellipsis-vertical" size={24} color="#fff" />
          </TouchableOpacity>
        </View>
        
        {/* Messages */}
        <View style={styles.messagesContainer}>
          {isLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#8A2BE2" />
              <Text style={styles.loadingText}>Loading messages...</Text>
            </View>
          ) : (
            <Animated.ScrollView
              ref={scrollViewRef}
              style={[styles.messagesList, { opacity: fadeAnim }]}
              contentContainerStyle={styles.messagesContent}
              onScroll={handleScroll}
              scrollEventThrottle={16}
              showsVerticalScrollIndicator={false}
              keyboardDismissMode="interactive"
            >
              {messages.map((message, index) => renderMessageBubble(message, index))}
              {isTyping && renderTypingIndicator()}
              <View style={styles.spacer} />
            </Animated.ScrollView>
          )}
          
          {/* Scroll to bottom button */}
          {showScrollToBottom && renderScrollToBottomButton()}
        </View>
        
        {/* Input area */}
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={90}
          style={styles.inputContainer}
        >
          {showEmojiPicker && (
            <EmojiPicker
              onEmojiSelected={handleEmojiSelected}
              onClose={() => setShowEmojiPicker(false)}
            />
          )}
          
          {showVoiceRecorder && (
            <VoiceNoteRecorder
              onSend={handleSendVoiceNote}
              onCancel={() => setShowVoiceRecorder(false)}
            />
          )}
          
          <View style={styles.inputWrapper}>
            <TouchableOpacity 
              style={styles.mediaButton}
              onPress={handleSendImage}
            >
              <Ionicons name="image" size={24} color="#8A2BE2" />
            </TouchableOpacity>
            
            <TextInput
              ref={inputRef}
              style={styles.input}
              value={inputText}
              onChangeText={setInputText}
              placeholder="Type a message..."
              placeholderTextColor="#888"
              multiline
              onFocus={() => setShowEmojiPicker(false)}
              onSubmitEditing={handleSendMessage}
            />
            
            <TouchableOpacity 
              style={styles.mediaButton}
              onPress={toggleEmojiPicker}
            >
              <Ionicons 
                name="happy-outline" 
                size={24} 
                color={showEmojiPicker ? '#DA1F62' : '#8A2BE2'} 
              />
            </TouchableOpacity>
            
            {inputText.trim() ? (
              <TouchableOpacity 
                style={styles.sendButton}
                onPress={handleSendMessage}
              >
                <Ionicons name="send" size={20} color="#fff" />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity 
                style={styles.mediaButton}
                onPress={toggleVoiceRecorder}
              >
                <Ionicons 
                  name="mic" 
                  size={24} 
                  color={showVoiceRecorder ? '#DA1F62' : '#8A2BE2'} 
                />
              </TouchableOpacity>
            )}
          </View>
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
  gradient: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
    backgroundColor: 'rgba(15, 12, 41, 0.9)',
  },
  backButton: {
    padding: 8,
    marginRight: 8,
  },
  headerTitleContainer: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontFamily: 'Inter_600SemiBold',
    marginBottom: 2,
  },
  headerSubtitle: {
    color: '#8A2BE2',
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
  },
  menuButton: {
    padding: 8,
    marginLeft: 8,
  },
  messagesContainer: {
    flex: 1,
    position: 'relative',
  },
  messagesList: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  messagesContent: {
    paddingBottom: 16,
  },
  messageBubbleContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: 8,
  },
  currentUserBubbleContainer: {
    justifyContent: 'flex-end',
  },
  avatarContainer: {
    marginRight: 8,
    marginBottom: 4,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#fff',
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
  },
  messageBubble: {
    maxWidth: '80%',
    borderRadius: 16,
    padding: 12,
    marginBottom: 4,
  },
  currentUserBubble: {
    backgroundColor: '#8A2BE2',
    borderBottomRightRadius: 4,
    marginLeft: 40,
  },
  otherUserBubble: {
    backgroundColor: '#2A2A4A',
    borderBottomLeftRadius: 4,
    marginRight: 40,
  },
  messageText: {
    fontSize: 16,
    fontFamily: 'Inter_400Regular',
    lineHeight: 22,
  },
  currentUserText: {
    color: '#fff',
  },
  otherUserText: {
    color: '#fff',
  },
  timestamp: {
    fontSize: 10,
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  currentUserTimestamp: {
    color: 'rgba(255, 255, 255, 0.7)',
  },
  otherUserTimestamp: {
    color: 'rgba(255, 255, 255, 0.5)',
  },
  imageMessage: {
    width: 200,
    height: 200,
    borderRadius: 12,
  },
  typingIndicatorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 16,
  },
  typingIndicator: {
    flexDirection: 'row',
    backgroundColor: '#2A2A4A',
    padding: 12,
    borderRadius: 20,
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
    right: 20,
    bottom: 20,
    backgroundColor: 'rgba(138, 43, 226, 0.9)',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    paddingHorizontal: 12,
    elevation: 5,
  },
  scrollToBottomText: {
    color: '#fff',
    fontSize: 12,
    marginLeft: 4,
    fontFamily: 'Inter_600SemiBold',
  },
  inputContainer: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
    backgroundColor: 'rgba(15, 12, 41, 0.9)',
    paddingBottom: 8,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  input: {
    flex: 1,
    backgroundColor: '#2A2A4A',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    color: '#fff',
    fontFamily: 'Inter_400Regular',
    maxHeight: 120,
    marginHorizontal: 4,
  },
  mediaButton: {
    padding: 8,
  },
  sendButton: {
    backgroundColor: '#8A2BE2',
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 4,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#fff',
    marginTop: 16,
    fontFamily: 'Inter_400Regular',
  },
  spacer: {
    height: 20,
  },
});

export default ChiChatScreen;
