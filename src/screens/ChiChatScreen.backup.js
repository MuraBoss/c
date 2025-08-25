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
  const handleSendVoiceNote = async (voiceNoteUri, duration) => {
    try {
      // Upload voice note to storage
      const voiceNoteUrl = await uploadFile(
        `chats/${chatId}/voice_notes/${Date.now()}.m4a`,
        voiceNoteUri
      );
      
      // Create voice note message
      const message = {
        id: Date.now().toString(),
        content: voiceNoteUrl,
        senderId: user.uid,
        timestamp: Date.now(),
        readAt: null,
        type: 'voice',
        duration: duration
      };
      
      // Add message to Firebase
      await addMessage(chatId, message);
      
      // Add to local state
      setMessages(prev => [...prev, message]);
      scrollToBottom();
      
    } catch (error) {
      console.error('Error sending voice note:', error);
      Alert.alert('Error', 'Failed to send voice note. Please try again.');
    }
  };
  
  // Toggle emoji picker
  const toggleEmojiPicker = () => {
    setShowEmojiPicker(!showEmojiPicker);
    if (showVoiceRecorder) setShowVoiceRecorder(false);
  };
  
  // Toggle voice recorder
  const toggleVoiceRecorder = () => {
    setShowVoiceRecorder(!showVoiceRecorder);
    if (showEmojiPicker) setShowEmojiPicker(false);
  };
  
  // Handle emoji selection
  const onEmojiSelected = (emoji) => {
    setInputText(prev => prev + emoji);
  };
  
  // Render message bubble
  const renderMessageBubble = (message, index) => {
    const isCurrentUser = message.senderId === user.uid;
    const showAvatar = index === 0 || messages[index - 1]?.senderId !== message.senderId;
    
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
          message.mood && { backgroundColor: getMoodColor(message.mood) }
        ]}>
          {message.type === 'image' ? (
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
                  style={styles.sendButton}
                  onPress={handleSendMessage}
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
  },
  headerInfo: {
    flex: 1,
    marginLeft: 16,
  },
  chatName: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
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
    right: 20,
    bottom: 80,
    backgroundColor: 'rgba(138, 43, 226, 0.8)',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
  },
  scrollToBottomText: {
    fontSize: 12,
    color: '#fff',
    marginLeft: 8,
  },
  inputContainer: {
    padding: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
    backgroundColor: '#0f0c29',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2A2A4A',
    borderRadius: 24,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  emojiButton: {
    padding: 8,
  },
  textInput: {
    flex: 1,
    color: '#fff',
    maxHeight: 100,
    paddingVertical: 8,
    paddingHorizontal: 12,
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
  mediaButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  mediaButton: {
    padding: 8,
    marginLeft: 4,
  },
});

export default ChiChatScreen;
    
    return (
      <View 
        key={message.id} 
        style={[
          styles.messageBubbleContainer,
          isCurrentUser ? styles.currentUserBubbleContainer : null
        ]}
      >
        {!isCurrentUser && showAvatar && (
          <View style={styles.avatarContainer}>
            <LinearGradient
              colors={['#8A2BE2', '#DA1F62']}
              style={styles.avatar}
            >
              <Text style={styles.avatarText}>CC</Text>
            </LinearGradient>
          </View>
        )}
        
        <View style={styles.messageContent}>
          {!isCurrentUser && showAvatar && (
            <Text style={styles.senderName}>
              {message.senderId === 'chichi' ? 'Chi-Chi' : 'You'}
            </Text>
          )}
          
          <View style={[
            styles.messageBubble,
            isCurrentUser ? styles.currentUserBubble : styles.otherUserBubble,
            message.mood && { backgroundColor: getMoodColor(message.mood) }
          ]}>
            {message.type === 'voice' ? (
              <VoiceNotePlayer 
                voiceNoteUri={message.content}
                duration={message.duration}
                isFromCurrentUser={isCurrentUser}
                hasBeenListened={message.readAt}
                onListenComplete={() => markMessageAsRead(chatId, message.id)}
              />
            ) : message.type === 'image' ? (
              <TouchableOpacity 
                onPress={() => {
                  navigation.navigate('ImageViewer', { uri: message.content });
                }}
                activeOpacity={0.8}
              >
                <Image 
                  source={{ uri: message.content }} 
                  style={styles.messageImage}
                  resizeMode="cover"
                />
              </TouchableOpacity>
            ) : (
              <Text style={styles.messageText}>
                {message.content}
              </Text>
            )}
          </View>
          
          <Text style={styles.timestamp}>
            {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            {isCurrentUser && message.readAt && (
              <Ionicons 
                name="checkmark-done" 
                size={14} 
                color="#8A2BE2" 
                style={styles.readReceipt}
              />
            )}
          </Text>
        </View>
        
        {isCurrentUser && showAvatar && (
          <View style={styles.avatarContainer}>
            <Image 
              source={{ uri: user.photoURL }} 
              style={styles.userAvatar}
              defaultSource={require('../../assets/default-avatar.png')}
            />
          </View>
        )}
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

// ... (rest of the code remains the same)

const scrollToBottomButton = () => {
  if (isScrolled) {
    return renderScrollToBottomButton();
  }
  return null;
};

// ... (rest of the code remains the same)
          style={styles.scrollToBottomButton}
          onPress={() => scrollToBottom()}
        >
          <Ionicons name="arrow-down" size={20} color="white" />
          <Text style={styles.scrollToBottomText}>{unreadCount} new message{unreadCount !== 1 ? 's' : ''}</Text>
        </TouchableOpacity>
      );
    }
    return null;
  };

  const sendInitialGreeting = async (chichi) => {
    const greetings = [
      "Hey there! I'm Chi-Chi, your personal AI companion! 🌟 I'm here to chat, recommend music, and adapt to your vibes!",
      "Hi there! I'm Chi-Chi, your virtual BFF! Let's vibe together and have some fun! ✨",
      "Hello! I'm Chi-Chi, here to keep you company and make your day brighter! 🌈",
      "Hey! I'm Chi-Chi, your AI pal who's always ready to chat, listen, and share good vibes! 🌟"
    ];
    
    const greetingMessage = {
      senderId: 'chichi',
      content: greetings[Math.floor(Math.random() * greetings.length)],
      type: 'text',
      mood: 'playful',
      timestamp: new Date(),
      readAt: new Date()
    };
    
    await sendMessage(chatId, greetingMessage);
  };
  // Handle sending a text message
  const handleSendMessage = async () => {
    if (inputText.trim() === '' || !chichiInstance) return;

    const messageContent = inputText.trim();
    setInputText('');
    Keyboard.dismiss();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      // Send user message
      const userMessage = {
        senderId: user.uid,
        content: messageContent,
        type: 'text',
        timestamp: new Date(),
        readAt: new Date()
      };

      await sendMessage(chatId, userMessage);
      
      // Simulate typing indicator with variable delay
      setIsTyping(true);
      const typingDelay = 1000 + Math.random() * 2000; // 1-3 seconds
      
      setTimeout(async () => {
        try {
          // Generate Chi-Chi's response
          const mood = chichiInstance.detectMood(messageContent);
          const response = await chichiInstance.generateResponse(messageContent, mood);
          
          // Send Chi-Chi's response
          const chichiMessage = {
            senderId: 'chichi',
            content: response,
            type: 'text',
            mood,
            timestamp: new Date(),
            readAt: new Date()
          };
          
          await sendMessage(chatId, chichiMessage);
          setChichiMood(mood);
          
          // Update Chi-Chi's memory
          await chichiInstance.updateMemory(messageContent, mood, response);
          
        } catch (error) {
          console.error('Error generating response:', error);
        } finally {
          setIsTyping(false);
        }
      }, typingDelay);
      
    } catch (error) {
      console.error('Error sending message:', error);
      // Show error message to user
      alert('Failed to send message. Please try again.');
      setIsTyping(false);
    }
  };

  // Handle sending a voice note
  const handleSendVoiceNote = async (audioUri) => {
    try {
      // Upload voice note to storage
      const downloadURL = await uploadFile(audioUri, `voice_notes/${user.uid}_${Date.now()}.m4a`);
      
      // Send voice note message
      const voiceMessage = {
        senderId: user.uid,
        content: downloadURL,
        type: 'voice',
        timestamp: new Date()
      };
      
      await sendMessage(chatId, voiceMessage);
      
      // Chi-Chi will respond with a voice note as well
      setIsTyping(true);
      const response = await chichiInstance.generateResponse("[Voice note received]", 'playful');
      
      const chichiResponse = {
        senderId: 'chichi',
        content: response,
        type: 'text',
        mood: 'playful',
        timestamp: new Date()
      };
      
      await sendMessage(chatId, chichiResponse);
    } catch (error) {
      console.error('Error sending voice note:', error);
      alert('Failed to send voice note. Please try again.');
    } finally {
      setIsTyping(false);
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

      if (!result.cancelled) {
        const downloadURL = await uploadFile(result.uri, `images/${user.uid}_${Date.now()}.jpg`);
        
        const imageMessage = {
          senderId: user.uid,
          content: downloadURL,
          type: 'image',
          timestamp: new Date()
        };
        
        await sendMessage(chatId, imageMessage);
      }
    } catch (error) {
      console.error('Error sending image:', error);
      alert('Failed to send image. Please try again.');
    }
  };

  // Render a single message
  const renderMessage = (message, index) => {
    const isUser = message.senderId === user.uid;
    const isChiChi = message.senderId === 'chichi';
    
    return (
      <View 
        key={index} 
        style={[
          styles.messageContainer,
          isUser ? styles.userMessageContainer : styles.chichiMessageContainer
        ]}
      >
        {isChiChi && (
          <View style={styles.avatarContainer}>
            <Text style={styles.avatarText}>🤖</Text>
          </View>
        )}
        
        <View style={[
          styles.messageBubble,
          isUser ? styles.userMessageBubble : styles.chichiMessageBubble,
          isChiChi && { backgroundColor: chichiMoodColors[message.mood || 'playful'] }
        ]}>
          {message.type === 'image' ? (
            <Image 
              source={{ uri: message.content }} 
              style={styles.messageImage}
              resizeMode="cover"
            />
          ) : message.type === 'voice' ? (
            <VoiceNotePlayer 
              audioUri={message.content} 
              isUser={isUser}
            />
          ) : (
            <Text style={[
              styles.messageText,
              isUser ? styles.userMessageText : styles.chichiMessageText
            ]}>
              {message.content}
            </Text>
          )}
          
          <Text style={styles.timestamp}>
            {new Date(message.timestamp?.toDate?.() || message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Text>
        </View>
        
        {isUser && (
          <View style={styles.avatarContainer}>
            <Text style={styles.avatarText}>👤</Text>
          </View>
        )}
      </View>
    );
  };

  // Mood-based colors for Chi-Chi's messages
  const chichiMoodColors = {
    chill: '#6A5ACD',
    deep: '#483D8B',
    'night-drive': '#191970',
    romance: '#DB7093',
    hype: '#FF4500',
    focus: '#2E8B57',
    sad: '#4682B4',
    party: '#9370DB',
    experimental: '#8A2BE2',
    playful: '#8A2BE2', // Default
  };

  // Render the chat interface
  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#8A2BE2" />
        <Text style={styles.loadingText}>Getting Chi-Chi ready for you...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <LinearGradient
        colors={['#0f0c29', '#302b63', '#24243e']}
        style={styles.gradient}
      >
        {/* Messages List */}
        <ScrollView
          ref={scrollViewRef}
          style={styles.messagesContainer}
          contentContainerStyle={styles.messagesContent}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={scrollToBottom}
          onLayout={scrollToBottom}
        >
          {messages.map((message, index) => renderMessage(message, index))}
          
          {isTyping && (
            <View style={[styles.messageContainer, styles.chichiMessageContainer]}>
              <View style={styles.avatarContainer}>

        {/* Chat messages */}
        <View style={styles.messagesContainer}>
          <ScrollView 
            ref={scrollViewRef}
            contentContainerStyle={styles.messagesScrollContainer}
            onContentSizeChange={() => scrollToBottom(false)}
            onLayout={() => scrollToBottom(false)}
            onScroll={handleScroll}
            scrollEventThrottle={16}
            showsVerticalScrollIndicator={false}
            keyboardDismissMode="interactive"
            keyboardShouldPersistTaps="handled"
          >
            {isLoading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#8A2BE2" />
              </View>
            ) : (
              <>
                {messages.length === 0 ? (
                  <View style={styles.emptyState}>
                    <Ionicons name="chatbubbles" size={64} color="rgba(255,255,255,0.2)" />
                    <Text style={styles.emptyStateText}>Start a conversation with {chatName}!</Text>
                  </View>
                ) : (
                  messages.map((message, index) => renderMessageBubble(message, index))
                )}
                {isTyping && renderTypingIndicator()}
              </>
            )}
          </ScrollView>
          
          {/* Scroll to bottom button */}
          {scrollToBottomButton()}
        </View>

        {/* Input area */}
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
          style={styles.inputContainer}
        >
          <TouchableOpacity 
            style={styles.attachmentButton}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              setShowVoiceRecorder(true);
            }}
          >
            <Ionicons 
              name="send" 
              size={20} 
              color="white" 
            />
          </TouchableOpacity>
        )}
      </KeyboardAvoidingView>

      {/* Emoji Picker */}
      {showEmojiPicker && (
        <EmojiPicker
          onEmojiSelected={(emoji) => {
            setInputText(prev => prev + emoji);
            inputRef.current.focus();
          }}
          onClose={() => setShowEmojiPicker(false)}
        />
      )}

      {/* Voice Recorder */}
      {showVoiceRecorder && (
        <VoiceNoteRecorder
          onRecordingComplete={handleSendVoiceNote}
          onCancel={() => setShowVoiceRecorder(false)}
        />
      )}
    </LinearGradient>
  </SafeAreaView>
);

// ... (rest of the code remains the same)
    playful: '#FF69B4',
    excited: '#FF4500',
    chill: '#1E90FF',
    sad: '#9370DB',
    romantic: '#FF1493',
    hype: '#FF0000',
    focus: '#32CD32',
    default: '#8A2BE2'
  };
  
  return moodColors[mood?.toLowerCase()] || moodColors.default;
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f0c29',
  },
  gradientContainer: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  backButton: {
    marginRight: 15,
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
    borderRadius: 18,
    padding: 12,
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
    bottom: 20,
    right: 20,
    backgroundColor: 'rgba(138, 43, 226, 0.9)',
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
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
  },
  gradient: {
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
    fontFamily: 'Inter_400Regular',
  },
  messagesContainer: {
    flex: 1,
    paddingHorizontal: 12,
  },
  messagesContent: {
    paddingTop: 16,
    paddingBottom: 16,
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
});

export default ChiChatScreen;
  container: {
    flex: 1,
  },
  background: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(218, 31, 98, 0.2)',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  headerAvatarText: {
    fontSize: 20,
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
    color: 'white',
  },
  headerSubtitle: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    color: '#8A8A8A',
  },
  headerButton: {
    padding: 5,
  },
  messagesContainer: {
    flex: 1,
  },
  messagesContent: {
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  messageContainer: {
    flexDirection: 'row',
    marginVertical: 5,
    alignItems: 'flex-end',
  },
  userMessage: {
    justifyContent: 'flex-end',
  },
  chichiMessage: {
    justifyContent: 'flex-start',
  },
  chichiAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    marginRight: 8,
    overflow: 'hidden',
  },
  userAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    marginLeft: 8,
    backgroundColor: 'rgba(218, 31, 98, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarGradient: {
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 16,
  },
  messageBubble: {
    maxWidth: '75%',
    borderRadius: 18,
    overflow: 'hidden',
  },
  userBubble: {
    borderBottomRightRadius: 4,
  },
  chichinBubble: {
    borderBottomLeftRadius: 4,
  },
  bubbleGradient: {
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  messageText: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    lineHeight: 22,
  },
  userText: {
    color: 'white',
  },
  chichiText: {
    color: 'white',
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
  inputContainer: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    paddingBottom: 20,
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
});
