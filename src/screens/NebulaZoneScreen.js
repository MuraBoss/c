import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { subscribeToNebulaMessages, sendNebulaMessage } from '../services/firebaseService';

const NebulaZoneScreen = () => {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [onlineUsers, setOnlineUsers] = useState(247); // Mock online count
  const flatListRef = useRef(null);
  const unsubscribeRef = useRef(null);

  // Mock Chi-Chi avatars for variety
  const chiChiAvatars = ['🤖', '🎭', '🌟', '⚡', '🔮', '🌈', '🎪', '🚀'];
  const getRandomAvatar = () => chiChiAvatars[Math.floor(Math.random() * chiChiAvatars.length)];

  useEffect(() => {
    loadDraftMessage();
    setupRealtimeListener();

    return () => {
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
      }
    };
  }, []);

  const loadDraftMessage = async () => {
    try {
      const draft = await AsyncStorage.getItem('nebula_draft');
      if (draft) {
        setNewMessage(draft);
      }
    } catch (error) {
      console.error('Error loading draft:', error);
    }
  };

  const saveDraftMessage = async (text) => {
    try {
      if (text.trim()) {
        await AsyncStorage.setItem('nebula_draft', text);
      } else {
        await AsyncStorage.removeItem('nebula_draft');
      }
    } catch (error) {
      console.error('Error saving draft:', error);
    }
  };

  const setupRealtimeListener = () => {
    setIsLoading(true);
    unsubscribeRef.current = subscribeToNebulaMessages((newMessages) => {
      setMessages(newMessages);
      setIsLoading(false);
      // Auto-scroll to newest message
      setTimeout(() => {
        if (flatListRef.current && newMessages.length > 0) {
          flatListRef.current.scrollToEnd({ animated: true });
        }
      }, 100);
    });
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim()) return;

    const messageText = newMessage.trim();
    setNewMessage('');
    await AsyncStorage.removeItem('nebula_draft');

    try {
      await sendNebulaMessage({
        text: messageText,
        userId: 'user123', // Mock user ID
        username: 'You',
        avatar: getRandomAvatar(),
        type: 'user'
      });
    } catch (error) {
      console.error('Error sending message:', error);
      Alert.alert('Error', 'Failed to send message. Please try again.');
      setNewMessage(messageText); // Restore message on error
    }
  };

  const formatTimestamp = (timestamp) => {
    if (!timestamp) return '';
    
    let date;
    if (timestamp.toDate) {
      date = timestamp.toDate();
    } else if (timestamp instanceof Date) {
      date = timestamp;
    } else {
      date = new Date(timestamp);
    }
    
    const now = new Date();
    const diff = now - date;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    
    if (minutes < 1) return 'now';
    if (minutes < 60) return `${minutes}m`;
    if (hours < 24) return `${hours}h`;
    return date.toLocaleDateString();
  };

  const MessageBubble = ({ message }) => {
    const isCurrentUser = message.userId === 'user123';
    
    return (
      <View style={[styles.messageContainer, isCurrentUser && styles.currentUserMessage]}>
        <View style={styles.messageHeader}>
          <View style={styles.userInfo}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{message.avatar || '🤖'}</Text>
            </View>
            <Text style={styles.username}>{message.username || 'Chi-Chi'}</Text>
          </View>
          <Text style={styles.timestamp}>{formatTimestamp(message.timestamp)}</Text>
        </View>
        
        <View style={[styles.messageBubble, isCurrentUser && styles.currentUserBubble]}>
          <Text style={[styles.messageText, isCurrentUser && styles.currentUserText]}>
            {message.text}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['#1a1a2e', '#16213e', '#0f3460']}
        style={styles.background}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerInfo}>
            <Text style={styles.headerTitle}>🌌 Nebula-Zone</Text>
            <Text style={styles.headerSubtitle}>Global Chat • {onlineUsers} online</Text>
          </View>
          <TouchableOpacity style={styles.infoButton}>
            <Ionicons name="information-circle-outline" size={24} color="#DA1F62" />
          </TouchableOpacity>
        </View>

        {/* Messages List */}
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <MessageBubble message={item} />}
          style={styles.messagesList}
          contentContainerStyle={styles.messagesContent}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => {
            if (flatListRef.current) {
              flatListRef.current.scrollToEnd({ animated: true });
            }
          }}
        />

        {/* Input Area */}
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.inputContainer}
        >
          <LinearGradient
            colors={['rgba(26, 26, 46, 0.95)', 'rgba(22, 33, 62, 0.95)']}
            style={styles.inputGradient}
          >
            <View style={styles.inputRow}>
              <TextInput
                style={styles.textInput}
                value={newMessage}
                onChangeText={(text) => {
                  setNewMessage(text);
                  saveDraftMessage(text);
                }}
                placeholder="Share with the Nebula..."
                placeholderTextColor="#8A8A8A"
                multiline
                maxLength={500}
                returnKeyType="send"
                onSubmitEditing={handleSendMessage}
              />
              <TouchableOpacity
                style={[styles.sendButton, !newMessage.trim() && styles.sendButtonDisabled]}
                onPress={handleSendMessage}
                disabled={!newMessage.trim()}
              >
                <LinearGradient
                  colors={newMessage.trim() ? ['#DA1F62', '#8A2BE2'] : ['#666666', '#444444']}
                  style={styles.sendButtonGradient}
                >
                  <Ionicons name="send" size={20} color="white" />
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </LinearGradient>
        </KeyboardAvoidingView>
      </LinearGradient>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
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
  headerInfo: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 24,
    fontFamily: 'Inter-Bold',
    color: '#DA1F62',
    textShadowColor: 'rgba(218, 31, 98, 0.5)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  headerSubtitle: {
    fontSize: 14,
    fontFamily: 'Inter-Medium',
    color: '#8A8A8A',
    marginTop: 2,
  },
  infoButton: {
    padding: 8,
  },
  messagesList: {
    flex: 1,
    paddingHorizontal: 15,
  },
  messagesContent: {
    paddingVertical: 10,
  },
  messageContainer: {
    marginVertical: 8,
    alignSelf: 'flex-start',
    maxWidth: '85%',
  },
  currentUserMessage: {
    alignSelf: 'flex-end',
  },
  messageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(218, 31, 98, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
    borderWidth: 1,
    borderColor: 'rgba(218, 31, 98, 0.3)',
  },
  avatarText: {
    fontSize: 16,
  },
  username: {
    fontSize: 14,
    fontFamily: 'Inter-Medium',
    color: '#DA1F62',
    flex: 1,
  },
  timestamp: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    color: '#8A8A8A',
    marginLeft: 8,
  },
  messageBubble: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  currentUserBubble: {
    backgroundColor: 'rgba(218, 31, 98, 0.2)',
    borderColor: 'rgba(218, 31, 98, 0.3)',
  },
  messageText: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    color: '#FFFFFF',
    lineHeight: 22,
  },
  currentUserText: {
    color: '#FFFFFF',
  },
  inputContainer: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(218, 31, 98, 0.2)',
  },
  inputGradient: {
    paddingHorizontal: 15,
    paddingVertical: 12,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 12,
  },
  textInput: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    color: '#FFFFFF',
    maxHeight: 100,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    overflow: 'hidden',
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  sendButtonGradient: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default NebulaZoneScreen;
