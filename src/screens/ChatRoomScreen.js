import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Image,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { 
  getRoomMessages, 
  sendMessage, 
  subscribeToMessages,
  getUserProfile 
} from '../services/firebaseService';
import { useAuth } from '../contexts/AuthContext';
import { useXP } from '../contexts/XPContext';
import { useDoppelganger } from '../contexts/DoppelgangerContext';
import { useMischief } from '../contexts/MischiefContext';
import { usePlayful } from '../contexts/PlayfulContext';
import DoppelgangerDisplay from '../components/DoppelgangerDisplay';
import ChiChiMessage from '../components/ChiChiMessage';
import ChiChiReactionManager from '../components/ChiChiReactionManager';

const ChatRoomScreen = ({ route, navigation }) => {
  const { user } = useAuth();
  const { addXP } = useXP();
  const { processOutgoingMessage, isPlayfulModeEnabled } = usePlayful();
  const { mirrorAction } = useMischief();
  const { roomId, room } = route.params;
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [sending, setSending] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const flatListRef = useRef(null);
  const unsubscribeRef = useRef(null);

  const userId = 'current-user-id'; // TODO: Replace with actual auth context
  const draftKey = `chat_draft_${roomId}`;

  useEffect(() => {
    loadCurrentUser();
    loadDraft();
    subscribeToRoomMessages();

    return () => {
      saveDraft();
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
      }
    };
  }, []);

  useEffect(() => {
    // Auto-scroll to bottom when new messages arrive
    if (messages.length > 0) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [messages]);

  const loadCurrentUser = async () => {
    try {
      const userData = await getUserProfile(userId);
      setCurrentUser(userData);
    } catch (error) {
      console.error('Error loading current user:', error);
    }
  };

  const loadDraft = async () => {
    try {
      const draft = await AsyncStorage.getItem(draftKey);
      if (draft) {
        setNewMessage(draft);
      }
    } catch (error) {
      console.error('Error loading draft:', error);
    }
  };

  const saveDraft = async () => {
    try {
      const message = newMessage.trim();
      // Update doppelganger action
      if (message) {
        await updateDoppelgangerAction('sent_message', { length: message.length });
        
        // Trigger Black Mirror behavior (30% chance)
        if (Math.random() < 0.3) {
          mirrorAction(user, `sent a message in ${room.name || 'chat'}`);
        }
      } else {
        await AsyncStorage.removeItem(draftKey);
      }
    } catch (error) {
      console.error('Error saving draft:', error);
    }
  };

  const subscribeToRoomMessages = () => {
    try {
      setLoading(true);
      unsubscribeRef.current = subscribeToMessages(roomId, (newMessages) => {
        setMessages(newMessages);
        setLoading(false);
      });
    } catch (error) {
      console.error('Error subscribing to messages:', error);
      setLoading(false);
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || sending) return;

    const messageText = newMessage.trim();
    setSending(true);

    try {
      // Process message through playful context if enabled
      const processedMessage = isPlayfulModeEnabled 
        ? await processOutgoingMessage(messageText, user.uid, roomId)
        : messageText;

      // Send the processed message
      await sendMessage(roomId, {
        text: processedMessage,
        senderId: user.uid,
        timestamp: new Date().toISOString(),
      });
      
      // Award XP for sending a message
      addXP('message_sent', { length: messageText.length });
      
      setNewMessage('');
      await AsyncStorage.removeItem(draftKey);
      
    } catch (error) {
      console.error('Error sending message:', error);
      Alert.alert('Error', 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const handleInputChange = (text) => {
    setNewMessage(text);
    // Save draft periodically while typing
    if (text.length % 10 === 0) {
      saveDraft();
    }
  };

  const formatMessageTime = (timestamp) => {
    if (!timestamp) return '';
    
    const messageTime = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return messageTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const isMyMessage = (message) => {
    return message.senderId === userId;
  };

  const renderMessage = ({ item }) => {
    const isCurrentUser = item.senderId === user?.uid;
    const isMischief = item.type === 'mischief';
    
    if (isMischief) {
      return (
        <View style={styles.mischiefContainer}>
          <View style={styles.mischiefBubble}>
            <Text style={styles.mischiefText}>{item.text}</Text>
            <View style={styles.mischiefTail} />
          </View>
          <Text style={styles.mischiefTime}>
            {new Date(item.timestamp?.toDate?.() || item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Text>
        </View>
      );
    }
    
    return (
      <View style={[
        styles.messageBubble,
        isCurrentUser ? styles.currentUserBubble : styles.otherUserBubble,
      ]}>
        {!isCurrentUser && (
          <Text style={styles.senderName}>
            {item.senderName || 'Anonymous'}
          </Text>
        )}
        <Text style={[
          styles.messageText,
          isCurrentUser ? styles.currentUserText : styles.otherUserText,
        ]}>
          {item.text}
        </Text>
        <Text style={styles.timestamp}>
          {new Date(item.timestamp?.toDate?.() || item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </Text>
      </View>
    );
  };

  const getRoomTitle = () => {
    if (room.type === 'dm') {
      const otherParticipant = room.participants?.find(p => p.uid !== userId);
      return otherParticipant?.displayName || 'Direct Message';
    }
    return room.name || 'Group Chat';
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <StatusBar style="light" />
      
      {/* Chi-Chi Reaction Manager */}
      <ChiChiReactionManager roomId={roomId} currentUserId={userId} />
      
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
            <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          
          <Text style={styles.roomName}>
            {room?.name || 'Chat Room'}
          </Text>
          
          <View style={styles.headerRight}>
            {room?.type === 'group' && (
              <TouchableOpacity style={styles.headerButton}>
                <Ionicons name="people" size={24} color="#FFFFFF" />
              </TouchableOpacity>
            )}
            <TouchableOpacity style={styles.headerButton}>
              <Ionicons name="ellipsis-vertical" size={24} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Messages */}
        <KeyboardAvoidingView 
          style={styles.chatContainer}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <FlatList
            ref={flatListRef}
            data={messages}
            renderItem={renderMessage}
            keyExtractor={(item) => item.id}
            style={styles.messagesList}
            contentContainerStyle={styles.messagesContent}
            showsVerticalScrollIndicator={false}
            onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
          />

          {/* Input Area */}
          <View style={styles.inputContainer}>
            <View style={styles.inputWrapper}>
              <TextInput
                style={styles.textInput}
                value={newMessage}
                onChangeText={handleInputChange}
                placeholder="Type a message..."
                placeholderTextColor="#8A8A8A"
                multiline
                maxLength={1000}
                onBlur={saveDraft}
              />
              
              <TouchableOpacity
                style={[styles.sendButton, (!newMessage.trim() || isSending) && styles.sendButtonDisabled]}
                onPress={handleSendMessage}
                disabled={!newMessage.trim() || isSending}
              >
                <LinearGradient
                  colors={newMessage.trim() && !isSending ? ['#DA1F62', '#8A2BE2'] : ['#4A4A4A', '#3A3A3A']}
                  style={styles.sendButtonGradient}
                >
                  <Ionicons 
                    name={isSending ? "hourglass" : "send"} 
                    size={20} 
                    color="white" 
                  />
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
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
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  backButton: {
    marginRight: 15,
  },
  roomName: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
    color: 'white',
  },
  headerRight: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  headerButton: {
    marginLeft: 15,
  },
  chatContainer: {
    flex: 1,
  },
  messagesList: {
    flex: 1,
  },
  messagesContent: {
    paddingVertical: 10,
  },
  messageBubble: {
    maxWidth: '75%',
    marginBottom: 5,
  },
  myMessageBubble: {
    alignSelf: 'flex-end',
  },
  senderName: {
    fontSize: 12,
    fontFamily: 'Inter-Medium',
    color: '#4ECDC4',
    marginBottom: 2,
    marginLeft: 12,
  },
  messageContent: {
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  messageText: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    color: 'white',
    lineHeight: 20,
  },
  currentUserText: {
    color: 'white',
  },
  otherUserText: {
    color: 'white',
  },
  messageTime: {
    fontSize: 11,
    fontFamily: 'Inter-Regular',
    color: 'rgba(255, 255, 255, 0.6)',
    marginTop: 2,
    alignSelf: 'flex-end',
  },
  myMessageTime: {
    color: 'rgba(255, 255, 255, 0.8)',
  },
  // Mischief message styles
  mischiefContainer: {
    alignSelf: 'center',
    marginVertical: 8,
    maxWidth: '80%',
  },
  mischiefBubble: {
    backgroundColor: 'rgba(138, 43, 226, 0.2)',
    borderRadius: 15,
    padding: 10,
    borderTopLeftRadius: 0,
    position: 'relative',
  },
  mischiefText: {
    fontSize: 14,
    fontFamily: 'Inter-Italic',
    color: '#DA1F62',
    textAlign: 'center',
  },
  mischiefTime: {
    fontSize: 10,
    color: 'rgba(255, 255, 255, 0.5)',
    textAlign: 'center',
    marginTop: 4,
  },
  mischiefTail: {
    position: 'absolute',
    top: 0,
    left: -8,
    width: 0,
    height: 0,
    borderTopWidth: 8,
    borderRightWidth: 8,
    borderTopColor: 'rgba(138, 43, 226, 0.2)',
    borderRightColor: 'transparent',
  },
  inputContainer: {
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 25,
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    color: 'white',
    maxHeight: 100,
    marginRight: 10,
  },
  sendButton: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  sendButtonGradient: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 20,
  },
});

export default ChatRoomScreen;
